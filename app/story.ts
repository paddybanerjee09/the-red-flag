// Placeholder Cheater Wrapped content. Every result comes from a per-run seed,
// never from the photos, so replaying a run shows the same story.

type Pronoun = "he" | "she";

export type Story = {
  score: number;
  scoreLine: string;
  caught: number;
  caughtLine: string;
  excuse: string;
  type: { title: string; line: string };
  vacation: { city: string; code: string; reason: string; seat: string; line: string };
  partner: { title: string; line: string };
};

const types = [
  { title: "The Insecure Cheater", line: "Needs reassurance. From several sources." },
  { title: "The {player}", line: "Has a rotation. Calls it a social life." },
  { title: "The Revenge Cheater", line: "Keeps score. Always winning." },
  { title: "The Serial Cheater", line: "Same plot, new cast. Renewed every season." },
  { title: "The Opportunist", line: "Wasn’t looking. Just happened to be looking." },
  { title: "The Dopamine Cheater", line: "One notification away from a bad decision." },
];

const partners: { title: string; pronoun: Pronoun; line: string }[] = [
  { title: "The Tech Bro", pronoun: "he", line: "Pitched his startup on the first date. Still pre-revenue." },
  { title: "The Gym Bro", pronoun: "he", line: "Offered to spot. Kept spotting." },
  { title: "The Finance Bro", pronoun: "he", line: "Says he’s “in finance.” Won’t elaborate." },
  { title: "The Golden Retriever", pronoun: "he", line: "Remembered the coffee order after one time." },
  { title: "The DJ", pronoun: "he", line: "Plays Thursdays. Texts at 3 a.m." },
  { title: "The Almond Mom", pronoun: "she", line: "Ate one almond. Felt seen." },
  { title: "The Pilates Princess", pronoun: "she", line: "Matching set. Iced matcha. Zero hesitation." },
  { title: "The Clean Girl", pronoun: "she", line: "Slicked-back bun. Slicker excuses." },
  { title: "The Coworker", pronoun: "she", line: "“Just grabbing lunch.” Every single day." },
  { title: "The Bartender", pronoun: "she", line: "Knows the usual. Knows a lot, actually." },
];

const excuses = [
  "{She}’s just a friend.",
  "I’ve known {her} forever.",
  "That was all in my past.",
  "{She}’s basically family.",
  "My phone died.",
  "It’s not what it looks like.",
  "We were on a break.",
  "I was literally about to tell you.",
  "You’re reading way too into this.",
];

const vacations = [
  { city: "Ibiza", code: "IBZ", reason: "“Birthday trip”", line: "Phone on airplane mode. For six days." },
  { city: "Tulum", code: "TQO", reason: "“Wellness retreat”", line: "Found inner peace. And a guy named Mateo." },
  { city: "Las Vegas", code: "LAS", reason: "“Work conference”", line: "What happens in Vegas goes on Close Friends." },
  { city: "Mykonos", code: "JMK", reason: "“Friends’ trip”", line: "No photos. Only vibes. Suspiciously few photos." },
  { city: "Cancún", code: "CUN", reason: "“Cousin’s wedding”", line: "There was no cousin. There was no wedding." },
  { city: "Bali", code: "DPS", reason: "“Finding myself”", line: "Found someone else first." },
];

const seats = ["1A", "4C", "12F", "23B", "31D"];

const scoreLines: [number, string][] = [
  [30, "Suspiciously low. We’d still check the phone."],
  [60, "Sitting on the fence. Facing the neighbour’s yard."],
  [85, "Statistically, someone is typing right now."],
  [101, "We’d start packing the bags."],
];

const caughtLines: [number, string][] = [
  [30, "Deletes chats nightly. A true professional."],
  [60, "Fifty-fifty. Depends who’s tagged in the photo."],
  [85, "Leaves read receipts on. Brave."],
  [101, "Already caught. Just doesn’t know it yet."],
];

// mulberry32: small, fast and deterministic for a given seed.
function random(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

export function newSeed() {
  return crypto.getRandomValues(new Uint32Array(1))[0];
}

// Gender only picks the wording of "Playboy", "Playgirl" or "Player".
export function makeStory(seed: number, gender: string): Story {
  const next = random(seed);
  const pick = <T,>(items: readonly T[]) => items[Math.floor(next() * items.length)];
  const band = (value: number, lines: [number, string][]) => lines.find(([limit]) => value < limit)![1];

  const score = 1 + Math.floor(next() * 99);
  const caught = 1 + Math.floor(next() * 99);
  const partner = pick(partners);
  const type = pick(types);
  const vacation = pick(vacations);
  const player = gender === "Male" ? "Playboy" : gender === "Female" ? "Playgirl" : "Player";
  const she = partner.pronoun === "she";

  return {
    score,
    scoreLine: band(score, scoreLines),
    caught,
    caughtLine: band(caught, caughtLines),
    excuse: pick(excuses).replace("{She}", she ? "She" : "He").replace("{her}", she ? "her" : "him"),
    type: { title: type.title.replace("{player}", player), line: type.line },
    vacation: { ...vacation, seat: pick(seats) },
    partner: { title: partner.title, line: partner.line },
  };
}
