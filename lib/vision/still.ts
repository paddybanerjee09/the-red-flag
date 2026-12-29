import { fileByteLimit } from "../photo/edition.ts";
import { extraStillDimensions, extraStillMimes, pickerEdge, pickerLimitMiB, pickerLimitMP } from "./extra-stills.ts";

export { pickerEdge, pickerLimitMiB, pickerLimitMP };

// Only the picker accepts these additional formats. Include extensions for
// operating systems that omit the MIME type, especially for HEIC.
const reviewMimes = ["image/jpeg", "image/png", "image/webp"];
const pickerMimes = [...reviewMimes, ...extraStillMimes];
export const stillAccept = [...pickerMimes, ...pickerMimes.map(type => "." + type.slice(6)), ".jpg", ".jfif"].join(",");

// Samsung captures can have an indexed metadata block after the JPEG EOI.
// Only the picker may discard it. Walk the table backwards from its footer
// and require a gap-free partition of known metadata records. Never accept a
// video, an unknown attachment, or a bare EOI found somewhere in the file.
function captureTrailer(view: DataView) {
  const end = view.byteLength;
  if (end < 34 || tag(view, end - 4) !== "SEFT") return 0;
  const u32 = (at: number) => view.getUint32(at, true);
  const size = u32(end - 8);
  const header = end - 8 - size;
  if (header < 2 || size < 24 || tag(view, header) !== "SEFH" || u32(header + 4) !== 107) return 0;
  const count = u32(header + 8);
  if (count < 1 || count > 2 || size !== 12 + count * 12) return 0;
  const keys = new Map([[0x0c51_0000, "Samsung_Capture_Info"], [0x0da1_0000, "Captured_App_Info"]]);
  let next = header;
  for (let i = count - 1; i >= 0; i--) {
    const entry = header + 12 + i * 12;
    const kind = u32(entry);
    const name = keys.get(kind);
    const start = header - u32(entry + 4);
    const length = u32(entry + 8);
    if (!name || start < 2 || start + length !== next || length <= 8 + name.length ||
      u32(start) !== kind || u32(start + 4) !== name.length) return 0;
    for (let j = 0; j < name.length; j++) {
      if (view.getUint8(start + 8 + j) !== name.charCodeAt(j)) return 0;
    }
    keys.delete(kind);
    next = start;
  }
  return view.getUint16(next - 2) === 0xffd9 ? end - next : 0;
}

async function captureJpeg(file: File) {
  if (!file.size || file.size > pickerLimitMiB * 1024 * 1024) return null;
  const tail = new Uint8Array(await file.slice(-65_536).arrayBuffer());
  try {
    const length = captureTrailer(new DataView(tail.buffer));
    return length ? new File([file.slice(0, file.size - length)], "photo.jpg", { type: "image/jpeg" }) : file;
  } finally {
    tail.fill(0);
  }
}

export async function pickerPhoto(source: File) {
  let file = source;
  if (!source.type) {
    const extension = /\.([a-z]+)$/i.exec(source.name)?.[1].toLowerCase();
    const type = extension === "jpg" || extension === "jfif" ? "image/jpeg" : "image/" + extension;
    if (!pickerMimes.includes(type)) return null;
    file = new File([source], source.name, { type, lastModified: source.lastModified });
  }
  if (file.type === "image/jpeg") {
    const jpeg = await captureJpeg(file).catch(() => null);
    if (!jpeg) return null;
    file = jpeg;
  }
  // The MIME type selects a parser. All containers still need to match it.
  return await isStillPhoto(file, true) ? file : null;
}

export function fitsPhoto(width: number, height: number, picker = false) {
  const edge = picker ? pickerEdge : 8192;
  return width > 0 && height > 0 && width <= edge && height <= edge &&
    width * height <= (picker ? pickerLimitMP * 1_000_000 : 16_000_000);
}

export function reviewCopySize(width: number, height: number, file: Pick<File, "type" | "size">) {
  // Four million RGB pixels leave room for PNG overhead even with five
  // full frames in 60 MiB. A canvas copy also needs room for alpha in 12 MiB.
  if (reviewMimes.includes(file.type) && file.size <= fileByteLimit &&
    fitsPhoto(width, height) && width * height <= 4_000_000) return null;
  const scale = Math.min(1, 2048 / Math.max(width, height), Math.sqrt(3_000_000 / (width * height)));
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}

function tag(view: DataView, at: number) {
  return String.fromCharCode(view.getUint8(at), view.getUint8(at + 1), view.getUint8(at + 2), view.getUint8(at + 3));
}

