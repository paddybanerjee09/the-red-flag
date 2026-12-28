import type { ReportInput } from "../lib/photo/context.ts";
import { hasFields } from "../lib/photo/context.ts";
import { cueSchema, parseCueRefs, type CueRef, type PhotoReference } from "../lib/photo/references.ts";

export const maxTitleLength = 40;
export const maxLineLength = 160;
export type PartnerPool = "male" | "female";
type Slot = "type" | PartnerPool;
type CatalogRole = { roleId: string; title: string; line: string };

export type RolePick = {
  roleId: string | null;
  customTitle: string | null;
  customLine: string | null;
  match: "clear" | "paired" | "weak";
  fallbackReason: "no_relevant_detail" | null;
  titleCueRefs: CueRef[];
  lineCueRefs: CueRef[];
};

const types: CatalogRole[] = [
  { roleId: "cheater_insecure_cheater", title: "The Insecure Cheater", line: "Needs reassurance. From several sources." },
  { roleId: "cheater_player", title: "The {player}", line: "Has a rotation. Calls it a social life." },
  { roleId: "cheater_revenge_cheater", title: "The Revenge Cheater", line: "Keeps score. Always winning." },
  { roleId: "cheater_serial_cheater", title: "The Serial Cheater", line: "Same plot, new cast. Renewed every season." },
  { roleId: "cheater_opportunist", title: "The Opportunist", line: "Wasn’t looking. Just happened to be looking." },
  { roleId: "cheater_dopamine_cheater", title: "The Dopamine Cheater", line: "One notification away from a bad decision." },
];

const guys: CatalogRole[] = [
  { roleId: "partner_m_tech_bro", title: "The Tech Bro", line: "Pitched his startup on the first date. Still pre-revenue." },
  { roleId: "partner_m_gym_guy", title: "The Gym Guy", line: "Offered to spot. Kept spotting." },
  { roleId: "partner_m_basic_guy", title: "The Basic Guy", line: "Likes The Office. Loves The Office. Is The Office." },
  { roleId: "partner_m_old_rich_billionaire", title: "The Old Rich Billionaire", line: "Three yachts. Zero follow-up questions." },
  { roleId: "partner_m_quant_bro", title: "The Quant Bro", line: "Ran the numbers. Liked the odds." },
  { roleId: "partner_m_math_nerd", title: "The Math Nerd", line: "Solved for x. Found someone." },
  { roleId: "partner_m_piano_guy", title: "The Piano Guy", line: "Knows one song. It works every time." },
  { roleId: "partner_m_sensitive_englishman", title: "The Sensitive Englishman", line: "Cried at a poem. Said “cheers” after." },
  { roleId: "partner_m_art_guy", title: "The Art Guy", line: "Calls it a studio. It’s a bedroom." },
  { roleId: "partner_m_stinky_cs_student", title: "The Stinky CS Student", line: "Hasn’t showered since the hackathon. Still somehow winning." },
  { roleId: "partner_m_wattpad_guy", title: "The Wattpad Guy", line: "Already wrote them into chapter twelve." },
  { roleId: "partner_m_rockstar", title: "The Rockstar", line: "On tour. Allegedly." },
  { roleId: "partner_m_influencer", title: "The Influencer", line: "Link in bio. Partner not in bio." },
  { roleId: "partner_m_furry", title: "The Furry", line: "The fursona has a name. And a type." },
  { roleId: "partner_m_trump_supporter", title: "The Trump Supporter", line: "Red hat. Matching red flags." },
  { roleId: "partner_m_frat_boy", title: "The Frat Boy", line: "Pledged loyalty. To the frat." },
  { roleId: "partner_m_performative_male", title: "The Performative Male", line: "Reads Sally Rooney on the train. Cover facing out." },
  { roleId: "partner_m_car_guy", title: "The Car Guy", line: "Talks about torque. Means it." },
  { roleId: "partner_m_labubu_guy", title: "The Labubu Guy", line: "Collects Labubus. Collects numbers too." },
  { roleId: "partner_m_discord_mod", title: "The Discord Mod", line: "Has power in exactly one server. Uses it." },
];

