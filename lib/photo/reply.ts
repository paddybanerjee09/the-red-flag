import { makeStory, reportVersion, type StoryPicks, type Observation } from "../../app/story.ts";
import { pools } from "../../app/scene.ts";
import { hasFields, isQuizSummary, type FrameSummary, type QuizSummary } from "./context.ts";
import { checkWriting, editable, invalid, plain, revealingClues } from "./references.ts";

// Build structured output and runtime validation from the same closed schema.
// A union is nested under "report" so the response root is always an object.
export const obj = <T extends Record<string, unknown>>(properties: T) =>
  ({ type: "object", additionalProperties: false, required: Object.keys(properties), properties });
export const str = (maxLength: number) => ({ type: "string", minLength: 1, maxLength });
export const arrayOf = <T>(items: T, minItems: number, maxItems: number) =>
  ({ type: "array", minItems, maxItems, items });
const integer = (maximum = 100, minimum = 0) => ({ type: "integer", minimum, maximum });

export function replySchema(quiz: QuizSummary, count: number, shape: "writer" | "playback" = "writer") {
  const photo = integer(count, 1);
  const line = obj({ text: str(160), photos: arrayOf(photo, 1, Math.min(count, 2)) });
  const role = obj({ title: str(40), line });
  const common = { version: integer(reportVersion, reportVersion), scoreLine: line, type: role };
  const setup = {
    excuse: line, readTime: { ...str(5), pattern: "^(?:[01][0-9]|2[0-3]):[0-5][0-9]$" },
    reaction: line, alibi: line,
  };
  const candidate = obj({ ...(shape === "playback" ? setup : {}), clue: line, secondClue: line, partner: role });
  const choices = pools(quiz.attraction);
  const partners = obj({
    ...Object.fromEntries(choices.map(pool => [pool, candidate])),
    ...(choices.length > 1 ? { best: { type: "string", enum: choices } } : {}),
  });
  const high = obj({
    branch: { type: "string", enum: ["high"] }, score: integer(100, 50), ...common,
    ...(shape === "writer" ? { setup: obj(setup) } : {}),
    giveaway: line, caught: integer(), caughtLine: line, credibility: integer(), credibilityLine: line, partners,
  });
  const low = obj({
    branch: { type: "string", enum: ["low"] }, score: integer(49), ...common,
    willingness: integer(), opportunity: integer(), comparison: line, invitations: integer(10), partyLine: line,
    breakdown: arrayOf(obj({ label: str(32), percent: integer(100, 1), line }), 3, 5),
    demand: arrayOf(integer(), 4, 12), caption: line,
  });
  return obj({
    observations: arrayOf(obj({ photo, detail: str(160) }), count, count),
    report: { anyOf: [high, low] },
  });
}

type Rule = {
  type?: string; enum?: string[]; properties?: Record<string, Rule>; required?: string[]; pattern?: string;
  minLength?: number; maxLength?: number; minimum?: number; maximum?: number; minItems?: number;
  maxItems?: number; items?: Rule; anyOf?: Rule[];
};

// The only schema vocabulary used above. No coercion, defaults or stripping.
export function matches(value: unknown, rule: Rule): boolean {
  if (rule.anyOf) return rule.anyOf.some(option => matches(value, option));
  switch (rule.type) {
    case "object": return hasFields(value, rule.required!) &&
      rule.required!.every(k => matches(value[k], rule.properties![k]));
    case "array": return Array.isArray(value) && value.length >= rule.minItems! && value.length <= rule.maxItems!
      && Array.from(value).every(item => matches(item, rule.items!));
    case "integer": return typeof value === "number" && Number.isInteger(value) &&
      value >= rule.minimum! && value <= rule.maximum!;
    case "string": return typeof value === "string" && (!rule.enum || rule.enum.includes(value))
      && value.length >= (rule.minLength ?? 1) && [...value].length <= (rule.maxLength ?? 160)
      && (!rule.pattern || new RegExp(rule.pattern).test(value));
    default: return false;
  }
}

export type Draft = { observations: Observation[]; report: StoryPicks };
export function validateReply(value: unknown, quiz: QuizSummary, frames: FrameSummary[]): Draft {
  if (!isQuizSummary(quiz) || !frames.length || frames.length > 5 ||
    !matches(value, replySchema(quiz, frames.length, "playback"))) invalid();
  const { report, observations } = value as Draft;
  observations.forEach((row, i) => {
    if (row.photo !== i + 1) invalid("observation-order");
    plain(row.detail, quiz, false, "observation");
  });
  checkWriting(report, quiz);
  return { observations, report };
}

// Let the editor fix stage directions in a draft. Never release them on
// either side of the wire, even if the editor returns an empty edit list.
export function validateFinal(value: unknown, quiz: QuizSummary, frames: FrameSummary[]) {
  const checked = validateReply(value, quiz, frames);
  const [spoiler] = revealingClues(checked.report);
  if (spoiler) invalid("revealing-clue", spoiler);
  const { lines, titles } = editable(checked.report);
  const copy = [...Array.from(lines.values(), row => row.text), ...Array.from(titles.values(), row => row.title)];
  if (copy.some(s => /\b(?:the (?:player|screen|app|slide) (?:congratulates|says|shows|reveals)|(?:imaginary|imagined|hypothetical) (?:plot|story|affair|scandal)|as an AI)\b/i.test(s))) invalid("stage-direction");
  return checked;
}

export function storyFromReply(value: unknown, quiz: QuizSummary, frames: FrameSummary[]) {
  const { report, observations } = validateFinal(value, quiz, frames);
  return makeStory(report, quiz, observations);
}
