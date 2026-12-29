import { createHash, randomUUID } from "node:crypto";
import { lstatSync, mkdirSync, readFileSync, realpathSync } from "node:fs";
import { dirname, isAbsolute, join, resolve } from "node:path";
import { parseEnv } from "node:util";

import { personalJobMs } from "./edition.ts";
import type { Inspection } from "./report.ts";
import { AdmissionError, MockAdmission } from "./admission.ts";
import { inputLimit, type Stage } from "./budget.ts";
import { readManifest } from "./batch.ts";
import { createPersonalLuna, dispatchedOutputLimit, PersonalLunaError, verifiedPrivateCost } from "./personal-luna.ts";
import { PersonalBudget } from "./personal-budget.ts";
import { createPhotoService, failure, normalizedLimit, reviewedBatch, type PersonalService } from "./service.ts";

function stat(file: string) {
  return lstatSync(file, { throwIfNoEntry: false });
}

// The launcher does not load Next's environment, dev server or .env.example.
// Never choose silently between conflicting projects or follow a file link.
export function projectKey(file: string, fromProcess?: string) {
  const info = stat(file);
  const values = new Set<string>();
  if (fromProcess) values.add(fromProcess.trim());
  if (info) {
    if (!info.isFile() || info.size > 65_536) return;
    const text = readFileSync(file, "utf8");
    if ((text.match(/^\s*(?:export\s+)?OPENAI_API_KEY\s*=/gim) ?? []).length > 1) return;
    for (const [name, value] of Object.entries(parseEnv(text))) {
      if (name.toUpperCase() === "OPENAI_API_KEY" && value) values.add(value.trim());
    }
  }
  const [key] = values;
  if (values.size === 1 && /^sk-[A-Za-z0-9_-]{20,}$/.test(key)) return key;
}

export function personalState(parent: string) {
  if (!isAbsolute(parent) || realpathSync.native(parent) !== resolve(parent)) throw Error("Invalid state directory");
  const dir = join(parent, "red-flag-personal");
  for (let path = dir; ; path = dirname(path)) {
    if (stat(join(path, ".git"))) throw Error("Private state must be outside Git");
    if (path === dirname(path)) break;
  }
  if (!stat(dir)) mkdirSync(dir, { mode: 0o700 });
  if (!stat(dir)?.isDirectory() || realpathSync.native(dir) !== dir) throw Error("Invalid state directory");
  const path = join(dir, "spend.sqlite");
  for (const suffix of ["", "-journal", "-wal", "-shm"]) {
    const info = stat(path + suffix);
    if (info && (!info.isFile() || info.nlink !== 1)) throw Error("Invalid budget file");
  }
  const previous = stat(join(dir, "claimed"));
  if (previous && !previous.isFile()) throw Error("Invalid prior attempt");
  return new PersonalBudget(path, previous && Math.floor(previous.birthtimeMs));
}

type Options = {
  origin: string;
  state: ReturnType<typeof personalState>;
  key: () => string | undefined;
  send: typeof fetch;
};

const fingerprint = (key: string) => createHash("sha256").update(key).digest("hex");

// The account owner verifies an exclusive allocation against the actual project
// dashboard. A project key or a browser declaration alone cannot increase it.
// This is an absolute cycle ceiling INCLUDING existing ledger debits and holds.
export function projectGrant(key: string, jobId?: string): number | undefined {
  try {
    const grant = JSON.parse(process.env.REDFLAG_VERIFIED_GRANT_JSON ?? "");
    if (!key || grant.keyHash !== fingerprint(key) || grant.grantOnly !== true
      || !Number.isSafeInteger(grant.expires) || grant.expires < Date.now() + personalJobMs
      || !Number.isSafeInteger(grant.cycleCeilingMicros) || grant.cycleCeilingMicros <= 0
      || (jobId !== undefined && (!/^[a-f0-9]{64}$/.test(jobId) || jobId !== grant.jobId))) return;
    return grant.cycleCeilingMicros as number;
  } catch {
    return;
  }
}

type Usage = Inspection & {
  stage: Stage; limit?: number; input: number; output: number; reasoning: number; micros: number; edits?: number;
  incomplete?: { reason: "token-limit" | "filtered" | "other"; textBytes: number; whitespaceBytes: number };
};

