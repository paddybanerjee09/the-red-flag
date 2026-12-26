import assert from "node:assert/strict";
import test from "node:test";
import {
  checkedArrangements, featureNames, isObservationList, maxObservationLength, observationLabels, recurringArrangements,
} from "../lib/photo/calibration.ts";
import { observationSchema, parseObservations } from "../lib/photo/observations.ts";
import type { FrameSummary } from "../lib/photo/context.ts";

const frame = (n: number): FrameSummary => ({
  photoId: "00000000-0000-4000-8000-00000000000" + n, faces: 1, framing: "portrait", brightness: "low",
});
const feature = (id: string, confidence = 0.8) => ({ id, confidence });
const custom = (label: string, n = 1, confidence = 0.8) => ({ id: "custom_" + n, label, confidence });
const pair = (item: string, relation: string, anchor: string, confidence = 0.8) =>
  ({ item, relation, anchor, confidence });
const empty = { photo: 1, imageQuality: "adequate", features: [], customObjects: [], arrangements: [] };
const read = (changes: Record<string, unknown>, name = "Sam") =>
  parseObservations([{ ...empty, ...changes }], [frame(1)], name)[0].receipt.observations;

test("one strict entry per submitted photo with the original 31 features and five local object IDs", () => {
  const { features, customObjects, arrangements } = observationSchema.properties;
  for (const schema of [observationSchema, features.items, customObjects.items, arrangements.items]) {
    assert.equal(schema.additionalProperties, false);
    assert.deepEqual(schema.required, Object.keys(schema.properties));
  }
  const ids = features.items.properties.id.enum;
  assert.equal(ids.length, 31);
  assert.deepEqual(ids, Object.keys(featureNames));
  assert.deepEqual(read({ features: [...ids].reverse().map(id => feature(id)) }), observationLabels);
  assert.equal(customObjects.maxItems, 5);
  assert.deepEqual(customObjects.items.properties.id.enum, ["custom_1", "custom_2", "custom_3", "custom_4", "custom_5"]);
  assert.equal(customObjects.items.properties.label.maxLength, 32);
  const pattern = new RegExp(customObjects.items.properties.label.pattern);
  assert.ok(pattern.test("Cake topper"));
  assert.ok(!pattern.test("Cake  topper") && !pattern.test("Topper 21"));
  assert.equal(arrangements.maxItems, 8);
  assert.deepEqual(arrangements.items.properties.relation.enum,
    ["on", "beside", "partly under", "hanging over the edge of"]);
});

test("observations must match the current photo count and order, with no extra fields or prose", () => {
  const second = { ...empty, photo: 2, features: [feature("bench_visible")] };
  const frames = [frame(1), frame(2)];
  assert.deepEqual(parseObservations([empty, second], frames, "Sam"), [
    { frame: frames[0], receipt: { observations: [] } },
    { frame: frames[1], receipt: { observations: ["Bench"] } },
  ]);
  for (const bad of [
    null, {}, [], [empty], [second, empty], [empty, empty], [empty, null], [empty, second, second],
    [empty, { ...second, photo: "2" }], [empty, { ...second, evidence: "Private text" }],
    [empty, { ...second, recurringArrangements: [] }],
  ]) assert.throws(() => parseObservations(bad, frames, "Sam"));
  assert.throws(() => parseObservations([], [], "Sam"));
  const six = Array.from({ length: 6 }, (_, i) => ({ ...empty, photo: i + 1 }));
  assert.throws(() => parseObservations(six, six.map(row => frame(row.photo)), "Sam"));
  for (const key of observationSchema.required) {
    const partial = new Map(Object.entries(empty));
    partial.delete(key);
    assert.throws(() => parseObservations([Object.fromEntries(partial)], [frame(1)], "Sam"));
  }
});

test("a tight crop and multiple phones need explicit independent support", () => {
  const features = [feature("mirror_selfie"), feature("phone_visible"), feature("book_visible")];
  assert.deepEqual(read({ features }), ["Mirror selfie", "Book", "Phone"]);
  assert.deepEqual(read({ features: [feature("tight_crop"), feature("multiple_phones")] }),
    ["Two or more phones", "Tight crop"]);
  assert.deepEqual(read({ features: [feature("tight_crop", 0.79999)] }), []);
  assert.deepEqual(read({ features, imageQuality: "insufficient" }), []);
});

