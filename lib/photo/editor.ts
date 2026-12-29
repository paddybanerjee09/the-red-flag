import type { FrameSummary, QuizSummary } from "./context.ts";
import { editable, invalid, keyOf } from "./references.ts";
import { arrayOf, matches, obj, str, validateFinal, type Draft } from "./reply.ts";
import { setupFields } from "./wire.ts";

function targets(draft: Draft) {
  const { lines, titles } = editable(draft.report);
  if (draft.report.branch === "high") {
    const { male, female } = draft.report.partners;
    for (const name of setupFields) {
      const original = (male ?? female)![name];
      lines.delete("male_" + name);
      lines.delete("female_" + name);
      lines.set(name, original);
    }
  }
  return { lines, titles };
}

export function editorSchema(draft: Draft) {
  const { lines, titles } = targets(draft);
  const change = (fields: string[], length: number) =>
    obj({ field: { type: "string", enum: fields }, text: str(length) });
  return obj({ edits: arrayOf({ anyOf: [
    change([...lines.keys()], 160), change([...titles.keys()], 40),
  ] }, 0, lines.size + titles.size) });
}

export function reviewedReply(draft: Draft, review: unknown, quiz: QuizSummary, frames: FrameSummary[]) {
  if (!matches(review, editorSchema(draft))) invalid("edit-format");
  const edited = structuredClone(draft);
  const { lines, titles } = targets(edited);
  const seen = new Set<string>();
  const numbers = (s: string) => s.match(/\d+/g)?.join(",") ?? "";
  for (const { field, text } of (review as { edits: { field: string; text: string }[] }).edits) {
    if (seen.has(field)) invalid("duplicate-edit", field);
    seen.add(field);
    const line = lines.get(field);
    const title = titles.get(field);
    const original = line?.text ?? title?.title;
    if (!original) invalid("edit-format");
    if (numbers(original) !== numbers(text)) invalid("changed-digits", field);
    if (keyOf(original) === keyOf(text)) invalid("unchanged-edit", field);
    const shared = setupFields.find(key => key === field);
    if (shared && edited.report.branch === "high") {
      const { male, female } = edited.report.partners;
      if (male) male[shared].text = text;
      if (female) female[shared].text = text;
    } else if (line) line.text = text;
    else if (title) title.title = text;
    else invalid("edit-format");
  }
  return validateFinal(edited, quiz, frames);
}
