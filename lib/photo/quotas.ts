import { privateLimits } from "./budget.ts";
import { fileByteLimit, photoLimit } from "./edition.ts";

// Synchronous counters shared by the mock services. Only pseudonymous keys enter these maps.
export type Actor = { session: string; network: string };
type Charge = { at: number; amount: number };

const minute = 60_000;
const hour = 60 * minute;
const MiB = 1024 * 1024;

function counter(scope: keyof Actor | "site", period: number, limit: number) {
  return { scope, period, limit, history: new Map<string, Charge[]>() };
}
type Counter = ReturnType<typeof counter>;

// Read newest first. The charge that takes the total over the limit must expire
// along with every older charge before this request fits. No counter is changed.
function retryAfter(counters: Counter[], actor: Actor, now: number, amount: number) {
  let delay = 0;
  for (const { scope, period, limit, history } of counters) {
    const charges = history.get(scope === "site" ? "" : actor[scope]);
    if (!charges) continue;
    let total = amount;
    for (let index = charges.length - 1; index >= 0; index--) {
      const charge = charges[index];
      const remaining = charge.at + period - now;
      if (remaining <= 0) break;
      total += charge.amount;
      if (total > limit) {
        delay = Math.max(delay, remaining);
        break;
      }
    }
  }
  return Math.ceil(delay / 1000);
}

function record(counters: Counter[], actor: Actor, now: number, amount: number) {
  const charge = { at: now, amount };
  for (const { scope, history } of counters) {
    const key = scope === "site" ? "" : actor[scope];
    const charges = history.get(key) ?? [];
    // Normally append. Preserve chronological order if the clock steps back.
    let index = charges.length;
    while (index > 0 && charges[index - 1].at > now) index--;
    charges.splice(index, 0, charge);
    history.set(key, charges);
  }
  return charge;
}

export class Quotas {
  constructor(personal = false) {
    if (!personal) return;
    // Two preflight operations per report. Size every upload window for
    // complete 5 × 12 MiB batches, without raising the per-file limit.
    const { session, network, rollingDay } = privateLimits;
    const batch = fileByteLimit * photoLimit;
    this.checks = [counter("session", 10 * minute, 2 * session), counter("network", 10 * minute, 2 * network)];
    this.reports = [
      counter("session", 30 * minute, session), counter("network", hour, network),
      counter("site", 24 * hour, rollingDay),
    ];
    this.uploads = [
      counter("session", 30 * minute, session * batch), counter("network", hour, network * batch),
      counter("site", 24 * hour, rollingDay * batch),
    ];
  }
  private readonly checks = [
    counter("session", 10 * minute, 10),
    counter("network", 10 * minute, 60),
  ];
  private readonly reports = [
    counter("session", 30 * minute, 3),
    counter("network", hour, 10),
    counter("network", 24 * hour, 12),
    counter("site", minute, 6),
  ];
  private readonly uploads = [
    counter("session", 30 * minute, 120 * MiB),
    counter("network", hour, 480 * MiB),
    counter("site", minute, 240 * MiB),
  ];
  private readonly pending = new Map<string, Charge>();

  small(actor: Actor, now: number): number {
    const wait = retryAfter(this.checks, actor, now, 1);
    if (!wait) record(this.checks, actor, now, 1);
    return wait;
  }

  wait(actor: Actor, now: number): number {
    return retryAfter(this.reports, actor, now, 1);
  }

  // The caller reserves the budget between wait and start without yielding.
  start(actor: Actor, now: number): void {
    record(this.reports, actor, now, 1);
  }

  // The service supplies a unique run ID and a validated original byte count.
  beginUpload(actor: Actor, now: number, runId: string, bytes: number): number {
    const wait = retryAfter(this.uploads, actor, now, bytes);
    if (!wait) this.pending.set(runId, record(this.uploads, actor, now, bytes));
    return wait;
  }

  finishUpload(runId: string, received: number): void {
    const charge = this.pending.get(runId);
    if (!charge) return;
    this.pending.delete(runId);
    // Only the original charge is shared across its windows. A late or repeated
    // settlement cannot refund another run or move usage into a new window.
    if (Number.isSafeInteger(received) && received >= 0) charge.amount = Math.min(received, charge.amount);
  }

  sweep(now: number): void {
    for (const { period, history } of [...this.checks, ...this.reports, ...this.uploads]) {
      for (const [key, charges] of history) {
        const active = charges.filter(charge => charge.amount > 0 && charge.at + period > now);
        if (!active.length) history.delete(key);
        else if (active.length !== charges.length) history.set(key, active);
      }
    }
    // All upload leases expire well before an hour, even in private mode.
    for (const [runId, charge] of this.pending) {
      if (charge.at + hour <= now) this.pending.delete(runId);
    }
  }
}
