import type { StoryPicks } from "../app/story.ts";
import type { CueRef } from "../lib/photo/references.ts";
import type { cases } from "./luna-rehearsal.ts";

type Observation = {
  photo: number;
  imageQuality: string;
  features: { id: string; confidence: number }[];
  customObjects: { label: string; confidence: number }[];
};

const watch = /\b(?:(?:wrist|smart)[ -]?)?watch(?:es)?\b/i;

// Synthetic cases only, after strict reply validation. Compare evidence directly
// with the drawing plan, without dictating which details the writer must use.
export function checkWatch(plan: Pick<typeof cases[number], "set" | "watch">, value: unknown): boolean {
  const expected = plan.set === "gym" ? plan.watch : undefined;
  const { observations, report } = value as { observations: Observation[]; report: StoryPicks };
  let observed = false;
  for (const row of observations) {
    if (row.imageQuality !== "adequate") continue;
    const seen = row.features.some(item => item.id === "watch_visible" && item.confidence >= 0.8)
      || row.customObjects.some(item => watch.test(item.label) && item.confidence >= 0.8);
    if (!seen) continue;
    if (row.photo !== expected) throw new Error("Unexpected watch observation");
    observed = true;
  }

  let cited = false;
  function inspect(refs: CueRef[]) {
    for (const ref of refs) {
      if (!watch.test(ref.detail)) continue;
      if (!observed || ref.photo !== expected) throw new Error("Unsupported watch citation");
      cited = true;
    }
  }
  inspect(report.references);
  inspect(report.type.titleCueRefs);
  inspect(report.type.lineCueRefs);
  for (const partner of [report.partners.male, report.partners.female]) {
    if (!partner) continue;
    inspect(partner.references);
    inspect(partner.role.titleCueRefs);
    inspect(partner.role.lineCueRefs);
  }
  return cited;
}
