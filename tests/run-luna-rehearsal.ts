import { writeReview } from "./luna-output.ts";
import { rehearse } from "./luna-rehearsal.ts";
import { renderReview } from "./luna-review.ts";

if (process.argv.length > 3) throw new Error("Supply at most one existing output directory outside Git");
globalThis.fetch = async () => { throw new Error("Network disabled during rehearsal"); };
const run = await rehearse();
const file = await writeReview(renderReview(run), process.argv[2]);
console.log(file);
if (run.failed) process.exitCode = 1;
