import assert from "node:assert/strict";
import test from "node:test";
import { makeStory, parsePicks, premium, storyCatalog, storySchema, type StoryPicks } from "../app/story.ts";
import { isPhotoEdition, isPhotoResult, type PhotoEdition } from "../lib/photo/edition.ts";

const picks: StoryPicks = { score: 0, caught: 60, lavender: 100, type: 1, spot: "library", excuse: 0, partner: 0 };

test("Gemini picks determine the full story and replay preserves the same results", () => {
  const story = makeStory(parsePicks(picks, "Both"), "Other", "Both");
  assert.deepEqual(story, {
    score: 0, scoreLine: "Suspiciously low. We’d still check the phone.",
    caught: 60, caughtLine: "Leaves read receipts on. Brave.",
    lavender: 100, lavenderLine: "Matching outfits. Separate bedrooms.",
    type: { title: "The Player", line: "Has a rotation. Calls it a social life." },
    spot: {
      id: "library", place: "In the library", time: "9:15 p.m.", alibi: "“Studying”", line: "Quiet section. Not that quiet.",
    },
    excuse: "He’s just a friend.",
    partner: { title: "The Tech Bro", line: "Pitched his startup on the first date. Still pre-revenue." },
  });
  assert.deepEqual(makeStory(picks, "Other", "Both"), story);
  for (const [gender, title] of [["Male", "The Playboy"], ["Female", "The Playgirl"]]) {
    assert.deepEqual(makeStory(picks, gender, "Both"), { ...story, type: { ...story.type, title } });
  }
  const updated = makeStory({ ...picks, score: 30, spot: "work", type: 5, excuse: 6 }, "Other", "Both");
  assert.equal(updated.score, 30);
  assert.equal(updated.scoreLine, "Sitting on the fence. Facing the neighbour’s yard.");
  assert.equal(updated.spot.place, "At work");
  assert.equal(updated.type.title, "The Dopamine Cheater");
  assert.equal(updated.excuse, "It’s only human nature.");
});

test("the catalog, Gemini schema and parser agree for every attraction and location", () => {
  for (const [attraction, count] of Object.entries({ Male: 20, Female: 13, Both: 33, Other: 33 })) {
    const catalog = storyCatalog(attraction);
    const schema = storySchema(attraction);
    assert.equal(schema.additionalProperties, false);
    assert.deepEqual(schema.required.sort(), Object.keys(picks).sort());
    assert.equal(catalog.partner.length, count);
    for (const key of ["type", "excuse", "partner"] as const) {
      const maximum = catalog[key].length - 1;
      assert.deepEqual(schema.properties[key], { type: "integer", minimum: 0, maximum });
      assert.equal(parsePicks({ ...picks, [key]: maximum }, attraction)[key], maximum);
      assert.throws(() => parsePicks({ ...picks, [key]: maximum + 1 }, attraction));
    }
    assert.deepEqual(schema.properties.spot.enum, catalog.spot);
    for (const spot of catalog.spot) {
      assert.equal(makeStory({ ...picks, spot }, "Other", attraction).spot.id, spot);
    }
  }
});

test("excuses use the selected partner’s pronouns in single and mixed pools", () => {
  for (const attraction of ["Male", "Female", "Both", "Other"]) {
    const partners = storyCatalog(attraction).partner;
    for (const [partner, label] of partners.entries()) {
      const female = attraction === "Female" || partner >= 20;
      const story = makeStory({ ...picks, partner }, "Other", attraction);
      assert.equal(label, story.partner.title + (female ? " (she)" : " (he)"));
      assert.equal(story.excuse, female ? "She’s just a friend." : "He’s just a friend.");
      const reply = makeStory({ ...picks, partner, excuse: 1 }, "Other", attraction);
      assert.equal(reply.excuse, female ? "I’ve known her forever." : "I’ve known him forever.");
    }
  }
});

test("malformed, incomplete and out-of-range picks never yield a story", () => {
  for (const input of [null, [], [picks], "{}", {}, { ...picks, line: "Extra text" }, { ...picks, spot: "unknown" }]) {
    assert.throws(() => parsePicks(input, "Both"));
  }
  for (const key of Object.keys(picks)) {
    const partial = { ...picks } as Record<string, unknown>;
    delete partial[key];
    assert.throws(() => parsePicks(partial, "Both"));
    for (const value of [null, false, "0", -1, 0.1, 101, NaN, Infinity]) {
      assert.throws(() => parsePicks({ ...picks, [key]: value }, "Both"));
    }
  }
  assert.throws(() => makeStory({ ...picks, partner: 13 }, "Male", "Female"));
  assert.throws(() => makeStory(picks, "", "Both"));
  assert.throws(() => parsePicks(picks, ""));
});

test("Premium includes seven unique locked categories with labels and teasers only", () => {
  assert.deepEqual(premium.map(item => item.id), ["physiology", "couple", "fish", "feature", "howcaught", "sticky", "apps"]);
  for (const item of premium) {
    assert.ok(item.title.trim() && item.teaser.trim());
    assert.deepEqual(Object.keys(item).sort(), ["id", "teaser", "title"]);
  }
});

test("Wrapped requires one to five completed photo results, including unscored photos", () => {
  const valid: PhotoEdition = {
    source: "vision", observations: [], cards: [{ title: "Photo", detail: "No qualifying details." }],
  };
  assert.ok(isPhotoResult([valid]));
  assert.ok(isPhotoResult(Array(5).fill(valid)));
  const card = valid.cards[0];
  const invalid = [
    null, { ...valid, source: "unknown" }, { ...valid, observations: [42] }, { ...valid, cards: [] },
    ...[{ title: " " }, { detail: "" }, { score: NaN }, { score: -1 }, { score: 101 }].map(change => ({
      ...valid, cards: [{ ...card, ...change }],
    })),
  ];
  for (const photo of invalid) assert.equal(isPhotoEdition(photo), false);
  for (const photos of [[], Array(6).fill(valid), ...invalid.map(photo => [valid, photo])]) {
    assert.equal(isPhotoResult(photos), false);
  }
});