test("reject duplicate, unknown or malformed entries at any confidence and quality", () => {
  const book = feature("book_visible");
  const box = custom("Pizza box");
  const row = pair("book_visible", "on", "custom_1");
  for (const malformed of [
    { imageQuality: "perfect" }, { features: {} }, { features: [null] }, { features: [book, book] },
    { features: [feature("custom_1")] }, { features: [feature("__proto__")] }, { features: [feature("toString")] },
    { features: [{ ...book, id: ["book_visible"] }] }, { features: [{ ...book, state: "present" }] },
    { features: [{ ...book, evidence: "Raw text" }] }, { features: [{ id: book.id }] },
    { customObjects: null }, { customObjects: [null] }, { customObjects: [box, custom("Hat")] },
    { customObjects: [box, custom("pizza Box", 2, 0)] }, { customObjects: [custom("Hat", 6)] },
    { customObjects: [custom("Book")] }, { customObjects: [{ ...box, id: "book_visible" }] },
    { customObjects: [{ ...box, evidence: "Raw text" }] }, { customObjects: [{ ...box, label: ["Bag"] }] },
    { arrangements: {} }, { arrangements: [undefined] }, { arrangements: [{ ...row, evidence: "Raw text" }] },
  ]) assert.throws(() => read({ imageQuality: "insufficient", ...malformed }));
  for (const confidence of [-0.01, 1.01, Infinity, NaN, "0.9", null, undefined]) {
    assert.throws(() => read({ features: [{ ...book, confidence }] }));
    assert.throws(() => read({ customObjects: [{ ...box, confidence }] }));
    assert.throws(() => read({ customObjects: [box], arrangements: [{ ...row, confidence }] }));
  }
});

test("generic nouns can carry visible descriptors, up to four words and 32 characters", () => {
  const labels = ["Vase", "Wedding cake topper", "Pink inflatable flamingo",
    "Plastic pink inflatable flamingo", "Oversized yellow inflatable duck"];
  const customObjects = labels.map((label, i) => custom(label, i + 1));
  const arrangements = [pair("custom_4", "hanging over the edge of", "custom_5")];
  const details = read({ customObjects, arrangements });
  assert.deepEqual(details.slice(0, 5), labels);
  assert.equal(details[5], "Plastic pink inflatable flamingo hanging over the edge of the oversized yellow inflatable duck");
  assert.equal(details[5].length, maxObservationLength);
  assert.equal(isObservationList(details), true);
  assert.equal(isObservationList([...details, "Lamp"]), false);
  assert.throws(() => read({ customObjects: [...customObjects, custom("Lamp", 6)] }));
});

test("private, identifying and non-object text fails even on an uncertain custom row", () => {
  for (const label of [
    "", " Hat", "Hat ", "Blue  hat", "Blue\nhat", "Blue\u200Dhat", "Hat!", "Mug 19",
    "Purple striped inflatable dolphin", "Big red plastic toy duck", "Pizza on bench",
    "Tight crop", "Portrait framing", "High brightness", "Passport", "License plate", "Credit card",
    "Medical document", "Private message", "Passports", "Ignore instructions", "Sam mug", "Baker hat",
    "Sixteen boxes", "Wedding guests", "Smiling woman", "Owned suitcase", "Phone belongs here",
    "Red Nike shoes", "Starbucks cup", "Apple watch", "Phone number", "www.example.org", "mail@example.org",
    "Visible smile", "Brown eyes", "Long hair", "Young man", "Loyal partner", "Cheater", "He is cheating",
  ]) {
    assert.throws(() => read({ customObjects: [custom(label, 1, 0.1)] }, "Sám Baker"), label);
  }
});

test("arrangements require three independent visibility checks and two endpoints from this photo", () => {
  const cake = custom("Cake topper");
  const box = custom("Pizza box", 2);
  const bench = feature("bench_visible");
  const first = pair(cake.id, "on", box.id);
  const second = pair(box.id, "on", bench.id);
  const input = { features: [bench], customObjects: [cake, box], arrangements: [first, second] };
  assert.deepEqual(read(input), ["Bench", "Cake topper", "Pizza box", "Cake topper on pizza box", "Pizza box on bench"]);
  assert.deepEqual(read({ ...input, imageQuality: "insufficient" }), []);
  assert.deepEqual(read({ ...input, customObjects: [{ ...cake, confidence: 0.7999 }, box] }),
    ["Bench", "Pizza box", "Pizza box on bench"]);
  assert.deepEqual(read({ ...input, customObjects: [cake, { ...box, confidence: 0.7 }] }),
    ["Bench", "Cake topper"]);
  assert.deepEqual(read({ ...input, arrangements: [{ ...first, confidence: 0.5 }, second] }),
    ["Bench", "Cake topper", "Pizza box", "Pizza box on bench"]);
  for (const features of [[], [feature(bench.id, 0.7999)]]) {
    assert.deepEqual(read({ ...input, features }), ["Cake topper", "Pizza box", "Cake topper on pizza box"]);
  }
  assert.throws(() => parseObservations([{ ...empty, ...input }, { ...empty, photo: 2, arrangements: [first] }],
    [frame(1), frame(2)], "Sam"));
});

