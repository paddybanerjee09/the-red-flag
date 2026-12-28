import { isDeepStrictEqual } from "node:util";
import OpenAI from "openai";
import type { InputTokenCountParams } from "openai/resources/responses/input-tokens";
import { readBounded } from "./bounded.ts";
import { modeledMicros, outputLimit } from "./budget.ts";
import { hasFields, isQuizSummary } from "./context.ts";
import { verifiedCost } from "./luna-adapter.ts";
import { compactInstructions } from "./luna-prompt.ts";
import { compactEffort, compactSchema } from "./compact.ts";
import { personalProviderMs } from "./edition.ts";
import type { MockTransport } from "./report.ts";

const baseURL = "https://api.openai.com/v1";
const holdMicros = 20_000;
type FailureKind = "credentials" | "access" | "quota" | "count" | "count-network" | "count-service" | "too-large" | "request" | "over-limit" | "uncertain";

export class PersonalLunaError extends Error {
  readonly kind: FailureKind;
  readonly #beforeGeneration: boolean;

  constructor(kind: FailureKind, beforeGeneration = false) {
    super("Luna request failed");
    this.kind = kind;
    this.#beforeGeneration = beforeGeneration;
  }

  get beforeGeneration() {
    return this.#beforeGeneration;
  }
}

const failed = () => new PersonalLunaError("request");

// Only the server's generateReport builder supplies this body. Snapshot the shared
// inputs before counting so edits cannot change what the second request sends.
function countBody(body: Parameters<MockTransport>[0]) {
  const { input: messages, ...settings } = body;
  const { model, tools, tool_choice, reasoning, instructions, text } = structuredClone(settings);
  // Copy each mutable container. The content fields are immutable strings, so
  // the two requests can safely share even large base64 image values.
  const input = messages.map(({ role, content }) => ({
    role, content: content.map(part => part.type === "input_image"
      ? { type: part.type, detail: part.detail, image_url: part.image_url }
      : { type: part.type, text: part.text }),
  }));
  const content = input[0]?.content;
  const first = content?.[0];
  if (input.length !== 1 || input[0].role !== "user" || first?.type !== "input_text") throw failed();
  const { questionnaire, photoCount } = JSON.parse(first.text);
  if (!isQuizSummary(questionnaire) || !Number.isInteger(photoCount) || photoCount < 1 || photoCount > 5
    || content.length !== 1 + 2 * photoCount || model !== "gpt-6-luna" || outputLimit !== 8192
    || !isDeepStrictEqual(tools, []) || tool_choice !== "none" || !isDeepStrictEqual(reasoning, { effort: compactEffort })
    || instructions !== compactInstructions(questionnaire.attraction)
    || !isDeepStrictEqual(text, { format: {
      name: "cheater_wrapped", type: "json_schema", strict: true, schema: compactSchema(questionnaire, photoCount),
    } })) throw failed();
  for (let i = 1; i < content.length; i += 2) {
    const image = content[i + 1];
    if (content[i].type !== "input_text" || image.type !== "input_image" || image.detail !== "auto"
      || !image.image_url.startsWith("data:image/png;base64,")) throw failed();
  }
  const count = { model, tools, tool_choice, reasoning, instructions, input, text } satisfies InputTokenCountParams;
  if (!isDeepStrictEqual(body, { ...count, store: false, max_output_tokens: outputLimit })) throw failed();
  return count;
}

async function readJson(response: Response, limit: number, signal: AbortSignal): Promise<unknown> {
  const bytes = await readBounded(response, limit, signal, undefined, personalProviderMs);
  if (!bytes) throw failed();
  return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
}

