"""Local face recheck subprocess. Read one bounded batch of normalized PNGs from stdin."""

import hashlib
import io
import json
import math
import os
from pathlib import Path
import sys


MODEL = Path(__file__).resolve().parents[2] / "public" / "models" / "face_landmarker.task"
# Same combined PNG budget as normalizedLimit in edition.ts.
MAX_BYTES = 60 * 1024 * 1024
THRESHOLD = 0.70

# Mirror the base mesh and cue rules in lib/vision/landmarks.ts.
OVAL = (
    10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377,
    152, 148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109,
)
LEFT_EYE = (263, 249, 390, 373, 374, 380, 381, 382, 362, 398, 384, 385, 386, 387, 388, 466)
RIGHT_EYE = (33, 7, 163, 144, 145, 153, 154, 155, 133, 173, 157, 158, 159, 160, 161, 246)
LIPS = (
    61, 146, 91, 181, 84, 17, 314, 405, 321, 375, 291, 409, 270, 269, 267, 0, 37, 39, 40, 185,
    78, 95, 88, 178, 87, 14, 317, 402, 318, 324, 308, 415, 310, 311, 312, 13, 82, 81, 80, 191,
)
REQUIRED = LEFT_EYE + RIGHT_EYE + (1,) + LIPS  # Nose tip is landmark 1.


def read_exact(stream, length):
    data = stream.read(length)
    if len(data) != length:
        raise ValueError
    return data


def read_batch(stream):
    count = read_exact(stream, 1)[0]
    if not 1 <= count <= 5:
        raise ValueError
    remaining = MAX_BYTES
    batch = []
    for _ in range(count):
        length = int.from_bytes(read_exact(stream, 4), "big")
        if not 0 < length <= remaining:
            raise ValueError
        remaining -= length
        png = read_exact(stream, length)
        if not png.startswith(b"\x89PNG\r\n\x1a\n") or not png.endswith(b"\0\0\0\0IEND\xae\x42\x60\x82"):
            raise ValueError
        batch.append(png)
    if stream.read(1):
        raise ValueError
    return batch


def expression_for(categories):
    scores = {}
    for category in categories:
        name, value = category.category_name, category.score
        if (not isinstance(name, str) or name in scores
                or type(value) not in (int, float) or not 0 <= value <= 1):
            return "unknown"
        scores[name] = value

    def pair(name):
        return min(scores.get(name + "Left", 0), scores.get(name + "Right", 0))

    pressed = pair("mouthPress")
    opened = scores.get("jawOpen", 0)
    if opened >= THRESHOLD and (pressed >= THRESHOLD or scores.get("mouthClose", 0) >= THRESHOLD):
        return "unknown"

    cues = {
        "smile": pair("mouthSmile"),
        "lips pressed": pressed,
        "parted lips": opened,
        "raised brows": max(scores.get("browInnerUp", 0), pair("browOuterUp")),
    }
    left = scores.get("eyeBlinkLeft")
    right = scores.get("eyeBlinkRight")
    if left is not None and right is not None:
        if min(left, right) >= THRESHOLD:
            cues["both eyes closed"] = min(left, right)
        else:
            cues["one eye closed"] = max(left, right)
    strongest = max(cues.values())
    matches = [cue for cue, score in cues.items() if score == strongest]
    return matches[0] if strongest >= THRESHOLD and len(matches) == 1 else "unknown"


def face_details(points, categories):
    if len(points) < 468 or any(not math.isfinite(p.x) or not math.isfinite(p.y) for p in points):
        raise ValueError
    x = max(0, min(points[i].x for i in OVAL))
    y = max(0, min(points[i].y for i in OVAL))
    right = min(1, max(points[i].x for i in OVAL))
    bottom = min(1, max(points[i].y for i in OVAL))
    if right <= x or bottom <= y:
        raise ValueError
    return {
        "region": {"x": x, "y": y, "width": right - x, "height": bottom - y},
        "featuresVisible": all(0 <= points[i].x <= 1 and 0 <= points[i].y <= 1 for i in REQUIRED),
        "expression": expression_for(categories),
    }


def inspect_photo(data, task, mp):
    import numpy as np
    from PIL import Image

    with Image.open(io.BytesIO(data), formats=("PNG",)) as png:
        width, height = png.size
        if png.n_frames != 1 or width * height > 16_000_000 or max(width, height) > 8192:
            raise ValueError
        png.verify()

    # The caller already oriented the full image and composited it on white.
    with Image.open(io.BytesIO(data), formats=("PNG",)) as png:
        image = png.convert("RGB")
    scale = min(1, 2048 / max(width, height))
    if scale < 1:
        # Math.round on positive dimensions rounds half pixels up.
        size = tuple(max(1, math.floor(side * scale + 0.5)) for side in (width, height))
        image = image.resize(size, Image.Resampling.BILINEAR)
    sample = np.asarray(image.resize((32, 32), Image.Resampling.BILINEAR), dtype=np.float64)
    mean = (sample @ [0.2126, 0.7152, 0.0722]).mean()
    pixels = mp.Image(image_format=mp.ImageFormat.SRGB, data=np.asarray(image))
    result = task.detect(pixels)
    blends = result.face_blendshapes or []
    return {
        "width": image.width,
        "framing": "square" if width == height else "landscape" if width > height else "portrait",
        "brightness": "low" if mean < 85 else "medium" if mean < 170 else "high",
        "faces": [
            face_details(points, blends[i] if i < len(blends) else [])
            for i, points in enumerate(result.face_landmarks)
        ],
    }


def deny_network(event, _):
    # Catch accidental Python network access, including library download helpers.
    # This is a diagnostic guard, not an OS sandbox for native code.
    if event in {"socket.connect", "socket.getaddrinfo", "socket.sendto", "socket.sendmsg"}:
        raise PermissionError("Network access denied")


def run():
    sys.addaudithook(deny_network)
    args = sys.argv[1:]
    if args and args not in (["--preload"], ["--bind"]):
        raise ValueError
    # The baseline validates the entire envelope before importing the model.
    batch = None if args == ["--preload"] else read_batch(sys.stdin.buffer)
    import mediapipe as mp

    vision = mp.tasks.vision
    options = vision.FaceLandmarkerOptions(
        base_options=mp.tasks.BaseOptions(model_asset_path=str(MODEL)),
        running_mode=vision.RunningMode.IMAGE,
        num_faces=7,
        min_face_detection_confidence=THRESHOLD,
        min_face_presence_confidence=THRESHOLD,
        output_face_blendshapes=True,
    )
    with vision.FaceLandmarker.create_from_options(options) as task:
        if batch is None:
            batch = read_batch(sys.stdin.buffer)
        results = [inspect_photo(data, task, mp) for data in batch]
        if args == ["--bind"]:
            for row, data in zip(results, batch, strict=True):
                row["digest"] = hashlib.sha256(data).hexdigest()
        return results


if __name__ == "__main__":
    sys.dont_write_bytecode = True
    # Keep native library diagnostics off the IPC pipes. Publish only a complete batch.
    with os.fdopen(os.dup(1), "wb") as output, open(os.devnull, "wb") as quiet:
        os.dup2(quiet.fileno(), 1)
        os.dup2(quiet.fileno(), 2)
        try:
            output.write(json.dumps(run(), separators=(",", ":"), allow_nan=False).encode("ascii"))
        except Exception:
            raise SystemExit(1) from None
