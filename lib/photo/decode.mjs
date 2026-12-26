// One untrusted still per process. Only binary input/output crosses the pipes.
import { buffer } from "node:stream/consumers";
import { crc32 } from "node:zlib";
import sharp from "sharp";

sharp.cache(false);
sharp.concurrency(1);
sharp.block({ operation: ["VipsForeignLoad"] });
sharp.unblock({
  operation: ["VipsForeignLoadJpegBuffer", "VipsForeignLoadPngBuffer", "VipsForeignLoadWebpBuffer"],
});

// A decoder can silently return the first frame of an animated image,
// including APNG. Inspect actual container chunks, never compressed text.
function stillPng(bytes) {
  if (bytes.toString("hex", 0, 8) !== "89504e470d0a1a0a") return false;
  for (let offset = 8; offset + 12 <= bytes.length;) {
    const size = bytes.readUInt32BE(offset);
    const end = offset + size + 12;
    const type = bytes.toString("latin1", offset + 4, offset + 8);
    if (end > bytes.length || ["acTL", "fcTL", "fdAT"].includes(type)) return false;
    if (crc32(bytes.subarray(offset + 4, end - 4)) !== bytes.readUInt32BE(end - 4)) return false;
    if (type === "IEND") return size === 0 && end === bytes.length;
    offset = end;
  }
  return false;
}

function stillWebp(bytes) {
  if (bytes.toString("latin1", 0, 4) !== "RIFF" || bytes.toString("latin1", 8, 12) !== "WEBP"
    || bytes.readUInt32LE(4) + 8 !== bytes.length) return false;
  let offset = 12;
  while (offset + 8 <= bytes.length) {
    const type = bytes.toString("latin1", offset, offset + 4);
    const size = bytes.readUInt32LE(offset + 4);
    if (type === "ANIM" || type === "ANMF" || (type === "VP8X" && (bytes[offset + 8] & 2))) return false;
    offset += 8 + size + (size % 2);
  }
  return offset === bytes.length;
}

async function decode(bytes, mime) {
  const valid = (mime === "image/png" && stillPng(bytes))
    || (mime === "image/webp" && stillWebp(bytes))
    || (mime === "image/jpeg" && bytes.readUInt16BE(0) === 0xffd8 && bytes.readUInt16BE(bytes.length - 2) === 0xffd9);
  if (!valid) return null;

  const image = sharp(bytes, { limitInputPixels: 16_000_000, failOn: "warning" });
  const { format, width, height, pages } = await image.metadata();
  if ("image/" + format !== mime || (pages ?? 1) !== 1 || width > 8192 || height > 8192) return null;

  // Keep the full frame, flatten transparency on white and discard embedded metadata.
  return image.autoOrient().flatten({ background: "#fff" })
    .png({ adaptiveFiltering: true, compressionLevel: 3 }).toBuffer();
}

try {
  const output = await decode(await buffer(process.stdin), process.argv[2]);
  // Report the exact failed limit without piping an oversized image to the parent.
  // A single image that exceeds both limits needs replacement even in an empty batch.
  if (!output) process.exitCode = 1;
  else if (output.length > Number(process.argv[3])) process.exitCode = 2;
  else if (output.length > Number(process.argv[4])) process.exitCode = 3;
  else process.stdout.write(output);
} catch {
  process.exitCode = 1;
}