// One count and at most one generation per instance. The private caller owns the spending hold.
export function createPersonalLuna(apiKey: string, send: typeof fetch) {
  if (typeof window !== "undefined" || typeof send !== "function"
    || typeof apiKey !== "string" || !/^[!-~]+$/.test(apiKey)) throw failed();
  let used = false;
  let next = baseURL + "/responses/input_tokens";
  // The SDK wraps fetch errors. Preserve only a local classification, never
  // a thrown value, provider body, headers, request data or nested cause.
  let failure: FailureKind = "count";
  let generationAttempted = false;
  const client = new OpenAI({
    apiKey, adminAPIKey: null, organization: null, project: null, webhookSecret: null,
    baseURL, logLevel: "off", maxRetries: 0, timeout: personalProviderMs,
    fetch: async (url, init) => {
      if (!next || String(url) !== next || init?.method !== "POST" || !init.signal
        || typeof init.body !== "string") throw failed();
      init.signal.throwIfAborted();
      const target = next;
      next = "";
      // Rebuild the headers to exclude environment-supplied custom headers,
      // project overrides and credentials. Do not follow even same-origin redirects.
      if (target === baseURL + "/responses") {
        generationAttempted = true;
        failure = "uncertain";
      }
      const response = await send(target, {
        method: "POST", body: init.body, signal: init.signal, redirect: "error", cache: "no-store",
        headers: { authorization: "Bearer " + apiKey, "content-type": "application/json", "accept-encoding": "identity" },
      }).catch(() => {
        if (target !== baseURL + "/responses" && !init.signal?.aborted) failure = "count-network";
        throw failed();
      });
      if (target !== baseURL + "/responses" && response.status >= 500) failure = "count-service";
      if (response.status === 200 && !response.redirected && !init.signal.aborted
        && response.headers.get("content-type")?.split(";")[0].trim().toLowerCase() === "application/json") {
        return response;
      }
      if (!response.redirected && !init.signal.aborted) {
        switch (response.status) {
          case 400: failure = "request"; break;
          case 401: failure = "credentials"; break;
          case 403:
          case 404: failure = "access"; break;
          case 413: failure = "too-large"; break;
          case 429: failure = "quota"; break;
        }
      }
      // Do not let the SDK buffer an error body, expose diagnostics or retry.
      void response.body?.cancel().catch(() => {});
      throw failed();
    },
  });

  const transport: MockTransport = async (body, parent) => {
    if (used) throw failed();
    used = true;
    const signal = AbortSignal.any([parent, AbortSignal.timeout(personalProviderMs)]);
    const cancelled = Promise.withResolvers<never>();
    const stop = () => cancelled.reject(failed());
    let shared: ReturnType<typeof countBody> | undefined;
    try {
      signal.throwIfAborted();
      shared = countBody(body);
      signal.addEventListener("abort", stop, { once: true });
      const count = await Promise.race([
        client.responses.inputTokens.count(shared, { signal }).asResponse(), cancelled.promise,
      ]);
      const result = await readJson(count, 4096, signal);
      if (!hasFields(result, ["object", "input_tokens"]) || result.object !== "response.input_tokens"
        || typeof result.input_tokens !== "number" || !Number.isSafeInteger(result.input_tokens)
        || result.input_tokens < 1) throw failed();
      const ceiling = modeledMicros(result.input_tokens, outputLimit);
      if (ceiling === null || ceiling > holdMicros) {
        failure = "too-large";
        throw failed();
      }

      signal.throwIfAborted();
      next = baseURL + "/responses";
      const response = await Promise.race([
        client.responses.create({
          ...shared, service_tier: "default", store: false, max_output_tokens: outputLimit,
        }, { signal }).asResponse(), cancelled.promise,
      ]);
      const answer = await readJson(response, 1024 * 1024, signal);
      signal.throwIfAborted();
      const cost = verifiedCost(answer, result.input_tokens);
      if (cost === "over-limit" || (typeof cost === "number" && cost > ceiling)) {
        failure = "over-limit";
        throw failed();
      }
      if (typeof cost !== "number" || !answer || typeof answer !== "object"
        || !("service_tier" in answer) || answer.service_tier !== "default") throw failed();
      // The existing report parser withholds refusals, truncation and invalid
      // writing after the caller has settled the verified cost.
      return answer;
    } catch {
      throw new PersonalLunaError(failure, !generationAttempted);
    } finally {
      next = "";
      signal.removeEventListener("abort", stop);
      if (shared) shared.input[0].content.length = 0;
    }
  };
  return { transport, verifiedCost };
}
