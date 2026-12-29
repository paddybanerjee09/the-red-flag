import { createHash } from "node:crypto";
import { isDeepStrictEqual } from "node:util";
import OpenAI from "openai";
import type { InputTokenCountParams } from "openai/resources/responses/input-tokens";
import { readBounded } from "../lib/photo/bounded.ts";
import { BudgetLedger, holdMicros as hold, inputLimit, stageCeiling, outputForCount, outputLimit } from "../lib/photo/budget.ts";
import { editorRequest, generationTimeoutMs, validatePrivateBody, type MockTransport } from "../lib/photo/report.ts";
import { validateReply } from "../lib/photo/reply.ts";
import { answers, prepare } from "./luna-harness.ts";
import { cases, exampleFor } from "./luna-rehearsal.ts";
import { setup } from "./mock-photo.ts";

type Generation = Parameters<MockTransport>[0];
type Fake = (index: number, body: string, signal: AbortSignal) => Promise<Response>;
const baseURL = "https://luna.invalid/v1";
const digest = (wire: string) => createHash("sha256").update(wire).digest("hex");
const sufficient = (value: number, min: number) => Number.isSafeInteger(value) && value >= min;

// A hypothetical, isolated allocation after competing use. Never read account data.
export type Access = {
  grantOnly: boolean;
  lunaEnabled: boolean;
  standardShortRatesVerified: boolean;
  netGrantMicros: number;
  expiresAt: number;
  spendRoomMicros: number;
  requestsRemaining: number;
  tokensRemaining: number;
};

function eligible(access: Access, pending: number, input: number = inputLimit) {
  return access?.lunaEnabled === true && access.grantOnly === true
    && access.standardShortRatesVerified === true
    && sufficient(access.expiresAt, Date.now() + generationTimeoutMs)
    && sufficient(access.netGrantMicros, pending * hold)
    && sufficient(access.spendRoomMicros, pending * hold)
    && sufficient(access.requestsRemaining, 4)
    && sufficient(access.tokensRemaining, 2 * (2 * input + outputForCount(input)));
}

// Capture the exact approved request after admission, screening and face checks.
// Returning zero deliberately stops the mock before a budget hold or generation.
export async function capture(plan: typeof cases[number]) {
  const input = await prepare(plan.set, plan.watch);
  const bodies: Generation[] = [];
  let dispatched = false;
  const client = setup({
    detectFaces: async () => [input.region],
    inputBound: body => { bodies.push(structuredClone(body)); return 0; },
    transport: async () => { dispatched = true; throw new Error("Generation disabled"); },
  });
  const response = await client.post(input.batch, await client.permit(input.batch));
  if (response.status !== 503 || dispatched || client.store.budget.inspect().runs || bodies.length !== 1) {
    throw new Error("Unexpected preflight");
  }
  const writer = counted(bodies[0]);
  return { ...writer, photos: input.frames.length, frames: input.frames, observations: input.observations };
}

function counted(body: Generation) {
  const { model, input: items, instructions, reasoning, text, tool_choice, tools } = body;
  const count = { model, tools, tool_choice, reasoning, instructions, input: items, text } satisfies InputTokenCountParams;
  if (!validatePrivateBody(body) || !isDeepStrictEqual(body, { ...count, store: false, max_output_tokens: outputLimit })
    || model !== "gpt-6-luna" || reasoning.effort !== "xhigh" || tool_choice !== "none" || tools.length
    || !text.format.strict || text.format.type !== "json_schema") {
    throw new Error("Unexpected generation contract");
  }
  return { count, fingerprint: digest(JSON.stringify(body)) };
}

async function countInput(index: number, payload: InputTokenCountParams, respond: Fake, parent: AbortSignal) {
  const signal = AbortSignal.any([parent, AbortSignal.timeout(generationTimeoutMs)]);
  const expected = JSON.stringify(payload);
  const client = new OpenAI({
    apiKey: "offline-placeholder", adminAPIKey: null, organization: null, project: null, webhookSecret: null,
    baseURL, logLevel: "off", maxRetries: 0, timeout: generationTimeoutMs,
    fetch: async (url, init) => {
      if (String(url) !== baseURL + "/responses/input_tokens" || init?.method !== "POST"
        || init.body !== expected || !init.signal) throw new Error("Unexpected count request");
      init.signal.throwIfAborted();
      const result = await respond(index, expected, init.signal);
      if (result.status === 200) return result;
      void result.body?.cancel().catch(() => {});
      return new Response(null, { status: 502 });
    },
  });
  const stopped = Promise.withResolvers<never>();
  const cancel = () => stopped.reject(new Error("Count cancelled"));
  signal.throwIfAborted();
  signal.addEventListener("abort", cancel, { once: true });
  try {
    const response = await Promise.race([client.responses.inputTokens.count(payload, { signal }).asResponse(), stopped.promise]);
    const bytes = await readBounded(response, 4096, signal);
    if (!bytes || response.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json") {
      throw new Error("Invalid count envelope");
    }
    const result = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
    const input: number = result?.input_tokens;
    const micros = stageCeiling(input);
    if (micros === null || micros > hold / 2 || !isDeepStrictEqual(result, { object: "response.input_tokens", input_tokens: input })) {
      throw new Error("Invalid count");
    }
    return { input, micros, countBytes: Buffer.byteLength(expected) };
  } finally {
    signal.removeEventListener("abort", cancel);
  }
}

