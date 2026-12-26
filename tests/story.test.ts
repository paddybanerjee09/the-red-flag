import assert from "node:assert/strict";
import test from "node:test";
import { clockText, sceneCopy } from "../app/scene.ts";
import type { RolePick } from "../app/roles.ts";
import type { ReportInput } from "../lib/photo/context.ts";
import { makeStory, parsePicks, premium, storyCatalog, storySchema, type StoryPicks } from "../app/story.ts";

function weak(roleId: string): RolePick {
  return {
    roleId, customTitle: null, customLine: null, match: "weak",
    fallbackReason: "no_relevant_detail", titleCueRefs: [], lineCueRefs: [],
  };
}

const picks = {
  version: 2, references: [],
  score: 0, scoreLine: "The library card is seeing more action than the account holder.",
  caught: 60, caughtLine: "The return slip was remarkably specific about the time.",
  credibility: 100, credibilityLine: "The librarian remembers. A first for this establishment.",
  type: weak("cheater_player"),
  partners: {
    best: "male",
    male: {
      role: weak("partner_m_tech_bro"),
      excuse: { firstPersonText: "I lent him a book.", readTime: "00:08", reactionLine: "Hell of a late fee." },
      scene: { venue: "All-night book exchange", time: "23:56", alibi: "Returning a paperback",
        line: "The dedication was longer than the book." },
      references: [{ field: "excuse", photo: 1, detail: "Book" }],
    },
    female: {
      role: weak("partner_f_almond_mom"),
      excuse: { firstPersonText: "I helped her pick flowers.", readTime: "12:00", reactionLine: "She chose the florist." },
      scene: { venue: "Flower stall outside a bookshop", time: "10:00", alibi: "Second opinion",
        line: "The bouquet was the only part that made it home." },
      references: [{ field: "venue", photo: 1, detail: "Flowers" }],
    },
  },
} satisfies StoryPicks;
const femaleOnly = { ...picks, partners: { female: picks.partners.female } } satisfies StoryPicks;

test("the accepted mock response supplies all scores and lines and replay preserves them", () => {
  const story = makeStory(parsePicks(picks, photos, "Both"), "Other", "Both", photos);
  assert.deepEqual(story, {
    version: 2,
    sources: { excuse: { title: [{ photo: 1, details: ["Book"] }], line: [] } },
    score: 0, scoreLine: picks.scoreLine,
    caught: 60, caughtLine: picks.caughtLine,
    credibility: 100, credibilityLine: picks.credibilityLine,
    type: { title: "The Player", line: "Has a rotation. Calls it a social life." },
    scene: picks.partners.male.scene,
    excuse: picks.partners.male.excuse,
    partner: { title: "The Tech Bro", line: "Pitched his startup on the first date. Still pre-revenue." },
  });
  assert.deepEqual(makeStory(picks, "Other", "Both", photos), story);
  for (const [gender, title] of [["Male", "The Playboy"], ["Female", "The Playgirl"]]) {
    assert.deepEqual(makeStory(picks, gender, "Both", photos), { ...story, type: { ...story.type, title } });
  }
  const updated = makeStory({ ...femaleOnly, score: 30, scoreLine: "The office printer has a better recollection.", type: weak("cheater_dopamine_cheater") }, "Other", "Female", photos);
  assert.equal(updated.score, 30);
  assert.equal(updated.scoreLine, "The office printer has a better recollection.");
  assert.equal(updated.scene.venue, picks.partners.female.scene.venue);
  assert.equal(updated.type.title, "The Dopamine Cheater");
  assert.deepEqual(updated.excuse, picks.partners.female.excuse);
});

test("the two catalogs use stable IDs, including separate Furry entries", () => {
  const catalog = storyCatalog("Both");
  assert.ok(catalog.partners.male && catalog.partners.female);
  const schema = storySchema("Both");
  assert.equal(schema.additionalProperties, false);
  assert.deepEqual(schema.required.sort(), Object.keys(picks).sort());
  assert.equal(catalog.type.length, 6);
  assert.equal(catalog.partners.male.length, 20);
  assert.equal(catalog.partners.female.length, 13);
  const all = [...catalog.type, ...catalog.partners.male, ...catalog.partners.female];
  assert.equal(new Set(all.map(role => role.roleId)).size, 39);
  assert.deepEqual(all.filter(role => role.title === "The Furry").map(role => role.roleId),
    ["partner_m_furry", "partner_f_furry"]);
  for (const item of all) assert.deepEqual(Object.keys(item).sort(), ["roleId", "title"]);
  assert.deepEqual(Object.keys(catalog).sort(), ["partners", "type"]);
  assert.deepEqual(schema.properties.version.enum, [2]);
  for (const type of catalog.type) {
    assert.equal(makeStory({ ...picks, type: weak(type.roleId) }, "Other", "Both", photos).type.title, type.title);
  }
  assert.throws(() => parsePicks({ ...picks, excuse: 0 }, photos, "Both"));
  assert.throws(() => parsePicks({ ...picks, spot: "library" }, photos, "Both"));
});

