import { DatabaseSync } from "node:sqlite";
import { cycleLimit, dailyLimit, holdMicros, modeledMicros, outputLimit } from "./budget.ts";

const day = 86_400_000;
const date = (now: number) => Math.floor(now / day);
const valid = (amount: number) => Number.isSafeInteger(amount) && amount >= 0;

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
      `);
      this.atomic(() => {
        if (this.db.prepare("SELECT id FROM balance WHERE id=1").get()) return;
        // The earlier private server recorded a start but no cost. Migrate
        // that single unresolved attempt once, without touching the old file.
        if (priorAttempt !== undefined && !valid(priorAttempt)) throw Error("Invalid prior attempt");
        const initial = priorAttempt === undefined ? 0 : holdMicros;
        this.db.prepare("INSERT INTO balance VALUES(1, ?, ?, 0)").run(initial, priorAttempt ?? 0);
        if (priorAttempt !== undefined) {
          this.db.prepare("INSERT INTO days VALUES(?, ?)").run(date(priorAttempt), initial);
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
    this.db.prepare("DELETE FROM requests WHERE started <= ?").run(now - 2 * day);
    this.db.prepare("DELETE FROM days WHERE day <= ?").run(date(now) - 35);
  }

  sweep(now: number) {
    if (!valid(now) || this.balance().updated > now) return false;
    this.prune(now);
    return true;
  }

  check(now: number) {
    const { amount, updated, stopped } = this.balance();
    if (!valid(now) || now < updated || stopped) return "unavailable" as const;
    if (amount + holdMicros > cycleLimit) return "cycle" as const;
    if (this.dayTotal(now) + holdMicros > dailyLimit) return "daily" as const;
    return null;
  }

  reserve(id: string, now: number, maxInputTokens: number) {
    const ceiling = modeledMicros(maxInputTokens, outputLimit);
    if (!id.trim() || ceiling === null || ceiling > holdMicros) return "unavailable" as const;
    return this.atomic(() => {
      const denial = this.check(now);
      if (denial) return denial;
      this.prune(now);
      if (this.db.prepare("SELECT 1 FROM requests WHERE run=?").get(id)) return "unavailable" as const;
      this.db.prepare("INSERT INTO requests VALUES(?, ?, ?, 0)").run(id, now, ceiling);
      this.db.prepare("UPDATE balance SET amount=amount+?, updated=? WHERE id=1").run(holdMicros, now);
      this.db.prepare("INSERT INTO days VALUES(?, ?) ON CONFLICT(day) DO UPDATE SET amount=amount+excluded.amount")
        .run(date(now), holdMicros);
      return null;
    });
  }

  settle(id: string, now: number, actual: number | "over-limit") {
    return this.atomic(() => {
      const run = this.db.prepare("SELECT started, ceiling FROM requests WHERE run=? AND settled=0").get(id);
      if (!run || !valid(now) || now < this.balance().updated) return false;
      if (actual === "over-limit" || actual > Number(run.ceiling)) {
        this.db.prepare("UPDATE balance SET stopped=1 WHERE id=1").run();
        return false;
      }
      const start = Number(run.started);
      if (!valid(actual) || now - start >= day) return false;
      // Refund only a verified difference to the day that incurred it. Unknown
      // charges stay fully debited even after pruning their individual records.
      const change = actual - holdMicros;
      this.db.prepare("UPDATE days SET amount=amount+? WHERE day=?").run(change, date(start));
      this.db.prepare("UPDATE balance SET amount=amount+?, updated=? WHERE id=1").run(change, now);
      this.db.prepare("UPDATE requests SET settled=1 WHERE run=?").run(id);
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
