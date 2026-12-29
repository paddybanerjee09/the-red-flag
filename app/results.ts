import { renderText, type Line, type Story } from "./story.ts";
export function clockText(time: string) {
  const [hour, minute] = time.split(":");
  return `${Number(hour) % 12 || 12}:${minute} ${Number(hour) < 12 ? "a.m." : "p.m."}`;
}

export type ResultID = "score" | "excuse" | "caught" | "credibility" | "type" | "partner"
  | "comparison" | "invitations" | "archetype" | "breakdown" | "demand";

export type Result = {
  id: ResultID;
  label: string;
  question: string;
  value: string;
  line: string;
  photos: number[];
  color: string;
};

export function cited(...lines: Line[]) {
  return [...new Set(lines.flatMap(line => line.photos))];
}

// Keep the same order and language on screen, in the transcript and on canvas.
// Resolve references here, including titles and chart labels, before layout.
export function resultRows(story: Story, showName = true): Result[] {
  const t = (text: string) => renderText(text, story.quiz, showName);
  const self = story.quiz.relationship === "Self";
  const is = self ? "are {name}" : "is {name}";
  const was = self ? "were {name}" : "was {name}";
  const type = { value: t(story.type.title), line: t(story.type.line.text), photos: story.type.line.photos };
  const score: Result = {
    id: "score", label: "Cheater Score", color: "#e5fa45",
    question: t(`How likely ${is} to cheat?`), value: story.score + "/100",
    line: t(story.scoreLine.text), photos: story.scoreLine.photos,
  };
  if (story.branch === "high") {
    return [
      score,
      {
        id: "excuse", label: "Go-To Excuse", color: "#ff70af", question: t("What’s {their} go-to excuse?"),
        value: `“${t(story.excuse.text)}”`, line: `Read ${clockText(story.readTime)} · ${t(story.reaction.text)}`,
        photos: cited(story.excuse, story.reaction),
      },
      {
        id: "caught", label: "Odds of Getting Caught", color: "#899cff", question: t("What gives {name} away?"),
        value: `${story.caught}%`, line: t(story.giveaway.text + " " + story.caughtLine.text),
        photos: cited(story.giveaway, story.caughtLine),
      },
      {
        id: "credibility", label: "Alibi Credibility", color: "#d2c1ff", question: t("How well does {their} alibi hold up?"),
        value: `${story.credibility}%`, line: t(`“${story.excuse.text}” ${story.alibi.text} ${story.credibilityLine.text}`),
        photos: cited(story.alibi, story.credibilityLine, story.excuse),
      },
      {
        id: "type", label: "Cheater Type", color: "#b596ff", question: t(`What kind of cheater ${is}?`), ...type,
      },
      {
        id: "partner", label: "Cheating With", color: "#fff1d6", question: t(`Who ${is} cheating with?`),
        value: t(story.partner.title), line: t([story.clue.text, story.secondClue.text, story.partner.line.text].join(" ")),
        photos: cited(story.partner.line, story.clue, story.secondClue),
      },
    ];
  }
  return [
    score,
    {
      id: "comparison", label: "Infidelity", color: "#56f5b2", question: "Willingness vs Opportunity",
      value: `Willingness ${story.willingness}% · Opportunity ${story.opportunity}%`,
      line: t(story.comparison.text), photos: story.comparison.photos,
    },
    {
      id: "invitations", label: "High School", color: "#ff7433",
      question: t(`How many parties ${was} invited to in high school?`),
      value: `${story.invitations} ${story.invitations === 1 ? "invitation" : "invitations"}`,
      line: t(story.partyLine.text), photos: story.partyLine.photos,
    },
    { id: "archetype", label: "Archetype", color: "#ff70af", question: t("What’s {their} archetype?"), ...type },
    {
      id: "breakdown", label: "The Breakdown", color: "#e5fa45", question: t("What’s stopping {name}?"),
      value: story.breakdown.map(part => `${t(part.label)} ${part.percent}%`).join(" · "),
      line: story.breakdown.map(part => t(part.line.text)).join(" "),
      photos: cited(...story.breakdown.map(part => part.line)),
    },
    {
      id: "demand", label: "Estimated Market Demand", color: "#56f5b2",
      question: t("How’s the market for {name}?"),
      value: `${story.demand.at(-1)}%`, line: t(story.caption.text), photos: story.caption.photos,
    },
  ];
}

// A hidden beat has the same share projection regardless of the future branch.
export type ShareTarget = "cover" | ResultID | "summary";
export function shareRows(story: Story, target: ShareTarget, showName: boolean) {
  if (target === "cover") return [];
  const rows = resultRows(story, showName);
  return target === "summary" ? rows : rows.filter(row => row.id === target);
}
