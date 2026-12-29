import sharp from "sharp";
import { readFile } from "node:fs/promises";
import { normalizeBatchPhoto } from "../lib/photo/normalize.ts";
import { normalizedLimit, personalPngLimit } from "../lib/photo/edition.ts";
import { makeBatch } from "../lib/photo/batch.ts";
import { sha } from "./inventory.mjs";
import { localReview } from "./browser.mjs";

// dHash compares the whole frame, never faces. Quarantine possible copies
// across people rather than risk the same scene appearing in the holdout.
export async function likeness(png) {
  const grid = await sharp(png).greyscale().resize(9, 8, { fit: "fill" }).raw().toBuffer();
  let bits = "";
  for (let i = 0; i < grid.length; i++) if (i % 9 !== 8) bits += Number(grid[i] > grid[i + 1]);
  return bits;
}

export async function prepareCases(cases) {
  const browser = await localReview();
  let checked = 0, normalized = 0, unresolved = 0;
  const seen = [];
  try {
    for (const c of cases) {
      const selections = [], files = [];
      let remaining = normalizedLimit;
      c.unresolved = [];
      for (const [index, p] of c.photos.entries()) {
        const data = await readFile(p.path);
        if (sha(data) !== p.digest) throw Error("Source changed");
        const result = await browser.check(data, p.ext, c.points[index]);
        checked++;
        if (result.error) { c.issues.add(result.error); continue; }
        const { file, selection } = result;
        const bytes = Buffer.from(await file.arrayBuffer());
        const png = await normalizeBatchPhoto(bytes, file.type, remaining, { singleLimit: personalPngLimit });
        if (!Buffer.isBuffer(png)) { c.issues.add(png ?? "corrupt image"); continue; }
        normalized++;
        remaining -= png.length;
        const hash = await likeness(png);
        for (const other of seen) {
          if ([...hash].filter((bit, i) => bit !== other.hash[i]).length <= 3) {
            const issue = other.c === c ? "similar frames" : "possible duplicate case";
            c.issues.add(issue);
            other.c.issues.add(issue);
          }
        }
        seen.push({ c, hash });
        if (!selection) {
          c.issues.add("manual selection required");
          c.unresolved.push(index + 1);
          unresolved++;
          continue;
        }
        selections.push(selection);
        files.push(file);
      }
      if (!c.issues.size) {
        const blob = await makeBatch(c.profile, selections, files);
        const bytes = Buffer.from(await blob.arrayBuffer());
        c.batch = { manifest: bytes.toString("utf8", 4, 4 + bytes.readUInt32BE()),
          originals: await Promise.all(files.map(async file => Buffer.from(await file.arrayBuffer()))),
          selections };
      }
    }
    return { checked, normalized, unresolved };
  } finally {
    await browser.close();
  }
}
