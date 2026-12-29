import { readFile, writeFile } from "node:fs/promises";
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

// Never issue another request for an ordinal that may have reached OpenAI.
// The private journal contains no labels, images, answers or generated prose.
export async function journal(dir, stage, identity, total, resume) {
  if (!/^(dev[1-5]|holdout)$/.test(stage)) throw Error("round");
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
