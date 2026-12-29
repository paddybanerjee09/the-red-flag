import { setTimeout as delay } from "node:timers/promises";
import { readFile, mkdir, readdir } from "node:fs/promises";
import { join } from "node:path";
import { privateLimits } from "../lib/photo/budget.ts";
import { personalJobMs } from "../lib/photo/edition.ts";
import { evaluatePrivateBatch, personalState, projectGrant, projectKey } from "../lib/photo/personal.ts";
import { storyFromReply } from "../lib/photo/reply.ts";
import { normalizePhoto } from "../lib/photo/normalize.ts";
import { editorInstructions, lunaReportInstructions } from "../lib/photo/luna-prompt.ts";
import { outsideGit, writeReview } from "../tests/luna-output.ts";
import { playerPage, preparePlayer } from "../tests/luna-player-build.mjs";
import { prepare } from "./plan.mjs";
import { journal, record, splitDigest } from "./checkpoints.mjs";
import { metrics, sha } from "./inventory.mjs";

const args = process.argv.slice(2);
const root = args.shift();
const usePoints = args[0] === "--points";
const points = usePoints ? (args.shift(), args.shift()) : undefined;
const resume = args[0] === "--resume";
const live = resume || args[0] === "--live";
const [, approved, stage] = args;
const operator = process.platform === "win32" ? "C:/RedFlagReviews" : process.env.PERSONAL_STATE_PARENT;
const key = () => projectKey(process.env.REDFLAG_PROJECT_ENV || ".env.local", process.env.OPENAI_API_KEY ?? process.env.openai_api_key);

