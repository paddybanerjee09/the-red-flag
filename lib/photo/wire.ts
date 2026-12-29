import type { Candidate, High, Observation } from "../../app/story.ts";
import type { FrameSummary, QuizSummary } from "./context.ts";
import { matches, replySchema, validateReply, type Draft } from "./reply.ts";
import { invalid } from "./references.ts";

export const setupFields = ["excuse", "reaction", "alibi"] as const;
type Setup = Pick<Candidate, typeof setupFields[number] | "readTime">;
type Reveal = Omit<Candidate, keyof Setup>;
type WireHigh = High & {
  setup: Setup;
  partners: { male?: Reveal; female?: Reveal; best?: "male" | "female" };
};

// Both alternatives belong to one message thread. Expand only after the
// strict provider schema has checked every candidate and its cited sources.
export function decodeWriter(value: unknown, quiz: QuizSummary, frames: FrameSummary[]): Draft {
  if (!matches(value, replySchema(quiz, frames.length))) invalid();
  const input = value as { observations: Observation[]; report: WireHigh | Extract<Draft["report"], {branch:"low"}> };
  if (input.report.branch === "low") return validateReply(value, quiz, frames);
  const { setup, partners, ...report } = input.report;
  return validateReply({ observations: input.observations, report: { ...report, partners: {
    ...partners,
    ...(partners.male && { male: { ...structuredClone(setup), ...partners.male } }),
    ...(partners.female && { female: { ...structuredClone(setup), ...partners.female } }),
  } } }, quiz, frames);
}

function split({ excuse, readTime, reaction, alibi, ...reveal }: Candidate) {
  return { setup: { excuse, readTime, reaction, alibi }, reveal };
}

function sameSetup(a: Setup, b: Setup) {
  return a.readTime === b.readTime && setupFields.every(field => {
    const first = a[field], second = b[field];
    return first.text === second.text && first.photos.length === second.photos.length &&
      first.photos.every((position, i) => position === second.photos[i]);
  });
}

// The editor sees exactly one setup too. Never silently discard a different
// quote, timestamp, citation or line while collapsing two alternatives.
export function writerDraft(draft: Draft) {
  if (draft.report.branch === "low") return draft;
  const { partners, ...report } = draft.report;
  const male = partners.male && split(partners.male);
  const female = partners.female && split(partners.female);
  const setup = male?.setup ?? female?.setup;
  if (!setup || (male && female && !sameSetup(male.setup, female.setup))) invalid();
  return { ...draft, report: {
    ...report, setup, partners: {
      ...(male && { male: male.reveal }), ...(female && { female: female.reveal }),
      ...(partners.best && { best: partners.best }),
    },
  } };
}
