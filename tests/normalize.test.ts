import assert from "node:assert/strict";
import { test } from "node:test";
import { crc32 } from "node:zlib";
import sharp from "sharp";
import { normalizeBatchPhoto, normalizePhoto, MAX_ENCODED_BYTES } from "../lib/photo/normalize.ts";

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

test("adaptive filtering preserves every oriented JPEG pixel and respects exact PNG limits", async () => {
  // A repeatable gradient exercises PNG row predictors without a personal photo fixture.
  const width = 640;
  const height = 480;
  const pixels = Buffer.alloc(width * height * 3);
  for (let i = 0; i < width * height; i++) {
    pixels[i * 3] = (i % width) / 3;
    pixels[i * 3 + 1] = Math.floor(i / width) / 2;
    pixels[i * 3 + 2] = (pixels[i * 3] + pixels[i * 3 + 1]) / 2;
  }
  const jpeg = await sharp(pixels, { raw: { width, height, channels: 3 } })
    .withMetadata({ orientation: 6 }).jpeg().toBuffer();
  const upright = sharp(jpeg).autoOrient().flatten({ background: "#fff" });
  const plain = await upright.clone().png().toBuffer();
  const png = await normalizePhoto(jpeg, "image/jpeg");
  assert.ok(png && png.length < plain.length);
  assert.ok((await sharp(png).raw().toBuffer()).equals(await upright.raw().toBuffer()));
  const size = png.length;
  const convert = (batch: number, single: number) =>
    normalizeBatchPhoto(jpeg, "image/jpeg", batch, { singleLimit: single });
  assert.ok(Buffer.isBuffer(await convert(size, size)));
  assert.equal(await convert(size, size - 1), "png-too-large");
  assert.equal(await convert(size - 1, size), "batch-too-large");
  assert.equal(await convert(size - 1, size - 1), "png-too-large");
  assert.equal(await normalizePhoto(jpeg, "image/jpeg", size - 1), null);
  assert.equal(await normalizeBatchPhoto(jpeg, "image/png", 1), null);
  assert.equal(await normalizeBatchPhoto(jpeg, "image/jpeg", 1, { signal: AbortSignal.abort() }), null);
  assert.equal(await normalizeBatchPhoto(jpeg, "image/jpeg", size, { timeoutMs: 1 }), "conversion-timeout");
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
