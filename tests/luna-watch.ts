import { editable } from "../lib/photo/references.ts";
import type { Draft } from "../lib/photo/reply.ts";
import type { cases } from "./luna-rehearsal.ts";

const watch = /\b(?:(?:wrist|smart)[ -]?)?watch(?:es)?\b/i;
export function checkWatch(plan: Pick<typeof cases[number], "set" | "watch">, value: unknown): boolean {
  const expected = plan.set === "gym" ? plan.watch : undefined;
  const { observations, report } = value as Draft;
  const observed = observations.filter(row => watch.test(row.detail));
  if (observed.some(row => row.photo !== expected)) throw Error("Unexpected watch observation");
  let cited = false;
  for (const line of editable(report).lines.values()) {
    if (!watch.test(line.text)) continue;
    if (!observed.length || !expected || !line.photos.includes(expected)) throw Error("Unsupported watch citation");
    cited = true;
  }
  return cited;
}