function png(view: DataView, picker: boolean) {
  if (view.byteLength < 33 || view.getUint32(0) !== 0x89504e47 || view.getUint32(4) !== 0x0d0a1a0a) return false;
  let pixels = false;
  for (let at = 8; at + 12 <= view.byteLength;) {
    const size = view.getUint32(at);
    const end = at + size + 12; // length, tag, payload and CRC
    const type = tag(view, at + 4);
    if (end > view.byteLength || type === "acTL" || type === "fcTL" || type === "fdAT") return false;
    if (at === 8) {
      if (type !== "IHDR" || size !== 13 || !fitsPhoto(view.getUint32(16), view.getUint32(20), picker)) return false;
    } else if (type === "IHDR") return false;
    if (type === "IDAT" && size) pixels = true;
    if (type === "IEND") return pixels && size === 0 && end === view.byteLength;
    at = end;
  }
  return false;
}

function webp(view: DataView, picker: boolean) {
  if (view.byteLength < 12 || tag(view, 0) !== "RIFF" || tag(view, 8) !== "WEBP"
    || view.getUint32(4, true) + 8 !== view.byteLength) return false;
  const uint24 = (at: number) => view.getUint16(at, true) + view.getUint8(at + 2) * 65536;
  let canvasWidth = 0, canvasHeight = 0;
  let pixels = false;
  let at = 12;
  while (at + 8 <= view.byteLength) {
    const type = tag(view, at);
    const size = view.getUint32(at + 4, true);
    const data = at + 8;
    at = data + size + size % 2; // RIFF chunks are padded to even length.
    if (at > view.byteLength || type === "ANIM" || type === "ANMF") return false;
    if (type === "VP8X") {
      if (data !== 20 || size !== 10 || (view.getUint8(data) & 2)) return false;
      canvasWidth = uint24(data + 4) + 1;
      canvasHeight = uint24(data + 7) + 1;
      if (!fitsPhoto(canvasWidth, canvasHeight, picker)) return false;
    }
    if (type !== "VP8 " && type !== "VP8L") continue;
    if (pixels) return false;
    let width, height;
    if (type === "VP8 ") {
      if (size < 10 || (view.getUint8(data) & 1) || uint24(data + 3) !== 0x2a019d) return false;
      width = view.getUint16(data + 6, true) & 0x3fff;
      height = view.getUint16(data + 8, true) & 0x3fff;
    } else {
      if (size < 5 || view.getUint8(data) !== 0x2f) return false;
      const packed = view.getUint32(data + 1, true);
      if (packed >>> 29) return false;
      width = (packed & 0x3fff) + 1;
      height = ((packed >>> 14) & 0x3fff) + 1;
    }
    if (!fitsPhoto(width, height, picker) || (canvasWidth && (canvasWidth !== width || canvasHeight !== height))) return false;
    pixels = true;
  }
  return pixels && at === view.byteLength;
}

function jpeg(view: DataView, picker: boolean) {
  const end = view.byteLength - 2;
  if (end < 2 || view.getUint16(0) !== 0xffd8 || view.getUint16(end) !== 0xffd9) return false;
  let frame = false;
  for (let at = 2; at < end;) {
    if (view.getUint8(at++) !== 0xff) return false;
    while (at < end && view.getUint8(at) === 0xff) at++;
    if (at + 3 > end) return false;
    const marker = view.getUint8(at++);
    if (marker < 0xc0 || (marker >= 0xd0 && marker <= 0xd9)) return false;
    const size = view.getUint16(at);
    if (size < 2 || at + size > end) return false;
    if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
      // SOF dimensions precede the first scan, even in progressive JPEGs.
      if (frame || size < 11 || size !== 8 + 3 * view.getUint8(at + 7)
        || !fitsPhoto(view.getUint16(at + 5), view.getUint16(at + 3), picker)) return false;
      frame = true;
    }
    if (marker === 0xda) return frame && size >= 8 && size === 6 + 2 * view.getUint8(at + 2) && at + size < end;
    at += size;
  }
  return false;
}

// Bound the read before allocating a browser decoder. Walk real container
// boundaries only. The picker still requires successful native pixel decoding.
export async function isStillPhoto(file: File, picker = false): Promise<boolean> {
  const limit = picker ? pickerLimitMiB * 1024 * 1024 : fileByteLimit;
  if (!file.size || file.size > limit || !(picker ? pickerMimes : reviewMimes).includes(file.type)) {
    return false;
  }
  try {
    const bytes = new Uint8Array(await file.arrayBuffer());
    try {
      if (bytes.length !== file.size) return false;
      const view = new DataView(bytes.buffer);
      if (file.type === "image/png") return png(view, picker);
      if (file.type === "image/webp") return webp(view, picker);
      if (file.type === "image/jpeg") return jpeg(view, picker);
      const size = extraStillDimensions(bytes, file.type);
      return !!size && fitsPhoto(size.width, size.height, picker);
    } finally {
      bytes.fill(0);
    }
  } catch {
    return false;
  }
}
