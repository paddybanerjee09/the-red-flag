"""Synthetic checks for the isolated Python detector. No models or photos needed."""

import hashlib
from io import BytesIO
from pathlib import Path
from runpy import run_path
import sys
from types import SimpleNamespace
import unittest
from unittest.mock import MagicMock, patch


worker = run_path(str(Path(__file__).resolve().parents[1] / "lib" / "photo" / "face_recheck.py"))


def cue(**scores):
    categories = [SimpleNamespace(category_name=name, score=score) for name, score in scores.items()]
    return worker["expression_for"](categories)


class FaceRecheckTests(unittest.TestCase):
    def test_supported_cues_and_exact_threshold(self):
        self.assertEqual(cue(mouthSmileLeft=0.7, mouthSmileRight=0.8), "smile")
        self.assertEqual(cue(mouthPressLeft=0.7, mouthPressRight=0.8), "lips pressed")
        self.assertEqual(cue(eyeBlinkLeft=0.71, eyeBlinkRight=0.69), "one eye closed")
        self.assertEqual(cue(eyeBlinkLeft=0.7, eyeBlinkRight=0.8), "both eyes closed")
        self.assertEqual(cue(browOuterUpLeft=0.7, browOuterUpRight=0.8), "raised brows")
        self.assertEqual(cue(jawOpen=0.8, browInnerUp=0.7), "parted lips")

    def test_no_expression_when_weak_incomplete_tied_or_conflicting(self):
        self.assertEqual(cue(), "unknown")
        self.assertEqual(cue(mouthSmileLeft=1, mouthSmileRight=0.69), "unknown")
        self.assertEqual(cue(eyeBlinkRight=0.99), "unknown")
        self.assertEqual(cue(jawOpen=0.81, browInnerUp=0.81), "unknown")
        self.assertEqual(cue(jawOpen=0.81, mouthClose=0.72), "unknown")
        self.assertEqual(cue(jawOpen=float("nan")), "unknown")

    def test_cropped_outline_is_ok_but_features_must_stay_in_frame(self):
        def point(x, y):
            return SimpleNamespace(x=x, y=y)

        points = [point(0.5, 0.5)] * 468
        points[10] = point(0.4, -0.1)
        points[152] = point(0.6, 1.1)
        details = worker["face_details"]
        face = details(points, [])
        self.assertTrue(face["featuresVisible"])
        self.assertEqual(set(face), {"region", "featuresVisible", "expression"})
        self.assertEqual(face["region"]["height"], 1)
        for index in (33, 263, 1, 61):
            changed = points.copy()
            changed[index] = point(1.01, 0.5)
            self.assertFalse(details(changed, [])["featuresVisible"])
        with self.assertRaises(ValueError):
            details(points[:467], [])

    def test_preload_opens_one_model_before_the_first_read_only_when_requested(self):
        header = bytes.fromhex("89504e470d0a1a0a0000000049454e44ae426082")
        payload = bytes([2]) + (len(header).to_bytes(4, "big") + header) * 2
        events = []

        class Pipe(BytesIO):
            def read(self, size=-1):
                if self.tell() == 0:
                    events.append("read")
                return super().read(size)

        mp = MagicMock()
        model = mp.tasks.vision.FaceLandmarker.create_from_options.return_value
        model.__enter__.side_effect = lambda: events.append("open")
        model.__exit__.side_effect = lambda *_: events.append("close")

        def inspect(data, *_):
            self.assertEqual(data, header)
            events.append("inspect")
            return {"test": "checked"}

        run = worker["run"]
        for flags, order in (([], ["read", "open"]), (["--preload"], ["open", "read"]),
                             (["--bind"], ["read", "open"])):
            events.clear()
            with (self.subTest(flags=flags), patch.dict(sys.modules, mediapipe=mp),
                  patch.object(sys, "argv", ["face_recheck.py", *flags]),
                  patch.object(sys, "stdin", SimpleNamespace(buffer=Pipe(payload))),
                  patch.dict(run.__globals__, inspect_photo=inspect)):
                expected = {"test": "checked"}
                if flags == ["--bind"]:
                    expected["digest"] = hashlib.sha256(header).hexdigest()
                self.assertEqual(run(), [expected, expected])
                self.assertEqual(events, order + ["inspect", "inspect", "close"])

    def test_rejects_unexpected_or_repeated_flags(self):
        for flags in (["--other"], ["--preload", "--preload"], ["image.png", "--preload"]):
            with patch.object(sys, "argv", ["face_recheck.py", *flags]), self.assertRaises(ValueError):
                worker["run"]()

    def test_rejects_bad_batch_framing_before_inference(self):
        # This minimal envelope exercises the binary protocol only.
        header = bytes.fromhex("89504e470d0a1a0a0000000049454e44ae426082")
        chunk = len(header).to_bytes(4, "big") + header
        read = worker["read_batch"]
        self.assertEqual(worker["MAX_BYTES"], 60 * 1024 * 1024)
        full = bytes([5]) + chunk * 5
        with patch.dict(read.__globals__, MAX_BYTES=5 * len(header)):
            self.assertEqual(read(BytesIO(full)), [header] * 5)
        with patch.dict(read.__globals__, MAX_BYTES=5 * len(header) - 1), self.assertRaises(ValueError):
            read(BytesIO(full))
        for invalid in (b"", bytes([0]), bytes([6]), bytes([1]) + bytes(4),
                        bytes([1]) + (worker["MAX_BYTES"] + 1).to_bytes(4, "big"),
                        bytes([2]) + chunk, bytes([1]) + chunk[:-1],
                        bytes([1]) + chunk + bytes([0]), bytes([1]) + bytes.fromhex("0000000100")):
            with self.assertRaises(ValueError):
                read(BytesIO(invalid))


if __name__ == "__main__":
    unittest.main()
