import assert from "node:assert/strict";
import test from "node:test";
import { generateReport } from "../lib/photo/report.ts";
import { ReportFailure } from "../lib/photo/report-failure.ts";
import { frame, quiz } from "./luna-fixtures.ts";

test("a refusal and an incomplete reply carry distinct local reasons without provider text", async () => {
  const message = { type: "message", role: "assistant", status: "completed" };
  const refusal = { ...message, content: [{ type: "refusal", refusal: "private explanation" }] };
  const invalid = { ...message, content: [{ type: "output_text", text: "{}" }] };
  for (const [reason, response] of [
    ["report-refused", { status: "completed", output: [refusal] }],
    ["report-incomplete", { status: "incomplete", incomplete_details: { reason: "max_output_tokens" }, output: [] }],
    [null, { status: "completed", output: [invalid] }],
  ] as const) {
    let calls = 0;
    await assert.rejects(generateReport(async () => {
      calls++;
      return response;
    }, quiz, [frame], [Buffer.from("synthetic")], new AbortController().signal), error => {
      if (reason === null) return error instanceof Error && !(error instanceof ReportFailure);
      assert.ok(error instanceof ReportFailure);
      assert.equal(error.message, "Report unavailable");
      assert.equal(error.cause, undefined);
      assert.deepEqual({ ...error }, { reason });
      return true;
    });
    assert.equal(calls, 1);
  }
});
