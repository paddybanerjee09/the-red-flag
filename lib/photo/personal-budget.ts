import { DatabaseSync } from "node:sqlite";
import { createHash } from "node:crypto";
import { cycleLimit, dailyLimit, holdMicros, privateLimits, stageCeiling,
  type Denial, type PrivateDispatch, type Stage } from "./budget.ts";
import { personalJobMs } from "./edition.ts";

const day = 86_400_000;
const date = (now: number) => Math.floor(now / day);
const valid = (amount: number) => Number.isSafeInteger(amount) && amount >= 0;
const actor = (session: string) => createHash("sha256").update(session).digest("hex");

// Anonymous cost records only. SQLite serializes the final check and debit
// across private launchers. No browser operation can reset the grant balance.
export class PersonalBudget {
  private readonly db: DatabaseSync;

  constructor(file: string, priorAttempt?: number) {
    this.db = new DatabaseSync(file);
    try {
      this.db.exec(`
        PRAGMA busy_timeout = 2000;
        PRAGMA synchronous = FULL;
        CREATE TABLE IF NOT EXISTS balance (
          id INTEGER PRIMARY KEY CHECK (id=1), amount INTEGER NOT NULL CHECK (amount>=0),
          updated INTEGER NOT NULL, stopped INTEGER NOT NULL CHECK (stopped IN (0,1))
        ) STRICT;
        CREATE TABLE IF NOT EXISTS days (
          day INTEGER PRIMARY KEY, amount INTEGER NOT NULL CHECK (amount>=0)
        ) STRICT;
        CREATE TABLE IF NOT EXISTS requests (
          run TEXT PRIMARY KEY, started INTEGER NOT NULL, ceiling INTEGER NOT NULL, settled INTEGER NOT NULL
        ) STRICT;
        CREATE INDEX IF NOT EXISTS requests_by_time ON requests(started);
        CREATE TABLE IF NOT EXISTS reviewed (
          run TEXT PRIMARY KEY, actor TEXT NOT NULL, job TEXT,
          writer INTEGER, editor INTEGER, lease INTEGER NOT NULL
        ) STRICT;
        CREATE TABLE IF NOT EXISTS evaluations (
          job TEXT PRIMARY KEY, attempts INTEGER NOT NULL
        ) STRICT;
      `);
      this.atomic(() => {
        if (this.db.prepare("SELECT id FROM balance WHERE id=1").get()) return;
        // The earlier private server recorded a start but no cost. Migrate
        // that single unresolved attempt once, without touching the old file.
        if (priorAttempt !== undefined && !valid(priorAttempt)) throw Error("Invalid prior attempt");
        const initial = priorAttempt === undefined ? 0 : 20_000; // Preserve the original one-pass hold.
        this.db.prepare("INSERT INTO balance VALUES(1, ?, ?, 0)").run(initial, priorAttempt ?? 0);
        if (priorAttempt !== undefined) {
          this.db.prepare("INSERT INTO days VALUES(?, ?)").run(date(priorAttempt), initial);
          this.db.prepare("INSERT INTO requests VALUES('legacy', ?, ?, 0)").run(priorAttempt, initial);
        }
      });
    } catch (error) {
      this.db.close();
      throw error;
    }
  }

  close() { this.db.close(); }

  private atomic<T>(operation: () => T) {
    this.db.exec("BEGIN IMMEDIATE");
    try {
      const result = operation();
      this.db.exec("COMMIT");
      return result;
    } catch (error) {
      this.db.exec("ROLLBACK");
      throw error;
    }
  }

  private balance() {
    const row = this.db.prepare("SELECT amount, updated, stopped FROM balance WHERE id=1").get();
    if (!row || typeof row.amount !== "number" || !valid(row.amount) ||
      typeof row.updated !== "number" || !valid(row.updated)) throw Error("Invalid local budget");
    return { amount: row.amount, updated: row.updated, stopped: row.stopped !== 0 };
  }

  private dayTotal(now: number) {
    return Number(this.db.prepare("SELECT amount FROM days WHERE day=?").get(date(now))?.amount ?? 0);
  }

  // Cycle renewal requires a separately confirmed operator decision (D290).
  setCycle() { return false; }

  private prune(now: number) {
    this.db.prepare("DELETE FROM reviewed WHERE run IN (SELECT run FROM requests WHERE started <= ?)").run(now - 2 * day);
    const requests = this.db.prepare("DELETE FROM requests WHERE started <= ?").run(now - 2 * day);
    const days = this.db.prepare("DELETE FROM days WHERE day <= ?").run(date(now) - 35);
    if (requests.changes || days.changes) {
      // Never reopen a window whose evidence was pruned after a clock jump.
      this.db.prepare("UPDATE balance SET updated=? WHERE id=1").run(now);
    }
  }

  sweep(now: number) {
    if (!valid(now)) return false;
    return this.atomic(() => {
      if (this.balance().updated > now) return false;
      this.prune(now);
      return true;
    });
  }

  check(now: number) {
    const { amount, updated, stopped } = this.balance();
    if (!valid(now) || now < updated || stopped) return "unavailable" as const;
    if (amount + holdMicros > cycleLimit) return "cycle" as const;
    if (this.dayTotal(now) + holdMicros > dailyLimit) return "daily" as const;
    return null;
  }

