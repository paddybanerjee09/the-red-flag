import { candidateSchema, parseCandidate, type Candidate, type SceneWriting } from "./scene.ts";
import { hasFields, type ReportInput } from "../lib/photo/context.ts";
import {
  checkPhotoNumbers, groupReferences, parseReferences, referenceSchema,
  type CueRef, type SharedReference, type StorySources,
} from "../lib/photo/references.ts";
import {
  keyOf, maxLineLength, parseRole, readLine, resolveRole, roleCatalog, roleReferences, roleSchema,
  type PartnerPool, type RolePick,
} from "./roles.ts";

export { maxLineLength } from "./roles.ts";

export const reportVersion = 2;

type GameResults = {
  score: number;
  scoreLine: string;
  caught: number;
  caughtLine: string;
  credibility: number;
  credibilityLine: string;
};

export type StoryPicks = GameResults & {
  version: typeof reportVersion;
  references: SharedReference[];
  type: RolePick;
  partners:
    | { male: Candidate; female?: never; best?: never }
    | { female: Candidate; male?: never; best?: never }
    | { male: Candidate; female: Candidate; best: PartnerPool };
};

export type Story = GameResults & SceneWriting & {
  version: typeof reportVersion;
  sources: StorySources;
  type: { title: string; line: string };
  partner: { title: string; line: string };
};

// Use the same request shape for the writing catalog, structured output and parser.
function requestedPartners<T>(attraction: string, candidate: (pool: PartnerPool) => T) {
  switch (attraction) {
    case "Male": return { male: candidate("male") };
    case "Female": return { female: candidate("female") };
    case "Both":
    case "Other": return { male: candidate("male"), female: candidate("female") };
    default: throw new Error("Invalid attraction");
  }
}

export function storyCatalog(attraction: string) {
  return { type: roleCatalog("type"), partners: requestedPartners(attraction, roleCatalog) };
}

export function storySchema(attraction: string) {
  const integer = (maximum: number) => ({ type: "integer", minimum: 0, maximum });
  const line = { type: "string", minLength: 1, maxLength: maxLineLength };
  const candidates = requestedPartners(attraction, candidateSchema);
  const partners = candidates.male && candidates.female
    ? { ...candidates, best: { type: "string", enum: ["male", "female"] } }
    : candidates;
  const properties = {
    version: { type: "integer", enum: [reportVersion] },
    references: referenceSchema,
    score: integer(100), scoreLine: line,
    caught: integer(100), caughtLine: line,
    credibility: integer(100), credibilityLine: line,
    type: roleSchema("type"),
    partners: { type: "object", additionalProperties: false, required: Object.keys(partners), properties: partners },
  } satisfies Record<keyof StoryPicks, unknown>;
  return { type: "object", additionalProperties: false, required: Object.keys(properties), properties };
}

// Keep the supplied name out of generated copy, including the unused candidate
// and exports that hide the name. Compare whole words without interpreting the name as a pattern.
function words(value: string) {
  return value.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}\p{M}]+/gu, " ").trim();
}

function checkWriting(picks: StoryPicks, subject: string) {
  const name = words(subject);
  const seen = new Set<string>();
  function check(line: string, refs: CueRef[]) {
    if (name.length > 1 && (" " + words(line) + " ").includes(" " + name + " ")) {
      throw new Error("Subject in generated copy");
    }
    const key = keyOf(line);
    if (seen.has(key)) throw new Error("Repeated Wrapped line");
    seen.add(key);
    checkPhotoNumbers(line, refs);
  }
  function checkRole(role: RolePick) {
    // Catalog titles can legitimately match across pools. Fallback descriptions
    // are reserved by readLine, so only original writing needs checking here.
    if (role.customTitle) check(role.customTitle, role.titleCueRefs);
    if (role.customLine) check(role.customLine, role.lineCueRefs);
  }
  for (const field of ["scoreLine", "caughtLine", "credibilityLine"] as const) {
    check(picks[field], picks.references.filter(ref => ref.field === field));
  }
  checkRole(picks.type);
  for (const candidate of [picks.partners.male, picks.partners.female]) {
    if (!candidate) continue;
    const { role, excuse, scene, references } = candidate;
    checkRole(role);
    check(excuse.firstPersonText, references.filter(ref => ref.field === "excuse"));
    check(excuse.reactionLine, references.filter(ref => ref.field === "reactionLine"));
    check(scene.venue, references.filter(ref => ref.field === "venue"));
    check(scene.alibi, references.filter(ref => ref.field === "alibi"));
    check(scene.line, references.filter(ref => ref.field === "sceneLine"));
  }
}

export function parsePicks(input: unknown, photos: ReportInput["photos"], attraction: string, subject = ""): StoryPicks {
  const { required, properties } = storySchema(attraction);
  if (!hasFields(input, required) || input.version !== reportVersion) throw new Error("Invalid Wrapped fields");
  const raw = input.partners;
  if (!hasFields(raw, properties.partners.required)) throw new Error("Invalid partner candidates");
  const integer = (key: "score" | "caught" | "credibility") => {
    const value = input[key];
    const { minimum, maximum } = properties[key];
    if (typeof value !== "number" || !Number.isInteger(value) || value < minimum || value > maximum) {
      throw new Error("Invalid Wrapped value");
    }
    return value;
  };
  const scoreLine = readLine(input.scoreLine);
  const caughtLine = readLine(input.caughtLine);
  const credibilityLine = readLine(input.credibilityLine);
  const type = parseRole(input.type, "type", photos);
  const candidates = requestedPartners(attraction, pool => parseCandidate(raw[pool], pool, photos));
  let partners: StoryPicks["partners"];
  if (candidates.male && candidates.female) {
    if (raw.best !== "male" && raw.best !== "female") throw new Error("Invalid partner preference");
    partners = { ...candidates, best: raw.best };
  } else {
    partners = candidates;
  }

  const picks: StoryPicks = {
    version: reportVersion,
    references: parseReferences(input.references, photos),
    score: integer("score"), scoreLine,
    caught: integer("caught"), caughtLine,
    credibility: integer("credibility"), credibilityLine,
    type, partners,
  };

  checkWriting(picks, subject);
  return picks;
}

function choosePartner(partners: StoryPicks["partners"]): [PartnerPool, Candidate] {
  if (partners.best) return [partners.best, partners[partners.best]];
  return partners.male ? ["male", partners.male] : ["female", partners.female];
}

export function makeStory(
  input: unknown, gender: string, attraction: string, photos: ReportInput["photos"], subject = "",
): Story {
  const { type, partners, references, ...results } = parsePicks(input, photos, attraction, subject);
  const player = gender === "Male" ? "Playboy" : gender === "Female" ? "Playgirl" : gender === "Other" ? "Player" : null;
  if (!player) throw new Error("Invalid gender");
  const [pool, selected] = choosePartner(partners);

  return {
    ...results,
    sources: groupReferences([
      ...references, ...selected.references, ...roleReferences(type, "type"), ...roleReferences(selected.role, "partner"),
    ]),
    excuse: selected.excuse,
    scene: selected.scene,
    type: resolveRole(type, "type", player),
    partner: resolveRole(selected.role, pool, player),
  };
}

// Labels only. These categories have no generated result.
export const premium = [
  { id: "physiology", title: "Physiological tests" },
  { id: "couple", title: "Couple prediction" },
  { id: "apps", title: "Hinge extension" },
];