async function main() {
  if (!root || (usePoints && (!points || points.startsWith("--"))) ||
      !(args.length === 0 || args.length === 1 && args[0] === "--dry-run" ||
      live && args.length === 3 && /^[0-9a-f]{64}$/.test(approved) && /^(dev[1-5]|holdout)$/.test(stage))) {
    throw Error("usage");
  }
  const { summary, development, final } = await prepare(root, points);
  const { jobId } = summary;
  const split = splitDigest(development, final);
  const approvalId = sha(jobId + split);
  const maximum = Math.min(privateLimits.job, development.length * 5 + final.length);
  console.log(JSON.stringify({ ...summary, approvalId, maximum, maximumUSD: maximum * privateLimits.holdMicros / 1e6 }));
  if (!live) {
    console.log("Dry run only. No provider requests, scores or reservations.");
    return;
  }
  if (approved !== approvalId) throw Error("manifest");
  const project = key();
  const limit = project && projectGrant(project, jobId);
  if (!limit) throw Error("funding");
  const parent = await outsideGit(operator);
  const state = personalState(parent);
  try {
    const holdout = stage === "holdout";
    const group = holdout ? final : development;
    if (!group.length) throw Error("empty");
    const dir = join(parent, "evaluation-" + jobId);
    await mkdir(dir, { recursive: true, mode: 0o700 });
    if (await outsideGit(dir) !== dir) throw Error("manifest");
    const names = await readdir(dir);
    // The model contract is part of the frozen instructions, including
    // reasoning effort, output ceiling and both strict schemas.
    const contract = await Promise.all(["report","reply","editor","compact","references"].map(async name =>
      sha((await readFile(new URL("../lib/photo/" + name + ".ts", import.meta.url), "utf8")).replaceAll("\r\n","\n"))));
    const prompt = sha(JSON.stringify([contract, privateLimits.outputLimit, editorInstructions,
      ...["Male","Female","Both","Other"].map(lunaReportInstructions)]));
    const previous = names.filter(n => /^dev[1-5]\.json$/.test(n)).sort();
    const last = previous.length ? JSON.parse(await readFile(join(dir,previous.at(-1)), "utf8")) : null;
    if ((last && last.split !== split) || names.includes("holdout.json") ||
        (names.includes("holdout.lock") && !holdout) || names.includes(stage + ".lock") !== resume ||
        names.filter(n => /^dev[1-5]\.lock$/.test(n)).length !== previous.length + Number(resume && !holdout) ||
        (holdout ? !last || last.prompt !== prompt : stage !== "dev" + (previous.length + 1) || last?.prompt === prompt)) {
      throw Error("round");
    }
    const reserved = group.length + (holdout ? 0 : final.length);
    const stop = new AbortController();
    process.once("SIGINT", () => stop.abort());
    async function room(needed) {
      const balance = state.inspect();
      const available = state.remaining(Date.now(), jobId, jobId);
      const micros = needed * privateLimits.holdMicros;
      if (available.stopped || available.attempts < needed || available.jobAttempts < needed ||
          available.dayMicros < micros || available.cycleMicros < micros || limit - balance.cycleMicros < micros ||
          projectGrant(project, jobId) !== limit || key() !== project) throw Error("capacity");
      if (available.waitSeconds) {
        console.log("Waiting for the private rolling window", available.waitSeconds, "seconds.");
        await delay(available.waitSeconds * 1000, undefined, { signal: stop.signal });
        return room(needed);
      }
    }
    await preparePlayer();
    if (!resume) await room(reserved);
    const progress = await journal(dir, stage, { prompt, split }, group.length, resume);
    const { start, rows, usage } = progress;
    for (let index = rows.length; index < group.length; index++) {
      const item = group[index];
      await room(reserved - index);
      stop.signal.throwIfAborted();
      const { manifest, originals, selections } = item.batch;
      const signal = AbortSignal.any([stop.signal, AbortSignal.timeout(personalJobMs)]);
      const calls = [];
      await progress.begin(index);
      const response = await evaluatePrivateBatch({ state, key, jobId, manifest, originals, signal, send:fetch,
        onUsage: entry => calls.push(entry) });
      const answer = await response.json();
      if (!response.ok) {
        console.log("Withheld", index + 1, "of", group.length, answer.state, "verified passes", calls.length);
        const rejected = ["invalid-report","report-refused","report-incomplete"].includes(answer.state);
        const status = !rejected ? "uncertain" : answer.state === "report-refused" ? "refused" : "invalid";
        await progress.finish(index, { status }, calls);
        if (!rejected) throw Error("provider");
        continue;
      }
      const story = storyFromReply(answer, item.profile, selections.map(row => row.frame));
      await progress.finish(index, { score: story.score, status: "accepted" }, calls);
      try {
        const photos = [];
        for (const [i, file] of originals.entries()) {
          const png = await normalizePhoto(file, JSON.parse(manifest).photos[i].mime);
          if (!png) throw Error("preview");
          photos.push("data:image/png;base64," + png.toString("base64"));
        }
        const { name, age, gender, attraction, relationship } = item.profile;
        const html = await playerPage({ profile:{name, age:String(age), gender, into:attraction, relationship},
          examples:[{ title:"Private review", author:"Luna", edition:1, story, photos, selections }] });
        // Randomized private directories. Never include a label, case ID or name in a file path.
        await writeReview(html, dir);
      } catch {
        console.error("Reviewed score saved. Private preview unavailable for ordinal",index + 1);
      }
      console.log("Reviewed", index+1, "of", group.length);
    }
    // Attach expected bands only after predictions have been finalized.
    const report = { prompt, split, stage, ...metrics(rows.map((r,i) => ({...r,expected:group[i].expected}))),
      uncertain: rows.filter(row => row.status === "uncertain").length,
      elapsedMs: Date.now() - start, calls: usage.length,
      ...Object.fromEntries(["input","output","reasoning","micros","edits"].map(k =>
        [k,usage.reduce((total,row) => total + (row[k] ?? 0),0)])) };
    await record(join(dir,stage+".json"), report);
    console.log(JSON.stringify(report));
  } finally { state.close(); }
}

main().catch(error => {
  const messages = {
    usage: "Use a local folder, optional --points <file>, then --dry-run or --live <approval ID> <dev1..dev5|holdout>.",
    manifest: "Selection differs from the authorized plan or the destination is invalid.",
    funding: "A project key and verified exclusive grant for this exact plan are required.",
    capacity: "Insufficient rolling capacity, allocation or headroom for the protected holdout. No automatic retry.",
    round: "Round already started, in progress, out of order or changed. Only --resume can continue a journaled interruption.",
    empty: "No eligible cases for this phase.", provider: "Provider or funding check failed. Inspect the private ledger.",
    preview: "Local playback preparation failed.",
  };
  console.error(Object.hasOwn(messages,error.message) ? messages[error.message] : "Evaluation stopped. Check the local files, marker map, Chrome and private state.");
  process.exitCode = 1;
});
