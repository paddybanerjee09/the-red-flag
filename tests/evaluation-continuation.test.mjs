import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { journal, record, selectRound } from "../evaluation/checkpoints.mjs";

const development = [{ id: "a" }, { id: "b" }, { id: "c" }];
const final = [{ id: "unused" }];
const split = "fixed";
const next = { development, final, split, stage: "followup1", prompt: "new", resume: false };

async function study(t) {
  const dir = await mkdtemp(join(tmpdir(), "synthetic-rounds-"));
  t.after(() => rm(dir, { recursive: true }));
  const select = options => selectRound(dir, { ...next, ...options });
  const finish = async (stage, prompt, count, generations) => {
    await journal(dir, stage, { prompt, split }, count, false);
    await record(join(dir, stage + ".json"), { stage, prompt, split, generations });
  };
  return { dir, select, finish };
}

test("only an intact, closed holdout permits a development-only continuation", async t => {
  const { dir, select, finish } = await study(t);
  assert.deepEqual(await select({stage:"dev1"}), {group:development, reserved:4});
  await assert.rejects(select(), /round/);
  await finish("dev1", "early", 3);
  await assert.rejects(select({stage:"dev2", prompt:"early"}), /round/);
  await finish("dev2", "frozen", 3);
  await assert.rejects(select({stage:"holdout"}), /round/);
  assert.deepEqual(await select({stage:"holdout", prompt:"frozen"}), {group:final, reserved:1});
  await journal(dir, "holdout", { prompt:"frozen", split }, 1, false);
  await assert.rejects(select(), /round/);
  const closed = { stage:"holdout", prompt:"frozen", split };
  const file = join(dir, "holdout.json");
  await record(file, closed);
  for (const options of [
    { stage:"holdout" }, { stage:"holdout", resume:true, prompt:"frozen" }, { stage:"dev3" },
    { stage:"followup2" }, { stage:"followup4" }, { prompt:"early" }, { prompt:"frozen" },
    { split:"changed" }, { resume:true }, { probe:0 }, { probe:1.5 }, { probe:4 },
  ]) await assert.rejects(select(options), /round/);
  assert.deepEqual(await select(), {group:development, reserved:3});
  assert.deepEqual(await select({ probe:2 }), {group:development.slice(0,2), reserved:2});
  await finish("followup1", "new", 2);
  await assert.rejects(select(), /round/);
  await assert.rejects(select({stage:"followup2"}), /round/);
  await assert.rejects(select({stage:"followup2", prompt:"later", probe:1}), /round/);
  assert.deepEqual(await select({stage:"followup2", prompt:"later"}), {group:development, reserved:3});
  await finish("followup2", "later", 3);
  await assert.rejects(select({stage:"followup3", prompt:"new"}), /round/);
  assert.equal((await select({stage:"followup3", prompt:"last"})).reserved, 3);
  await finish("followup3", "last", 3);
  await assert.rejects(select({stage:"followup4", prompt:"extra"}), /round/);
  assert.deepEqual(JSON.parse(await readFile(file, "utf8")), closed);
});

test("resuming a probe cannot expand it, repeat an ordinal or reopen another stage", async t => {
  const { dir, select, finish } = await study(t);
  await finish("dev1", "old", 3);
  await finish("holdout", "old", 1);
  const identity = { split, prompt:next.prompt };
  const progress = await journal(dir, next.stage, identity, 2, false);
  await progress.begin(0);
  await progress.finish(0, {status:"invalid"}, []);
  await assert.rejects(select({probe:2}), /round/);
  await assert.rejects(select({resume:true}), /round/);
  await assert.rejects(select({resume:true, probe:2, prompt:"changed"}), /round/);
  await assert.rejects(select({stage:"followup2", prompt:"changed"}), /round/);
  const { group } = await select({resume:true, probe:2});
  const resumed = await journal(dir, next.stage, identity, group.length, true);
  assert.equal(resumed.rows.length, 1);
  assert.deepEqual(group.slice(resumed.rows.length), [development[1]]);
  await assert.rejects(resumed.begin(0), {code:"EEXIST"});
});

test("neither a missing lock nor a mismatched holdout prompt can open a continuation", async t => {
  const { dir, select, finish } = await study(t);
  await finish("dev1", "old", 3);
  await record(join(dir, "holdout.json"), {stage:"holdout", prompt:"other", split});
  await assert.rejects(select(), /round/);
  await journal(dir, "holdout", {prompt:"other", split}, 1, false);
  await assert.rejects(select(), /round/);
});

const expanded = [...development, {id:"d"}, {id:"e"}];
const comparison = {stage:"ceiling", prompt:"larger", development:expanded};