test("single-pool answers request and accept only the corresponding partner without a preference", () => {
  const full = storyCatalog("Both");
  for (const [answer, pool, other] of [["Male", "male", "female"], ["Female", "female", "male"]] as const) {
    const catalog = storyCatalog(answer);
    const schema = storySchema(answer).properties.partners;
    assert.deepEqual(catalog, { type: full.type, partners: { [pool]: full.partners[pool] } });
    assert.equal(catalog.type.find(role => role.roleId === "cheater_player")?.title, "The Player");
    assert.deepEqual(schema.required, [pool]);
    assert.deepEqual(Object.keys(schema.properties), [pool]);
    assert.equal(schema.additionalProperties, false);
    const unrelated = pool === "male" ? "partner_f_" : "partner_m_";
    assert.ok(!JSON.stringify([schema, catalog]).includes(unrelated));
    const selected = { [pool]: picks.partners[pool] };
    const single = { ...picks, partners: selected };
    assert.deepEqual(parsePicks(single, photos, answer), single);
    assert.deepEqual(makeStory(single, "Other", answer, photos).scene, picks.partners[pool].scene);
    for (const partners of [{}, picks.partners, { ...selected, best: pool }, { ...selected, [other]: null },
      { [other]: picks.partners[other] }, { [pool]: { ...picks.partners[pool], role: picks.partners[other].role } }]) {
      const invalid = { ...picks, partners };
      assert.throws(() => parsePicks(invalid, photos, answer));
      assert.throws(() => makeStory(invalid, "Other", answer, photos));
    }
  }
});

test("Both and Other require a preference and validate the unselected candidate and its references", () => {
  const { male, female } = picks.partners;
  assert.deepEqual(storyCatalog("Both"), storyCatalog("Other"));
  assert.deepEqual(storySchema("Both"), storySchema("Other"));
  for (const answer of ["Both", "Other"]) {
    assert.deepEqual(storySchema(answer).properties.partners.required, ["male", "female", "best"]);
    assert.deepEqual(parsePicks(picks, photos, answer), picks);
    for (const partners of [{ male }, { female }, { male, female }, { male, female, best: "Male" },
      { male, female, best: null }, { male, female: null, best: "male" },
      { male, best: "male", female: { ...female, references: [{ field: "venue", photo: 2, detail: "Flowers" }] } },
      { female, best: "female", male: { ...male, references: [{ field: "excuse", photo: 1, detail: "Pet" }] } }]) {
      const invalid = { ...picks, partners };
      assert.throws(() => parsePicks(invalid, photos, answer));
      assert.throws(() => makeStory(invalid, "Other", answer, photos));
    }
  }
  for (const bad of ["", "male", "Female ", "Unknown"]) {
    assert.throws(() => storyCatalog(bad));
    assert.throws(() => storySchema(bad));
    assert.throws(() => parsePicks(picks, photos, bad));
  }
});

