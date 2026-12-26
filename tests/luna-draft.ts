import { writeFile } from "node:fs/promises";
import { basename, join } from "node:path";
import { stdin } from "node:process";
import { storyFromReply, validateReply } from "../lib/photo/reply.ts";
import { answers, prepare } from "./luna-harness.ts";
import { checkWatch } from "./luna-watch.ts";
import { cases } from "./luna-rehearsal.ts";
import { outsideGit } from "./luna-output.ts";

// A single writer can check a draft while composing. This command has no SDK
// responder, generation loop, automatic correction, or alternate result.
globalThis.fetch = async () => { throw new Error("Network disabled during draft checks"); };
const [, , id, destination] = process.argv;
if (!/^[1-4]$/.test(id) || process.argv.length > 4) throw new Error("Use a synthetic case number");
const plan = cases[Number(id) - 1];
const { frames } = await prepare(plan.set, plan.watch);

const chunks: Buffer[] = [];
let length = 0;
for await (const chunk of stdin) {
  length += chunk.length;
  if (length > 1024 * 1024) throw new Error("Draft exceeds 1 MiB");
  chunks.push(chunk);
}

let valid = false;
let draft: unknown;
try {
  draft = JSON.parse(Buffer.concat(chunks).toString("utf8").replace(/^\uFEFF/, ""));
  validateReply(draft, answers, frames);
  checkWatch(plan, draft);
  storyFromReply(draft, answers, frames);
  valid = true;
} catch (error) {
  const safe = error instanceof Error && !(error instanceof SyntaxError)
    && /^(?:Invalid|Unknown|Missing|Unsupported|Repeated|Conflicting|Subject|Uncited|Duplicate|Unexpected|Unsafe) [a-zA-Z -]{1,60}$/.test(error.message);
  console.error(safe ? (error as Error).message : "Check JSON, schema and writing constraints");
  process.exitCode = 1;
}

if (valid) {
  if (destination) {
    const dir = await outsideGit(destination);
    if (basename(dir) !== id) throw new Error("Unexpected case folder");
    await writeFile(join(dir, "reply.json"), JSON.stringify(draft), { flag: "wx", mode: 0o600 });
  }
  console.log(destination ? "Validated and saved once" : "Valid draft");
}