  // All private processes use the same IPv4 loopback address. Count existing
  // pre-migration attempts in that network and the system-wide window too.
  remaining(now: number, session = "", jobId?: string) {
    const { amount, updated, stopped } = this.balance();
    const rows = this.db.prepare(`
      SELECT started, actor FROM requests LEFT JOIN reviewed USING (run)
      WHERE started > ? ORDER BY started DESC
    `).all(now - day);
    let waitMs = 0;
    function window(rows: { started?: unknown }[], count: number, period: number) {
      if (rows.length >= count) waitMs = Math.max(waitMs, Number(rows[count - 1].started) + period - now);
    }
    const hash = actor(session);
    window(rows.filter(row => row.actor === hash), privateLimits.session, day / 48);
    window(rows, privateLimits.network, day / 24);
    window(rows, privateLimits.rollingDay, day);
    const jobStarts = jobId ? this.db.prepare("SELECT attempts FROM evaluations WHERE job=?").get(jobId) : null;
    return {
      dayMicros: Math.max(0, dailyLimit - this.dayTotal(now)), cycleMicros: Math.max(0, cycleLimit - amount),
      attempts: Math.max(0, privateLimits.rollingDay - rows.length),
      jobAttempts: Math.max(0, privateLimits.job - Number(jobStarts?.attempts ?? 0)),
      waitSeconds: Math.ceil(waitMs / 1000), stopped: stopped || !valid(now) || now < updated,
    };
  }

  reserve(id: string, now: number, maxInputTokens: number, dispatch?: PrivateDispatch): Denial | null {
    const stage = stageCeiling(maxInputTokens);
    if (!id.trim() || stage === null || 2 * stage > holdMicros || !dispatch || !dispatch.session
      || !valid(dispatch.cycleCeiling)) return "unavailable";
    const { session, cycleCeiling, jobId } = dispatch;
    if (jobId !== undefined && !/^[a-f0-9]{64}$/.test(jobId)) return "unavailable";
    return this.atomic(() => {
      const denial = this.check(now);
      if (denial) return denial;
      if (this.balance().amount + holdMicros > cycleCeiling) return "cycle" as const;
      const capacity = this.remaining(now, session, jobId);
      if (capacity.waitSeconds) return "limited" as const;
      if (jobId) {
        if (capacity.jobAttempts <= 0) return "unavailable" as const;
        const live = this.db.prepare("SELECT COUNT(*) AS n FROM reviewed WHERE job IS NOT NULL AND lease > ?").get(now);
        if (Number(live?.n) >= privateLimits.evaluatorConcurrency) return "busy" as const;
      }
      this.prune(now);
      if (this.db.prepare("SELECT 1 FROM requests WHERE run=?").get(id)) return "unavailable" as const;
      this.db.prepare("INSERT INTO requests VALUES(?, ?, ?, 0)").run(id, now, 2 * stage);
      this.db.prepare("INSERT INTO reviewed VALUES(?, ?, ?, NULL, NULL, ?)").run(
        id, actor(session), jobId ?? null, jobId ? now + personalJobMs : 0);
      if (jobId) this.db.prepare(`
        INSERT INTO evaluations VALUES(?, 1) ON CONFLICT(job) DO UPDATE SET attempts=attempts+1
      `).run(jobId);
      this.db.prepare("UPDATE balance SET amount=amount+?, updated=? WHERE id=1").run(holdMicros, now);
      this.db.prepare("INSERT INTO days VALUES(?, ?) ON CONFLICT(day) DO UPDATE SET amount=amount+excluded.amount")
        .run(date(now), holdMicros);
      return null;
    });
  }

  settleStage(id: string, now: number, stage: Stage, actual: number | "over-limit") {
    return this.settle(id, now, actual, stage);
  }

  releaseJob(id: string) {
    this.db.prepare("UPDATE reviewed SET lease=0 WHERE run=?").run(id);
  }

  settle(id: string, now: number, actual: number | "over-limit", stage?: Stage) {
    return this.atomic(() => {
      const run = this.db.prepare(`
        SELECT started, ceiling, writer, editor FROM requests JOIN reviewed USING (run)
        WHERE run=? AND settled=0
      `).get(id);
      if (!run || !valid(now) || now < this.balance().updated) return false;
      if (stage ? run[stage] !== null : run.writer !== null || run.editor !== null) return false;
      const divisor = stage ? 2 : 1;
      if (actual === "over-limit" || actual > Number(run.ceiling) / divisor) {
        this.db.prepare("UPDATE balance SET stopped=1 WHERE id=1").run();
        return false;
      }
      const start = Number(run.started);
      if (!valid(actual) || now - start >= day) return false;
      // Refund only a verified difference to the day that incurred it. Unknown
      // charges stay fully debited even after pruning their individual records.
      const change = actual - holdMicros / divisor;
      this.db.prepare("UPDATE days SET amount=amount+? WHERE day=?").run(change, date(start));
      this.db.prepare("UPDATE balance SET amount=amount+?, updated=? WHERE id=1").run(change, now);
      if (stage === "writer") this.db.prepare("UPDATE reviewed SET writer=? WHERE run=?").run(actual, id);
      if (stage === "editor") this.db.prepare("UPDATE reviewed SET editor=? WHERE run=?").run(actual, id);
      if (!stage || run.writer !== null || run.editor !== null) {
        this.db.prepare("UPDATE requests SET settled=1 WHERE run=?").run(id);
      }
      return true;
    });
  }

  inspect() {
    const { amount, updated, stopped } = this.balance();
    const row = this.db.prepare("SELECT COUNT(*) AS runs, COUNT(*) FILTER(WHERE settled=0 AND started>?) AS held FROM requests")
      .get(updated - day)!;
    return {
      runs: Number(row.runs), held: Number(row.held),
      days: Number(this.db.prepare("SELECT COUNT(*) AS n FROM days").get()!.n),
      dailyMicros: this.dayTotal(updated), cycleMicros: amount, stopped,
    };
  }
}
