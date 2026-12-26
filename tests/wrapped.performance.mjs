// Run with a production build and npm run test:wrapped-perf. The parent suite
// provides five synthetic local files and intercepts every report request.
import assert from "node:assert/strict";

const touch = process.argv.includes("--touch");
const profiles = [
  touch ? { width: 390, height: 844, deviceScaleFactor: 2, rate: 1 }
    : { width: 1440, height: 900, deviceScaleFactor: 1, rate: 1 },
  { width: 390, height: 844, deviceScaleFactor: 2, rate: 4 },
];

async function measure(page, session, slides) {
  const metrics = async () => Object.fromEntries((await session.send("Performance.getMetrics"))
    .metrics.map(({ name, value }) => [name, value]));
  const taps = {};
  if (touch) {
    for (const label of ["Previous", "Next"]) {
      const box = await page.locator(`.story-nav [aria-label="${label}"]`).boundingBox();
      taps[label] = [box.x + box.width / 2, box.y + box.height / 2];
    }
  }
  const before = await metrics();
  const sample = await page.evaluate(async ({ count, cadence, taps, details }) => {
    const step = ms => new Promise(resolve => setTimeout(resolve, ms));
    const marks = [];
    // Chrome rounds event durations. Only report slow, trusted clicks as a
    // diagnostic. The presentation estimate includes any residual browser work.
    const events = [];
    const clicks = new PerformanceObserver(list => {
      for (const event of list.getEntries()) {
        if (event.name !== "click" || !event.interactionId) continue;
        const { startTime, processingStart, processingEnd, duration } = event;
        events.push([startTime, processingStart - startTime, processingEnd - processingStart,
          Math.max(0, startTime + duration - processingEnd), duration]);
      }
    });
    if (details && taps.Next) clicks.observe({ type: "event", durationThreshold: 16 });
    const long = [];
    const observer = new PerformanceObserver(list => {
      for (const entry of list.getEntries()) {
        long.push([entry.startTime, entry.duration, entry.renderStart ? entry.startTime + entry.duration - entry.renderStart : 0,
          entry.styleAndLayoutStart ? entry.startTime + entry.duration - entry.styleAndLayoutStart : 0,
          entry.scripts.reduce((n, script) => n + script.forcedStyleAndLayoutDuration, 0)]);
      }
    });
    observer.observe({ type: "long-animation-frame" });
    const intervals = [];
    const worstByStep = [];
    const cards = [];
    let frame, previous;
    function tick(now) {
      if (previous !== undefined) {
        const gap = now - previous;
        intervals.push(gap);
        if (marks.length) {
          const i = marks.length - 1;
          worstByStep[i] = Math.max(gap, worstByStep[i] ?? 0);
        }
      }
      previous = now;
      frame = requestAnimationFrame(tick);
    }
    const player = document.querySelector(".wrapped");
    const mounted = [...player.querySelectorAll(".stage > .card")];
    const urls = new Set();
    await new Promise(resolve => requestAnimationFrame(time => { tick(time); resolve(); }));
    for (const label of ["Previous", "Next"]) {
      const control = player.querySelector(`.story-nav [aria-label="${label}"]`);
      for (let i = 1; i < count; i++) {
        marks.push(performance.now());
        if (taps[label]) {
          await window.tapPlayer(...taps[label]);
          await step(Math.max(0, cadence - (performance.now() - marks.at(-1))));
        } else {
          control.click();
          await step(cadence);
        }
        const visible = player.querySelectorAll(".stage > .card:not([aria-hidden])");
        if (visible.length !== 1 || !mounted.includes(visible[0]) || visible[0].dataset.palette !== player.dataset.slide) {
          throw new Error("Expected exactly one active, retained card matching the current slide");
        }
        cards.push(player.dataset.slide);
        for (const img of player.querySelectorAll("img")) if (img.src) urls.add(img.src);
      }
    }
    await step(850);
    cancelAnimationFrame(frame);
    observer.disconnect();
    clicks.disconnect();
    return { intervals, cards, worstByStep, clicks: events.map(([at, ...parts]) => [
      cards[marks.findLastIndex(start => start <= at)] ?? "init", ...parts.map(Math.round),
    ]), urls: urls.size, stalls: long.map(([at, ...parts]) => [
      cards[marks.findLastIndex(start => start <= at + 10)] ?? "init", ...parts.map(Math.round),
    ]) };
  }, { count: slides.length, taps, details: process.argv.includes("--details"),
    cadence: process.argv.includes("--settled") ? 1050 : 350 });
  const after = await metrics();
  if (process.argv.includes("--details")) console.log("Card, long frame ms, render, style/layout to frame end, forced", JSON.stringify(sample.stalls));
  if (process.argv.includes("--details")) console.log("Worst frame gap per step (ms)",
    sample.cards.map((card, i) => card + " " + Math.round(sample.worstByStep[i])).join(", "));
  if (touch && process.argv.includes("--details")) console.log("Clicks from 16 ms (card, input delay, processing, presentation estimate, total in ms)", JSON.stringify(sample.clicks));
  assert.deepEqual(sample.cards, [...slides.slice(0, -1).reverse(), ...slides.slice(1)]);
  const gaps = sample.intervals.sort((a, b) => a - b);
  assert.ok(gaps.length);
  const round = n => Math.round(n * 10) / 10;
  // Chrome reports quantized timestamps. Allow 0.1 ms rounding on a 60 Hz frame.
  const budget = 1000 / 60 + .1;
  const delta = name => after[name] - before[name];
  return {
    fps: round(1000 * gaps.length / gaps.reduce((sum, gap) => sum + gap, 0)),
    p95Ms: round(gaps[Math.ceil(gaps.length * .95) - 1]), maxMs: round(gaps.at(-1)),
    overBudget: gaps.filter(gap => gap > budget).length, frames: gaps.length,
    over25Ms: gaps.filter(gap => gap > 25).length, over50Ms: gaps.filter(gap => gap > 50).length,
    stepsOver50Ms: sample.worstByStep.filter(gap => gap > 50).length,
    layouts: delta("LayoutCount"), layoutMs: round(1000 * delta("LayoutDuration")),
    styleMs: round(1000 * delta("RecalcStyleDuration")), scriptMs: round(1000 * delta("ScriptDuration")),
    taskMs: round(1000 * delta("TaskDuration")), imageURLs: sample.urls,
  };
}

