import { readFile, lstat } from "node:fs/promises";
import { isPoint } from "../lib/photo/context.ts";
import { inventory, plan } from "./inventory.mjs";
import { prepareCases } from "./prepare.mjs";

export async function prepare(root, points) {
  const cases = await inventory(root);
  if (points) {
    const info = await lstat(points);
    if (!info.isFile() || info.size > 1024 * 1024) throw Error("Invalid marker file");
    const map = JSON.parse(await readFile(points, "utf8"));
    const known = new Set(cases.flatMap(c => c.photos.map(p => p.digest)));
    for (const [key, value] of Object.entries(map)) {
      if (!known.has(key) || (value !== null && !isPoint(value))) throw Error("Unmatched marker");
    }
    for (const c of cases) {
      c.points = c.photos.map((p, index) => {
        if (!Object.hasOwn(map, p.digest)) return c.points[index] ?? null;
        if (c.points[index]) throw Error("Conflicting marker sources");
        if (map[p.digest] === null) c.issues.add("unresolved target");
        return map[p.digest];
      });
    }
  }
  const stats = await prepareCases(cases);
  const { jobId, usable, holdout } = plan(cases);
  const count = group => ({ cases: group.length, high: group.filter(c => c.expected === "high").length,
    low: group.filter(c => c.expected === "low").length, unlabelled: group.filter(c => !c.expected).length });
  const development = usable.filter(c => !holdout.has(c.id));
  const final = usable.filter(c => holdout.has(c.id));
  const issues = Object.fromEntries([...new Set(cases.flatMap(c => [...c.issues]))].map(issue =>
    [issue, cases.filter(c => c.issues.has(issue)).length]));
  const summary = { jobId, inventory: count(cases), ...stats, usable: count(usable),
    development: count(development), holdout: count(final), exploratory: !final.length,
    skipped: cases.length - usable.length, issues };
  return { cases, summary, development, final };
}
