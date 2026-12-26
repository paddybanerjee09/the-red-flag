// Opt-in D191 experiment. Only the hash-pinned fixtures collected by the
// browser harness reach this module. No HTTP requests, screening service or Luna.
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { setTimeout as sleep } from "node:timers/promises";
import { isDeepStrictEqual } from "node:util";
import { normalizePhoto } from "../lib/photo/normalize.ts";
import { maxBatchBytes, recheckBatch } from "./face-recheck.mjs";
import { summarize } from "./startup-stats.mjs";

const modes = ["sequential", "early"];

async function prepare(photos) {
  const pngs = [];
  let remaining = maxBatchBytes;
  for (const { buffer, mimeType } of photos) {
    const png = await normalizePhoto(buffer, mimeType, remaining);
    assert.ok(png, "Fixture normalization failed");
    pngs.push(png);
    remaining -= png.length;
  }
  return { photos, pngs };
}

// Times start at the final screening step. The ten-second face deadline begins
// separately at Python launch and never restarts when the input pipe opens.
async function run({ photos, pngs }, mode, screen) {
  let pipe;
  let launches = 0;
  let beforeClearance;
  const launch = (...args) => {
    launches++;
    const child = execFile(...args);
    pipe = child.stdin;
    return child;
  };
  async function check() {
    const passed = await screen();
    beforeClearance = pipe?.bytesWritten ?? 0;
    return passed;
  }

  const start = performance.now();
  let result, failure;
  try {
    if (mode === "sequential" && await check() !== true) throw Error("Final check blocked.");
    result = await recheckBatch(process.env.FACE_RECHECK_PYTHON, pngs, photos, launch,
      mode === "early" ? check : undefined);
  } catch (error) {
    failure = error;
  }
  const elapsedMs = performance.now() - start;
  return { elapsedMs, result, failure, launches, bytes: pipe ? pipe.bytesWritten : 0, beforeClearance };
}

async function checkFailures(batch) {
  for (const mode of modes) {
    for (const reason of ["blocked", "cancelled", "stalled"]) {
      const controller = new AbortController();
      const screen = async () => {
        if (reason === "blocked") {
          await sleep(100);
          return false;
        }
        if (reason === "cancelled") setTimeout(() => controller.abort(), 100);
        await sleep(10_000, null, { signal: controller.signal });
        throw Error("Screening stalled.");
      };
      const { failure, result, bytes, launches, elapsedMs } = await run(batch, mode, screen);
      assert.equal(result, undefined);
      assert.equal(launches, mode === "early" ? 1 : 0);
      assert.equal(bytes, 0, "Data sent before clearance");
      if (reason === "blocked") assert.equal(failure?.message, "Final check blocked.");
      if (reason === "cancelled") assert.equal(failure?.name, "AbortError");
      if (reason === "stalled") {
        assert.ok(failure?.code === "FACE_TIMEOUT" || failure?.message === "Screening stalled.");
      }
      console.log("safety", mode, reason, Math.round(elapsedMs), "ms | launches", launches, "| bytes", bytes);
    }
  }
}

export async function compareStartup(batches) {
  const fixtures = new Map();
  const rows = [];
  const references = new Map();
  let consistent = true;
  let pairs = 0;
  try {
    for (const count of [1, 5]) {
      const { photos } = batches.find(batch => batch.name === (count === 1 ? "one" : "five"));
      assert.equal(photos.length, count);
      fixtures.set(count, await prepare(photos));
    }
    // Keep each pair adjacent. Alternate the leading mode within each cell
    // and across successive pairs, with exactly nine starts for each mode.
    for (const count of [1, 5]) {
      const batch = fixtures.get(count);
      const expectedBytes = 1 + batch.pngs.reduce((n, png) => n + png.length + 4, 0);
      for (const waitMs of [0, 2000, 6000]) {
        for (let trial = 1; trial <= 3; trial++) {
          const order = pairs++ % 2 ? [...modes].reverse() : modes;
          for (const mode of order) {
            const screen = async () => {
              if (waitMs) await sleep(waitMs);
              return true;
            };
            const { result, failure, launches, elapsedMs, bytes, beforeClearance } = await run(batch, mode, screen);
            assert.equal(launches, 1);
            assert.equal(beforeClearance ?? bytes, 0, "Early image transfer");
            const status = result?.checks ? "ok" : failure?.code === "FACE_TIMEOUT" ? "timeout" : "error";
            if (status === "ok") {
              assert.equal(bytes, expectedBytes);
              assert.equal(result.checks.length, count);
              // Each accepted selection must independently match the same
              // browser target. Compare cues in photo order without logging them.
              const cues = result.checks.map(check => check.cues);
              if (!references.has(count)) references.set(count, cues);
              if (!isDeepStrictEqual(cues, references.get(count))) consistent = false;
            }
            const row = { count, waitMs, trial, mode, elapsedMs, status };
            rows.push(row);
            console.log("trial", count, waitMs, trial, mode, Math.round(elapsedMs), "ms", status);
          }
        }
      }
    }
    const { cells, meetsTiming } = summarize(rows);
    console.log("medians (ms)", JSON.stringify(cells));
    await checkFailures(fixtures.get(5));
    assert.ok(!rows.some(row => row.status === "error"), "Unexpected comparison error");
    assert.ok(consistent && references.size === 2, "Selections or cues differed");
    console.log("Safety and cue checks passed. D190 timing criterion:", meetsTiming ? "met" : "missed");
  } finally {
    for (const { pngs } of fixtures.values()) for (const png of pngs) png.fill(0);
  }
}
