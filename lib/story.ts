import type { PhotoCard } from "./photo/calibration";

const venues = [
  { choice: "Coffee at the corner café", guest: "The barista", title: "A latte to explain." },
  { choice: "A karaoke duet", guest: "The karaoke host", title: "Three mics. One duet." },
  { choice: "A wedding without an invitation", guest: "The DJ", title: "Plus one. Plus another." },
];

const endings = [
  { choice: "Ask for a second date", title: "Table for two.", detail: "The sequel gets a smaller cast. The ex still gets a producer credit." },
  { choice: "Send it to the group chat for a vote", title: "Motion carried.", detail: "The group chat approves date two, pending a second round of public comment." },
  { choice: "Invite everyone to a reunion special", title: "Season renewed.", detail: "Nobody gets a second date. Everybody gets a podcast." },
];

// Only the browser supplies a personal form of address. Server prompts stay anonymous.
export function scenes(firstChoice: number, possessive = "the subject’s") {
  return [
    {
      prompt: `Where is ${possessive} first date?`,
      answers: venues.map(venue => venue.choice),
    },
    {
      prompt: `${venues[firstChoice]?.guest ?? "A guest"} is ${possessive} ex. Now what?`,
      answers: ["Introduce everyone", "Text the date a 12-slide backstory", "Start a dramatic slow clap"],
    },
    {
      prompt: `The date went oddly well. What’s ${possessive} next move?`,
      answers: endings.map(ending => ending.choice),
    },
  ];
}

export type Slide = PhotoCard & {
  kind: "photo" | "opening" | "receipt" | "index" | "role" | "finale";
  edition: "Photo edition" | "Dating assessment";
  lines?: string[];
};

// Only the scenario choices and a random per-run seed can enter the game.
function story(choices: readonly number[], seed: number): Slide[] {
  const [venue, reaction, finale] = choices;
  const questions = scenes(venue);
  if (choices.length !== questions.length) throw new Error("Incomplete storyline");
  const lines = questions.map(({ answers }, index) => {
    const choice = choices[index];
    if (!Number.isInteger(choice) || !answers[choice]) throw new Error("Invalid choice");
    return answers[choice];
  });
  const score = venue * 10 + reaction * 20 + finale * 15 + (seed >>> 0) % 11;
  const role = score < 35 ? "The Indie Romantic" : score < 70 ? "The Plot Twister" : "The Chaos Director";
  const edition = "Dating assessment";
  return [
    { edition, kind: "opening", title: venues[venue].title, detail: venues[venue].guest + " is the ex. This was absent from the reservation notes." },
    { edition, kind: "receipt", title: "The receipts", lines, detail: "Three decisions. One date." },
    { edition, kind: "index", title: "Cheater Index", score, detail: "The index accounts for venue selection, response to an ex and follow-up behaviour." },
    { edition, kind: "role", title: role, detail: [
      "An introduction so civilized, the writers had to cancel the chase scene.",
      "A backstory so detailed, the date now has homework.",
      "A slow clap so powerful, the audience joins in.",
    ][reaction] },
    { edition, kind: "finale", title: endings[finale].title, detail: endings[finale].detail },
  ];
}

export function buildWrapped(photos: readonly PhotoCard[], choices: readonly number[], seed: number): Slide[] {
  const frames = photos.map<Slide>(({ title, detail, score }) => ({
    kind: "photo", edition: "Photo edition", title, detail, score,
  }));
  return [...frames, ...story(choices, seed)];
}

export function points(slide: Slide) {
  if (slide.score === undefined) return "";
  return slide.score + " / 100 " + (slide.kind === "photo" ? "photo style points" : "index points");
}

// Keep the two streams on separate posters, with no names, pictures or personal answers.
export function posters(slides: Slide[]) {
  const role = slides.find(slide => slide.kind === "role")!;
  const index = slides.find(slide => slide.kind === "index")!;
  return [
    {
      edition: role.edition, title: role.title, metric: "Cheater Index",
      caption: points(index), note: "Dating assessment • Three responses",
    },
    ...slides.filter(slide => slide.kind === "photo").map(slide => ({
      edition: slide.edition, title: slide.title, metric: "Photo edition",
      caption: points(slide) || "In the frame", note: "Photo styling • Visual observations",
    })),
  ];
}
