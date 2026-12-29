import { readFile, readdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { sha } from "./inventory.mjs";

// Exclude only the temporary browser identifier. Evidence, positions and the
// actual eligible partition must match even if the source bytes did not change.
export function splitDigest(development, final) {
  return sha(JSON.stringify([development, final].map(cases =>
    cases.map(c => [c.id, c.expected, JSON.parse(c.batch.manifest)])),
    (key, value) => key === "photoId" ? undefined : value));
}

const once = { flag: "wx", mode: 0o600, flush: true };
export function record(path, data) {
  return writeFile(path, JSON.stringify(data), once);
}

async function read(path) {
  try { return JSON.parse(await readFile(path, "utf8")); }
  catch (error) { if (error.code !== "ENOENT") throw error; }
}

export const ceilingCases = 4;
const ceilingStages = ["ceiling", "ceiling2", "ceiling3"];
export const validStage = stage => /^(dev[1-5]|holdout|followup[1-3])$/.test(stage) || ceilingStages.includes(stage);

function reachedCeiling(report) {
  return ["writer","editor"].some(pass => {
    const count = report.generations?.[pass]?.tokenLimit?.count;
    return Number.isSafeInteger(count) && count > 0 && count <= ceilingCases;
  });
}

// A follow-up is an explicit development-only study. Reading the old locks
// and aggregate summaries proves the holdout has already closed. Never open
// individual holdout records or include holdout cases in this queue.
export async function selectRound(dir, { stage, resume, split, prompt, development, final, probe }) {
  if (!validStage(stage) || (probe !== undefined && (stage !== "followup1" ||
      !Number.isSafeInteger(probe) || probe < 1 || probe > development.length))) throw Error("round");
  const names = new Set(await readdir(dir));
  const ceiling = ceilingStages.includes(stage);
  const followup = ceiling || stage.startsWith("followup");
  const holdout = stage === "holdout";
  const group = holdout ? final : development.slice(0, ceiling ? ceilingCases : probe);
  if (!group.length) throw Error("empty");
  const history = [];
  // Only contiguous, fully recorded stages can precede the requested stage.
  function checkSeries(stages) {
    let completed = 0;
    for (const [i, name] of stages.entries()) {
      if (names.has(name + ".json")) {
        if (i !== completed) throw Error("round");
        completed++;
        history.push(name);
      }
      const locked = i < completed || (resume && stage === name);
      if (names.has(name + ".lock") !== locked) throw Error("round");
    }
    return completed;
  }
  const devCount = checkSeries(["dev1", "dev2", "dev3", "dev4", "dev5"]);
  if (followup) {
    if (!devCount || !names.has("holdout.lock") || !names.has("holdout.json")) throw Error("round");
    history.push("holdout");
  } else if (names.has("holdout.json") || names.has("holdout.lock") !== (holdout && resume)) {
    throw Error("round");
  }
  const extraCount = checkSeries(["followup1", "followup2", "followup3"]);
  const ceilingCount = checkSeries(ceilingStages);
  if (!ceiling && ceilingCount) throw Error("round");
  if (ceiling) {
    if (extraCount !== 3 || group.length !== ceilingCases || stage !== ceilingStages[ceilingCount]) throw Error("round");
  } else if (followup ? stage !== "followup" + (extraCount + 1) :
      extraCount || (!holdout && stage !== "dev" + (devCount + 1))) throw Error("round");

  let previous;
  for (const name of history) {
    const lock = await read(join(dir, name + ".lock"));
    const report = await read(join(dir, name + ".json"));
    if (!lock || !report || report.stage !== name || report.split !== split || lock.split !== split ||
        !report.prompt || report.prompt !== lock.prompt || (name === "holdout" && report.prompt !== previous) ||
        (!holdout && report.prompt === prompt)) throw Error("round");
    // The split digest binds the order of all eligible cases. The first
    // follow-up was the only stage allowed to take a prefix of that order.
    if (ceiling && name === "followup1" && lock.total !== ceilingCases) throw Error("round");
    // Every increase requires a verified token-limit event in the preceding
    // sealed trial. An ordinary refusal, invalid report or timeout never counts.
    if (ceilingStages.includes(name) && (lock.total !== ceilingCases || !reachedCeiling(report))) throw Error("round");
    previous = report.prompt;
  }
  if (holdout && previous !== prompt) throw Error("round");
  if (resume) {
    const lock = await read(join(dir, stage + ".lock"));
    if (lock?.prompt !== prompt || lock.split !== split || lock.total !== group.length) throw Error("round");
  }
  return { group, reserved: group.length + (followup || holdout ? 0 : final.length) };
}

// Never issue another request for an ordinal that may have reached OpenAI.
// The private journal contains no labels, images, answers or generated prose.
export async function journal(dir, stage, identity, total, resume) {
  if (!validStage(stage)) throw Error("round");
  const path = suffix => join(dir, stage + "." + suffix);
  const rows = [], usage = [];
  let start = Date.now();
  if (!resume) {
    await record(path("lock"), { ...identity, start, version: 1, total });
  } else {
    const prior = await read(path("lock"));
    if (prior?.version !== 1 || prior.total !== total || !Number.isSafeInteger(prior.start) ||
        Object.entries(identity).some(([key,value]) => prior[key] !== value)) throw Error("round");
    start = prior.start;
    for (let index = 0; index < total; index++) {
      const begun = await read(path(index + ".started"));
      if (!begun) break;
      const done = await read(path(index + ".done"));
      if (!done) {
        // If a process is still at work it may yet finish. Never race it to
        // finalize this phase. A lost request retains its SQLite reservation.
        try { process.kill(begun.pid, 0); }
        catch (error) {
          if (error.code !== "ESRCH") throw error;
          rows.push({ status: "uncertain" });
          continue;
        }
        throw Error("round");
      }
      rows.push(done.row);
      usage.push(...done.usage);
    }
  }
  return {
    start, rows, usage,
    begin: index => record(path(index + ".started"), { pid: process.pid }),
    async finish(index, row, calls) {
      await record(path(index + ".done"), { row, usage: calls });
      rows.push(row);
      usage.push(...calls);
    },
  };
}
