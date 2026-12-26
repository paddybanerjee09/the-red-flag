import assert from "node:assert/strict";
import test from "node:test";
import { crc32 } from "node:zlib";
import sharp from "sharp";
import { normalizePhoto } from "../lib/photo/normalize.ts";
import { fileByteLimit } from "../lib/photo/batch.ts";
import { fitsPhoto, isStillPhoto, pickerLimitMiB, pickerPhoto, reviewCopySize } from "../lib/vision/still.ts";

const formats = ["jpeg", "png", "webp"] as const;
const photo = (width = 80, height = 96) => sharp({ create: { width, height, channels: 3, background: "#f71950" } });
const check = (bytes: Uint8Array, format: string, picker = false) =>
  isStillPhoto(new File([new Uint8Array(bytes)], "photo.png", { type: "image/" + format }), picker);

function pngChunk(png: Buffer, type: string, data: Buffer) {
  const chunk = Buffer.alloc(data.length + 12);
  chunk.writeUInt32BE(data.length);
  chunk.write(type, 4);
  data.copy(chunk, 8);
  chunk.writeUInt32BE(crc32(chunk.subarray(4, -4)), chunk.length - 4);
  return Buffer.concat([png.subarray(0, 33), chunk, png.subarray(33)]);
}

function webpChunk(webp: Buffer, type: string, data: Buffer) {
  const chunk = Buffer.alloc(data.length + 8 + data.length % 2);
  chunk.write(type);
  chunk.writeUInt32LE(data.length, 4);
  data.copy(chunk, 8);
  const result = Buffer.concat([webp, chunk]);
  result.writeUInt32LE(result.length - 8, 4);
  return result;
}

test("accepts still images with metadata, progressive JPEG and lossy or lossless WebP", async () => {
  for (const format of formats) {
    const bytes = await photo().withMetadata({ orientation: 6 }).toFormat(format).toBuffer();
    for (const mime of formats) {
      assert.equal(await check(bytes, mime), mime === format);
      assert.equal(await check(bytes, mime, true), mime === format);
    }
    assert.equal(await check(bytes, "gif"), false);
    assert.equal(await check(bytes.subarray(0, -1), format), false);
    assert.equal(await check(Buffer.from("GIF89a"), format), false);
  }
  assert.equal(await check(await photo().jpeg({ progressive: true }).toBuffer(), "jpeg"), true);
  for (const lossless of [true, false]) {
    assert.equal(await check(await photo().webp({ lossless }).toBuffer(), "webp"), true);
  }
});

test("APNG control chunks are rejected without matching lookalikes inside text", async () => {
  const png = await photo().png().toBuffer();
  const metadata = pngChunk(png, "tEXt", Buffer.from("Comment\0acTL fcTL fdAT"));
  assert.equal(await check(metadata, "png"), true);
  for (const type of ["acTL", "fcTL", "fdAT"]) {
    const data = Buffer.alloc(type === "fcTL" ? 26 : 8);
    data.writeUInt32BE(2);
    const animated = pngChunk(metadata, type, data);
    assert.equal(await check(animated, "png"), false);
    assert.equal(await check(animated, "png", true), false);
  }
  metadata.writeUInt32BE(0xffffffff, 33);
  assert.equal(await check(metadata, "png"), false);
});

test("checks WebP animation flags, frame chunks, RIFF sizes and odd padding", async () => {
  const pixels = Buffer.alloc(32 * 64 * 3);
  pixels.fill(255, pixels.length / 2);
  const animated = await sharp(pixels, { raw: { width: 32, height: 64, channels: 3, pageHeight: 32 } })
    .webp({ delay: [100, 200] }).toBuffer();
  assert.equal((await sharp(animated).metadata()).pages, 2);
  assert.equal(await check(animated, "webp"), false);
  assert.equal(await check(animated, "webp", true), false);

  const extended = await photo().withMetadata().webp().toBuffer();
  assert.equal(extended.toString("ascii", 12, 16), "VP8X");
  extended[20] |= 2;
  assert.equal(await check(extended, "webp"), false);
  extended[20] &= ~2;
  extended[24]++;
  assert.equal(await check(extended, "webp"), false);

  const plain = await photo().webp().toBuffer();
  const padded = webpChunk(plain, "JUNK", Buffer.from("ANIM ANMF"));
  assert.equal(await check(padded, "webp"), true);
  for (const type of ["ANIM", "ANMF"]) {
    assert.equal(await check(webpChunk(padded, type, Buffer.alloc(16)), "webp"), false);
  }
  padded.writeUInt32LE(0xffffffff, plain.length + 4);
  assert.equal(await check(padded, "webp"), false);
});

test("checks encoded dimensions before decoding and preserves the inclusive limits", async () => {
  for (const format of formats) {
    assert.equal(await check(await photo(8192, 5).toFormat(format).toBuffer(), format), true);
    assert.equal(await check(await photo(5, 8193).toFormat(format).toBuffer(), format), false);
  }
  assert.equal(await check(await photo(8193, 5).webp({ lossless: true }).toBuffer(), "webp"), false);
  assert.equal(await check(await photo(8193, 5).withMetadata().webp().toBuffer(), "webp"), false);
  assert.equal(fitsPhoto(4000, 4000), true);
  assert.equal(fitsPhoto(4001, 4000), false);
  assert.equal(fitsPhoto(0, 1), false);
  const png = await photo().png().toBuffer();
  png.writeUInt32BE(4001, 16);
  png.writeUInt32BE(4000, 20);
  png.writeUInt32BE(crc32(png.subarray(12, 29)), 29);
  assert.equal(await check(png, "png"), false);
});

