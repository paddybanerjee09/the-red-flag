import { createHmac, randomBytes, randomUUID, timingSafeEqual } from "node:crypto";
import { isIP } from "node:net";
import { BudgetLedger, type Denial, type PrivateDispatch, type Stage } from "./budget.ts";
import { Quotas, type Actor } from "./quotas.ts";
import { readManifest } from "./batch.ts";
import { hasFields } from "./context.ts";
import type { ReportFailureReason } from "./report-failure.ts";

const minute = 60_000;
export const sessionSeconds = 30 * 60;
export const consentVersion = "permission,luna,quiz";
export const jobLeaseMs = 90_000;
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

type Failure = "cycle" | "credentials" | "access" | "quota" | "count" | "count-network" | "count-service" | "too-large" | "request" | "invalid-report"
  | ReportFailureReason | "expired" | "rejected" | "limited" | "busy" | "unavailable" | "daily" | "uncertain";
export class AdmissionError extends Error {
  readonly state: Failure;
  readonly wait: number;
  constructor(state: Failure, wait = 0) {
    super(state);
    this.state = state;
    this.wait = wait;
  }
}

export type Verification = (token: string, signal: AbortSignal) => Promise<unknown>;
export type LocalVerification = { confirmProject: () => boolean };
export type Session = Actor & { expires: number };
type Approval = { session: string; expires: number; ageProof: string };
type Grant = {
  runId: string; session: string; expires: number; eligibleUntil: number;
  manifestProof: string; manifestBytes: number; photoBytes: number;
};
type Lease = { grant: Grant; session: string; expires: number; dispatched: boolean; stop: AbortSignal };

// The test adapter supplies the address out of band. Forwarding headers are never a source.
function networkKey(address: string | undefined) {
  if (!address || address.includes("%")) throw new AdmissionError("unavailable");
  if (isIP(address) === 4) return address;
  if (isIP(address) !== 6) throw new AdmissionError("unavailable");
  const canonical = new URL("http://[" + address + "]/").hostname.slice(1, -1);
  const [left, right] = canonical.split("::");
  const head = left ? left.split(":") : [];
  const tail = right ? right.split(":") : [];
  const words = [...head, ...Array(8 - head.length - tail.length).fill("0"), ...tail];
  // IPv4 mapped by a dual-stack socket must share the IPv4 bucket.
  if (words.slice(0, 6).join(":") === "0:0:0:0:0:ffff") {
    return words.slice(6).flatMap(word => {
      const n = parseInt(word, 16);
      return [n >> 8, n & 255];
    }).join(".");
  }
  return words.slice(0, 4).join(":");
}

function ensureReady(wait: number) {
  if (wait > 0) throw new AdmissionError("limited", wait);
}

async function verifyChallenge(verify: Verification, hostname: string, token: string, parent: AbortSignal) {
  const signal = AbortSignal.any([parent, AbortSignal.timeout(5_000)]);
  signal.throwIfAborted();
  const stopped = Promise.withResolvers<null>();
  const cancel = () => stopped.resolve(null);
  signal.addEventListener("abort", cancel, { once: true });
  try {
    const answer = await Promise.race([verify(token, signal), stopped.promise]);
    if (signal.aborted) throw new AdmissionError("unavailable");
    if (!answer || typeof answer !== "object") throw new AdmissionError("unavailable");
    const result = answer as Record<string, unknown>;
    const at = typeof result.challenge_ts === "string" ? Date.parse(result.challenge_ts) : NaN;
    const age = Date.now() - at;
    if (result.success !== true || result.hostname !== hostname || result.action !== "wrapped_generate"
      || !(age >= 0 && age < 5 * minute)) throw new AdmissionError("rejected");
  } finally {
    signal.removeEventListener("abort", cancel);
  }
}

// Pass ONE instance to every simulated worker. Synchronous claims, admission and
// dispatch model separate database transactions. No grant, photo or quiz is persisted.
export class MockAdmission {
  readonly budget: Pick<BudgetLedger, keyof BudgetLedger> & {
    reserve: (id: string, now: number, bound: number, dispatch?: PrivateDispatch) => Denial | null;
    settleStage?: (id: string, now: number, stage: Stage, amount: number | "over-limit") => boolean;
    remaining?: (now: number, session: string) => { waitSeconds: number };
  };
  private readonly grantLimit?: () => number | undefined;

