// Run with a production build and npm run test:wrapped-perf. The parent suite
// provides five synthetic local files and intercepts every report request.
import assert from "node:assert/strict";

const profiles = [
  { width: 1440, height: 900, deviceScaleFactor: 1, rate: 1 },
  { width: 390, height: 844, deviceScaleFactor: 2, rate: 4 },
];

async function measure(page, session, slides) {
  const metrics = async () => Object.fromEntries((await session.send("Performance.getMetrics"))
    .metrics.map(({ name, value }) => [name, value]));
  const before = await metrics();
  const sample = await page.evaluate(async ({ count, cadence }) => {
    const step = ms => new Promise(resolve => setTimeout(resolve, ms));
    const marks = [];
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
    const cards = [];
    let frame, previous;
    function tick(now) {
      if (previous !== undefined) intervals.push(now - previous);
      previous = now;
      frame = requestAnimationFrame(tick);
    }
    const player = document.querySelector(".wrapped");
    const urls = new Set();
    await new Promise(resolve => requestAnimationFrame(time => { tick(time); resolve(); }));
    for (const label of ["Previous", "Next"]) {
      const control = player.querySelector(`.story-nav [aria-label="${label}"]`);
      for (let i = 1; i < count; i++) {
        marks.push(performance.now());
        control.click();
        await step(cadence);
        cards.push(player.dataset.slide);
        for (const img of player.querySelectorAll("img")) if (img.src) urls.add(img.src);
      }
    }
    await step(850);
    cancelAnimationFrame(frame);
    observer.disconnect();
    return { intervals, cards, urls: urls.size, stalls: long.map(([at, ...parts]) => [
      cards[marks.findLastIndex(start => start <= at + 10)] ?? "init", ...parts.map(Math.round),
    ]) };
  }, { count: slides.length, cadence: process.argv.includes("--settled") ? 1050 : 350 });
  const after = await metrics();
  if (process.argv.includes("--details")) console.log("Card, long frame ms, render, style/layout to frame end, forced", JSON.stringify(sample.stalls));
  assert.deepEqual(sample.cards, [...slides.slice(0, -1).reverse(), ...slides.slice(1)]);
  const gaps = sample.intervals.sort((a, b) => a - b);
  assert.ok(gaps.length);
  const round = n => Math.round(n * 10) / 10;
  const delta = name => after[name] - before[name];
  return {
    fps: round(1000 * gaps.length / gaps.reduce((sum, gap) => sum + gap, 0)),
    p95Ms: round(gaps[Math.ceil(gaps.length * .95) - 1]), maxMs: round(gaps.at(-1)),
    over25Ms: gaps.filter(gap => gap > 25).length, over50Ms: gaps.filter(gap => gap > 50).length,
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
    await active.locator(".stage > .card").waitFor();
  }
  await page.emulateMedia({ reducedMotion: "no-preference" });
  const session = await page.context().newCDPSession(page);
  await session.send("Performance.enable");
  for (const { rate, ...screen } of profiles) {
    await session.send("Emulation.setDeviceMetricsOverride", { ...screen, mobile: rate > 1 });
    await session.send("Emulation.setCPUThrottlingRate", { rate });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(1250);
    const sample = await measure(page, session, slides);
    console.log(screen.width + "px " + rate + "x CPU slowdown", JSON.stringify(sample));
    assert.equal(sample.imageURLs, 5, "Reuse the five local portraits during navigation");
    // Interrupt a settled exit with the OS motion setting. On a phone, a
    // backward step uses the light transition even after the card has settled.
    await page.locator(".ghosts[data-flow]").waitFor({ state: "detached" });
    const exit = await page.evaluate(() => {
      const player = document.querySelector(".wrapped");
      player.querySelector('[aria-label="Previous"]').click();
      const ghost = player.querySelector(".ghosts > .card");
      return {
        quick: !!player.querySelector(".ghosts[data-quick]"),
        copies: Number(!!ghost), inert: !ghost || ghost.inert,
        animations: ghost?.querySelector(".card-hero").getAnimations({ subtree: true }).length ?? 0,
      };
    });
    assert.deepEqual(exit, { quick: rate > 1, copies: rate > 1 ? 0 : 1, inert: true, animations: 0 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.locator(".ghosts:not(:empty), .ghosts[data-quick], .ghosts[data-revisit]").waitFor({ state: "detached" });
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
