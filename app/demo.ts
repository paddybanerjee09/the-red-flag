// DEMO BRANCH ONLY: never merge this into main.
//
// Fixed Wrapped results for marketing screenshots and videos. Change any value
// below and save; the running app picks it up straight away. Set a value to
// null to keep the normal random result for that card.

export const demo = {
  // Numbers, 0–100.
  score: 98, //    Cheater Score
  caught: 99, //   Odds of getting caught (%)
  lavender: 23, // Lavender relationship probability (%)

  // Text under each number. null picks the usual line for the number above.
  scoreLine: null as string | null,
  caughtLine: null as string | null,
  lavenderLine: null as string | null,

  // Any text works for the excuse.
  excuse: "She’s just a friend." as string | null,

  // Cheater type. Use a title from the list in story.ts, e.g. "The Serial
  // Cheater" or "The Playboy", or write your own and fill in typeLine.
  type: "The family man gone wrong" as string | null,
  typeLine: null as string | null,

  // Cheat where: vacation, work, bar, ex, party, club, frat or library, or
  // write your own place and fill in the three fields below it.
  spot: "Family GC" as string | null,
  spotTime: "Sunday, 9:47 p.m." as string | null, //  e.g. "11:52 p.m."
  spotAlibi: "“Wishing Auntie happy birthday”" as string | null, // e.g. "“Just sending memes”"
  spotLine: "This won't backfire.." as string | null, //  the one-liner under the card

  // Cheating with. Use a title from the guy or girl lists in story.ts, e.g.
  // "The Pilates Princess" or "The Tech Bro", or write your own and fill in
  // partnerLine.
  partner: "Mistress" as string | null,
  partnerLine: "(Your family abroad)" as string | null,
};