test("ceiling studies the same four development cases once, after the last sealed follow-up", async t => {
  const { dir, select, finish } = await study(t);
  await finish("dev1", "old", 5);
  await finish("holdout", "old", 1);
  await finish("followup1", "probe", 4);
  await finish("followup2", "second", 5);
  await assert.rejects(select(comparison), /round/);
  await journal(dir, "followup3", {split, prompt:"third"}, 5, false);
  await assert.rejects(select(comparison), /round/);
  await record(join(dir,"followup3.json"), {split, prompt:"third", stage:"followup3"});
  for (const change of [
    { probe:4 }, { split:"other" }, { prompt:"third" }, { prompt:"probe" },
    { resume:true }, { development }, { stage:"ceiling2" },
  ]) await assert.rejects(select({...comparison, ...change}), /round/);
  const expected = {group:expanded.slice(0,4), reserved:4};
  assert.deepEqual(await select(comparison), expected);
  const identity = {split, prompt:comparison.prompt};
  const first = await journal(dir, "ceiling", identity, 4, false);
  await first.begin(0);
  await first.finish(0, {status:"invalid"}, []);
  await assert.rejects(select(comparison), /round/);
  const resume = {...comparison, resume:true};
  await assert.rejects(select({...resume, prompt:"changed"}), /round/);
  assert.deepEqual(await select(resume), expected);
  const checkpoint = await journal(dir, "ceiling", identity, 4, true);
  assert.equal(checkpoint.rows.length, 1);
  await assert.rejects(checkpoint.begin(0), {code:"EEXIST"});
  await record(join(dir,"ceiling.json"), {...identity, stage:"ceiling"});
  for (const options of [comparison, resume, {stage:"holdout", prompt:"old"}, {stage:"followup3"}]) {
    await assert.rejects(select(options), /round/);
  }
});

test("ceiling rejects a completed series with a different original probe size", async t => {
  const { select, finish } = await study(t);
  await finish("dev1", "old", 5);
  await finish("holdout", "old", 1);
  await finish("followup1", "probe", 3);
  await finish("followup2", "second", 5);
  await finish("followup3", "third", 5);
  await assert.rejects(select(comparison), /round/);
});

const higher = {...comparison, stage:"ceiling2", prompt:"increased"};
const highest = {...comparison, stage:"ceiling3", prompt:"maximum"};
const capped = pass => ({ [pass]:{tokenLimit:{count:1}} });
async function firstTrial(t, generations) {
  const studyRun = await study(t);
  const { finish } = studyRun;
  await finish("dev1", "old", 5);
  await finish("holdout", "old", 1);
  await finish("followup1", "probe", 4);
  await finish("followup2", "second", 5);
  await finish("followup3", "third", 5);
  await finish("ceiling", comparison.prompt, 4, generations);
  return studyRun;
}

test("later trials require a real cap count in the immediately preceding sealed summary", async t => {
  for (const count of [undefined, 0, -1, "1", 1.5, 5]) {
    const { select } = await firstTrial(t, {writer:{tokenLimit:{count}},editor:{tokenLimit:{count:0}}});
    await assert.rejects(select(higher), /round/);
  }
  const { select, finish } = await firstTrial(t, capped("editor"));
  assert.equal((await select(higher)).reserved, 4);
  await finish("ceiling2", higher.prompt, 4, {writer:{tokenLimit:{count:0}},editor:{tokenLimit:{count:0}}});
  await assert.rejects(select(highest), /round/);
});

test("increases are ordered and resumable, use the fixed quartet, then stop at ceiling3", async t => {
  const { dir, select, finish } = await firstTrial(t, capped("writer"));
  const expected = {group:expanded.slice(0,4), reserved:4};
  assert.deepEqual(await select(higher), expected);
  for (const options of [comparison, highest, {...higher, prompt:comparison.prompt}, {...higher, probe:2}]) {
    await assert.rejects(select(options), /round/);
  }
  const identity = {split, prompt:higher.prompt};
  const first = await journal(dir, higher.stage, identity, 4, false);
  await first.begin(0);
  await first.finish(0, {status:"invalid"}, []);
  await assert.rejects(select(higher), /round/);
  await assert.rejects(select(highest), /round/);
  assert.deepEqual(await select({...higher, resume:true}), expected);
  await assert.rejects(select({...higher, resume:true, prompt:"changed"}), /round/);
  const resumed = await journal(dir, higher.stage, identity, 4, true);
  await assert.rejects(resumed.begin(0), {code:"EEXIST"});
  await record(join(dir, "ceiling2.json"), {...identity,stage:higher.stage,generations:capped("editor")});
  assert.deepEqual(await select(highest), expected);
  await finish("ceiling3", highest.prompt, 4, capped("writer"));
  for (const options of [highest, {...highest,resume:true}, {stage:"ceiling4"}, {stage:"holdout"}]) {
    await assert.rejects(select(options), /round/);
  }
});
