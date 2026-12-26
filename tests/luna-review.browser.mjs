import assert from "node:assert/strict";
import { basename, isAbsolute } from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "playwright";

const file = process.argv[2];
assert.ok(process.argv.length === 3 && isAbsolute(file) && basename(file) === "review.html",
  "Supply one absolute path to the generated review.html");
const review = pathToFileURL(file);
assert.equal(review.host, "", "Use a local file");

async function checkGym(panel, watchPhoto) {
  assert.ok((await panel.innerText()).includes("wristwatch in Photo " + watchPhoto));
  const photos = panel.locator("button[data-photo]");
  const frame = panel.locator("img[data-frame]");
  assert.equal(await photos.count(), 5);
  const sources = [];
  for (let i = 0; i < 5; i++) {
    const button = photos.nth(i);
    assert.equal(await button.getAttribute("data-photo"), String(i + 1));
    await button.click();
    assert.equal(await button.getAttribute("aria-pressed"), "true");
    assert.equal(await panel.locator('button[data-photo][aria-pressed="true"]').count(), 1);
    const src = await frame.evaluate(async image => {
      await image.decode();
      return image.currentSrc;
    });
    assert.ok(src.startsWith("data:image/"));
    sources.push(src);
  }
  assert.equal(new Set(sources).size, 5);
  return sources;
}

async function checkReview(browser, viewport) {
  const context = await browser.newContext({ viewport, serviceWorkers: "block", offline: true, acceptDownloads: false });
  const errors = [];
  await context.route(url => url.href !== review.href && url.protocol !== "data:", route => {
    errors.push("Unexpected resource request");
    return route.abort();
  });
  await context.routeWebSocket("**/*", socket => {
    errors.push("Unexpected WebSocket");
    return socket.close();
  });
  await context.addInitScript(() => {
    for (const key of ["localStorage", "sessionStorage"]) {
      Object.defineProperty(window, key, { get() {
        console.error("Unexpected storage access: " + key);
        throw new Error(key + " unavailable");
      } });
    }
  });
  const page = await context.newPage();
  page.setDefaultTimeout(5000);
  page.on("pageerror", error => errors.push(error.message));
  page.on("console", message => { if (message.type() === "error") errors.push(message.text()); });
  await page.goto(review.href);
  const cases = page.locator("button[data-case]");
  const panels = page.locator("section[data-panel]");
  const active = page.locator("section[data-panel]:not([hidden])");
  const questions = active.locator("form[data-writing] fieldset");
  const verdict = active.locator("[data-verdict]");
  assert.equal(await cases.count(), 4);
  assert.equal(await panels.count(), 4);
  const gyms = [];
  for (const [i, score] of [94, 12, 53, 12].entries()) {
    await cases.nth(i).click();
    assert.equal(await active.count(), 1);
    assert.ok(await panels.nth(i).isVisible());
    assert.match(await active.innerText(), new RegExp("\\b" + score + "%"));
    if (i === 1 || i === 3) gyms.push(await checkGym(active, i === 1 ? 3 : 4));
    assert.equal(await questions.count(), 6);
    assert.equal(await active.locator("input:checked").count(), 0);
    for (const question of await questions.all()) {
      assert.equal(await question.locator('input[type="radio"]').count(), 2);
      await question.locator('input[value="yes"]').check();
    }
    assert.equal((await verdict.innerText()).trim(), "Pass");
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
      "Horizontal overflow in case " + (i + 1) + " at " + viewport.width + "px");
  }
  assert.deepEqual(gyms[0].map((src, i) => src !== gyms[1][i]), [false, false, true, true, false]);
  await cases.first().click();
  assert.equal(await active.locator('input[value="yes"]:checked').count(), 6);
  assert.equal((await verdict.innerText()).trim(), "Pass");
  await questions.nth(0).locator('input[value="no"]').check();
  assert.equal((await verdict.innerText()).trim(), "Pass");
  await questions.nth(1).locator('input[value="no"]').check();
  assert.equal((await verdict.innerText()).trim(), "Needs revision");
  await active.locator('[type="reset"]').click();
  assert.equal((await verdict.innerText()).trim(), "Pending");
  assert.equal(await active.locator("input:checked").count(), 0);
  await cases.nth(3).click();
  await active.locator(".score").last().locator("[data-ref]").click();
  assert.equal(await active.locator("[data-index]").textContent(), "4");
  await active.locator("details.request summary").click();
  assert.match(await active.locator("details.request").innerText(), /gpt-6-luna/);
  await active.locator("details.story summary").click();
  assert.match(await active.locator("details.story").innerText(), /Photo 4 submits/);
  await questions.nth(5).locator('input[value="no"]').check();
  assert.equal((await verdict.innerText()).trim(), "Needs revision");
  await page.reload();
  assert.equal(await panels.count(), 4);
  assert.equal(await panels.locator("input:checked").count(), 0);
  assert.equal(page.url(), review.href);
  await context.close();
  assert.deepEqual(errors, []);
}

const browser = await chromium.launch({
  channel: process.env.BROWSER_CHANNEL || "chrome",
  args: ["--disable-background-networking", "--host-resolver-rules=MAP * ~NOTFOUND"],
});
try {
  for (const viewport of [{ width: 1440, height: 960 }, { width: 390, height: 844 }]) {
    await checkReview(browser, viewport);
    console.log("Passed offline Luna review at " + viewport.width + "x" + viewport.height);
  }
} finally {
  await browser.close();
}