  readonly leaseMs: number;
  constructor(budget: MockAdmission["budget"] = new BudgetLedger(), leaseMs = jobLeaseMs,
    grantLimit?: () => number | undefined) {
    this.budget = budget;
    this.leaseMs = leaseMs;
    this.quotas = new Quotas(!!grantLimit);
    this.grantLimit = grantLimit;
  }

  readonly quotas: Quotas;
  available = true;
  #stop = new AbortController();
  #key = randomBytes(32);
  #approvals = new Map<string, Approval>();
  #tokens = new Map<string, number>();
  #runs = new Map<string, number>();
  #grants = new Map<string, Grant>();
  #leases = new Map<string, Lease>();

  // Workers share one signal until the next stop. Resuming cannot revive old work.
  get stopSignal() { return this.#stop.signal; }
  get stopped() { return this.stopSignal.aborted; }
  set stopped(value: boolean) {
    if (value === this.stopped) return;
    if (value === false) {
      this.#stop = new AbortController();
      return;
    }
    this.#approvals.clear();
    this.#grants.clear();
    // Keep duplicate claims, quotas, leases and cost reservations intact.
    this.#stop.abort();
  }

  #proof(kind: string, value: string | Uint8Array) {
    return createHmac("sha256", this.#key).update(kind + "\0").update(value).digest("hex");
  }

  cookie(request: Request) {
    const current = this.#session(request);
    const id = current?.session ?? randomUUID();
    const value = id + "." + (current?.expires ?? Date.now() + sessionSeconds * 1000);
    return value + "." + this.#proof("session", value);
  }

  #session(request: Request) {
    const raw = request.headers.get("cookie")?.match(/(?:^|;\s*)photo_session=([^;]+)/)?.[1];
    if (!raw) return;
    const [id, expiry, mac, extra] = raw.split(".");
    if (extra !== undefined || !uuid.test(id) || !/^\d{1,16}$/.test(expiry) || !/^[a-f0-9]{64}$/.test(mac)) return;
    const expected = this.#proof("session", id + "." + expiry);
    if (Number(expiry) > Date.now() && timingSafeEqual(Buffer.from(mac), Buffer.from(expected))) {
      return { session: id, expires: Number(expiry) };
    }
  }

  actor(request: Request, trustedAddress: string | undefined) {
    const session = this.#session(request);
    if (!session) throw new AdmissionError("expired");
    this.sweep();
    this.#online();
    return { ...session, network: this.#proof("network", networkKey(trustedAddress)) };
  }

  #online() {
    if (this.available !== true || this.stopped !== false) throw new AdmissionError("unavailable");
  }

  sweep() {
    const now = Date.now();
    for (const table of [this.#tokens, this.#runs]) {
      for (const [id, expires] of table) if (expires <= now) table.delete(id);
    }
    for (const table of [this.#approvals, this.#grants, this.#leases]) {
      for (const [id, item] of table) if (item.expires <= now) table.delete(id);
    }
    this.quotas.sweep(now);
    this.budget.sweep(now);
  }

  small(actor: Actor) {
    ensureReady(this.quotas.small(actor, Date.now()));
  }

  approve(actor: Session, age: number) {
    this.#online();
    if (actor.expires <= Date.now()) throw new AdmissionError("expired");
    const approval = randomUUID();
    this.#approvals.set(approval, {
      session: actor.session, expires: actor.expires, ageProof: this.#proof(approval, String(age)),
    });
    return approval;
  }