function configuration({ origin, state, key, send }: Options, jobId?: string, onUsage?: (usage: Usage) => void) {
  if (!/^http:\/\/127\.0\.0\.1:\d{1,5}$/.test(origin) || new URL(origin).origin !== origin
    || typeof send !== "function") throw Error("Invalid private configuration");
  let authorizedKey: string | undefined;
  const grantLimit = () => {
    const value = key();
    return value && fingerprint(value) === authorizedKey ? projectGrant(value, jobId) : undefined;
  };
  const admission = new MockAdmission(state, personalJobMs, grantLimit);
  const personal: PersonalService["personal"] = () => {
    try {
      const value = key();
      if (!value) return "key";
      if ((authorizedKey && authorizedKey !== fingerprint(value)) || !projectGrant(value, jobId)) return "unavailable";
      return "ready";
    } catch {
      return "unavailable";
    }
  };
  const configuration: PersonalService = {
    origin, personal, admission, verifiedCost: verifiedPrivateCost, maxNormalizedBytes: normalizedLimit,
    trustedAddress: () => "127.0.0.1", inputBound: () => inputLimit,
    verify: {
      confirmProject() {
        const value = key();
        if (!value || !projectGrant(value, jobId)) return false;
        authorizedKey ??= fingerprint(value);
        return authorizedKey === fingerprint(value);
      },
    },
    providerFailure: error => error instanceof PersonalLunaError
      ? error : { kind: "uncertain", beforeGeneration: false },
    async transport(body, signal) {
      const value = key();
      if (personal() !== "ready" || !value || authorizedKey !== fingerprint(value)) throw Error("Unavailable");
      const adapter = createPersonalLuna(value, async (target, options) => {
        if (!grantLimit() || state.inspect().stopped) throw Error("Unavailable");
        return send(target, options);
      });
      signal.throwIfAborted();
      // The durable reservation committed before the provider transport was entered.
      const response = await adapter.transport(body, signal);
      if (onUsage) {
        const stage = body.text.format.name === "wrapped_review" ? "editor" : "writer";
        const micros = verifiedPrivateCost(response, inputLimit);
        if (typeof micros === "number") {
          const { usage, output } = response as {
            usage: { input_tokens: number; output_tokens: number; output_tokens_details?: { reasoning_tokens?: number } };
            output: { type: string; phase?: string; content: { type: string; text: string }[] }[];
          };
          // Incomplete replies are always withheld. Measure only the visible
          // message segments, never model reasoning or arbitrary metadata.
          let incomplete: Usage["incomplete"];
          const status = response as { status?: string; incomplete_details?: { reason?: string } };
          if (status.status === "incomplete") {
            const cause = status.incomplete_details?.reason;
            const reason = cause === "max_output_tokens" ? "token-limit" :
              cause === "content_filter" ? "filtered" : "other";
            incomplete = { reason, textBytes: 0, whitespaceBytes: 0 };
            for (const item of Array.isArray(output) ? output : []) {
              if (item?.type !== "message" || !Array.isArray(item.content)) continue;
              for (const part of item.content) {
                if (part?.type !== "output_text" || typeof part.text !== "string") continue;
                const size = Buffer.byteLength(part.text);
                incomplete.textBytes += size;
                incomplete.whitespaceBytes += size - Buffer.byteLength(part.text.replace(/\s/g, ""));
              }
            }
          }
          let edits: number | undefined;
          if (stage === "editor") try {
            const message = output.find(item => item.type === "message" && item.phase !== "commentary");
            const patch = JSON.parse(message?.content.map(part => part.text).join("") ?? "");
            if (Array.isArray(patch.edits)) edits = patch.edits.length;
          } catch { /* Invalid or refused content is handled by the report parser. */ }
          onUsage({ stage, limit: dispatchedOutputLimit(response as object), input: usage.input_tokens, output: usage.output_tokens,
            reasoning: usage.output_tokens_details?.reasoning_tokens ?? 0, micros, edits,
            ...(incomplete ? { incomplete } : {}) });
        }
      }
      return response;
    },
  };
  return { configuration, grantLimit };
}

export function personalService(options: Options) {
  const { configuration: service } = configuration(options);
  return { ...createPhotoService(service), stop() { service.admission.stopped = true; } };
}

// CLI only. The evaluator verifies the frozen plan and the supplied consent
// scope before calling. No HTTP endpoint or synthesized browser declarations.
export async function evaluatePrivateBatch(options: Omit<Options, "origin"> & {
  jobId: string; manifest: string; originals: Buffer[]; signal: AbortSignal; onUsage?: (usage: Usage) => void;
}): Promise<Response> {
  const { jobId, manifest, originals, signal, state, onUsage } = options;
  const id = randomUUID();
  let raw: Buffer | undefined;
  try {
    signal.throwIfAborted();
    const text = Buffer.from(manifest);
    const approved = readManifest(text);
    if (!/^[a-f0-9]{64}$/.test(jobId) || !approved || approved.photos.length !== originals.length
      || approved.photos.some((photo, i) => originals[i].length !== photo.size)) throw new AdmissionError("rejected");
    let pending: Usage | undefined;
    const { configuration: service, grantLimit } = configuration({ ...options, origin: "http://127.0.0.1:4173" }, jobId,
      onUsage && (entry => { pending = entry; }));
    if (onUsage) service.inspectReport = event => {
      if (pending?.stage === event.stage) {
        onUsage({ ...pending, ...event });
        pending = undefined;
      }
    };
    if (!service.verify.confirmProject() || !grantLimit()) throw new AdmissionError("unavailable");
    const prefix = Buffer.alloc(4);
    prefix.writeUInt32BE(text.length);
    raw = Buffer.concat([prefix, text, ...originals]);
    const child = AbortSignal.any([signal, AbortSignal.timeout(personalJobMs)]);
    return await reviewedBatch(raw, service, child, id, bound => {
      const now = Date.now();
      const limit = state.reserve(id, now, bound, { session: jobId, cycleCeiling: grantLimit() ?? 0, jobId });
      if (limit) throw new AdmissionError(limit, state.remaining(now, jobId, jobId).waitSeconds);
    }, () => state.releaseJob(id));
  } catch (error) {
    return failure(null, error, false);
  } finally {
    raw?.fill(0);
  }
}
