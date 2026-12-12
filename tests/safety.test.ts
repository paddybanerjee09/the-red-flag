import assert from "node:assert/strict";
import { test } from "node:test";
import { crc32 } from "node:zlib";
import sharp from "sharp";
import { authorizePhoto, MAX_ENCODED_BYTES, safetyVerdict } from "../lib/photo/safety.ts";

const allowed = {
  nudity: "allow", sexual: "allow", graphicHarm: "allow",
  childSafety: "allow", age: "allow", consent: "allow",
};

function synthetic(width = 160, height = 90) {
  return sharp({ create: { width, height, channels: 3, background: "#e60019" } });
}

test("moderation sees the same full, oriented still as analysis with no EXIF or profile", async () => {
  for (const format of ["jpeg", "png", "webp"] as const) {
    const input = await synthetic().withMetadata({ orientation: 6 }).toFormat(format).toBuffer();
    assert.ok((await sharp(input).metadata()).exif);
    let inspected: Buffer | undefined;
    const output = await authorizePhoto(input, "image/" + format, async image => {
      inspected = Buffer.from(image);
      return allowed;
    });
    assert.ok(output, format);
    assert.deepEqual(output, inspected);
    const meta = await sharp(output).metadata();
    assert.equal(meta.format, "png");
    assert.equal(meta.width, 90);
    assert.equal(meta.height, 160);
    for (const key of ["exif", "icc", "xmp", "iptc", "orientation"] as const) assert.equal(meta[key], undefined);
  }
});

test("rejects invalid content before calling the safety service", async () => {
  let calls = 0;
  const check = async () => { calls++; return allowed; };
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
    assert.equal(await authorizePhoto(bytes, "image/png", check), null);
  }
  assert.equal(await authorizePhoto(png, "image/gif", check), null);
  assert.equal(calls, 0);
});

test("rejects APNG control chunks and animated WebP before checking any single frame", async () => {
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
  let calls = 0;
  const check = async () => { calls++; return allowed; };
  assert.equal(await authorizePhoto(apng, "image/png", check), null);
  assert.equal(await authorizePhoto(webp, "image/webp", check), null);
  assert.equal(calls, 0);
});

test("requires explicit allow for every category and rejects malformed verdicts", () => {
  assert.equal(safetyVerdict(allowed), "allow");
  for (const category of Object.keys(allowed)) {
    assert.equal(safetyVerdict({ ...allowed, [category]: "block" }), "block");
    assert.equal(safetyVerdict({ ...allowed, [category]: "uncertain" }), "uncertain");
    assert.equal(safetyVerdict({ ...allowed, [category]: true }), "uncertain");
  }
  for (const value of [null, "allow", { nudity: "allow" }, { ...allowed, extra: "allow" }]) {
    assert.equal(safetyVerdict(value), "uncertain");
  }
});

test("rejects classifier failures and any change to the checked bytes", async () => {
  const input = await synthetic().png().toBuffer();
  assert.equal(await authorizePhoto(input, "image/png", async () => {
    throw new Error("local classifier unavailable");
  }), null);
  assert.equal(await authorizePhoto(input, "image/png", async image => {
    image[0] ^= 1;
    return allowed;
  }), null);
});

test("classifier timeout rejects even a late allow, aborts work and clears its copy", async () => {
  const input = await synthetic().jpeg().toBuffer();
  let captured: Buffer | undefined;
  let aborted = false;
  const result = await authorizePhoto(input, "image/jpeg", (image, signal) => new Promise(resolve => {
    captured = image;
    signal.addEventListener("abort", () => { aborted = true; resolve(allowed); });
  }), 10);
  assert.equal(result, null);
  assert.equal(aborted, true);
  assert.ok(captured);
  assert.ok(captured.every(byte => byte === 0));
});