export async function audit(page, slides) {
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await page.locator('.wrapped[data-slide="intro"]').waitFor();
  // Reveal once with reduced motion. Then measure only real, animated card changes
  // in both directions, independent of optional games and reveal durations.
  for (const id of slides.slice(1)) {
    await page.keyboard.press("ArrowRight");
    const active = page.locator(`.wrapped[data-slide="${id}"]`);
    await active.waitFor();
    if (await active.getAttribute("data-shown") === "false") await page.keyboard.press("ArrowRight");
    await active.locator(".stage > .card:not([aria-hidden])").waitFor();
  }
  await page.emulateMedia({ reducedMotion: "no-preference" });
  const session = await page.context().newCDPSession(page);
  await session.send("Performance.enable");
  if (touch) await page.exposeFunction("tapPlayer", (x, y) => page.touchscreen.tap(x, y));
  for (const { rate, ...screen } of profiles) {
    await session.send("Emulation.setDeviceMetricsOverride", { ...screen, mobile: screen.width < 600 });
    await session.send("Emulation.setCPUThrottlingRate", { rate });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(1250);
    const sample = await measure(page, session, slides);
    console.log(screen.width + "px " + rate + "x CPU slowdown", JSON.stringify(sample));
    assert.equal(sample.imageURLs, 5, "Reuse the five local portraits during navigation");
    // The same slide nodes survive the cycle. Only one can receive focus.
    assert.equal(await page.locator(".stage > .card[aria-hidden]").count(), slides.length - 1);
    assert.equal(await page.locator('.card[aria-hidden] button:not([tabindex="-1"])').count(), 0);
    await page.getByRole("button", { name: "Previous", exact: true }).click();
    await page.locator('.wrapped[data-slide="premium"]').waitFor();
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.waitForFunction(() => document.querySelector(".card:not([aria-hidden])").getAnimations().length === 0);
    await page.keyboard.press("ArrowRight");
    await page.locator('.wrapped[data-slide="summary"]').waitFor();
    await page.emulateMedia({ reducedMotion: "no-preference" });
  }
  await session.send("Emulation.setCPUThrottlingRate", { rate: 1 });
  await session.detach();

  await page.waitForFunction(() => document.querySelectorAll(".poster-photos img[src]").length === 5);
  const count = await page.evaluate(() => {
    const urls = new Set([...document.querySelectorAll(".wrapped img")].map(img => img.src));
    const revoke = URL.revokeObjectURL.bind(URL);
    URL.revokeObjectURL = url => { urls.delete(url); revoke(url); };
    window.remainingPortraits = () => urls.size;
    return urls.size;
  });
  assert.equal(count, 5);
  await page.keyboard.press("Escape");
  await page.waitForFunction(() => window.remainingPortraits() === 0);
}
