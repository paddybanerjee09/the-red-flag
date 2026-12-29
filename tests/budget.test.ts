import assert from "node:assert/strict";
import test from "node:test";
import { BudgetLedger, holdMicros, inputLimit, modeledMicros, outputForCount, outputLimit, privateLimits, stageCeiling } from "../lib/photo/budget.ts";

const day = 86_400_000;
const start = Date.UTC(2026, 0, 3);
const allocation = { start, end: start + 60 * day, availableMicros: 30_000_000 };

function ledgerWith(availableMicros = allocation.availableMicros) {
  const ledger = new BudgetLedger();
  assert.equal(ledger.setCycle({ ...allocation, availableMicros }), true);
  return ledger;
}

test("two maximum counts and generations exactly exhaust the report hold", () => {
  assert.equal(inputLimit, 120_000);
  assert.equal(outputLimit, 40_000);
  assert.equal(holdMicros, 100_000);
  assert.equal(modeledMicros(inputLimit, 0), 15_000);
  assert.equal(modeledMicros(inputLimit, outputLimit), 35_000);
  assert.equal(stageCeiling(inputLimit), holdMicros / 2);
  assert.equal(modeledMicros(inputLimit, outputLimit + 1), null);
  assert.equal(stageCeiling(inputLimit + 1), null);
});

test("no inferred credits, unverified renewal or overlapping cycle can fund dispatch", () => {
  const ledger = new BudgetLedger();
  assert.equal(ledger.check(start), "unavailable");
  assert.equal(ledger.reserve("a", start, 100), "unavailable");
  for (const cycle of [
    { ...allocation, start: Number.NaN }, { ...allocation, end: start },
    { ...allocation, end: Infinity }, { ...allocation, availableMicros: -1 },
    { ...allocation, availableMicros: 0.1 }, { ...allocation, verified: false },
  ]) assert.equal(ledger.setCycle(cycle), false);
  const limited = { ...allocation, availableMicros: 100_000 };
  assert.equal(ledger.setCycle(limited), true);
  limited.availableMicros = 200_000;
  assert.equal(ledger.reserve("a", start, 100), null);
  assert.equal(ledger.setCycle(allocation), false);
  assert.equal(ledger.setCycle({ ...allocation, start: allocation.end - 1, end: allocation.end + day }), false);
  assert.equal(ledger.check(start), "unavailable");
  assert.equal(ledger.check(allocation.end), "unavailable");
  assert.equal(ledger.setCycle({ ...allocation, end: allocation.end + day }), false);
  assert.equal(ledgerWith(99_999).check(start), "unavailable");
});

test("invalid clocks, missing IDs and unknown or excessive total input bounds fail closed", () => {
  const ledger = ledgerWith();
  for (const value of [NaN, Infinity, -1, 1.1, Number.MAX_SAFE_INTEGER + 1]) {
    assert.equal(ledger.check(value), "unavailable");
    assert.equal(ledger.reserve("a", value, 100), "unavailable");
    assert.equal(ledger.reserve("a", start, value), "unavailable");
  }
  for (const input of [0, 120_001]) assert.equal(ledger.reserve("a", start, input), "unavailable");
  assert.equal(ledger.reserve("  ", start, 100), "unavailable");
  assert.equal(ledger.check(start - 1), "unavailable");
  assert.equal(ledger.inspect().runs, 0);
  assert.equal(ledger.reserve("a", start, 120_000), null);
  assert.equal(ledger.settle("a", start, 70_000), true);
  assert.equal(ledger.inspect().dailyMicros, 70_000);
  assert.equal(ledger.reserve("fractional", start, 9), null);
  assert.equal(ledger.settle("fractional", start, 4098), true);
});

test("two advisory checks cannot spend the same last hold and duplicate dispatch stays denied", () => {
  const ledger = ledgerWith(100_000);
  assert.equal(ledger.check(start), null);
  assert.equal(ledger.check(start), null);
  assert.equal(ledger.reserve("one", start, 100), null);
  assert.equal(ledger.reserve("two", start, 100), "unavailable");
  assert.equal(ledger.settle("one", start, 0), true);
  assert.equal(ledger.reserve("one", start, 100), "unavailable");
  assert.equal(ledger.reserve("two", start, 100), null);
  assert.equal(ledger.inspect().cycleMicros, 100_000);
});

test("settle exactly once and retain unknown charges against both limits", () => {
  const ledger = ledgerWith(103_999);
  assert.equal(ledger.reserve("a", start, 100), null);
  assert.equal(ledger.reserve("a", start, 100), "unavailable");
  for (const value of [NaN, Infinity, -1, 1.1, Number.MAX_SAFE_INTEGER + 1]) {
    assert.equal(ledger.settle("a", start, value), false);
  }
  assert.equal(ledger.settle("missing", start, 0), false);
  assert.equal(ledger.inspect().dailyMicros, 100_000);
  assert.equal(ledger.settle("a", start, 4_000), true);
  assert.equal(ledger.settle("a", start, 0), false);
  assert.equal(ledger.inspect().dailyMicros, 4_000);
  assert.equal(ledger.inspect().cycleMicros, 4_000);
  assert.equal(ledger.check(start), "unavailable");
});