const girls: CatalogRole[] = [
  { roleId: "partner_f_almond_mom", title: "The Almond Mom", line: "Ate one almond. Felt seen." },
  { roleId: "partner_f_alt_girl", title: "The Alt Girl", line: "Black nails. Blacker intentions." },
  { roleId: "partner_f_yoga_girl", title: "The Yoga Girl", line: "Very flexible. The schedule too." },
  { roleId: "partner_f_pilates_princess", title: "The Pilates Princess", line: "Matching set. Iced matcha. Zero hesitation." },
  { roleId: "partner_f_dubai_matcha_influencer", title: "The Dubai Matcha Influencer", line: "Pistachio matcha, gold flakes, ring light at brunch." },
  { roleId: "partner_f_pick_me", title: "The Pick-Me", line: "Not like other girls. Into other girls’ partners." },
  { roleId: "partner_f_nerd_girl", title: "The Nerd Girl", line: "Corrected the grammar. It worked." },
  { roleId: "partner_f_furry", title: "The Furry", line: "Paws first. Questions later." },
  { roleId: "partner_f_crystal_girl", title: "The Crystal Girl", line: "The quartz was clear. The explanation was not." },
  { roleId: "partner_f_true_crime_obsessive", title: "The True-Crime Obsessive", line: "Knows how to hide a body. And a text thread." },
  { roleId: "partner_f_sorority_girl", title: "The Sorority Girl", line: "Rush week never really ended." },
  { roleId: "partner_f_texas_girl", title: "The Texas Girl", line: "Says “y’all” in a way that’s frankly dangerous." },
  { roleId: "partner_f_one_of_the_boys", title: "One of the Boys", line: "Just one of the boys. Specifically, yours." },
];

const catalogs: Record<Slot, CatalogRole[]> = { type: types, male: guys, female: girls };

export function roleCatalog(slot: Slot) {
  return catalogs[slot].map(({ roleId, title }) => ({ roleId, title: title.replace("{player}", "Player") }));
}

export function roleSchema(slot: Slot) {
  const properties = {
    roleId: { anyOf: [{ type: "string", enum: catalogs[slot].map(entry => entry.roleId) }, { type: "null" }] },
    customTitle: { anyOf: [{ type: "string", minLength: 1, maxLength: maxTitleLength }, { type: "null" }] },
    customLine: { anyOf: [{ type: "string", minLength: 1, maxLength: maxLineLength }, { type: "null" }] },
    match: { type: "string", enum: ["clear", "paired", "weak"] },
    fallbackReason: { anyOf: [{ type: "string", enum: ["no_relevant_detail"] }, { type: "null" }] },
    titleCueRefs: cueSchema,
    lineCueRefs: cueSchema,
  } satisfies Record<keyof RolePick, unknown>;
  return { type: "object", additionalProperties: false, required: Object.keys(properties), properties };
}