test("every catalog partner has consistent pronouns, with Both and Other using the better candidate", () => {
  const catalog = storyCatalog("Both");
  assert.ok(catalog.partners.male && catalog.partners.female);
  for (const pool of ["male", "female"] as const) {
    const female = pool === "female";
    for (const { roleId, title } of catalog.partners[pool]) {
      const single = { [pool]: { ...picks.partners[pool], role: weak(roleId) } };
      const both = { ...picks.partners, ...single, best: pool };
      for (const [answer, partners] of [[female ? "Female" : "Male", single], ["Both", both], ["Other", both]] as const) {
        const story = makeStory({ ...picks, partners }, "Other", answer, photos);
        assert.equal(story.partner.title, title);
        assert.deepEqual(story.excuse, picks.partners[pool].excuse);
        assert.deepEqual(story.scene, picks.partners[pool].scene);
        assert.ok(!JSON.stringify(story).includes(picks.partners[female ? "male" : "female"].scene.venue));
      }
    }
  }
  const partners = {
    male: { ...picks.partners.male, role: weak("partner_m_furry") },
    female: { ...picks.partners.female, role: weak("partner_f_furry") },
  };
  const first = makeStory({ ...picks, partners: { male: partners.male } }, "Other", "Male", photos);
  const second = makeStory({ ...picks, partners: { female: partners.female } }, "Other", "Female", photos);
  assert.equal(first.partner.title, second.partner.title);
  assert.notEqual(first.partner.line, second.partner.line);
  for (const best of ["male", "female"]) {
    const both = makeStory({ ...picks, partners: { ...partners, best } }, "Other", "Both", photos);
    assert.deepEqual(both.partner, best === "male" ? first.partner : second.partner);
  }
  assert.equal(first.sources.partner, undefined);
  assert.equal(second.sources.partner, undefined);
});

const photos: ReportInput["photos"] = [["Book", "Flowers"], ["Book", "Pet"]].map((observations, i) => ({
  frame: { photoId: String(i), faces: 1,
    framing: "square", brightness: "low" },
  receipt: { observations },
}));
const book = { photo: 1, detail: "Book" };
const flower = { photo: 1, detail: "Flowers" };
const pet = { photo: 2, detail: "Pet" };
const original: RolePick = {
  roleId: null, customTitle: "The Florist’s Ghostwriter",
  customLine: "The flowers came with a signed first edition of the apology.",
  match: "paired", fallbackReason: null, titleCueRefs: [book, flower], lineCueRefs: [flower],
};

test("a new title and its description need independent support, even in a single photo", () => {
  const create = (type: unknown) => makeStory({ ...picks, type }, "Male", "Both", photos);
  const story = create(original);
  assert.equal(story.type.title, original.customTitle);
  assert.equal(story.type.line, original.customLine);
  assert.deepEqual(story.sources.type, { title: [{ photo: 1, details: ["Book", "Flowers"] }], line: [] });
  for (const titleCueRefs of [[], [book], [book, book], [book, { ...book, photo: 2 }]]) {
    assert.throws(() => create({ ...original, titleCueRefs }));
  }
  for (const change of [
    { match: "clear", titleCueRefs: [] }, { lineCueRefs: [] },
    { lineCueRefs: [{ ...pet, photo: 1 }] }, { customLine: null }, { customTitle: null },
    { match: "weak" }, { match: "strong" }, { fallbackReason: "no_relevant_detail" },
    { titleCueRefs: [{ ...book, field: "typeTitle" }] }, { roleId: "cheater_player" },
    { roleId: "cheater_unknown", customTitle: null }, { customTitle: "The Playboy" },
    { customTitle: "The Piano Guy" }, { customLine: "Needs reassurance. From several sources." },
    { customLine: picks.scoreLine }, { lineCueRefs: [{ ...book, source: "arbitrary" }] },
  ]) assert.throws(() => create({ ...original, ...change }));
  for (const key of Object.keys(original)) {
    const role = { ...original } as Record<string, unknown>;
    delete role[key];
    assert.throws(() => create(role));
  }
});

test("custom titles and captions enforce separate Unicode limits and plain text", () => {
  const valid = { ...original, customTitle: "W".repeat(39) + "𐐀", customLine: "C".repeat(89) + "𐐀" };
  const create = (type: unknown) => makeStory({ ...picks, type }, "Other", "Both", photos);
  assert.deepEqual(create(valid).type, { title: valid.customTitle, line: valid.customLine });
  for (const field of ["customTitle", "customLine"] as const) {
    for (const value of [valid[field] + "X", "", "bad\ntext", "[link](abc)", "See example.org", "<script>", " too early"]) {
      assert.throws(() => create({ ...valid, [field]: value }));
    }
  }
});