test("the 100th full hold fits, the next waits for UTC midnight and rollback cannot reopen yesterday", () => {
  const ledger = ledgerWith();
  const tonight = start + day - 1;
  for (let i = 0; i < 100; i++) assert.equal(ledger.reserve(String(i), tonight, 100), null);
  assert.equal(ledger.inspect().dailyMicros, 10_000_000);
  assert.equal(ledger.check(tonight), "daily");
  assert.equal(ledger.reserve("next", tonight, 100), "daily");
  assert.equal(ledger.reserve("next", tonight + 1, 100), null);
  assert.equal(ledger.settle("0", tonight + 1, 100), true);
  assert.equal(ledger.inspect().dailyMicros, 100_000);
  assert.equal(ledger.inspect().cycleMicros, 10_000_100);
  assert.equal(ledger.reserve("back", tonight, 100), "unavailable");
  assert.equal(ledger.settle("next", tonight, 0), false);
});

test("adjacent cycles can split a UTC day but never reset its spending", () => {
  const ledger = new BudgetLedger();
  const boundary = start + 500;
  assert.equal(ledger.setCycle({ start, end: boundary, availableMicros: 100_000 }), true);
  assert.equal(ledger.setCycle({ start: boundary, end: boundary + day, availableMicros: 100_000 }), true);
  assert.equal(ledger.check(start - 1), "unavailable");
  assert.equal(ledger.reserve("old", boundary - 1, 100), null);
  assert.equal(ledger.reserve("new", boundary, 100), null);
  assert.equal(ledger.inspect().dailyMicros, 200_000);
  assert.equal(ledger.settle("old", boundary, 1_000), true);
  assert.equal(ledger.inspect().dailyMicros, 101_000);
  assert.equal(ledger.inspect().cycleMicros, 100_000);
  assert.equal(ledger.check(boundary), "unavailable");
});

test("an unknown cost becomes final once at 24h and survives both expiry horizons", () => {
  const ledger = ledgerWith(100_000);
  assert.equal(ledger.reserve("a", start, 100), null);
  ledger.sweep(start + day - 1);
  assert.equal(ledger.inspect().held, 1);
  ledger.sweep(start + day);
  assert.equal(ledger.inspect().held, 0);
  assert.equal(ledger.settle("a", start + day, 0), false);
  ledger.sweep(start + 2 * day - 1);
  assert.equal(ledger.inspect().runs, 1);
  ledger.sweep(start + 2 * day);
  assert.equal(ledger.inspect().runs, 0);
  assert.equal(ledger.settle("a", start + 2 * day, 0), false);
  ledger.sweep(start + 35 * day - 1);
  assert.equal(ledger.inspect().days, 1);
  ledger.sweep(start + 35 * day);
  assert.equal(ledger.inspect().days, 0);
  assert.equal(ledger.inspect().cycleMicros, 100_000);
  assert.equal(ledger.check(start + 35 * day), "unavailable");
});

test("a cycle cannot spend above thirty dollars even with a larger verified allocation", () => {
  const ledger = ledgerWith(50_000_000);
  for (let date = 0; date < 3; date++) {
    for (let i = 0; i < 100; i++) {
      assert.equal(ledger.reserve(date + "-" + i, start + date * day, 120_000), null);
    }
  }
  assert.equal(ledger.check(start + 20 * day), "unavailable");
  assert.equal(ledger.inspect().cycleMicros, 30_000_000);
  assert.equal(ledger.check(start + 56 * day), "unavailable");
  assert.equal(ledger.inspect().days, 0);
  assert.equal(ledger.inspect().cycleMicros, 30_000_000);
});

test("a verified overage stops this ledger even inside the hold, across sweeps and scheduled renewals", () => {
  for (const amount of [70_001, 100_001]) {
    const ledger = ledgerWith();
    assert.equal(ledger.setCycle({ ...allocation, start: allocation.end, end: allocation.end + day }), true);
    assert.equal(ledger.reserve("a", start, 120_000), null);
    assert.equal(ledger.settle("a", start, amount), false);
    assert.equal(ledger.inspect().cycleMicros, amount);
    assert.equal(ledger.check(start), "unavailable");
    assert.equal(ledger.check(allocation.end), "unavailable");
    assert.equal(ledger.reserve("b", allocation.end, 100), "unavailable");
  }
});

test("late evidence can raise the conservative charge but cannot release it", () => {
  const ledger = ledgerWith();
  assert.equal(ledger.reserve("a", start, 100), null);
  assert.equal(ledger.settle("a", start + day, 101_000), false);
  assert.equal(ledger.inspect().cycleMicros, 101_000);
  assert.equal(ledger.settle("a", start + day, 101_000), false);
  assert.equal(ledger.inspect().cycleMicros, 101_000);
  assert.equal(ledger.check(start + day), "unavailable");
});

test("a verified input count can only use its own unspent half of the hold", () => {
  assert.equal(outputForCount(1), privateLimits.countedOutputLimit);
  assert.equal(outputForCount(inputLimit), outputLimit);
  for (const n of [0, 0.5, NaN, -1, Infinity, inputLimit + 1]) assert.equal(outputForCount(n), 0);
  let previous: number = holdMicros;
  for (let n = 1; n <= inputLimit; n++) {
    const cap = outputForCount(n);
    const cost = stageCeiling(n)!;
    assert.ok(cap <= previous && cap >= outputLimit && cap <= privateLimits.countedOutputLimit);
    assert.ok(cost <= holdMicros / 2 && cost === Math.ceil(n / 8) + Math.ceil((n + 4 * cap) / 8));
    assert.equal(modeledMicros(n, cap + 1, n), null);
    previous = cap;
  }
});
