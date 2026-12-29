import { inputLimit, outputLimit } from "../lib/photo/budget.ts";
import { rehearseCounts } from "./luna-counts.ts";

if (process.argv.length !== 2) throw new Error("This offline rehearsal has no inputs or switches");
globalThis.fetch = async () => { throw new Error("Network disabled during rehearsal"); };
const simulated = {
  grantOnly: true, lunaEnabled: true, standardShortRatesVerified: true,
  netGrantMicros: 400_000, spendRoomMicros: 400_000, expiresAt: Date.now() + 3_600_000,
  requestsRemaining: 4, tokensRemaining: 2 * (2 * inputLimit + outputLimit),
};

console.log(`Offline only. Simulated access and ${inputLimit.toLocaleString("en-US")} input tokens per pass`
  + ` with up to ${outputLimit.toLocaleString("en-US")} output tokens.`);
console.log("No measured counts, actual account verification, transfers, generation or spending.");
const { rows } = await rehearseCounts(() => simulated, async () =>
  Response.json({ object: "response.input_tokens", input_tokens: inputLimit }));
let total = 0;
for (const row of rows) {
  total += row.micros;
  console.log(row.title, "| photos", row.photos, "| count request bytes", row.countBytes,
    "| modeled USD", (row.micros / 1e6).toFixed(6), "| paired request SHA-256", row.fingerprint);
}
console.log("Modeled total USD", (total / 1e6).toFixed(6), "| planned holds USD 0.400000 | actual spend USD 0");
console.log("Stop for review. Actual access and input counts remain unverified.");