test("catalog overrides, weak matches and generated partners keep their own descriptions and sources", () => {
  const partners = {
    male: { ...original, roleId: "partner_m_art_guy", customTitle: null, match: "clear",
      customLine: "The book is open. His studio is closed.", titleCueRefs: [], lineCueRefs: [book] },
    female: { ...original, customTitle: "The Dog Walker", match: "clear",
      customLine: "The dog has a better idea of where she was.", titleCueRefs: [pet], lineCueRefs: [pet] },
    best: "female",
  };
  const result = { ...picks, type: original, partners: {
    male: { ...picks.partners.male, role: partners.male },
    female: { ...picks.partners.female, role: partners.female },
    best: partners.best,
  } };
  const create = (answer: string) => makeStory(result, "Other", answer, photos);
  const male = makeStory({ ...result, partners: { male: result.partners.male } }, "Other", "Male", photos);
  const female = makeStory({ ...result, partners: { female: result.partners.female } }, "Other", "Female", photos);
  assert.deepEqual(male.partner, { title: "The Art Guy", line: partners.male.customLine });
  assert.deepEqual(female.partner, { title: partners.female.customTitle, line: partners.female.customLine });
  assert.deepEqual(create("Both"), female);
  assert.deepEqual(create("Other"), female);
  assert.deepEqual(male.sources.partner, { title: [], line: [{ photo: 1, details: ["Book"] }] });
  assert.deepEqual(female.sources.partner, { title: [{ photo: 2, details: ["Pet"] }], line: [] });
  assert.equal(JSON.stringify(male).includes("The Dog Walker"), false);
  assert.equal(JSON.stringify(female).includes("studio"), false);
  for (const bad of [{ customLine: "His dog knows." }, { roleId: "partner_m_furry", customTitle: null },
    { customLine: null }, { customLine: partners.male.customLine }, { lineCueRefs: [] }]) {
    assert.throws(() => makeStory({ ...result, partners: { ...result.partners, best: "male",
      female: { ...result.partners.female, role: { ...partners.female, ...bad } } } },
      "Other", "Both", photos));
  }
  assert.throws(() => makeStory({ ...result, references: [{ field: "partnerTitle", ...book }] }, "Other", "Both", photos));
});


test("malformed, incomplete and out-of-range picks never yield a story", () => {
  for (const input of [null, [], [picks], "{}", {}, { ...picks, line: "Extra text" }, { ...picks, spot: "unknown" }]) {
    assert.throws(() => parsePicks(input, photos, "Both"));
  }
  for (const key of Object.keys(picks)) {
    const partial = { ...picks } as Record<string, unknown>;
    delete partial[key];
    assert.throws(() => parsePicks(partial, photos, "Both"));
    for (const value of [null, false, "0", -1, 0.1, 101, NaN, Infinity]) {
      assert.throws(() => parsePicks({ ...picks, [key]: value }, photos, "Both"));
    }
  }
  assert.throws(() => makeStory({ ...femaleOnly, partner: 13 }, "Male", "Female", photos));
  assert.throws(() => makeStory(picks, "", "Both", photos));
  assert.throws(() => makeStory(picks, "Other", "", photos));
});

test("each response needs three distinct, bounded plain-text lines and no legacy fields", () => {
  const schema = storySchema("Both");
  for (const field of ["scoreLine", "caughtLine", "credibilityLine"] as const) {
    assert.deepEqual(schema.properties[field], { type: "string", minLength: 1, maxLength: 90 });
    const sentence = "The hotel: a remarkably quiet witness.";
    assert.equal(parsePicks({ ...picks, [field]: sentence }, photos, "Both")[field], sentence);
    const longest = "A".repeat(89) + "🥀";
    assert.equal(parsePicks({ ...picks, [field]: longest }, photos, "Both")[field], longest);
    for (const invalid of ["", "  ", "Extra ", "0", longest + ".", "a\nb", "a\rb", "a\tb",
      "A\u2028B", "A\u202eB", "<a>text</a>", "https://example.com", "www.example.org", "name@example.org",
      "See [this](example).", "See example.test today.", "See //localhost/path", "Go to 127.0.0.1",
      "See example.рф", "Call tel:555", "See [this][ref]", "An **excellent** excuse.",
      "An *excellent* excuse.", "An _excellent_ excuse.", "An `excellent` excuse."]) {
      assert.throws(() => makeStory({ ...picks, [field]: invalid }, "Other", "Both", photos), /Invalid Wrapped line/);
    }
  }
  assert.throws(() => parsePicks({ ...picks, caughtLine: picks.scoreLine }, photos, "Both"), /Repeated/);
  assert.throws(() => parsePicks({ ...picks, lavender: 12 }, photos, "Both"), /fields/);
});

test("the accepted response controls the values independently of profile wording or old cutoffs", () => {
  for (const value of [0, 29, 30, 59, 60, 84, 85, 100]) {
    const reply = { ...picks, score: value, caught: 100 - value, credibility: value };
    const story = makeStory(reply, "Other", "Both", photos);
    for (const field of ["score", "scoreLine", "caught", "caughtLine", "credibility", "credibilityLine"] as const) {
      assert.equal(story[field], reply[field]);
    }
  }
});

