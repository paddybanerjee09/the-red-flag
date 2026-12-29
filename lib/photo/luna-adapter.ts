import OpenAI from "openai";
import { readBounded } from "./bounded.ts";
import { modeledMicros } from "./budget.ts";
import { generationTimeoutMs } from "./report.ts";
import type { MockService } from "./service.ts";

const baseURL = "https://luna.invalid/v1";
const maxResponseBytes = 1024 * 1024;

type OfflineRequest = {
  path: "/v1/responses";
  method: "POST";
  body: string;
  signal: AbortSignal;
};

function record(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}

function isLuna(model: unknown) {
  if (model === "gpt-6-luna") return true;
  if (typeof model !== "string") return false;
  const date = /^gpt-6-luna-(\d{4}-\d{2}-\d{2})$/.exec(model)?.[1];
  if (!date) return false;
  const time = Date.parse(date);
  return Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === date;
}

function validDetail(details: unknown, key: string, limit: number) {
  if (details === undefined) return true;
  if (!record(details)) return false;
  const count = details[key];
  return typeof count === "number" && Number.isSafeInteger(count) && count >= 0 && count <= limit;
}

// Settle confirmed usage before the report validator decides whether to display anything.
export function verifiedCost(value: unknown, inputBound: number, counted = false) {
  if (!record(value) || !isLuna(value.model) || !record(value.usage)) return;
  if (value.status !== "completed" && value.status !== "incomplete"
    && value.status !== "failed" && value.status !== "cancelled") return;
  const usage = value.usage;
  const { input_tokens: input, output_tokens: output, total_tokens: total } = usage;
  if (typeof input !== "number" || typeof output !== "number" || !Number.isSafeInteger(total)
    || total !== input + output || (value.status === "completed" && output === 0)
    || !validDetail(usage.input_tokens_details, "cached_tokens", input)
    || !validDetail(usage.output_tokens_details, "reasoning_tokens", output)) return;
  if (!Number.isSafeInteger(input) || input <= 0 || !Number.isSafeInteger(output) || output < 0) return;
  if (input > inputBound) return "over-limit";
  return modeledMicros(input, output, counted ? inputBound : undefined) ?? "over-limit";
}

// Only tests construct this client. The callback sees serialized JSON, never SDK
// headers, credentials or a routable destination. There is no default transport.
export function createOfflineLunaAdapter(
  respond: (request: OfflineRequest) => Promise<Response>,
): Pick<MockService, "transport" | "verifiedCost"> {
  if (typeof respond !== "function") throw new Error("Missing in-memory responder");
  const client = new OpenAI({
    apiKey: "offline-placeholder", adminAPIKey: null, organization: null, project: null, webhookSecret: null,
    baseURL, logLevel: "off", timeout: generationTimeoutMs, maxRetries: 0,
    fetch: async (url, init) => {
      if (String(url) !== baseURL + "/responses" || init?.method !== "POST"
        || typeof init.body !== "string" || !init.signal) throw new Error("Unexpected SDK request");
      init.signal.throwIfAborted();
      const response = await respond({
        path: "/v1/responses", method: init.method, body: init.body, signal: init.signal,
      });
      if (response.status === 200) return response;
      // The SDK would otherwise parse an unbounded provider error body.
      void response.body?.cancel().catch(() => {});
      return new Response(null, { status: response.ok ? 502 : response.status });
    },
  });

  return {
    verifiedCost,
    async transport(body, signal) {
      try {
        signal.throwIfAborted();
        const response = await client.responses.create(body, { signal }).asResponse();
        // An uncooperative fake can return a buffered reply after cancellation.
        // Only reconcile immediately available usage. generateReport already withheld the result.
        const readSignal = signal.aborted ? AbortSignal.timeout(0) : signal;
        const bytes = await readBounded(response, maxResponseBytes, readSignal, undefined, generationTimeoutMs);
        if (!bytes || response.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json") {
          throw new Error("Invalid response");
        }
        return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes)) as unknown;
      } catch {
        // Do not log or propagate SDK errors, request data or response excerpts.
        throw new Error("Luna request failed");
      }
    },
  };
}
