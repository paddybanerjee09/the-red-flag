// Picker-only limits. Only an upright, decoded PNG copy reaches review for these formats.
export const pickerLimitMiB = 64;
export const pickerLimitMP = 72;
export const pickerEdge = 16_384;
export const extraStillMimes: readonly string[] = ["image/avif", "image/heic", "image/heif", "image/gif", "image/bmp"];

type Dimensions = { width: number; height: number };

function bounded(width: number, height: number): Dimensions | null {
  return width > 0 && height > 0 && width <= pickerEdge && height <= pickerEdge &&
    width * height <= pickerLimitMP * 1_000_000 ? { width, height } : null;
}

function tag(view: DataView, at: number) {
  return String.fromCharCode(view.getUint8(at), view.getUint8(at + 1), view.getUint8(at + 2), view.getUint8(at + 3));
}

// Windows true-colour bitmaps with a complete, uncompressed pixel array.
function bitmap(view: DataView) {
  if (view.getUint16(0) !== 0x424d || view.getUint32(2, true) !== view.byteLength) return null;
  const offset = view.getUint32(10, true);
  const header = view.getUint32(14, true);
  const width = view.getInt32(18, true);
  const height = Math.abs(view.getInt32(22, true));
  const bits = view.getUint16(28, true);
  const compression = view.getUint32(30, true);
  if (![40, 52, 56, 108, 124].includes(header) || offset < 14 + header || view.getUint16(26, true) !== 1 ||
      (bits !== 24 && bits !== 32) || (compression !== 0 && !(compression === 3 && bits === 32 && header >= 52))) return null;
  const size = Math.ceil(width * bits / 32) * 4 * height;
  const declared = view.getUint32(34, true);
  if (offset + size > view.byteLength || (declared && declared !== size)) return null;
  return bounded(width, height);
}

function gif(view: DataView) {
  if (tag(view, 0) !== "GIF8" || ![0x3761, 0x3961].includes(view.getUint16(4))) return null;
  const screen = bounded(view.getUint16(6, true), view.getUint16(8, true));
  if (!screen) return null;
  const palette = (flags: number) => flags & 128 ? 3 * (2 << (flags & 7)) : 0;
  const globalTable = palette(view.getUint8(10));
  let at = 13 + globalTable;
  let frame = false;
  while (at < view.byteLength) {
    const block = view.getUint8(at++);
    if (block === 0x3b) return frame && at === view.byteLength ? screen : null;
    if (block === 0x2c) {
      if (frame) return null;
      const width = view.getUint16(at + 4, true);
      const height = view.getUint16(at + 6, true);
      if (!width || !height || view.getUint16(at, true) + width > screen.width ||
          view.getUint16(at + 2, true) + height > screen.height) return null;
      const localTable = palette(view.getUint8(at + 8));
      if (!globalTable && !localTable) return null;
      at += 9 + localTable;
      const codeSize = view.getUint8(at++);
      if (codeSize < 2 || codeSize > 8 || !view.getUint8(at)) return null;
      frame = true;
    } else if (block === 0x21) {
      // Comments and transparency are safe. Exclude looping and plain-text extensions.
      const label = view.getUint8(at++);
      if (label === 0xf9) {
        if (view.getUint8(at) !== 4 || view.getUint8(at + 5) !== 0) return null;
      } else if (label !== 0xfe) return null;
    } else return null;
    // Skip whole data sub-blocks. Compressed pixels may contain any control byte.
    for (let size = view.getUint8(at++); size; size = view.getUint8(at++)) at += size;
  }
  return null;
}

type Box = { type: string; data: DataView };

// Read only direct children of each ISO container. A subview bounds every field
// read to the declared payload. Unsupported box sizes fail before native decode.
function boxes(view: DataView, at = 0) {
  const result: Box[] = [];
  while (at < view.byteLength) {
    const size = view.getUint32(at);
    if (size < 8 || at + size > view.byteLength || result.length >= 4096) throw new Error("Invalid image box");
    result.push({ type: tag(view, at + 4), data: new DataView(view.buffer, view.byteOffset + at + 8, size - 8) });
    at += size;
  }
  return result;
}

