import {
  arrangementLabel, arrangementLimit, customIds, customLabel, customLabelLength, customLabelPattern, featureIds,
  featureNames, objectIds, relations,
} from "./calibration.ts";
import { hasFields, type FrameSummary, type ReportInput } from "./context.ts";
import { photoLimit } from "./edition.ts";

const visibilityThreshold = 0.8;
const confidence = { type: "number", minimum: 0, maximum: 1 };
const endpoints = [...objectIds, ...customIds];
// Three directional relations and one symmetric relation per distinct pair.
const pairLimit = endpoints.length * (endpoints.length - 1) * (relations.length - 0.5);

function closedObject<T extends Record<string, unknown>>(properties: T) {
  return { type: "object", additionalProperties: false, required: Object.keys(properties), properties };
}

// One entry per photo in the same structured reply as the story.
export const observationSchema = closedObject({
  photo: { type: "integer", minimum: 1, maximum: photoLimit },
  imageQuality: { type: "string", enum: ["adequate", "insufficient"] },
  features: {
    type: "array", maxItems: featureIds.length,
    items: closedObject({ id: { type: "string", enum: featureIds }, confidence }),
  },
  customObjects: {
    type: "array", maxItems: customIds.length,
    items: closedObject({
      id: { type: "string", enum: customIds },
      label: { type: "string", minLength: 1, maxLength: customLabelLength, pattern: customLabelPattern.source },
      confidence,
    }),
  },
  arrangements: {
    type: "array", maxItems: arrangementLimit,
    items: closedObject({
      item: { type: "string", enum: endpoints },
      relation: { type: "string", enum: relations },
      anchor: { type: "string", enum: endpoints },
      confidence,
    }),
  },
});

function readConfidence(value: unknown) {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0 || value > 1) {
    throw new Error("Invalid observation confidence");
  }
  return value;
}

function readArrangements(input: unknown, objects: Map<string, string>, present: Set<string>) {
  const schema = observationSchema.properties.arrangements;
  // The writer gets eight slots. Still validate every candidate in older, larger replies before ranking.
  if (!Array.isArray(input) || input.length > pairLimit) throw new Error("Invalid photo arrangements");
  const seen = new Set<string>();
  const supported: { label: string; confidence: number }[] = [];
  for (const row of input) {
    if (!hasFields(row, schema.items.required)) throw new Error("Invalid arrangement fields");
    const item = typeof row.item === "string" && objects.get(row.item);
    const anchor = typeof row.anchor === "string" && objects.get(row.anchor);
    const relation = relations.find(value => value === row.relation);
    if (!item || !anchor || item === anchor || !relation) throw new Error("Invalid photo arrangement");
    const confidence = readConfidence(row.confidence);
    const label = arrangementLabel(item, relation, anchor);
    if (seen.has(label)) throw new Error("Repeated photo arrangement");
    seen.add(label);
    if (confidence >= visibilityThreshold && present.has(item) && present.has(anchor)) {
      supported.push({ label, confidence });
    }
  }
  // Check every row first. Unsupported relationships never consume one of the eight slots.
  return supported.sort((a, b) => b.confidence - a.confidence || (a.label < b.label ? -1 : a.label > b.label ? 1 : 0))
    .slice(0, arrangementLimit).map(row => row.label);
}

function readPhoto(input: unknown, position: number, name: string): string[] {
  const { imageQuality, features, customObjects } = observationSchema.properties;
  if (!hasFields(input, observationSchema.required) || input.photo !== position ||
      !imageQuality.enum.some(value => value === input.imageQuality) ||
      !Array.isArray(input.features) || input.features.length > features.maxItems ||
      !Array.isArray(input.customObjects) || input.customObjects.length > customObjects.maxItems) {
    throw new Error("Invalid photo observations");
  }
  const adequate = input.imageQuality === "adequate";
  const seen = new Set<string>();
  const present = new Set<string>();
  for (const row of input.features) {
    if (!hasFields(row, features.items.required)) throw new Error("Invalid feature fields");
    const id = featureIds.find(id => id === row.id);
    if (!id || seen.has(id)) throw new Error("Invalid photo feature");
    seen.add(id);
    if (readConfidence(row.confidence) >= visibilityThreshold && adequate) present.add(featureNames[id]);
  }

  // Missing known objects can never support a pair. Custom IDs exist only in this photo.
  const objects = new Map<string, string>(objectIds.map(id => [id, featureNames[id]]));
  const custom = new Set<string>();
  for (const row of input.customObjects) {
    if (!hasFields(row, customObjects.items.required)) throw new Error("Invalid custom object fields");
    const id = customIds.find(id => id === row.id);
    const label = customLabel(row.label, name);
    if (!id || objects.has(id) || !label || custom.has(label)) throw new Error("Invalid custom object");
    objects.set(id, label);
    custom.add(label);
    if (readConfidence(row.confidence) >= visibilityThreshold && adequate) present.add(label);
  }

  const arrangements = readArrangements(input.arrangements, objects, present);
  const ordered = [...featureIds.map(id => featureNames[id]), ...custom].filter(label => present.has(label));
  return [...ordered, ...arrangements];
}

export function parseObservations(input: unknown, frames: FrameSummary[], name: string): ReportInput["photos"] {
  if (!Array.isArray(input) || input.length !== frames.length || !frames.length || frames.length > photoLimit) {
    throw new Error("Invalid observation batch");
  }
  return frames.map((frame, index) => ({
    frame, receipt: { observations: readPhoto(input[index], index + 1, name) },
  }));
}
