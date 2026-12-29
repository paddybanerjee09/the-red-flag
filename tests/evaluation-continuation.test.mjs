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
  const finish = async (stage, prompt, count) => {
    await journal(dir, stage, { prompt, split }, count, false);
    await record(join(dir, stage + ".json"), { stage, prompt, split });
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