function one(items: Box[], type: string) {
  const found = items.filter(item => item.type === type);
  if (found.length !== 1) throw new Error("Missing or duplicate image box");
  return found[0].data;
}

// A thumbnail or grid tile can precede the primary picture. Resolve the
// primary item through its property indices and bound every declared extent.
function primarySize(meta: Box[], avif: boolean) {
  const item = one(meta, "pitm");
  const version = item.getUint32(0);
  if (version !== 0 && version !== 0x01000000) return null;
  const primary = version ? item.getUint32(4) : item.getUint16(4);
  const properties = boxes(one(meta, "iprp"));
  const definitions = boxes(one(properties, "ipco"));
  if (!definitions.some(box => avif ? box.type === "av1C" && box.data.byteLength >= 4
    : box.type === "hvcC" && box.data.byteLength >= 23)) return null;
  const sizes = new Map<number, Dimensions>();
  for (const [index, { type, data }] of definitions.entries()) {
    if (type !== "ispe") continue;
    if (data.byteLength !== 12 || data.getUint32(0) !== 0) return null;
    const size = bounded(data.getUint32(4), data.getUint32(8));
    if (!size) return null;
    sizes.set(index + 1, size);
  }
  const associations = one(properties, "ipma");
  const flags = associations.getUint32(0);
  const count = associations.getUint32(4);
  if ((flags & ~0x01000001) !== 0 || count > 4096) return null;
  let at = 8;
  let result: Dimensions | null = null;
  for (let i = 0; i < count; i++) {
    const id = flags >>> 24 ? associations.getUint32(at) : associations.getUint16(at);
    at += flags >>> 24 ? 4 : 2;
    const length = associations.getUint8(at++);
    for (let j = 0; j < length; j++) {
      const index = flags & 1 ? associations.getUint16(at) & 0x7fff : associations.getUint8(at) & 0x7f;
      at += flags & 1 ? 2 : 1;
      if (index > definitions.length) return null;
      const size = sizes.get(index);
      if (id === primary && size) {
        if (result) return null;
        result = size;
      }
    }
  }
  return at === associations.byteLength ? result : null;
}

function heif(view: DataView, avif: boolean) {
  const file = boxes(view);
  if (file[0]?.type !== "ftyp" || !file.some(box => box.type === "mdat" && box.data.byteLength) ||
      file.some(box => !["ftyp", "meta", "mdat", "free", "skip", "wide", "uuid"].includes(box.type))) return null;
  const format = one(file, "ftyp");
  if (format.byteLength < 12 || format.byteLength > 1024 || format.byteLength % 4) return null;
  const brands = [tag(format, 0)];
  for (let at = 8; at < format.byteLength; at += 4) brands.push(tag(format, at));
  // Reject sequence brands in either position as well as movie tracks above.
  if (brands.some(brand => ["avis", "msf1", "hevc", "hevx", "hevm", "hevs"].includes(brand))) return null;
  const hevc = brands.includes("heic") || brands.includes("heix");
  if (!["avif", "heic", "heix", "mif1", "miaf"].includes(brands[0]) ||
      avif !== brands.includes("avif") || avif === hevc) return null;
  const data = one(file, "meta");
  if (data.getUint32(0) !== 0) return null;
  const meta = boxes(data, 4);
  if (tag(one(meta, "hdlr"), 8) !== "pict" || !one(meta, "iloc").byteLength || !one(meta, "iinf").byteLength) return null;
  return primarySize(meta, avif);
}

// A successful header check still requires native pixel decoding and a second
// dimension check after orientation. No original in these formats is uploaded.
export function extraStillDimensions(bytes: Uint8Array, mime: string): Dimensions | null {
  if (!bytes.length || bytes.byteLength > pickerLimitMiB * 1024 * 1024 || !extraStillMimes.includes(mime)) return null;
  try {
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    if (mime === "image/gif") return gif(view);
    if (mime === "image/bmp") return bitmap(view);
    return heif(view, mime === "image/avif");
  } catch {
    return null;
  }
}
