import { picks } from "./luna-fixtures.ts";

export function compactFixture(count = 1) {
  const line = (text: string, ...photos: number[]) => ({ text, photos });
  function candidate(pool: "male" | "female", title: string, description: string, start: number, delay: number) {
    const { excuse, scene } = picks.partners[pool];
    return {
      role: { title, line: description, photos: [1] },
      reply: line(excuse.firstPersonText, 1), reaction: line(excuse.reactionLine),
      venue: line(scene.venue), checkInMinute: start, minutesUntilRead: delay,
      alibi: line(scene.alibi), payoff: line(scene.line, count),
    };
  }
  return {
    observations: Array.from({ length: count }, (): { context: string; detail: string | null; confidence: number } =>
      ({ context: "framing", detail: "book_visible", confidence: 0.92 })),
    report: {
      score: picks.score, scoreLine: line(picks.scoreLine, 1),
      caught: picks.caught, caughtLine: line(picks.caughtLine),
      credibility: picks.credibility, credibilityLine: line(picks.credibilityLine),
      type: { title: "The Player", line: "The renewal was arranged before the first loan expired.", photos: [1] },
      partners: {
        male: candidate("male", "The Tech Bro", "The entire catalogue was indexed by closing time.", 1439, 1),
        female: candidate("female", "The Archivist", "The filing system accommodated a second address.", 1220, 120),
        best: "male",
      },
    },
  };
}
