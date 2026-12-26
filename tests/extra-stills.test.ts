import assert from "node:assert/strict";
import test from "node:test";
import sharp from "sharp";
import { extraStillDimensions as dimensions, extraStillMimes } from "../lib/vision/extra-stills.ts";

const pixels = () => sharp({ create: { width: 61, height: 72, channels: 4, background: "#ec5527" } });
const size = { width: 61, height: 72 };

function bitmap(height: number) {
  const data = Buffer.alloc(54 + 184 * 72); // 61 RGB pixels plus row padding.
  data.write("BM");
  data.writeUInt32LE(data.length, 2);
  data.writeUInt32LE(54, 10);
  data.writeUInt32LE(40, 14);
  data.writeInt32LE(61, 18);
  data.writeInt32LE(height, 22);
  data.writeUInt16LE(1, 26);
  data.writeUInt16LE(24, 28);
  return data;
}

test("picker-only formats check the declared type, file bounds and full container", async () => {
  for (const [type, data] of [
    ["image/avif", await pixels().withMetadata({ orientation: 6 }).avif().toBuffer()],
    ["image/avif", await pixels().removeAlpha().avif().toBuffer()],
    ["image/gif", await pixels().gif().toBuffer()],
    ["image/bmp", bitmap(-72)], ["image/bmp", bitmap(72)],
  ] as const) {
    const bytes = Buffer.concat([Buffer.alloc(7), data]).subarray(7);
    assert.deepEqual(dimensions(bytes, type), size);
    for (const mime of [...extraStillMimes, "", "image/svg+xml", "image/jpeg"]) {
      if (mime !== type) assert.equal(dimensions(bytes, mime), null);
    }
    for (const end of [0, 1, 8, 14, bytes.length - 1]) assert.equal(dimensions(bytes.subarray(0, end), type), null);
  }
  for (const mime of extraStillMimes) assert.equal(dimensions(Buffer.from("<svg></svg>"), mime), null);
  const oversized = Buffer.alloc(64 * 1024 * 1024 + 1);
  bitmap(72).copy(oversized);
  oversized.writeUInt32LE(oversized.length, 2);
  assert.equal(dimensions(oversized, "image/bmp"), null);
});

test("bitmaps require a complete uncompressed pixel array", () => {
  for (const [at, value] of [[10, 9], [14, 12], [18, 0], [18, 16_385], [22, 73], [30, 5], [34, 23]]) {
    const bmp = bitmap(72);
    bmp.writeUInt32LE(value, at);
    assert.equal(dimensions(bmp, "image/bmp"), null);
  }
});

test("GIF blocks are skipped structurally and require one bounded frame", async () => {
  const gif = await pixels().gif().toBuffer();
  const frame = gif.indexOf(0x2c, 13 + (3 * (2 << (gif[10] & 7))));
  assert.ok(frame > 0);
  const comment = Buffer.from([0x21, 0xfe, 2, 0x2c, 0x3b, 0]);
  assert.deepEqual(dimensions(Buffer.concat([gif.subarray(0, frame), comment, gif.subarray(frame)]), "image/gif"), size);
  const repeated = Buffer.concat([gif.subarray(0, -1), gif.subarray(frame)]);
  assert.equal(dimensions(repeated, "image/gif"), null);
  const raw = Buffer.alloc(24 * 48 * 3);
  raw.fill(255, raw.length / 2);
  const animated = await sharp(raw, { raw: { width: 24, height: 48, pageHeight: 24, channels: 3 } })
    .gif({ delay: [100, 100] }).toBuffer();
  assert.equal((await sharp(animated).metadata()).pages, 2);
  assert.equal(dimensions(animated, "image/gif"), null);
  for (const [at, value] of [[6, 16_385], [8, 0], [frame + 1, 1], [frame + 7, 73]]) {
    const data = Buffer.from(gif);
    data.writeUInt16LE(value, at);
    assert.equal(dimensions(data, "image/gif"), null);
  }
});

function box(type: string, ...parts: Buffer[]) {
  const data = Buffer.concat([Buffer.alloc(8), ...parts]);
  data.writeUInt32BE(data.length);
  data.write(type, 4);
  return data;
}

// Synthetic header only. Native HEVC decoding depends on the browser and OS.
function heic(width: number, height: number, tile = 128) {
  const extent = (width: number, height: number) => {
    const data = Buffer.alloc(12);
    data.writeUInt32BE(width, 4);
    data.writeUInt32BE(height, 8);
    return box("ispe", data);
  };
  const meta = box("meta", Buffer.alloc(4), box("hdlr", Buffer.alloc(8), Buffer.from("pict")),
    box("iloc", Buffer.alloc(12)), box("iinf", Buffer.alloc(6)), box("pitm", Buffer.from([0, 0, 0, 0, 0, 2])),
    box("iprp", box("ipco", extent(tile, 128), box("hvcC", Buffer.alloc(23)), extent(width, height)),
      box("ipma", Buffer.from([0, 0, 0, 0, 0, 0, 0, 2, 0, 1, 2, 1, 2, 0, 2, 1, 0x83]))));
  return Buffer.concat([box("ftyp", Buffer.from("heic"), Buffer.alloc(4), Buffer.from("mif1")), meta, box("mdat", Buffer.alloc(8))]);
}

test("HEIF reads the primary item and bounds even unused properties", () => {
  for (const mime of ["image/heic", "image/heif"]) {
    assert.deepEqual(dimensions(heic(9000, 8000), mime), { width: 9000, height: 8000 });
    assert.deepEqual(dimensions(heic(16_384, 1), mime), { width: 16_384, height: 1 });
    for (const invalid of [heic(9001, 8000), heic(16_385, 1), heic(0, 8), heic(90, 80, 16_385)]) {
      assert.equal(dimensions(invalid, mime), null);
    }
    const badIndex = heic(61, 72);
    badIndex[badIndex.indexOf("ipma") + 19] = 0x84;
    assert.equal(dimensions(badIndex, mime), null);
  }
  assert.equal(dimensions(heic(61, 72), "image/avif"), null);
});

test("AVIF rejects sequence brands, movie tracks and malformed image properties", async () => {
  const avif = await pixels().removeAlpha().avif().toBuffer();
  for (const track of ["moov", "moof"]) {
    assert.equal(dimensions(Buffer.concat([avif, box(track)]), "image/avif"), null);
  }
  for (const [at, value] of [[8, "avis"], [16, "msf1"], [avif.indexOf("ispe"), "free"], [avif.indexOf("av1C"), "hvcC"]] as const) {
    const copy = Buffer.from(avif);
    copy.write(value, at);
    assert.equal(dimensions(copy, "image/avif"), null);
  }
  for (const at of [0, avif.indexOf("ipco") - 4, avif.indexOf("ispe") + 8]) {
    const copy = Buffer.from(avif);
    copy.writeUInt32BE(0xffffffff, at);
    assert.equal(dimensions(copy, "image/avif"), null);
  }
});
