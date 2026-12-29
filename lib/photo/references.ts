import type { Line, StoryPicks } from "../../app/story.ts";
import type { QuizSummary } from "./context.ts";

export function invalid(): never { throw new Error("Invalid reviewed report"); }

// Non-executable writing references. The editor can select one complete text
// field from this list. There is no path parser or write access to citations.
export function editable(report: StoryPicks) {
  const lines = new Map<string, Line>();
  const titles = new Map<string, { title: string }>();
  lines.set("scoreLine", report.scoreLine);
  lines.set("typeLine", report.type.line);
  titles.set("typeTitle", report.type);
  if (report.branch === "low") {
    lines.set("comparison", report.comparison);
    lines.set("partyLine", report.partyLine);
    lines.set("caption", report.caption);
    report.breakdown.forEach((row, i) => lines.set("reason" + (i + 1), row.line));
  } else {
    for (const key of ["giveaway", "caughtLine", "credibilityLine"] as const) lines.set(key, report[key]);
    for (const pool of ["male", "female"] as const) {
      const candidate = report.partners[pool];
      if (!candidate) continue;
      for (const key of ["excuse", "reaction", "alibi", "clue", "secondClue"] as const) {
        lines.set(pool + "_" + key, candidate[key]);
      }
      lines.set(pool + "_partnerLine", candidate.partner.line);
      titles.set(pool + "_partnerTitle", candidate.partner);
    }
  }
  return { lines, titles };
}

export const keyOf = (s: string) => s.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}\p{M}]+/gu, " ").trim();

export function plain(text: string, quiz: QuizSummary, allowTokens = false) {
  const safe = allowTokens ? text.replace(/\{(?:Name|name|Their|their)\}/g, " ") : text;
  const key = keyOf(safe);
  if (!key || text !== text.trim() || /[<>{}\[\]_*#@\\|\p{Cc}\p{Cf}\p{Zl}\p{Zp}]|https?:|www\.|\b\w+\.(?:com|org|net|io|co|me|app|dev)\b/iu.test(safe)
    || /\b(?:the (?:subject|individual|target)|photo\s*(?:number|\d)|satir(?:e|ical)|fictional|speculative|don.t get your hopes up)\b/i.test(safe)
    || /\d\s*(?:%|percent|\/\s*100)|\b(?:cheater score|odds of getting caught)\b/i.test(safe)) invalid();
  const name = keyOf(quiz.name);
  if (name.length > 1 && (" " + key + " ").includes(" " + name + " ")) invalid();
  return key;
}

export function checkWriting(report: StoryPicks, quiz: QuizSummary) {
  const { lines, titles } = editable(report);
  const seen = new Set<string>();
  for (const { title } of titles.values()) plain(title, quiz, true);
  for (const [id, { text, photos }] of lines) {
    const dialogue = id.endsWith("_excuse");
    const key = plain(text, quiz, !dialogue);
    if (seen.has(key) || new Set(photos).size !== photos.length ||
      !/[.!?…]["”’']?$/u.test(text) || /\b(?:and|or|but|a|the|with|because|to|at|of|for)[.!?…]$/i.test(text)) invalid();
    seen.add(key);
    if (dialogue && !/\b(?:I|my|me|mine|we|our)\b/i.test(text)) invalid();
    if (quiz.relationship === "Self" && /\{(?:Name|name)\}\s+(?:is|has|was|does)\b/.test(text)) invalid();
    if (quiz.relationship !== "Self" && /\{(?:Name|name)\}\s+(?:are|have|were|do)\b/.test(text)) invalid();
  }
  if (report.branch === "low") {
    const reasons = report.breakdown;
    const labels = new Set(reasons.map(row => plain(row.label, quiz)));
    const moral = reasons.find(row => row.label === "Moral conviction");
    if (labels.size !== reasons.length || !moral || moral.percent < 5 || moral.percent > 15 ||
      reasons.reduce((sum, row) => sum + row.percent, 0) !== 100) invalid();
    const trend = report.demand.at(-1)! - report.demand[0];
    if ((trend <= 0 && /\b(?:soared|rose|risen|increased|upward)\b/i.test(report.caption.text))
      || (trend >= 0 && /\b(?:plummeted|fell|fallen|declined|downward)\b/i.test(report.caption.text))) invalid();
    for (const match of report.partyLine.text.matchAll(/\b(\d+|zero|one|two|three|four|five|six|seven|eight|nine|ten|no)\s+(?:parties|party|invitations?)\b/gi)) {
      const word = match[1].toLowerCase();
      const n = word === "no" ? 0 : /^\d+$/.test(word) ? Number(word) :
        "zero one two three four five six seven eight nine ten".split(" ").indexOf(word);
      if (n !== report.invitations) invalid();
    }
  } else {
    for (const candidate of [report.partners.male, report.partners.female]) {
      if (candidate && !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(candidate.readTime)) invalid();
    }
  }
}
