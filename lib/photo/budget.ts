// Limits shared by the private launcher and the in-memory simulation.
// A check is advisory. Only reserve, synchronously at dispatch, commits a hold.
const day = 86_400_000;
export const holdMicros = 20_000;
export const dailyLimit = 500_000;
export const cycleLimit = 10_000_000;

type VerifiedCycle = { start: number; end: number; availableMicros: number };
type Cycle = VerifiedCycle & { charged: number };
type Run = { started: number; ceiling: number; cycle: Cycle; state: "held" | "estimated" | "settled" };
type Denial = "daily" | "unavailable" | "cycle";

const utcDay = (now: number) => Math.floor(now / day);
const validInteger = (value: number) => Number.isSafeInteger(value) && value >= 0;

export const outputLimit = 8192;

// Standard short-context rates in microUSD: 1/8 per input (including default
// cache writes), 1/2 per output (including reasoning). Round up, never down.
export function modeledMicros(input: number, output: number) {
  if (!validInteger(input) || input === 0 || input > 120_000 || !validInteger(output) || output > outputLimit) return null;
  return Math.ceil((input + 4 * output) / 8);
}

export class BudgetLedger {
  private cycles: Cycle[] = [];
  private closedThrough = 0;
  private readonly daily = new Map<number, number>();
  private readonly runs = new Map<string, Run>();
  private lastTime = -1;
  private stopped = false;

  // Only the test harness can supply a verified allocation. No inferred renewal.
  setCycle(value: VerifiedCycle): boolean {
    if (this.stopped || !value || typeof value !== "object" || Object.keys(value).length !== 3
      || !["start", "end", "availableMicros"].every(key => Object.hasOwn(value, key))) return false;
    const { start, end, availableMicros } = value;
    if (!validInteger(start) || !validInteger(end) || start >= end || end <= this.lastTime
      || !validInteger(availableMicros) || start < this.closedThrough
      || this.cycles.some(cycle => start < cycle.end && end > cycle.start)) return false;
    this.cycles.push({ start, end, availableMicros, charged: 0 });
    return true;
  }

  sweep(now: number): boolean {
    if (!validInteger(now) || now < this.lastTime) return false;
    this.lastTime = now;
    for (const [id, run] of this.runs) {
      // Holds are already charged. Finalizing or forgetting a run never adds
      // another charge or refunds it. The active cycle outlives the daily rows.
      if (now - run.started >= 2 * day) this.runs.delete(id);
      else if (run.state === "held" && now - run.started >= day) run.state = "estimated";
    }
    for (const date of this.daily.keys()) {
      if (utcDay(now) - date >= 35) this.daily.delete(date);
    }
    this.cycles = this.cycles.filter(cycle => {
      if (cycle.end > now) return true;
      this.closedThrough = Math.max(this.closedThrough, cycle.end);
      return false;
    });
    return true;
  }

  private activeCycle() {
    return this.cycles.find(cycle => cycle.start <= this.lastTime && this.lastTime < cycle.end);
  }

  private availability(now: number): Cycle | Denial {
    if (!this.sweep(now) || this.stopped) return "unavailable";
    const cycle = this.activeCycle();
    if (!cycle || cycle.charged + holdMicros > Math.min(cycleLimit, cycle.availableMicros)) return "unavailable";
    if ((this.daily.get(utcDay(now)) ?? 0) + holdMicros > dailyLimit) return "daily";
    return cycle;
  }

  check(now: number): Denial | null {
    const result = this.availability(now);
    return typeof result === "string" ? result : null;
  }

  reserve(runId: string, now: number, maxInputTokens: number): Denial | null {
    // The injected bound covers the whole request, including images and schema.
    const ceiling = modeledMicros(maxInputTokens, outputLimit);
    if (typeof runId !== "string" || !runId.trim() || ceiling === null || ceiling > holdMicros) return "unavailable";
    const cycle = this.availability(now);
    if (typeof cycle === "string") return cycle;
    if (this.runs.has(runId)) return "unavailable";
    const date = utcDay(now);
    this.daily.set(date, (this.daily.get(date) ?? 0) + holdMicros);
    cycle.charged += holdMicros;
    this.runs.set(runId, { started: now, ceiling, cycle, state: "held" });
    return null;
  }

  // Only a verified total can reduce a hold. Unknown cost requires no call.
  // Zero is reserved for proven non-dispatch. Never credit a later day or cycle.
  settle(runId: string, now: number, actualMicros: number | "over-limit"): boolean {
    if (!this.sweep(now)) return false;
    const run = this.runs.get(runId);
    if (!run || run.state === "settled") return false;
    if (actualMicros === "over-limit") {
      // The simulated rates no longer guarantee a ceiling. Freeze starts and keep the hold.
      this.stopped = true;
      return false;
    }
    if (!validInteger(actualMicros)) return false;
    const overage = actualMicros > run.ceiling;
    if (overage) this.stopped = true;
    if (run.state === "estimated" && actualMicros <= holdMicros) return false;
    const date = utcDay(run.started);
    const change = actualMicros - holdMicros;
    const dayCharge = this.daily.get(date)! + change;
    const cycleCharge = run.cycle.charged + change;
    if (!validInteger(dayCharge) || !validInteger(cycleCharge)) return false;
    this.daily.set(date, dayCharge);
    run.cycle.charged = cycleCharge;
    run.state = "settled";
    return !overage;
  }

  // Aggregate snapshots for deterministic tests only. No run IDs leave the ledger.
  inspect() {
    return {
      runs: this.runs.size, held: [...this.runs.values()].filter(run => run.state === "held").length,
      days: this.daily.size, dailyMicros: this.daily.get(utcDay(this.lastTime)) ?? 0,
      cycleMicros: this.activeCycle()?.charged ?? null, stopped: this.stopped,
    };
  }
}
