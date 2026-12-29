import type { FrameSummary, QuizSummary } from "./context.ts";
import { editable, invalid, keyOf } from "./references.ts";
import { arrayOf, matches, obj, str, validateFinal, type Draft } from "./reply.ts";

export function editorSchema(draft: Draft) {
  const { lines, titles } = editable(draft.report);
  const fields = [...lines.keys(), ...titles.keys()];
  return obj({ edits: arrayOf(obj({ field: { type: "string", enum: fields }, text: str(160) }), 0, fields.length) });
}

export function reviewedReply(draft: Draft, review: unknown, quiz: QuizSummary, frames: FrameSummary[]) {
  if (!matches(review, editorSchema(draft))) invalid("edit-format");
  const edited = structuredClone(draft);
  const { lines, titles } = editable(edited.report);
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
    if (line) line.text = text;
    else if (title) title.title = text;
    else invalid();
  }
  return validateFinal(edited, quiz, frames);
}