  #capacity(actor: Session, now: number) {
    this.#online();
    if (actor.expires <= now) throw new AdmissionError("expired");
    ensureReady(this.quotas.wait(actor, now));
    ensureReady(this.budget.remaining?.(now, actor.session).waitSeconds ?? 0);
    const limit = this.budget.check(now);
    if (limit) throw new AdmissionError(limit);
    if (this.#leases.size >= 2 || [...this.#leases.values()].some(lease => lease.session === actor.session)) {
      throw new AdmissionError("busy");
    }
  }

  async preflight(actor: Session, approval: string, data: unknown, verify: Verification | LocalVerification,
    hostname: string, signal: AbortSignal) {
    const challenge = typeof verify === "function";
    const fields = challenge ? ["runId", "token", "manifest"] : ["runId", "manifest"];
    if (!hasFields(data, fields)) throw new AdmissionError("rejected");
    const { runId, manifest } = data;
    if (typeof runId !== "string" || !uuid.test(runId) || typeof manifest !== "string") throw new AdmissionError("rejected");
    const token = challenge ? data.token : runId;
    if (typeof token !== "string" || !token.trim() || token.length > 2048) throw new AdmissionError("rejected");
    const age = this.#approvals.get(approval);
    if (!age || age.session !== actor.session || age.expires <= Date.now()) throw new AdmissionError("expired");
    const bytes = Buffer.from(manifest, "utf8");
    const parsed = readManifest(bytes);
    if (!parsed || age.ageProof !== this.#proof(approval, String(parsed.quiz.age))) throw new AdmissionError("rejected");
    const manifestProof = this.#proof(consentVersion, bytes);
    const photoBytes = parsed.photos.reduce((sum, item) => sum + item.size, 0);
    // Private preflight is same-origin only and bound to this session and submission.
    const tokenKey = this.#proof("challenge", token);
    const now = Date.now();
    this.#capacity(actor, now);
    if (this.#tokens.has(tokenKey) || this.#runs.has(runId)) throw new AdmissionError("rejected");
    // Both claims precede the first await, even if the verifier accepts two simultaneous checks.
    this.#approvals.delete(approval);
    this.#tokens.set(tokenKey, now + 10 * minute);
    this.#runs.set(runId, now + 48 * 60 * minute);
    if (typeof verify === "function") await verifyChallenge(verify, hostname, token, signal);
    else if (!verify.confirmProject()) throw new AdmissionError("unavailable");
    signal.throwIfAborted();
    this.sweep();
    this.#capacity(actor, Date.now());
    const grant = randomUUID();
    this.#grants.set(grant, {
      runId, session: actor.session, eligibleUntil: age.expires,
      expires: Math.min(age.expires, Date.now() + 5 * minute),
      manifestProof, manifestBytes: bytes.length, photoBytes,
    });
    return grant;
  }

  begin(actor: Session, id: string) {
    const now = Date.now();
    const grant = this.#grants.get(id);
    if (!grant || grant.session !== actor.session || grant.expires <= now) throw new AdmissionError("expired");
    this.#grants.delete(id);
    this.#capacity(actor, now);
    ensureReady(this.quotas.beginUpload(actor, now, grant.runId, grant.photoBytes));
    this.#leases.set(grant.runId, {
      grant, session: actor.session, expires: now + this.leaseMs, dispatched: false, stop: this.stopSignal,
    });
    return grant;
  }

  matches(grant: Grant, raw: Buffer) {
    return raw.length === 4 + grant.manifestBytes + grant.photoBytes &&
      raw.readUInt32BE(0) === grant.manifestBytes &&
      this.#proof(consentVersion, raw.subarray(4, 4 + grant.manifestBytes)) === grant.manifestProof;
  }

  release(grant: Grant) {
    if (this.#leases.get(grant.runId)?.grant === grant) this.#leases.delete(grant.runId);
  }

  finish(grant: Grant, received: number, inFlight = false) {
    this.quotas.finishUpload(grant.runId, Math.min(grant.photoBytes, Math.max(0, received - 4 - grant.manifestBytes)));
    if (!inFlight) this.release(grant);
  }

  dispatch(actor: Session, grant: Grant, maxInputTokens: number) {
    const now = Date.now();
    this.#online();
    if (grant.eligibleUntil <= now) throw new AdmissionError("expired");
    const lease = this.#leases.get(grant.runId);
    if (!lease || lease.grant !== grant || lease.session !== actor.session
      || lease.expires <= now || lease.dispatched || lease.stop.aborted) {
      throw new AdmissionError("unavailable");
    }
    ensureReady(this.quotas.wait(actor, now));
    // The writer claims one attempt and both stage holds. The editor belongs
    // to that same grant and does not claim a second attempt.
    const limit = this.budget.reserve(grant.runId, now, maxInputTokens, this.grantLimit
      ? { session: actor.session, cycleCeiling: this.grantLimit() ?? 0 } : undefined);
    if (limit) throw new AdmissionError(limit, this.budget.remaining?.(now, actor.session).waitSeconds ?? 0);
    lease.dispatched = true;
    this.quotas.start(actor, now);
  }
}