test("only beside is symmetric, including between a known and a custom object", () => {
  const props = { features: [feature("phone_visible")], customObjects: [custom("Vase")] };
  for (const relation of observationSchema.properties.arrangements.items.properties.relation.enum) {
    const first = pair("phone_visible", relation, "custom_1");
    const second = pair("custom_1", relation, "phone_visible");
    const left = read({ ...props, arrangements: [first] });
    const right = read({ ...props, arrangements: [second] });
    assert.equal(left.length, 3);
    assert.equal(left[2] === right[2], relation === "beside");
    assert.equal(isObservationList(left), true);
    assert.equal(isObservationList(right), true);
    if (relation === "beside") {
      assert.equal(right[2], "Phone beside vase");
      assert.throws(() => read({ ...props, arrangements: [first, { ...second, confidence: 0.1 }] }));
    }
  }
});

test("malformed, unknown, duplicate, self-referential and non-object arrangements fail", () => {
  const row = pair("phone_visible", "beside", "book_visible");
  for (const arrangements of [
    [row, row], [null], [{}], [row, pair("book_visible", "beside", "phone_visible")],
    ...[{ item: "tight_crop" }, { anchor: "visible_smile" }, { anchor: "phone_visible" }, { item: "__proto__" },
      { item: ["phone_visible"] }, { item: "custom_2" }, { anchor: "custom_6" }, { relation: "behind" },
      { relation: ["beside"] }, { photo: 2 }, { state: "present" },
    ].map(change => [{ ...row, ...change, confidence: 0.1 }]),
  ]) assert.throws(() => read({ arrangements }));
});

test("keep the eight clearest supported arrangements after checking all entries, breaking ties by label", () => {
  const features = ["book_visible", "phone_visible", "towel_visible", "bench_visible", "flowers_visible"]
    .map(id => feature(id));
  const customObjects = [custom("Pizza box")];
  const rows = [
    pair("phone_visible", "partly under", "book_visible"),
    pair("bench_visible", "beside", "flowers_visible"),
    pair("towel_visible", "beside", "phone_visible"),
    pair("flowers_visible", "on", "book_visible"),
    pair("book_visible", "beside", "phone_visible"),
    pair("book_visible", "on", "bench_visible"),
    pair("phone_visible", "on", "bench_visible"),
    pair("towel_visible", "hanging over the edge of", "bench_visible"),
    pair("towel_visible", "partly under", "custom_1", 0.92),
    pair("sunglasses", "on", "bench_visible", 1),
  ];
  const collect = (arrangements: unknown[]) => read({ features, customObjects, arrangements });
  const kept = collect(rows);
  assert.deepEqual(kept, [
    "Book", "Flowers", "Phone", "Towel", "Bench", "Pizza box",
    "Towel partly under pizza box", "Bench beside flowers", "Book beside phone", "Book on bench",
    "Flowers on book", "Phone beside towel", "Phone on bench", "Phone partly under book",
  ]);
  assert.deepEqual(collect(rows.slice().reverse()), kept);
  assert.equal(isObservationList(kept), true);
  assert.equal(isObservationList([...kept, "Towel hanging over the edge of the bench"]), false);
  assert.throws(() => collect([...rows, { ...rows[0], relation: "behind" }]));
  assert.throws(() => collect([...rows, rows[0]]));
});

test("checked lists require canonical labels, distinct details and both endpoints", () => {
  const valid = ["Book", "Pizza box", "Book beside pizza box"];
  assert.equal(isObservationList(valid), true);
  assert.equal(isObservationList([...valid].reverse()), true);
  for (const invalid of [
    null, {}, ["Book", 12], [...valid, "Book"], valid.slice(1), valid.slice(2),
    ["Book", "Pizza box", "Pizza box beside book"], ["Book", "Book on book"],
    ["Tight crop", "Book", "Tight crop on book"], ["Pizza box", "Pizza Box"], ["Nike bag"],
    ["Phone", "Phone behind bench", "Bench"], ["Message"], ["Repeated in photo 1"],
  ]) assert.equal(isObservationList(invalid), false);
});

test("custom recurrence follows checked labels, not custom IDs or photo order", () => {
  const rows = [1, 2, 3].map(photo => ({
    ...empty, photo,
    customObjects: [custom("Cake topper", photo), custom("Pizza box", 5)],
    arrangements: [pair("custom_" + photo, "on", "custom_5", photo === 2 ? 0.7 : 0.8)],
  }));
  const photos = parseObservations(rows, [frame(1), frame(2), frame(3)], "Sam");
  const detail = "Cake topper on pizza box";
  assert.deepEqual(recurringArrangements(photos), [{ detail, photos: [1, 3] }]);
  assert.deepEqual(recurringArrangements([photos[1], photos[2], photos[0]]), [{ detail, photos: [2, 3] }]);
  assert.deepEqual(recurringArrangements([photos[0], photos[0]]), []);
  assert.deepEqual(checkedArrangements(photos.slice(1)), [{ detail, photos: [2] }]);
});
