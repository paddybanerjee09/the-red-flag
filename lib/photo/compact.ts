import { keyOf, maxLineLength, maxTitleLength, roleCatalog, type PartnerPool } from "../../app/roles.ts";
import { maxAlibiLength, maxVenueLength } from "../../app/scene.ts";
import { reportVersion, storyCatalog } from "../../app/story.ts";
import { customLabel, featureIds, featureNames } from "./calibration.ts";
import { hasFields, type FrameSummary, type QuizSummary } from "./context.ts";
import { photoLimit } from "./edition.ts";
import { validateReply } from "./reply.ts";

export const compactEffort = "medium";

function object<T extends Record<string, unknown>>(properties: T) {
  return { type: "object", additionalProperties: false, required: Object.keys(properties), properties };
}

const integer = (minimum: number, maximum: number) => ({ type: "integer", minimum, maximum });
const text = (maxLength = maxLineLength) => ({ type: "string", minLength: 1, maxLength });
const sentence = { ...text(), pattern: "[.!?]$" };

// The opener may contrast two frames. Later cards focus on a single moment.
type SourceUse = "opener" | "required" | "optional";
function photoSources(count: number, use: SourceUse) {
  return {
    type: "array", minItems: use === "optional" ? 0 : 1,
    maxItems: use === "opener" ? Math.min(count, 2) : 1, items: integer(1, count),
  };
}

const observation = object({
  context: { type: "string", enum: ["framing", "brightness"] },
  detail: { anyOf: [text(32), { type: "null" }] },
  confidence: { type: "number", minimum: 0, maximum: 1 },
});

// The provider describes each frame once. All subsequent references are bounded
// positions, so the writer never has to reproduce a formatted observation label.
export function compactSchema(quiz: QuizSummary, count: number) {
  if (!Number.isInteger(count) || count < 1 || count > photoLimit) throw new Error("Invalid photo count");
  const role = (description: string) => object({
    photos: photoSources(count, "required"),
    title: {
      ...text(maxTitleLength),
      description: "A familiar human type starting with The. Use ordinary words people actually say. No invented jobs or labels for props.",
    },
    line: { ...sentence, description },
  });
  const line = (description: string, use: SourceUse = "optional", limit?: number) => object({
    photos: photoSources(count, use), text: { ...(limit ? text(limit) : sentence), description },
  });
  const candidate = object({
    reply: line("Answer who was that?? Start with I or We. Say how you know them in a few casual words. No names. Let one word slip."),
    reaction: line("Give a deadpan response to what the sender accidentally admitted. No quoting, grammar commentary or photos. Under twelve words."),
    venue: line("A public place that fits the excuse and the photo. Avoid defaulting to cafés.", "optional", maxVenueLength),
    checkInMinute: integer(0, 1439), minutesUntilRead: integer(1, 120),
    alibi: line("Their excuse as one simple phrase in three to six English words. No punctuation or names.", "optional", maxAlibiLength),
    payoff: line("What would be perfectly normal on a date here but absurd on this errand? Show it happening.", "required"),
    role: role("A fresh habit that makes this person a perfect match. Leave the venue behind. Never reuse the check-in joke."),
  });
  const pools = Object.keys(storyCatalog(quiz.attraction).partners);
  const partners = object({
    ...Object.fromEntries(pools.map(pool => [pool, candidate])),
    ...(pools.length === 2 ? { best: { type: "string", enum: pools } } : {}),
  });
  const score = integer(0, 100);
  return object({
    observations: { type: "array", minItems: count, maxItems: count, items: observation },
    report: object({
      // Write the scene before judging its plausibility.
      score, scoreLine: line("The biggest gap between looking casual and the effort it took. One concrete detail, then a punchline.", "opener"),
      partners,
      caught: score, caughtLine: line("Use a different picture if available. One small, embarrassing way the secret would get out."),
      credibility: score,
      credibilityLine: line(pools.length === 2
        ? "The viewer sees ONE excuse only. Make the same dry joke work for either. Never mention options, alternatives, both or two excuses."
        : "One dry joke about the excuse itself. No score explanation. No props."),
      type: role("Show a familiar dating habit taken too far. The photo is the inspiration. Do not just describe the pose."),
    }),
  });
}

function invalid(): never {
  throw new Error("Invalid compact report");
}

function checkFields(value: unknown, schema: { required: string[] }) {
  if (!hasFields(value, schema.required)) invalid();
  return value;
}

// Luna sometimes uses Unicode line or paragraph separators to wrap a sentence.
// Preserve word boundaries before the ordinary name, contact and markup checks.
// Reject control characters, invisible formatting and unpaired surrogates.
function writing(raw: unknown) {
  if (typeof raw !== "string" || /[\p{Cc}\p{Cf}\p{Cs}]/u.test(raw)) invalid();
  return raw.replace(/[\u2028\u2029]/gu, " ").replace(/ {2,}/g, " ").trim()
    .replace(/^(?:"(.+)"|“(.+)”|'(.+)'|‘(.+)’)$/u, "$1$2$3$4").trim();
}

// A string that runs into a provider length cap can still be valid JSON.
// Withhold unfinished prose rather than supplying the missing words.
function prose(raw: unknown) {
  const value = writing(raw);
  if (!/[^\s.,;:!?…–—-][.!?]$/u.test(value) || /\b(?:a|an|the|and|or|but)[.!?]$/iu.test(value)) invalid();
  return value;
}

