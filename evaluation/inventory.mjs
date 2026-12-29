import { createHash } from "node:crypto";
import { readdir, readFile, stat, realpath } from "node:fs/promises";
import { join, extname } from "node:path";
import { isPoint, isQuizSummary } from "../lib/photo/context.ts";


export const sha = bytes => createHash("sha256").update(bytes).digest("hex");
const preset = { name: "Avery", age: 30, gender: "Other", attraction: "Both", relationship: "Self" };
const suffix = /_(high|low)$/i;
const order = new Intl.Collator("en", { numeric: true });
const sorted = async path => (await readdir(path, { withFileTypes: true })).sort((a, b) => order.compare(a.name, b.name));
const extension = name => extname(name).toLowerCase();
const isStill = name => /^\.(?:jpe?g|jfif|png|webp|bmp|gif|heic|heif|avif)$/i.test(extension(name));

export async function inventory(directory) {
  const root = await realpath(directory);
  const cases = [];
  const duplicates = new Map();
  async function group(dir, name, parent) {
    const expected = suffix.exec(name)?.[1].toLowerCase() ?? parent;
    const issues = new Set();
    if (parent && parent !== expected || /_high_low$|_low_high$/i.test(name)) issues.add("conflicting labels");
    const photos = [];
    let profile = preset, points = [];
    for (const entry of await sorted(dir)) {
      const file = join(dir, entry.name);
      if (!entry.isFile()) { issues.add("unexpected directory or link"); continue; }
      if (entry.name === "review.json") {
        try {
          if ((await stat(file)).size > 8192) throw Error();
          const metadata = JSON.parse(await readFile(file, "utf8"));
          if (!metadata || Object.keys(metadata).some(k => !["profile","points"].includes(k))) throw Error();
          if (metadata.profile !== undefined) profile = metadata.profile;
          if (metadata.points !== undefined) points = metadata.points;
          if (!isQuizSummary(profile) || !Array.isArray(points) || points.some(p => p !== null && !isPoint(p))) throw Error();
        } catch { issues.add("invalid review"); profile = preset; points = []; }
        continue;
      }
      if (!isStill(entry.name)) { if (!/^(Thumbs\.db|\.DS_Store)$/i.test(entry.name)) issues.add("unsupported file"); continue; }
      const size = (await stat(file)).size;
      if (!size || size > 64 * 1024 ** 2) { issues.add("file size"); continue; }
      const digest = sha(await readFile(file));
      if (duplicates.has(digest)) {
        issues.add("duplicate photo");
        duplicates.get(digest).add("duplicate photo");
      }
      duplicates.set(digest, issues);
      photos.push({ path: file, ext: extension(entry.name), digest });
    }
    if (!photos.length || photos.length > 5) issues.add(photos.length ? "oversized" : "empty");
    if (points.length && points.length !== photos.length) issues.add("invalid markers");
    const id = sha(photos.map(p => p.digest).join(""));
    cases.push({ id, expected, profile, points, photos, issues });
  }
  for (const entry of await sorted(root)) {
    if (entry.isSymbolicLink() || entry.isFile() && isStill(entry.name)) throw Error("Expected a folder per case, no links");
    if (!entry.isDirectory()) continue;
    const path = join(root, entry.name);
    if (/^(?:HIGH|LOW)$/i.test(entry.name)) {
      const children = await sorted(path);
      if (!children.length || children.some(child => !child.isDirectory())) throw Error("Ambiguous class directory");
      for (const child of children) await group(join(path, child.name), child.name, entry.name.toLowerCase());
    } else await group(path, entry.name);
  }
  if (!cases.length) throw Error("No case folders");
  return cases.sort((a,b) => a.id.localeCompare(b.id));
}

// Freeze by person. Quarantined duplicates never enter a different partition.
export function plan(cases) {
  const usable = cases.filter(c => !c.issues.size);
  const holdout = new Set();
  const grouped = ["high","low"].map(label => usable.filter(c => c.expected === label));
  if (grouped.every(group => group.length >= 2)) {
    for (const group of grouped) for (const c of group.slice(0, Math.max(1, Math.round(group.length / 5)))) holdout.add(c.id);
  }
  const jobId = sha(JSON.stringify(cases.map(c => [c.id, c.points, c.profile])));
  return { jobId, holdout, usable };
}

export function metrics(rows) {
  const group = expected => {
    const selected = rows.filter(r => r.expected === expected);
    const scores = selected.map(r => r.score).filter(Number.isInteger).sort((a,b) => a-b);
    const high = scores.filter(s => s >= 50).length;
    const low = scores.length - high;
    const n = scores.length;
    return { expected: selected.length, evaluated: n, high, low, matches: expected === "high" ? high : low,
      range: n ? [scores[0], scores.at(-1)] : null,
      median: n ? (scores[Math.floor((n - 1) / 2)] + scores[Math.floor(n / 2)]) / 2 : null };
  };
  const high = group("high"), low = group("low");
  return { high, low, unlabelled: rows.filter(r => !r.expected).length,
    balancedAccuracy: high.evaluated && low.evaluated ? (high.matches/high.evaluated + low.matches/low.evaluated)/2 : null,
    skipped: rows.filter(r => r.status === "skipped").length, refused: rows.filter(r => r.status === "refused").length,
    invalid: rows.filter(r => r.status === "invalid").length };
}

// Summarize verified generation events. A lost response or failed count
// remains in the separate uncertain total for the round.
export function generationMetrics(usage) {
  function summarize(stage) {
    const calls = usage.filter(row => row.stage === stage);
    const failures = calls.filter(row => row.issue);
    const incomplete = failures.filter(row => row.issue === "report-incomplete");
    const capped = incomplete.filter(row => row.incomplete?.reason === "token-limit");
    const refused = failures.filter(row => row.issue === "report-refused").length;
    const bytes = key => capped.reduce((sum, row) => {
      const n = row.incomplete[key];
      return sum + (Number.isSafeInteger(n) && n >= 0 ? n : 0);
    }, 0);
    return {
      verified: calls.length, refused, incomplete: incomplete.length,
      rejected: failures.length - refused - incomplete.length,
      tokenLimit: { count: capped.length, textBytes: bytes("textBytes"), whitespaceBytes: bytes("whitespaceBytes") },
    };
  }
  return { writer: summarize("writer"), editor: summarize("editor") };
}
