import assert from "node:assert/strict";
import test from "node:test";
import sharp from "sharp";
import { isStillPhoto, pickerPhoto } from "../lib/vision/still.ts";

const jpeg = () => sharp({ create: { width: 48, height: 32, channels: 3, background: "#1265ab" } })
  .withMetadata({ orientation: 6 }).jpeg().toBuffer();
const file = (bytes: Buffer, type = "image/jpeg") => new File([new Uint8Array(bytes)], "still.jpg", { type });

function words(...values: number[]) {
  const bytes = Buffer.alloc(4 * values.length);
  values.forEach((value, i) => bytes.writeUInt32LE(value, i * 4));
  return bytes;
}

// Construct the synthetic records and index independently of the picker.
function capture(image: Buffer, { key = "Captured_App_Info", gap = 0, payload = "sample" } = {}) {
  const record = (tag: number, name: string, data: string) =>
    Buffer.concat([words(tag, name.length), Buffer.from(name, "ascii"), Buffer.from(data)]);
  const first = record(0x0c51_0000, "Samsung_Capture_Info", "test");
  const second = record(0x0da1_0000, key, payload);
  const data = Buffer.concat([first, Buffer.alloc(gap), second]);
  const header = image.length + data.length;
  const bytes = Buffer.concat([
    image, data, Buffer.from("SEFH"), words(107, 2),
    words(0x0c51_0000, data.length, first.length),
    words(0x0da1_0000, second.length, second.length),
    words(36), Buffer.from("SEFT"),
  ]);
  return { bytes, header };
}

async function reject(bytes: Buffer, reason: string, type = "image/jpeg") {
  const source = file(bytes, type);
  assert.equal(await pickerPhoto(source), null, reason);
  assert.equal(await isStillPhoto(source), false, reason);
}

test("only the picker strips a complete Samsung capture trailer and preserves the exact JPEG", async () => {
  const image = await jpeg();
  const { bytes } = capture(image);
  for (const type of ["image/jpeg", ""]) {
    const source = file(bytes, type);
    assert.equal(await isStillPhoto(source), false);
    const clean = await pickerPhoto(source);
    assert.ok(clean instanceof File);
    assert.equal(clean.type, "image/jpeg");
    assert.deepEqual(Buffer.from(await clean.arrayBuffer()), image);
    assert.equal(await isStillPhoto(clean), true);
    assert.deepEqual(Buffer.from(await source.arrayBuffer()), bytes);
  }
  await reject(bytes, "declared PNG", "image/png");
});

test("Samsung capture records must cover the trailer exactly and match their index", async () => {
  const image = await jpeg();
  const { bytes, header } = capture(image);
  const first = header + 12;
  const second = first + 12;
  for (const [reason, at, value] of [
    ["missing header", header, 0],
    ["unknown version", header + 4, 108],
    ["impossible count", header + 8, 0xffff_ffff],
    ["duplicate tag", first, 0x0da1_0000],
    ["unmatched record tag", image.length, 0x0da1_0000],
    ["offset into JPEG", first + 4, header - image.length + 1],
    ["offset before file", first + 4, 0xffff_ffff],
    ["offset into index", second + 4, 0],
    ["overlap", second + 4, bytes.readUInt32LE(second + 4) + 1],
    ["out-of-bounds length", second + 8, 0xffff_ffff],
    ["out-of-bounds key", image.length + 4, 0xffff_ffff],
    ["wrong table length", bytes.length - 8, 24],
    ["broken footer", bytes.length - 4, 0],
  ] as const) {
    const malformed = Buffer.from(bytes);
    malformed.writeUInt32LE(value, at);
    await reject(malformed, reason);
  }
  await reject(bytes.subarray(0, -4), "missing footer");
  await reject(capture(image, { gap: 1 }).bytes, "unindexed byte between valid records");
  await reject(capture(image, { payload: "" }).bytes, "empty record payload");
  await reject(capture(image, { key: "Captured_App_Inf0" }).bytes, "unrecognized key of the same length");
  await reject(capture(image, { key: "MotionPhoto_Data" }).bytes, "motion photo");
});

test("a recognized trailer cannot rescue a malformed JPEG or animated container", async () => {
  const image = await jpeg();
  await reject(capture(image.subarray(0, -2)).bytes, "missing JPEG end marker");
  const wrongEnd = Buffer.from(image);
  wrongEnd.writeUInt16BE(0xffd8, image.length - 2);
  await reject(capture(wrongEnd).bytes, "wrong JPEG end marker");
  await reject(capture(Buffer.from([0xff, 0xd8, 0xff, 0xd9])).bytes, "no frame or scan");
  await reject(Buffer.concat([image, Buffer.from("SEFT")]), "footer alone");
  const pixels = Buffer.alloc(16 * 32 * 3);
  pixels.fill(255, pixels.length / 2);
  const animation = await sharp(pixels, { raw: { width: 16, height: 32, channels: 3, pageHeight: 16 } })
    .webp({ delay: [100, 200] }).toBuffer();
  assert.equal((await sharp(animation).metadata()).pages, 2);
  await reject(animation, "animated WebP", "image/webp");
  await reject(capture(animation).bytes, "animated WebP with JPEG extension");
});