function clock(minute: number) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return pad(Math.floor(minute / 60) % 24) + ":" + pad(minute % 60);
}

function readObservation(value: unknown, frame: FrameSummary, photo: number, name: string) {
  const { context, detail, confidence } = checkFields(value, observation);
  if ((context !== "framing" && context !== "brightness") ||
      (detail !== null && (typeof detail !== "string" || !detail || Array.from(detail).length > 32)) ||
      typeof confidence !== "number" || !Number.isFinite(confidence) || confidence < 0 || confidence > 1) invalid();

  // An optional, uncertain or inadmissible noun never reaches playback. The
  // writer also cites a known property of the same frame for this case.
  const label = confidence >= 0.8 && detail ? detail.trim() : "";
  const id = featureIds.find(key => key === label || featureNames[key].toLowerCase() === label.toLowerCase());
  const custom = id ? null : customLabel(label, name);
  const known = context === "brightness" ? frame.brightness + " brightness" : frame.framing + " framing";
  return {
    cue: { photo, detail: id ? featureNames[id] : custom ?? known[0].toUpperCase() + known.slice(1) },
    observation: {
      photo, imageQuality: id || custom ? "adequate" : "insufficient",
      features: id ? [{ id, confidence }] : [],
      customObjects: custom ? [{ id: "custom_1", label: custom, confidence }] : [],
      arrangements: [],
    },
  };
}

// Expand into the same checked browser contract as the offline rehearsal.
// No replacement scores, captions or candidate choices are generated here.
export function expandCompact(value: unknown, quiz: QuizSummary, frames: FrameSummary[]) {
  const schema = compactSchema(quiz, frames.length);
  const outer = checkFields(value, schema);
  if (!Array.isArray(outer.observations) || outer.observations.length !== frames.length) invalid();
  const rows = outer.observations.map((v, i) => readObservation(v, frames[i], i + 1, quiz.name));
  const report = checkFields(outer.report, schema.properties.report);
  const partners = checkFields(report.partners, schema.properties.report.properties.partners);

  function sources(photos: unknown, use: SourceUse) {
    const { minItems, maxItems } = photoSources(rows.length, use);
    if (!Array.isArray(photos) || photos.length < minItems || photos.length > maxItems) invalid();
    return Array.from(new Set(photos), photo => {
      if (typeof photo !== "number" || !Number.isInteger(photo) || !rows[photo - 1]) invalid();
      return rows[photo - 1].cue;
    });
  }

  function line(value: unknown, field: string, use: SourceUse = "optional") {
    if (!hasFields(value, ["text", "photos"])) invalid();
    return {
      text: field === "venue" || field === "alibi" ? writing(value.text) : prose(value.text),
      refs: sources(value.photos, use).map(cue => ({ ...cue, field })),
    };
  }

  function role(value: unknown, slot: "type" | PartnerPool) {
    if (!hasFields(value, ["title", "line", "photos"])) invalid();
    const title = writing(value.title);
    const existing = roleCatalog(slot).find(r => keyOf(r.title) === keyOf(title) || r.roleId === title);
    const refs = sources(value.photos, "required");
    return {
      roleId: existing?.roleId ?? null, customTitle: existing ? null : title,
      customLine: prose(value.line), titleCueRefs: refs, lineCueRefs: refs,
      match: "clear", fallbackReason: null,
    };
  }

  function candidate(pool: PartnerPool) {
    const v = partners[pool];
    if (!hasFields(v, ["role", "reply", "reaction", "venue", "checkInMinute", "minutesUntilRead", "alibi", "payoff"])) invalid();
    const { checkInMinute: start, minutesUntilRead: delay } = v;
    if (typeof start !== "number" || !Number.isInteger(start) || start < 0 || start > 1439 ||
        typeof delay !== "number" || !Number.isInteger(delay) || delay < 1 || delay > 120) invalid();
    const reply = line(v.reply, "excuse");
    const reaction = line(v.reaction, "reactionLine");
    const venue = line(v.venue, "venue");
    const alibi = line(v.alibi, "alibi");
    const payoff = line(v.payoff, "sceneLine", "required");
    return {
      role: role(v.role, pool),
      excuse: { firstPersonText: reply.text, reactionLine: reaction.text, readTime: clock(start + delay) },
      scene: { venue: venue.text, time: clock(start), alibi: alibi.text, line: payoff.text },
      references: [reply, reaction, venue, alibi, payoff].flatMap(field => field.refs),
    };
  }

  const score = line(report.scoreLine, "scoreLine", "opener");
  const caught = line(report.caughtLine, "caughtLine");
  const credibility = line(report.credibilityLine, "credibilityLine");
  return validateReply({
    observations: rows.map(row => row.observation),
    report: {
      version: reportVersion, score: report.score, caught: report.caught, credibility: report.credibility,
      scoreLine: score.text, caughtLine: caught.text, credibilityLine: credibility.text,
      references: [...score.refs, ...caught.refs, ...credibility.refs], type: role(report.type, "type"),
      partners: {
        ...(Object.hasOwn(partners, "male") && { male: candidate("male") }),
        ...(Object.hasOwn(partners, "female") && { female: candidate("female") }),
        ...(Object.hasOwn(partners, "best") && { best: partners.best }),
      },
    },
  }, quiz, frames);
}
