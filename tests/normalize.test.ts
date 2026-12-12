import assert from "node:assert/strict";
import { test } from "node:test";
import { crc32 } from "node:zlib";
import sharp from "sharp";
import { normalizePhoto, MAX_ENCODED_BYTES } from "../lib/photo/normalize.ts";

function synthetic(width = 160, height = 90) {
  return sharp({ create: { width, height, channels: 3, background: "#e60019" } });
}

test("normalizes still photos to full-size oriented PNGs without EXIF or profiles", async () => {
  for (const format of ["jpeg", "png", "webp"] as const) {
    const input = await synthetic().withMetadata({ orientation: 6 }).toFormat(format).toBuffer();
    assert.ok((await sharp(input).metadata()).exif);
    const output = await normalizePhoto(input, "image/" + format);
    assert.ok(output, format);
    const meta = await sharp(output).metadata();
    assert.equal(meta.format, "png");
    assert.equal(meta.width, 90);
    assert.equal(meta.height, 160);
    for (const key of ["exif", "icc", "xmp", "iptc", "orientation"] as const) assert.equal(meta[key], undefined);
  }
});

test("rejects corrupt, mismatched, oversized and unsupported images", async () => {
  const png = await synthetic().png().toBuffer();
  const badCrc = Buffer.from(png);
  badCrc[badCrc.length - 1] ^= 1;
  for (const bytes of [
    Buffer.alloc(0),
    Buffer.alloc(MAX_ENCODED_BYTES + 1),
    Buffer.from("ordinary text"),
    png.subarray(0, png.length - 10),
    badCrc,
    await synthetic().jpeg().toBuffer(),
    await synthetic(8193, 40).png().toBuffer(),
    await synthetic(4001, 4000).png().toBuffer(),
  ]) {
    assert.equal(await normalizePhoto(bytes, "image/png"), null);
  }
  assert.equal(await normalizePhoto(png, "image/gif"), null);
});

test("rejects APNG control chunks and animated WebP", async () => {
  const png = await synthetic().png().toBuffer();
  const animation = Buffer.alloc(20);
  animation.writeUInt32BE(8, 0);
  animation.write("acTL", 4);
  animation.writeUInt32BE(2, 8);
  animation.writeUInt32BE(crc32(animation.subarray(4, 16)), 16);
  const apng = Buffer.concat([png.subarray(0, 33), animation, png.subarray(33)]);
  const raw = Buffer.alloc(32 * 64 * 3);
  raw.fill(255, raw.length / 2);
  const webp = await sharp(raw, { raw: { width: 32, height: 64, channels: 3, pageHeight: 32 } })
    .webp({ delay: [100, 200] }).toBuffer();
  assert.equal((await sharp(webp).metadata()).pages, 2);
  assert.equal(await normalizePhoto(apng, "image/png"), null);
  assert.equal(await normalizePhoto(webp, "image/webp"), null);
});