test("the selected reply and ticket share the same clock, quote and punctuation rules", () => {
  const male = sceneCopy(makeStory(picks, "Other", "Both", photos));
  assert.equal(male.reply, "“I lent him a book.”");
  assert.equal(male.excuseCaption, "Read 12:08 a.m. · Hell of a late fee.");
  assert.equal(male.sceneCaption, "11:56 p.m. · Alibi: “Returning a paperback” · The dedication was longer than the book.");
  const female = sceneCopy(makeStory(femaleOnly, "Other", "Female", photos));
  assert.equal(female.receipt, "Read 12:00 p.m.");
  assert.equal(clockText("00:00"), "12:00 a.m.");
  assert.equal(clockText("09:06"), "9:06 a.m.");
  for (const invalid of ["24:00", "12:60", "1:05", "09:03 ", "11:50\n", "Day 4 of 6"]) {
    assert.throws(() => clockText(invalid));
  }
});

test("scene text rejects quotes, links, phone numbers, addresses, coordinates and conflicting pronouns", () => {
  const create = (firstPersonText: string) => parsePicks({
    ...picks, partners: { ...picks.partners, female: { ...picks.partners.female,
      excuse: { ...picks.partners.female.excuse, firstPersonText } } },
  }, photos, "Both");
  for (const text of ["She needed flowers.", "I asked him.", "‘I had a question.’", '"I declined."',
    "I went to 123 Main St.", "I met her at 45.1234, -76.3210", "I called 555-123-4567",
    "I opened example.org", "I tried <b>everything</b>", "I LENT HIM A BOOK!", "I lent him a book."]) {
    assert.throws(() => create(text), text);
  }
  assert.doesNotThrow(() => create("I’m helping her choose the florist’s least expensive rose."));
  const male = picks.partners.male;
  assert.throws(() => parsePicks({ ...picks, partners: { ...picks.partners,
    male: { ...male, scene: { ...male.scene, line: "HELL of a late fee!" } } } }, photos, "Both"), /Repeated/);
});

test("score lines cannot repeat weak role descriptions, including the unselected candidate", () => {
  for (const scoreLine of [
    "HAS A ROTATION, calls it a social life!",
    "Pitched his startup on the first date. Still pre-revenue.",
    "Ate one almond. Felt seen.",
  ]) {
    const repeated = { ...picks, scoreLine };
    assert.throws(() => parsePicks(repeated, photos, "Both"), /Repeated Wrapped line/);
    assert.throws(() => makeStory(repeated, "Other", "Both", photos), /Repeated Wrapped line/);
  }
});

test("venue and alibi must be distinct from all writing in either scene", () => {
  const { male, female } = picks.partners;
  for (const change of [
    { alibi: male.excuse.firstPersonText },
    { venue: "HELL of a late fee!" },
    { alibi: male.scene.venue },
    { venue: female.scene.alibi },
    { alibi: female.scene.venue },
  ]) {
    const partners = { ...picks.partners, male: { ...male, scene: { ...male.scene, ...change } } };
    assert.throws(() => parsePicks({ ...picks, partners }, photos, "Both"), /Repeated Wrapped line/);
  }
});

test("all five scene fields accept their Unicode limits and reject a single extra character", () => {
  const male = picks.partners.male;
  for (const [group, key, prefix, length] of [
    ["excuse", "firstPersonText", "I was ", 90], ["excuse", "reactionLine", "Reaction ", 90],
    ["scene", "venue", "Booth ", 48], ["scene", "alibi", "Returning ", 36], ["scene", "line", "Point ", 90],
  ] as const) {
    const write = (value: string) => parsePicks({ ...picks, partners: { ...picks.partners,
      male: { ...male, [group]: { ...male[group], [key]: value } } } }, photos, "Both");
    const valid = prefix + "𐐀".repeat(length - prefix.length);
    assert.doesNotThrow(() => write(valid));
    assert.throws(() => write(valid + "X"));
  }
});

test("Premium lists three labels without promises or results", () => {
  assert.deepEqual(premium, [
    { id: "physiology", title: "Physiological tests" },
    { id: "couple", title: "Couple prediction" },
    { id: "apps", title: "Hinge extension" },
  ]);
});
