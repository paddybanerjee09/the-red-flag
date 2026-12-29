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

// The same format checks apply to observations, titles, labels and both sets
// of dialogue, before and after editing. They do not establish visual support.
const contact = /(?:\p{Nd}[\s().\p{Pd}]*){6}\p{Nd}|\b(?:call|sms|text|fax|tel)\s*:\s*\p{Nd}/iu;
const coordinates = /\d{1,3}(?:\.\d+)?\s*°\s*(?:[NSEW]|\d{1,2}(?:\.\d+)?\s*['’′])|\b\d{1,3}\.\d+\s*[,;/ ]\s*[-+−]?\d{1,3}\.\d+/iu;
const address = /\b\d{1,6}[a-z]?\s+(?:[\p{L}\p{M}\d.'’\p{Pd}]+\s+){1,6}(?:st(?:reet)?|rd|road|ave(?:nue)?|drive|dr|lane|ln|blvd|boulevard|way|court|ct|place|pl|terrace|highway|hwy)\b/iu;

// A surname or given name alone can defeat the export's name toggle. Match
// whole words, leaving initials and ordinary lower-case prose ("I will") alone.
const ordinary = new Set("am an and as at be by can for he her his in is it may me my of on or she the their to us we will you your".split(" "));
function mentionsName(text: string, key: string, name: string) {
  const full = keyOf(name);
  if (full.includes(" ") && (" " + key + " ").includes(" " + full + " ")) return true;
  const parts = new Set(full.split(" "));
  return (text.match(/[\p{L}\p{N}\p{M}]+/gu) ?? []).some(word => {
    const lower = word.toLowerCase();
    return parts.has(lower) && /\p{L}.*\p{L}|\p{Script=Han}/u.test(lower)
      && (word !== lower || !ordinary.has(lower));
  });
}

export function plain(text: string, quiz: QuizSummary, allowTokens = false) {
  const safe = (allowTokens ? text.replace(/\{(?:Name|name|Their|their)\}/g, " ") : text)
    .normalize("NFKC").replace(/\u3002/g, ".");
  const key = keyOf(safe);
  if (!key || text !== text.trim() || /[<>{}\[\]_*#@\\|\p{Cc}\p{Cf}\p{Zl}\p{Zp}]|https?:|www\.|\b\w+\.(?:com|org|net|io|co|me|app|dev)\b/iu.test(safe)
    || /\b(?:the (?:subject|individual|target)|photo\s*(?:number|\d)|satir(?:e|ical)|fictional|speculative|don.t get your hopes up)\b/i.test(safe)
    || /\d\s*(?:%|percent|\/\s*100)|\b(?:cheater score|odds of getting caught)\b/i.test(safe)) invalid();
  const withoutTimes = safe.replace(/\b(?:[01]?\d|2[0-3]):[0-5]\d\b/g, "_");
  if (contact.test(withoutTimes) || address.test(withoutTimes) || coordinates.test(safe)
    || mentionsName(safe, key, quiz.name)) invalid();
  return key;
}

export function checkWriting(report: StoryPicks, quiz: QuizSummary) {
  const { lines, titles } = editable(report);
  const seen = new Map<string, string>();
  for (const { title } of titles.values()) plain(title, quiz, true);
  for (const [id, { text, photos }] of lines) {
    const dialogue = id.endsWith("_excuse");
    const key = plain(text, quiz, !dialogue);
    // Only one candidate reaches playback. The exact same message, reaction
    // and alibi may support both alternatives. Never repeat a visible line.
    const prior = seen.get(key);
    const sharedSetup = /^female_(?:excuse|reaction|alibi)$/.test(id)
      && prior === id.replace(/^female_/, "male_");
    if ((prior && !sharedSetup) || new Set(photos).size !== photos.length ||
      !/[.!?…]["”’']?$/u.test(text) || /\b(?:and|or|but|a|the|with|because|to|at|of|for)[.!?…]$/i.test(text)) invalid();
    seen.set(key, id);
    // Both the message and the credibility card add their own quotation marks.
    if (dialogue && (/^\p{Quotation_Mark}|\p{Quotation_Mark}$/u.test(text.normalize("NFKC"))
      || !/\b(?:I|my|me|mine|we|our)\b/i.test(text))) invalid();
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
