import { hasFields, type ReportInput } from "../lib/photo/context.ts";
import { parseSceneReferences, sceneReferenceSchema, type SceneReference } from "../lib/photo/references.ts";
import { checkPronouns, maxLineLength, parseRole, readLine, roleSchema, type PartnerPool, type RolePick } from "./roles.ts";

export const maxVenueLength = 48;
export const maxAlibiLength = 60;

export type SceneWriting = {
  excuse: { firstPersonText: string; readTime: string; reactionLine: string };
  scene: { venue: string; time: string; alibi: string; line: string };
};

export type Candidate = SceneWriting & { role: RolePick; references: SceneReference[] };

const clockPattern = "^([01][0-9]|2[0-3]):[0-5][0-9]$";
const clock = new RegExp(clockPattern);
const clockSchema = { type: "string", pattern: clockPattern };

function minutes(value: unknown): number {
  if (typeof value !== "string" || value.length !== 5 || !clock.test(value)) {
    throw new Error("Invalid scene time");
  }
  return Number(value.slice(0, 2)) * 60 + Number(value.slice(3));
}

// Interpret both clocks on the same timeline, including a receipt just past midnight.
function checkTimes(time: unknown, readTime: unknown) {
  const elapsed = (minutes(readTime) - minutes(time) + 1440) % 1440;
  if (elapsed < 1 || elapsed > 120) throw new Error("Invalid read interval");
}

export function clockText(value: string) {
  const hour = Math.floor(minutes(value) / 60);
  return `${hour % 12 || 12}:${value.slice(3)} ${hour < 12 ? "a.m." : "p.m."}`;
}

function textField(maxLength = maxLineLength) {
  return { type: "string", minLength: 1, maxLength };
}

function closedObject<P extends Record<string, unknown>>(properties: P) {
  return { type: "object", additionalProperties: false, required: Object.keys(properties), properties };
}

const excuseSchema = closedObject({
  firstPersonText: textField(), readTime: clockSchema, reactionLine: textField(),
} satisfies Record<keyof SceneWriting["excuse"], unknown>);

const sceneSchema = closedObject({
  venue: textField(maxVenueLength), time: clockSchema, alibi: textField(maxAlibiLength), line: textField(),
} satisfies Record<keyof SceneWriting["scene"], unknown>);

export function candidateSchema(pool: PartnerPool) {
  return closedObject({
    role: roleSchema(pool), excuse: excuseSchema, scene: sceneSchema,
    references: sceneReferenceSchema,
  } satisfies Record<keyof Candidate, unknown>);
}

export function parseCandidate(input: unknown, pool: PartnerPool, photos: ReportInput["photos"]): Candidate {
  if (!hasFields(input, candidateSchema(pool).required)) throw new Error("Invalid candidate fields");
  const { excuse, scene } = input;
  if (!hasFields(excuse, excuseSchema.required) || !hasFields(scene, sceneSchema.required)) {
    throw new Error("Invalid scene fields");
  }
  const { time } = scene;
  const { readTime } = excuse;
  if (typeof time !== "string" || typeof readTime !== "string") throw new Error("Invalid scene clocks");
  checkTimes(time, readTime);
  const firstPersonText = readLine(excuse.firstPersonText);
  if (!/\b(?:i|me|my|mine|myself|we|us|our|ours|ourselves)\b/iu.test(firstPersonText)) {
    throw new Error("Missing first-person excuse");
  }
  const reactionLine = readLine(excuse.reactionLine);
  const venue = readLine(scene.venue, maxVenueLength);
  const alibi = readLine(scene.alibi, maxAlibiLength);
  const line = readLine(scene.line);
  checkPronouns(pool, [firstPersonText, reactionLine, venue, alibi, line].join(" "));
  return {
    role: parseRole(input.role, pool, photos),
    excuse: { firstPersonText, readTime, reactionLine },
    scene: { venue, time, alibi, line },
    references: parseSceneReferences(input.references, photos),
  };
}

// Presentation owns the surrounding quotes and clock punctuation on every surface.
export function sceneCopy({ excuse, scene }: SceneWriting) {
  const receipt = `Read ${clockText(excuse.readTime)}`;
  const time = clockText(scene.time);
  const alibi = `“${scene.alibi}”`;
  return {
    reply: `“${excuse.firstPersonText}”`, receipt, reaction: excuse.reactionLine,
    venue: scene.venue, time, alibi, payoff: scene.line,
    excuseCaption: `${receipt} · ${excuse.reactionLine}`,
    sceneCaption: `${time} · Alibi: ${alibi} · ${scene.line}`,
  };
}
