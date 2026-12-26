const counts = [1, 5];
const waits = [0, 2000, 6000];
const trials = [1, 2, 3];
const modes = ["sequential", "early"];
const fields = ["count", "waitMs", "trial", "mode", "elapsedMs", "status"];

function validate(rows) {
  if (!Array.isArray(rows) || rows.length !== counts.length * waits.length * trials.length * modes.length) {
    throw new Error("Incomplete startup matrix");
  }
  const seen = new Set();
  for (const row of rows) {
    if (!row || typeof row !== "object" || Array.isArray(row) || Reflect.ownKeys(row).length !== fields.length
      || !fields.every(field => Object.hasOwn(row, field))
      || !counts.includes(row.count) || !waits.includes(row.waitMs)
      || !trials.includes(row.trial) || !modes.includes(row.mode)
      || !Number.isFinite(row.elapsedMs) || row.elapsedMs < 0
      || !["ok", "timeout", "error"].includes(row.status)) {
      throw new Error("Invalid startup measurement");
    }
    const key = [row.count, row.waitMs, row.trial, row.mode].join("/");
    if (seen.has(key)) throw new Error("Duplicate startup measurement");
    seen.add(key);
  }
}

function timing(rows) {
  // Never improve a median by dropping an unsuccessful trial.
  const timeouts = rows.filter(row => row.status === "timeout").length;
  const ms = rows.every(row => row.status === "ok")
    ? rows.map(row => row.elapsedMs).sort((a, b) => a - b)[1]
    : null;
  return { ms, timeouts };
}

export function summarize(rows) {
  validate(rows);
  const cells = counts.flatMap(count => waits.map(waitMs => {
    const group = rows.filter(row => row.count === count && row.waitMs === waitMs);
    const sequential = timing(group.filter(row => row.mode === "sequential"));
    const early = timing(group.filter(row => row.mode === "early"));
    const savedMs = sequential.ms === null || early.ms === null ? null : sequential.ms - early.ms;
    return {
      count, waitMs, sequentialMs: sequential.ms, earlyMs: early.ms, savedMs,
      sequentialTimeouts: sequential.timeouts, earlyTimeouts: early.timeouts,
    };
  }));
  const meetsTiming = !rows.some(row => row.status === "error") && cells.every(cell =>
    cell.earlyTimeouts <= cell.sequentialTimeouts &&
    (cell.waitMs !== 2000 || (cell.savedMs !== null && cell.savedMs >= 1000)));
  return { cells, meetsTiming };
}