const link = /(?:\b(?:https?|ftp|mailto|tel|javascript|data):|\/\/|www\.|@|[\p{L}\p{N}-]+\.[\p{L}]{2,}|(?:\d{1,3}\.){3}\d{1,3})/iu;
const markup = /(?:\]\s*[([]|\*[^*]+\*|_[^_]+_|~~|`|[<>])/u;

// These are narrow format checks. They cannot identify every real name, venue or unsafe claim.
const outsideQuote = /^["'“”‘’«»]|["'“”‘’«»]$/u;
const contact = /(?:\p{Nd}[\s().\p{Pd}]*){7}|\b(?:call|sms|text|fax)\s*:\s*\p{Nd}/iu;
const coordinates = /[-+]?\d{1,3}(?:\.\d+)?\s*°\s*[NSEW]|\b\d{1,3}\.\d+\s*[,;/ ]\s*[-+]?\d{1,3}\.\d+/iu;
const address = /\b\d{1,6}[a-z]?\s+(?:[\p{L}\d.'’-]+\s+){1,6}(?:st(?:reet)?|rd|road|ave(?:nue)?|drive|dr|lane|ln|blvd|boulevard|way|court|ct|place|pl|terrace|highway|hwy)\b/iu;

export function checkPronouns(pool: PartnerPool, copy: string) {
  copy = copy.normalize("NFKC");
  if ((pool === "male" && /\b(she|her|hers|herself)\b/i.test(copy)) ||
      (pool === "female" && /\b(he|him|his|himself)\b/i.test(copy))) {
    throw new Error("Conflicting partner pronouns");
  }
}

// The same parser runs at the transport boundary and again before playback.
// Reject the whole result instead of trimming, truncating or filling in missing lines.
export function readLine(value: unknown, limit = maxLineLength) {
  if (typeof value !== "string" || value.length > limit * 2 ||
    value !== value.trim() || Array.from(value).length > limit || !/\p{L}/u.test(value) ||
    /[\p{Cc}\p{Cf}\p{Cs}\p{Zl}\p{Zp}]/u.test(value) || link.test(value) || markup.test(value)) {
    throw new Error("Invalid Wrapped line");
  }
  // URL parsers also recognize the ideographic and half-width full stops.
  const normalized = value.normalize("NFKC").replace(/\u3002/g, ".");
  if (outsideQuote.test(normalized) || contact.test(normalized) || coordinates.test(normalized) ||
      address.test(normalized) || link.test(normalized) || markup.test(normalized)) {
    throw new Error("Invalid Wrapped line");
  }
  // Catalog descriptions can enter the story only through a validated weak match.
  if (reservedLines.has(keyOf(value))) throw new Error("Repeated Wrapped line");
  return value;
}

// Reject aliases for existing entries. The server and browser own the catalog wording.
export const keyOf = (text: string) => text.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
const catalogRoles = Object.values(catalogs).flat();
const reservedTitles = new Set([...catalogRoles.map(role => role.title), "The Playboy", "The Playgirl", "The Player"].map(keyOf));
const reservedLines = new Set(catalogRoles.map(role => keyOf(role.line)));

export function parseRole(input: unknown, slot: Slot, photos: ReportInput["photos"]): RolePick {
  if (!hasFields(input, roleSchema(slot).required)) throw new Error("Invalid role fields");
  const { roleId, match, fallbackReason } = input;
  const titleCueRefs = parseCueRefs(input.titleCueRefs, photos);
  const lineCueRefs = parseCueRefs(input.lineCueRefs, photos);
  const existing = catalogs[slot].find(role => role.roleId === roleId);
  if (roleId !== null && !existing) throw new Error("Invalid role ID");

  if (match === "weak") {
    if (!existing || fallbackReason !== "no_relevant_detail" || input.customTitle !== null ||
        input.customLine !== null || titleCueRefs.length || lineCueRefs.length) {
      throw new Error("Invalid role fallback");
    }
    return { roleId: existing.roleId, match, fallbackReason, customTitle: null, customLine: null, titleCueRefs, lineCueRefs };
  }

  if ((match !== "clear" && match !== "paired") || fallbackReason !== null || !lineCueRefs.length) {
    throw new Error("Missing role support");
  }
  const customLine = readLine(input.customLine);
  if (existing && input.customTitle !== null) throw new Error("Unexpected custom title");
  const customTitle = existing ? null : readLine(input.customTitle, maxTitleLength);
  if (customTitle && (reservedTitles.has(keyOf(customTitle)) || !titleCueRefs.length)) {
    throw new Error("Invalid new role title");
  }

  // Repeating a motif in several photos does not create a second supporting detail.
  const supporting = existing ? [...titleCueRefs, ...lineCueRefs] : titleCueRefs;
  if (match === "paired" && new Set(supporting.map(ref => ref.detail)).size < 2) {
    throw new Error("Paired role needs different details");
  }
  if (slot !== "type") checkPronouns(slot, [customTitle, customLine].join(" "));

  return { roleId: existing?.roleId ?? null, customTitle, customLine, match, fallbackReason, titleCueRefs, lineCueRefs };
}

// Only call this after validating the entire response. The returned object is safe to pass to the player.
export function resolveRole(role: RolePick, slot: Slot, player: string) {
  const base = catalogs[slot].find(entry => entry.roleId === role.roleId);
  const title = base ? base.title.replace("{player}", player) : role.customTitle;
  const line = role.match === "weak" ? base?.line : role.customLine;
  if (!title || !line) throw new Error("Incomplete role");
  return { title, line };
}

export function roleReferences(role: RolePick, part: "type" | "partner"): PhotoReference[] {
  return [
    ...role.titleCueRefs.map(ref => ({ ...ref, field: part === "type" ? "typeTitle" as const : "partnerTitle" as const })),
    ...role.lineCueRefs.map(ref => ({ ...ref, field: part === "type" ? "typeLine" as const : "partnerLine" as const })),
  ];
}
