import { createHash } from "node:crypto";
import { lstatSync, mkdirSync, readFileSync, realpathSync } from "node:fs";
import { dirname, isAbsolute, join, resolve } from "node:path";
import { parseEnv } from "node:util";

import { personalJobMs } from "./edition.ts";
import { MockAdmission } from "./admission.ts";
import { verifiedCost } from "./luna-adapter.ts";
import { createPersonalLuna, PersonalLunaError } from "./personal-luna.ts";
import { PersonalBudget } from "./personal-budget.ts";
import { createPhotoService, normalizedLimit, type PersonalService } from "./service.ts";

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

export function personalService({ origin, state, key, send }: Options) {
  if (!/^http:\/\/127\.0\.0\.1:\d{1,5}$/.test(origin) || new URL(origin).origin !== origin
    || typeof send !== "function") throw Error("Invalid private configuration");
  const admission = new MockAdmission(state, personalJobMs);
  let authorizedKey: string | undefined;
  const personal: PersonalService["personal"] = () => {
    try {
      const value = key();
      if (!value) return "key";
      if (authorizedKey && authorizedKey !== fingerprint(value)) return "unavailable";
      return "ready";
    } catch {
      return "unavailable";
    }
  };
  const service = createPhotoService({
    origin, personal, admission, verifiedCost, maxNormalizedBytes: normalizedLimit,
    trustedAddress: () => "127.0.0.1", inputBound: () => 120_000,
    verify: {
      confirmProject() {
        const value = key();
        if (!value) return false;
        authorizedKey ??= fingerprint(value);
        return authorizedKey === fingerprint(value);
      },
    },
    providerFailure: error => error instanceof PersonalLunaError
      ? error : { kind: "uncertain", beforeGeneration: false },
    async transport(body, signal) {
      const value = key();
      if (personal() !== "ready" || !value || authorizedKey !== fingerprint(value)) throw Error("Unavailable");
      const adapter = createPersonalLuna(value, send);
      signal.throwIfAborted();
      // The durable reservation committed before the provider transport was entered.
      return adapter.transport(body, signal);
    },
  });
  return { ...service, stop() { admission.stopped = true; } };
}
