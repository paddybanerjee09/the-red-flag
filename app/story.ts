import type { QuizSummary } from "../lib/photo/context.ts";

export const reportVersion = 3;
export type Line = { text: string; photos: number[] };
export type Role = { title: string; line: Line };
export type Observation = { photo: number; detail: string };
export type Candidate = {
  excuse: Line; readTime: string; reaction: Line; alibi: Line;
  clue: Line; secondClue: Line; partner: Role;
};
export type Common = { version: typeof reportVersion; score: number; scoreLine: Line; type: Role };
export type High = Common & {
  branch: "high"; giveaway: Line; caught: number; caughtLine: Line;
  credibility: number; credibilityLine: Line;
};
export type Low = Common & {
  branch: "low"; willingness: number; opportunity: number; comparison: Line;
  invitations: number; partyLine: Line; breakdown: { label: string; percent: number; line: Line }[];
  demand: number[]; caption: Line;
};
export type Partners = { male: Candidate; female?: never; best?: never }
  | { female: Candidate; male?: never; best?: never }
  | { male: Candidate; female: Candidate; best: "male" | "female" };
export type StoryPicks = Low | (High & { partners: Partners });
export type Story = ((High & Candidate) | Low) & { quiz: QuizSummary; observations: Observation[] };

export function makeStory(report: StoryPicks, quiz: QuizSummary, observations: Observation[]): Story {
  if (report.branch === "low") return { ...report, quiz, observations };
  const { partners, ...common } = report;
  const choice = partners.best ? partners[partners.best] : partners.male ?? partners.female;
  return { ...common, ...choice, quiz, observations };
}

// Only substitute fixed references, once. User names never act as templates.
export function renderText(text: string, quiz: QuizSummary, showName = true) {
  const self = quiz.relationship === "Self";
  const name = showName ? quiz.name : "your pick";
  const possessive = showName ? name + "’s" : "your pick’s";
  const words: Record<string, string> = self
    ? { name: "you", Name: "You", their: "your", Their: "Your" }
    : { name, Name: showName ? name : "Your pick", their: possessive, Their: showName ? possessive : "Your pick’s" };
  return text.replace(/\{(name|Name|their|Their)\}/g, (_, ref: string) => words[ref]);
}
