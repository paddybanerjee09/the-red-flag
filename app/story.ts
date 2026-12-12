// Gemini selects numbers and catalog entries. All card copy stays local.

export type Spot = "vacation" | "work" | "bar" | "ex" | "party" | "club" | "frat" | "library" | "custom";

export type StoryPicks = {
  score: number;
  caught: number;
  lavender: number;
  type: number;
  spot: Spot;
  excuse: number;
  partner: number;
};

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

const spots: (Story["spot"] & { id: Exclude<Spot, "custom"> })[] = [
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

const malePartners = guys.map(item => ({ ...item, pronoun: "he" }));
const femalePartners = girls.map(item => ({ ...item, pronoun: "she" }));
const allPartners = [...malePartners, ...femalePartners];

function partnerPool(attraction: string) {
  switch (attraction) {
    case "Male": return malePartners;
    case "Female": return femalePartners;
    case "Both":
    case "Other": return allPartners;
    default: throw new Error("Invalid attraction");
  }
}

export function storyCatalog(attraction: string) {
  return {
    type: types.map(item => item.title.replace("{player}", "Player")),
    spot: spots.map(item => item.id),
    excuse: [...excuses],
    partner: partnerPool(attraction).map(item => `${item.title} (${item.pronoun})`),
  };
}

export function storySchema(attraction: string) {
  const integer = (maximum: number) => ({ type: "integer", minimum: 0, maximum });
  const properties = {
    score: integer(100),
    caught: integer(100),
    lavender: integer(100),
    type: integer(types.length - 1),
    spot: { type: "string", enum: spots.map(item => item.id) },
    excuse: integer(excuses.length - 1),
    partner: integer(partnerPool(attraction).length - 1),
  } satisfies Record<keyof StoryPicks, unknown>;
  return { type: "object", additionalProperties: false, required: Object.keys(properties), properties };
}

export function parsePicks(input: unknown, attraction: string): StoryPicks {
  const { required, properties } = storySchema(attraction);
  if (!input || typeof input !== "object" || Array.isArray(input)
    || Object.keys(input).length !== required.length || !required.every(key => Object.hasOwn(input, key))) {
    throw new Error("Invalid Wrapped fields");
  }
  const data = input as Record<string, unknown>;
  const spot = properties.spot.enum.find(id => id === data.spot);
  if (!spot) throw new Error("Invalid Wrapped location");
  const integer = (key: Exclude<keyof StoryPicks, "spot">) => {
    const value = data[key];
    const { minimum, maximum } = properties[key];
    if (typeof value !== "number" || !Number.isInteger(value) || value < minimum || value > maximum) {
      throw new Error("Invalid Wrapped value");
    }
    return value;
  };
  return {
    score: integer("score"), caught: integer("caught"), lavender: integer("lavender"),
    type: integer("type"), spot, excuse: integer("excuse"), partner: integer("partner"),
  };
}

export function makeStory(picks: StoryPicks, gender: string, attraction: string): Story {
  const { score, caught, lavender, type, spot, excuse, partner } = parsePicks(picks, attraction);
  const player = gender === "Male" ? "Playboy" : gender === "Female" ? "Playgirl" : gender === "Other" ? "Player" : null;
  if (!player) throw new Error("Invalid gender");
  const archetype = partnerPool(attraction)[partner];
  const she = archetype.pronoun === "she";
  const band = (value: number, lines: [number, string][]) => lines.find(([limit]) => value < limit)![1];

  return {
    score,
    scoreLine: band(score, scoreLines),
    caught,
    caughtLine: band(caught, caughtLines),
    lavender,
    lavenderLine: band(lavender, lavenderLines),
    excuse: excuses[excuse].replace("{She}", she ? "She" : "He").replace("{her}", she ? "her" : "him"),
    type: { title: types[type].title.replace("{player}", player), line: types[type].line },
    spot: { ...spots.find(item => item.id === spot)! },
    partner: { title: archetype.title, line: archetype.line },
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