test("only the picker accepts large JPG, PNG and WebP originals for preparation", async () => {
  assert.ok(fitsPhoto(9000, 8000, true));
  assert.ok(!fitsPhoto(9000, 8001, true));
  assert.ok(fitsPhoto(1, 16384, true));
  assert.ok(!fitsPhoto(16385, 1, true));
  for (const format of formats) {
    const bytes = await photo(9216, 8).withMetadata().toFormat(format).toBuffer();
    assert.equal(await check(bytes, format), false);
    assert.equal(await check(bytes, format, true), true);
  }
  assert.equal(await check(await photo(9216, 8).webp({ lossless: true }).toBuffer(), "webp", true), true);
  assert.equal(await check(await photo(16385, 8).png().toBuffer(), "png", true), false);

  // Exercise each header at the area boundary without allocating a 72 MP bitmap.
  const jpg = await photo().jpeg().toBuffer();
  const png = await photo().png().toBuffer();
  const webp = await photo().webp().toBuffer();
  const start = jpg.indexOf(Buffer.from([0xff, 0xc0]));
  assert.ok(start > 0);
  assert.equal(webp.toString("ascii", 12, 16), "VP8 ");
  for (const height of [8000, 8001]) {
    jpg.writeUInt16BE(height, start + 5);
    jpg.writeUInt16BE(9000, start + 7);
    png.writeUInt32BE(9000, 16);
    png.writeUInt32BE(height, 20);
    png.writeUInt32BE(crc32(png.subarray(12, 29)), 29);
    webp.writeUInt16LE(9000, 26);
    webp.writeUInt16LE(height, 28);
    for (const [format, bytes] of Object.entries({ jpeg: jpg, png, webp })) {
      assert.equal(await check(bytes, format), false);
      assert.equal(await check(bytes, format, true), height === 8000);
    }
  }
});

test("only verified picker files can use a missing MIME or a browser-only format", async () => {
  const jpg = new Uint8Array(await photo().jpeg().toBuffer());
  assert.equal((await pickerPhoto(new File([jpg], "camera.JPG")))?.type, "image/jpeg");
  assert.equal(await pickerPhoto(new File([jpg], "camera.gif")), null);
  assert.equal(await pickerPhoto(new File([jpg], "camera.jpg", { type: "image/png" })), null);
  for (const format of ["avif", "gif"] as const) {
    const bytes = await photo().toFormat(format).toBuffer();
    const source = new File([new Uint8Array(bytes)], "frame." + format);
    const file = await pickerPhoto(source);
    assert.ok(file && file.type === "image/" + format);
    assert.equal(await isStillPhoto(file), false, "review requires a PNG copy");
    assert.deepEqual(reviewCopySize(80, 96, file), { width: 80, height: 96 });
  }
});

test("review copies preserve full frames without enlarging small images", () => {
  const jpg = (size: number) => ({ type: "image/jpeg", size });
  assert.equal(reviewCopySize(2000, 2000, jpg(fileByteLimit)), null);
  assert.deepEqual(reviewCopySize(80, 96, jpg(fileByteLimit + 1)), { width: 80, height: 96 });
  assert.deepEqual(reviewCopySize(16384, 1, jpg(1024)), { width: 2048, height: 1 });
  assert.deepEqual(reviewCopySize(3400, 5000, jpg(1024)), { width: 1393, height: 2048 });
  assert.deepEqual(reviewCopySize(7200, 4800, jpg(35 * 1024 * 1024)), { width: 2048, height: 1365 });
  for (const [width, height] of [[2001, 2000], [9000, 8000], [3000, 4000]]) {
    const copy = reviewCopySize(width, height, jpg(1024));
    assert.ok(copy && copy.width <= 2048 && copy.height <= 2048);
    assert.ok(copy.width * copy.height * 4 + 100_000 < fileByteLimit, "allow PNG overhead on RGBA copies");
    assert.ok(Math.abs(copy.width / copy.height - width / height) < 0.001);
  }
});

test("only the picker can take a file beyond the 12 MiB review and decoder cap", async () => {
  assert.equal(fileByteLimit, 12 * 1024 * 1024);
  const png = await photo().png().toBuffer();
  // Split ancillary data to keep each chunk within the native PNG decoder's limit.
  const first = pngChunk(png, "raNd", Buffer.alloc(6 * 1024 * 1024));
  for (const extra of [0, 1]) {
    const bytes = pngChunk(first, "raNd", Buffer.alloc(fileByteLimit + extra - first.length - 12));
    assert.equal(await check(bytes, "png", true), true);
    assert.equal(await check(bytes, "png"), extra === 0);
    assert.equal(Boolean(await normalizePhoto(bytes, "image/png")), extra === 0);
  }
});

test("rejects malformed JPEG markers and never reads over-limit files", async () => {
  const jpeg = await photo().jpeg().toBuffer();
  jpeg.writeUInt16BE(0xffff, 4);
  assert.equal(await check(jpeg, "jpeg"), false);
  assert.equal(pickerLimitMiB, 64);
  let reads = 0;
  const oversized = new File([], "camera.jpg", { type: "image/jpeg" });
  Object.defineProperty(oversized, "size", { value: fileByteLimit + 1, configurable: true });
  oversized.arrayBuffer = async () => { reads++; return new ArrayBuffer(0); };
  assert.equal(await isStillPhoto(oversized), false);
  Object.defineProperty(oversized, "size", { value: pickerLimitMiB * 1024 * 1024 + 1 });
  assert.equal(await isStillPhoto(oversized, true), false);
  assert.equal(reads, 0);
});
