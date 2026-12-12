import { demo } from "./demo";

// Cheater Wrapped content. Every result comes from a per-run seed, never from
// the photos, so replaying a run shows the same story.

type Pronoun = "he" | "she";

export type Spot = "vacation" | "work" | "bar" | "ex" | "party" | "club" | "frat" | "library" | "custom";

export type Story = {
  score: number;
  scoreLine: string;
  caught: number;
  caughtLine: string;
  lavender: number;
  lavenderLine: string;
  excuse: string;
  type: { title: string; line: string };
  spot: { id: Spot; place: string; time: string; alibi: string; line: string };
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

const guys: { title: string; line: string }[] = [
  { title: "The Tech Bro", line: "Pitched his startup on the first date. Still pre-revenue." },
  { title: "The Gym Guy", line: "Offered to spot. Kept spotting." },
  { title: "The Basic Guy", line: "Likes The Office. Loves The Office. Is The Office." },
  { title: "The Old Rich Billionaire", line: "Three yachts. Zero follow-up questions." },
  { title: "The Quant Bro", line: "Ran the numbers. Liked the odds." },
  { title: "The Math Nerd", line: "Solved for x. Found someone." },
  { title: "The Piano Guy", line: "Knows one song. It works every time." },
  { title: "The Sensitive Englishman", line: "Cried at a poem. Said “cheers” after." },
  { title: "The Art Guy", line: "Calls it a studio. It’s a bedroom." },
  { title: "The Stinky CS Student", line: "Hasn’t showered since the hackathon. Still somehow winning." },
  { title: "The Wattpad Guy", line: "Already wrote them into chapter twelve." },
  { title: "The Rockstar", line: "On tour. Allegedly." },
  { title: "The Influencer", line: "Link in bio. Partner not in bio." },
  { title: "The Furry", line: "The fursona has a name. And a type." },
  { title: "The Trump Supporter", line: "Red hat. Matching red flags." },
  { title: "The Frat Boy", line: "Pledged loyalty. To the frat." },
  { title: "The Performative Male", line: "Reads Sally Rooney on the train. Cover facing out." },
  { title: "The Car Guy", line: "Talks about torque. Means it." },
  { title: "The Labubu Guy", line: "Collects Labubus. Collects numbers too." },
  { title: "The Discord Mod", line: "Has power in exactly one server. Uses it." },
];

const girls: { title: string; line: string }[] = [
  { title: "The Almond Mom", line: "Ate one almond. Felt seen." },
  { title: "The Alt Girl", line: "Black nails. Blacker intentions." },
  { title: "The Yoga Girl", line: "Very flexible. The schedule too." },
  { title: "The Pilates Princess", line: "Matching set. Iced matcha. Zero hesitation." },
  { title: "The Dubai Matcha Influencer", line: "Pistachio matcha, gold flakes, ring light at brunch." },
  { title: "The Pick-Me", line: "Not like other girls. Into other girls’ partners." },
  { title: "The Nerd Girl", line: "Corrected the grammar. It worked." },
  { title: "The Furry", line: "Paws first. Questions later." },
  { title: "The Crystal Girl", line: "Blamed it on Mercury. Mercury was fine." },
  { title: "The True-Crime Obsessive", line: "Knows how to hide a body. And a text thread." },
  { title: "The Sorority Girl", line: "Rush week never really ended." },
  { title: "The Texas Girl", line: "Says “y’all” in a way that’s frankly dangerous." },
  { title: "One of the Boys", line: "Just one of the boys. Specifically, yours." },
];

const excuses = [
  "{She}’s just a friend.",
  "I’ve known {her} forever.",
  "That was all in my past.",
  "Please give me another chance.",
  "You’ve done it as well.",
  "I was thinking of you, so it doesn’t count.",
  "It’s only human nature.",
];

const spots: Story["spot"][] = [
  { id: "vacation", place: "On vacation", time: "Day 4 of 6", alibi: "“Birthday trip”", line: "Phone on airplane mode. For six days." },
  { id: "work", place: "At work", time: "7:48 p.m.", alibi: "“Working late”", line: "Stayed late for the quarterly review. Reviewed something." },
  { id: "bar", place: "At the bar", time: "1:12 a.m.", alibi: "“Just one drink”", line: "It was one drink. Then it was a phone number." },
  { id: "ex", place: "Midnight at the ex’s house", time: "12:00 a.m.", alibi: "“Picking up my hoodie”", line: "Went back for a hoodie. Came home without one." },
  { id: "party", place: "At a party", time: "11:40 p.m.", alibi: "“Didn’t know anyone there”", line: "Knew exactly one person there. Very well." },
  { id: "club", place: "At the club", time: "2:14 a.m.", alibi: "“Couldn’t hear my phone”", line: "Couldn’t hear the phone. Heard everything else." },
  { id: "frat", place: "At a frat party", time: "1:30 a.m.", alibi: "“Supporting a friend”", line: "Beer pong partner. Among other things." },
  { id: "library", place: "In the library", time: "9:15 p.m.", alibi: "“Studying”", line: "Quiet section. Not that quiet." },
];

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

const lavenderLines: [number, string][] = [
  [30, "Strictly by the book. Boringly so."],
  [60, "The couple photos feel a little staged."],
  [85, "The “roommate” has been around a lot."],
  [101, "Matching outfits. Separate bedrooms."],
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

// Gender only picks the "Playboy", "Playgirl" or "Player" wording. Who they're
// into picks the "Cheating with" pool. Neither changes any number.
export function makeStory(seed: number, gender: string, into: string): Story {
  const next = random(seed);
  const pick = <T,>(items: readonly T[]) => items[Math.floor(next() * items.length)];
  const band = (value: number, lines: [number, string][]) => lines.find(([limit]) => value < limit)![1];
  const percent = () => 1 + Math.floor(next() * 99);

  const player = gender === "Male" ? "Playboy" : gender === "Female" ? "Playgirl" : "Player";
  const fixed = (value: number | null, random: number) => value === null ? random : Math.max(0, Math.min(100, Math.round(value)));
  // Draw every random value first so pinning one card doesn't change the rest.
  const score = fixed(demo.score, percent());
  const caught = fixed(demo.caught, percent());
  const lavender = fixed(demo.lavender, percent());
  const randomType = pick(types);
  const randomSpot = pick(spots);
  const pool: { pronoun: Pronoun; title: string; line: string }[] = [
    ...(into === "Girls" ? [] : guys.map((item) => ({ ...item, pronoun: "he" as const }))),
    ...(into === "Guys" ? [] : girls.map((item) => ({ ...item, pronoun: "she" as const }))),
  ];
  const randomPartner = pick(pool);
  const randomExcuse = pick(excuses);

  // Demo branch: fixed values from demo.ts win over the random draws.
  const typeTitle = (item: { title: string }) => item.title.replace("{player}", player);
  const knownType = types.find((item) => typeTitle(item) === demo.type);
  const type = demo.type === null ? randomType
    : { title: demo.type, line: demo.typeLine ?? knownType?.line ?? "" };
  const knownSpot = spots.find((item) => item.id === demo.spot);
  const spot: Story["spot"] = demo.spot === null ? randomSpot : knownSpot ?? {
    id: "custom",
    place: demo.spot,
    time: demo.spotTime ?? "Late",
    alibi: demo.spotAlibi ?? "—",
    line: demo.spotLine ?? "",
  };
  const everyone = [
    ...pool,
    ...guys.map((item) => ({ ...item, pronoun: "he" as const })),
    ...girls.map((item) => ({ ...item, pronoun: "she" as const })),
  ];
  const knownPartner = everyone.find((item) => item.title === demo.partner);
  const partner = demo.partner === null ? randomPartner
    : { title: demo.partner, line: demo.partnerLine ?? knownPartner?.line ?? "", pronoun: knownPartner?.pronoun ?? randomPartner.pronoun };
  const she = partner.pronoun === "she";

  return {
    score,
    scoreLine: demo.scoreLine ?? band(score, scoreLines),
    caught,
    caughtLine: demo.caughtLine ?? band(caught, caughtLines),
    lavender,
    lavenderLine: demo.lavenderLine ?? band(lavender, lavenderLines),
    excuse: (demo.excuse ?? randomExcuse).replace("{She}", she ? "She" : "He").replace("{her}", she ? "her" : "him"),
    type: { title: typeTitle(type), line: type.line },
    spot,
    partner: { title: partner.title, line: partner.line },
  };
}

// Paid-plan categories: the label shows, the result stays blurred.
export const premium = [
  { id: "physiology", title: "Physiological test results", teaser: "Unlock physiological tests for accurate results." },
  { id: "couple", title: "Couple relationship prediction", teaser: "Where this is really heading." },
  { id: "fish", title: "How many fish are in their sea", teaser: "Everyone else in the group chat." },
  { id: "feature", title: "What kind of feature", teaser: "The one thing that gives it away." },
  { id: "howcaught", title: "How they’ll get caught", teaser: "The exact slip-up, in order." },
  { id: "sticky", title: "Sticky situation", teaser: "The moment it all goes wrong." },
  { id: "apps", title: "Hinge & dating app extension", teaser: "Red Flag results on Hinge and other dating apps." },
];