type Row = Readonly<{ title: string; photos: number; fingerprint: string; input: number; micros: number; countBytes: number }>;

// The review receipt contains no portraits, questionnaire fields or instructions.
// Count results are fixtures. There is no provider transport or generation switch.
export async function rehearseCounts(access: () => Access, respond: Fake, signal = new AbortController().signal) {
  const rows: Row[] = [];
  try {
    if (typeof respond !== "function" || cases.length !== 4) throw new Error("Missing count fake");
    const expiry = access().expiresAt;
    function verify() {
      signal.throwIfAborted();
      const limits = access();
      if (!eligible(limits, 4) || limits.expiresAt !== expiry) throw new Error("Unverified allocation");
    }
    for (const [index, plan] of cases.entries()) {
      verify();
      const { count, photos, fingerprint, frames, observations } = await capture(plan);
      const editor = counted(editorRequest(answers, validateReply({ observations, report: exampleFor(plan) }, answers, frames)));
      verify();
      const writer = await countInput(index * 2, count, respond, signal);
      verify();
      const review = await countInput(index * 2 + 1, editor.count, respond, signal);
      verify();
      rows.push(Object.freeze({
        title: plan.title, photos, fingerprint: digest(fingerprint + editor.fingerprint),
        input: Math.max(writer.input, review.input), micros: writer.micros + review.micros,
        countBytes: writer.countBytes + review.countBytes,
      }));
    }
    if (new Set(rows.map(item => item.fingerprint)).size !== 4) throw new Error("Duplicate request");
    const reviewId = digest(JSON.stringify({ expiry, rows }));
    return Object.freeze({ reviewId, expiry, rows: Object.freeze(rows) });
  } catch {
    throw new Error("Offline count rehearsal stopped at case " + Math.min(rows.length + 1, 4));
  }
}

type Receipt = Awaited<ReturnType<typeof rehearseCounts>>;

// Exercise the two explicit review checkpoints without ever issuing a report.
// No refund or retry on a failed attempt. Only tests supply approval events.
export function simulateReview(receipt: Receipt, access: () => Access) {
  const ledger = new BudgetLedger();
  const { expiry, rows, reviewId } = receipt;
  let stage: "counts" | "ready" | "pending" | "close-up" | "complete" | "stopped" = "counts";
  let index = 0;
  const stop = () => { stage = "stopped"; return false; };
  return {
    stage: () => stage,
    heldMicros: () => ledger.inspect().cycleMicros ?? 0,
    approveCounts(id: string) {
      if (stage !== "counts" || rows.length !== 4 || id !== reviewId || id !== digest(JSON.stringify({ expiry, rows }))
        || !ledger.setCycle({ start: Date.now(), end: expiry, availableMicros: 4 * hold })) return stop();
      stage = "ready";
      return true;
    },
    reserve(wire: readonly string[]) {
      if (stage !== "ready") return stop();
      const row = rows[index];
      try {
        const limits = access();
        if (!eligible(limits, 4 - index, row.input) || limits.expiresAt !== expiry || wire.length !== 2 || digest(wire.map(digest).join("")) !== row.fingerprint
          || ledger.reserve(row.fingerprint, Date.now(), row.input) !== null) return stop();
      } catch {
        return stop();
      }
      stage = "pending";
      return true;
    },
    finish(validated: boolean) {
      if (stage !== "pending" || validated !== true) return stop();
      index++;
      stage = index === 1 ? "close-up" : index === 4 ? "complete" : "ready";
      return true;
    },
    approveCloseUp(approved: boolean) {
      if (stage !== "close-up" || approved !== true) return stop();
      stage = "ready";
      return true;
    },
  };
}
