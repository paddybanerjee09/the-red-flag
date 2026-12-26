import assert from "node:assert/strict";
import test from "node:test";
import { summarize } from "./startup-stats.mjs";

function matrix() {
  const rows = [];
  for (const count of [5, 1]) {
    for (const waitMs of [6000, 0, 2000]) {
      for (const mode of ["early", "sequential"]) {
        for (const trial of [1, 2, 3]) {
          const elapsedMs = count * 100 + waitMs + (mode === "early"
            ? [350, 100, 200][trial - 1] : [1200, 4000, 900][trial - 1]);
          rows.push({ count, waitMs, trial, mode, elapsedMs, status: "ok" });
        }
      }
    }
  }
  return rows;
}

function cell(rows, count, waitMs, mode) {
  return rows.filter(row => row.count === count && row.waitMs === waitMs && row.mode === mode);
}

test("reports the difference of independent medians in a fixed order without changing the trials", () => {
  const rows = matrix();
  const before = structuredClone(rows);
  const { cells, meetsTiming } = summarize(rows);
  assert.deepEqual(rows, before);
  assert.equal(meetsTiming, true);
  assert.deepEqual(cells.map(row => [row.count, row.waitMs]), [
    [1, 0], [1, 2000], [1, 6000], [5, 0], [5, 2000], [5, 6000],
  ]);
  assert.deepEqual(cells[1], {
    count: 1, waitMs: 2000, sequentialMs: 3300, earlyMs: 2300, savedMs: 1000,
    sequentialTimeouts: 0, earlyTimeouts: 0,
  });
  assert.equal(cells[4].earlyMs, 2700);
});

test("each two-second condition must independently save a full second without rounding", () => {
  for (const count of [1, 5]) {
    const rows = matrix();
    cell(rows, count, 2000, "early")[2].elapsedMs += 0.25;
    const result = summarize(rows);
    assert.equal(result.meetsTiming, false);
    assert.equal(result.cells.find(c => c.count === count && c.waitMs === 2000).savedMs, 999.75);
  }
  const rows = matrix();
  for (const row of cell(rows, 1, 0, "early")) row.elapsedMs += 1500;
  const { cells, meetsTiming } = summarize(rows);
  assert.equal(cells[0].savedMs, -500);
  assert.equal(meetsTiming, true);
});

test("timeouts invalidate the affected median and are compared per cell, never pooled", () => {
  const rows = matrix();
  const slow = cell(rows, 1, 0, "sequential");
  slow[0].status = slow[1].status = "timeout";
  cell(rows, 1, 0, "early")[0].status = "timeout";
  const { cells, meetsTiming } = summarize(rows);
  assert.equal(meetsTiming, true);
  assert.deepEqual(cells[0], {
    count: 1, waitMs: 0, sequentialMs: null, earlyMs: null, savedMs: null,
    sequentialTimeouts: 2, earlyTimeouts: 1,
  });
  cell(rows, 5, 6000, "early")[0].status = "timeout";
  const result = summarize(rows);
  assert.equal(result.meetsTiming, false);
  assert.equal(result.cells[5].sequentialMs, 7700);
  assert.equal(result.cells[5].earlyMs, null);
  assert.equal(result.cells[5].savedMs, null);
});

test("an incomplete two-second comparison or any error prevents a pass", () => {
  const rows = matrix();
  cell(rows, 5, 2000, "sequential")[0].status = "timeout";
  assert.equal(summarize(rows).meetsTiming, false);
  const errored = matrix();
  cell(errored, 1, 6000, "sequential")[0].status = "error";
  const { cells, meetsTiming } = summarize(errored);
  assert.equal(meetsTiming, false);
  assert.equal(cells[2].sequentialMs, null);
  assert.equal(cells[2].sequentialTimeouts, 0);
  assert.equal(cells[2].earlyMs, 6300);
  assert.equal(cells[2].savedMs, null);
});

test("rejects missing, extra, duplicate and malformed measurements even when marked failed", () => {
  const rows = matrix();
  for (const bad of [undefined, {}, [], rows.slice(1), [...rows, rows[0]]]) assert.throws(() => summarize(bad));
  const duplicates = rows.slice();
  duplicates[0] = { ...rows[1], elapsedMs: 123, status: "timeout" };
  assert.throws(() => summarize(duplicates), /Duplicate/);
  for (const patch of [
    { count: 2 }, { waitMs: "2000" }, { trial: 0 }, { mode: "other" }, { status: "failed" },
    { elapsedMs: -1 }, { elapsedMs: "1" }, { elapsedMs: NaN }, { elapsedMs: Infinity, status: "timeout" },
    { extra: true },
  ]) {
    assert.throws(() => summarize([{ ...rows[0], ...patch }, ...rows.slice(1)]), /Invalid/);
  }
  for (const invalid of [null, undefined, { count: 5 }]) {
    assert.throws(() => summarize([invalid, ...rows.slice(1)]), /Invalid/);
  }
});
