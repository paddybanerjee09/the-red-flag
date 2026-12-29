// Exercise the disabled Next route, a non-loopback preview and isolated simulated uploads.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { join } from "node:path";
import { chromium } from "playwright";
import sharp from "sharp";
import { photos } from "./reference-photos.mjs";
import {
  origin, button, sample, regions, groupSample, review, status, permission, readBatch,
  checks, normalOrder, completedOrder, unavailable, uncertain, fixtures, progress, checkGate,
  invalidAge, startQuestionnaire, enterAnswers,
} from "./wrapped-setup.mjs";

const deviceNotice = "Local checks run without uploading your photos or answers.";
const deviceCheck = "Check photos on this device";
const reviewComplete = "Photo review complete. Report generation is unavailable.";
const previewOnly = "Preview only. No uploads or reports are available.";
const problemLabel = "Report a problem";

const sizes = [[320, 640], [390, 844], [768, 1024], [844, 390], [1024, 768], [1440, 900], [1920, 1080], [720, 450]];
const disclaimer = "No claims made by The Red Flag are to be taken seriously. The “cheater wrapped” is satirical in nature, a ChatGPT API call can’t explain your failing marriage.";
const replies = [
  ["I am Robin", "Self awareness is the first step...."],
  ["Partner", "Projecting, much?"],
  ["Spouse", "Refer to the disclaimer"],
  ["Ex", "I think you already know the answer…"],
  ["A friend", "Suuuuuure"],
  ["None of your business", "You’re making it my business."],
  ["Talking Stage/Situationship", "The pre-game interview…"],
];

async function checkLanding(browser) {
  const page = await browser.newPage({ reducedMotion: "reduce", hasTouch: true });
  try {
    await page.goto(origin, { waitUntil: "networkidle" });
    assert.equal(await page.locator("footer p").textContent(), disclaimer);
    assert.equal(await page.locator("#proposal, [aria-labelledby=proposal], .sticker text").count(), 0);
    assert.equal(await page.locator(".premise p").last().textContent(),
      "In light of recent events concerning a very popular tech CEO, infidelity has even proven to be a matter of national security");
    assert.equal(await page.locator(".premise p:last-child strong").textContent(), "national security");
    assert.equal(await page.locator(".method").textContent(),
      "Test your loyalty now—or your partner’s—using our state of the art infidelity detection software. With up to 5 photos of your intended subject, we will not only tell you how likely they are to step outside the bounds of a relationship, but also what their cheating career (or lack thereof) may look like in the form of a Spotify-style “wrapped” experience! Spoiler: Whether your target is a cheater or not, there are no nice outcomes. Proceed at your own risk and expose a cheater");
    for (const [width, height] of sizes) {
      await page.setViewportSize({ width, height });
      await page.getByRole("link", { name: "How it works" }).tap();
      assert.ok(await page.evaluate(() => {
        const header = document.querySelector(".topbar").getBoundingClientRect();
        const controls = [...document.querySelectorAll(".topbar button,.topbar a")];
        return header.top === 0 && document.querySelector("#how-heading").getBoundingClientRect().top >= header.bottom &&
          document.documentElement.scrollWidth <= innerWidth && controls.every(control => {
            const box = control.getBoundingClientRect();
            return box.height >= 44 && box.left >= 0 && box.right <= innerWidth;
          });
      }), "Sticky navigation at " + width);
      await page.getByRole("link", { name: "expose a cheater", exact: true }).click();
      await page.waitForFunction(() => window.scrollY === 0);
    }
    await page.setViewportSize({ width: 390, height: 844 });
    await startQuestionnaire(page, "Robin");
    await page.locator("#age").fill("28");
    await page.locator("#age").press("Enter");
    for (const label of ["Other", "Both"]) {
      await page.locator(".options").getByText(label, { exact: true }).click();
      await button(page, "Continue").click();
    }
    const options = page.locator(".options label");
    assert.deepEqual(await options.locator("span").allTextContents(), replies.map(([label]) => label));
    for (const [width, height] of sizes) {
      await page.setViewportSize({ width, height });
      assert.ok(await options.evaluateAll(nodes => {
        const boxes = nodes.map(el => el.getBoundingClientRect());
        return boxes.every(box => Math.abs(box.width - boxes[0].width) < 1 &&
          Math.abs(box.height - boxes[0].height) < 1 && box.right <= innerWidth);
      }), "Relationship choices at " + width);
    }
    await page.setViewportSize({ width: 390, height: 844 });
    for (const [label, reply] of replies) {
      await page.locator(".options").getByText(label, { exact: true }).click();
      await button(page, "Continue").click();
      assert.equal(await page.locator(".response").textContent(), reply);
      if (label === "Spouse") {
        const trigger = button(page, "disclaimer");
        const modal = page.getByRole("dialog", { name: "Disclaimer" });
        await page.keyboard.press("Shift+Tab");
        await modal.waitFor();
        assert.equal(await modal.locator("p").innerText(), disclaimer);
        await page.keyboard.press("Escape");
        await modal.waitFor({ state: "hidden" });
        await page.waitForFunction(() => document.activeElement.matches(".disclaimer-link"));
        await trigger.tap();
        await modal.waitFor();
        await page.touchscreen.tap(3, 3);
        await modal.waitFor({ state: "hidden" });
        await page.waitForFunction(() => document.activeElement.matches(".disclaimer-link"));
      }
      await button(page, "Next").click();
      await button(await checkGate(page), "Back").click();
    }
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.locator(".options").getByText("Spouse", { exact: true }).click();
    await button(page, "Continue").click();
    await page.waitForTimeout(1500);
    const box = await button(page, "disclaimer").boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    const modal = page.getByRole("dialog", { name: "Disclaimer" });
    await modal.waitFor({ timeout: 4000 });
    await page.waitForTimeout(6700);
    assert.ok(await modal.isVisible(), "The notice must suspend the automatic reply");
    await button(page, "Close disclaimer").click();
    assert.ok(await button(page, "Next").isVisible());
    console.log("Passed landing copy, sticky navigation, relationship replies and spouse notice");
  } finally {
    await page.close();
  }
}

async function checkLocalPreview(browser) {
  assert.ok(["localhost", "127.0.0.1", "[::1]"].includes(new URL(origin).hostname), "Use a loopback BASE_URL");
  const page = await browser.newPage({ reducedMotion: "reduce", serviceWorkers: "block" });
  page.setDefaultTimeout(10000);
  try {
    await page.context().route(url => url.origin !== origin, route => route.abort());
    await page.context().routeWebSocket("**/*", socket => socket.close());
    // Local HTTP previews can run in browsers without the secure-context UUID API.
    await page.addInitScript(() => { Object.defineProperty(crypto, "randomUUID", { value: undefined }); });
    const activity = [];
    page.on("worker", () => activity.push("worker"));
    page.on("request", request => {
      if (request.method() === "POST" || request.url() === origin + "/api/photo") activity.push(request.method());
    });
    await page.goto(origin, { timeout: 90000, waitUntil: "networkidle" });
    await page.getByText("Take or select 1-5 photos. Review the full set together.", { exact: true }).waitFor();
    await button(page, "About").click();
    await page.getByText("You must be 18 or older to select photos. Everyone shown must be at least 18.").waitFor();
    await page.getByText(deviceNotice, { exact: true }).waitFor();
    await button(page, "Close").click();
    await startQuestionnaire(page, "Robin");
    await invalidAge(page, "17");
    await button(page, "Back").click();
    assert.equal(await page.locator("#person").inputValue(), "Robin");
    await button(page, "Start questionnaire").click();
    const age = page.locator("#age");
    assert.equal(await age.inputValue(), "17");
    assert.equal(await age.evaluate(input => input.validity.valid), false);
    await button(page, "Continue").click();
    await page.locator("form").getByRole("alert").waitFor();
    await progress(page, 1);

    await enterAnswers(page, "Robin", "18", "Talking Stage/Situationship");
    await button(page, "Next").click();
    const dialog = await checkGate(page);
    assert.deepEqual(activity, []);
    const availability = page.waitForResponse(origin + "/api/photo");
    await button(dialog, "I’m 18 or older").click();
    assert.deepEqual(await (await availability).json(), { vision: false });
    await page.locator('input[type=file][aria-label="Choose photos"]').setInputFiles(photos[0]);
    await page.waitForFunction(() => document.querySelector(".photo-frame img")?.naturalWidth === 512);
    assert.equal(await page.evaluate(() => typeof crypto.randomUUID), "undefined");
    await page.locator("form").getByText(deviceNotice, { exact: true }).waitFor();
    assert.equal(await permission(page).getAttribute("aria-describedby"), "photo-notice");
    assert.equal(await permission(page).isChecked(), false);
    assert.ok(await button(page, deviceCheck).isDisabled());
    await permission(page).check();
    assert.ok(await button(page, deviceCheck).isEnabled());
    assert.equal(await button(page, "Analyze photos").count(), 0);
    assert.equal(await page.locator("form details").count(), 0);
    assert.equal(await button(page, "Continue").count(), 0);
    assert.doesNotMatch(await page.locator("form").innerText(), /OpenAI/);
    assert.equal(await page.locator('a[href*="github.com/"][href*="/issues/"]').count(), 0);
    await page.setViewportSize({ width: 844, height: 390 });
    assert.equal(await button(page, problemLabel).count(), 0);
    assert.ok(await permission(page).isChecked());

    await page.reload();
    await startQuestionnaire(page, "Robin");
    await enterAnswers(page, "Robin", "18", "Talking Stage/Situationship");
    await button(page, "Next").click();
    await checkGate(page);
    assert.deepEqual(activity, ["GET"], "Only the local availability check should run");
    console.log("Passed local preview, age restoration and refresh");
  } finally {
    await page.close();
  }
}

// The browser sees a non-loopback origin. Resolve every page and asset request through the local server.
async function checkPublicPreview(browser) {
  const host = "http://preview.invalid";
  const page = await browser.newPage({ reducedMotion: "reduce", serviceWorkers: "block" });
  page.setDefaultTimeout(10000);
  const activity = [];
  try {
    await page.context().routeWebSocket("**/*", socket => socket.close());
    await page.context().route("**/*", async route => {
      const request = route.request();
      const url = new URL(request.url());
      if (url.origin !== host || request.method() !== "GET") {
        activity.push(request.method());
        return route.abort();
      }
      if (url.pathname === "/api/photo") activity.push("availability");
      const response = await route.fetch({ url: origin + url.pathname + url.search, maxRedirects: 0 });
      return route.fulfill({ response });
    });
    page.on("worker", () => activity.push("worker"));
    await page.goto(host, { waitUntil: "networkidle" });
    await button(page, "About").click();
    await page.getByText(previewOnly, { exact: true }).waitFor();
    await button(page, "Close").click();
    await startQuestionnaire(page, "Robin");
    await enterAnswers(page, "Robin", "18", "Talking Stage/Situationship");
    await button(page, "Next").click();
    await button(await checkGate(page), "I’m 18 or older").click();
    await page.locator('input[type=file][aria-label="Choose photos"]').setInputFiles(photos[0]);
    await page.waitForFunction(() => document.querySelector(".photo-frame img")?.naturalWidth === 512);
    await page.locator("form").getByText(previewOnly, { exact: true }).waitFor();
    assert.equal(await page.locator("form #photo-notice, form details, form input[type=checkbox]").count(), 0);
    for (const name of [deviceCheck, "Analyze photos", "Continue"]) assert.equal(await button(page, name).count(), 0);
    assert.equal(await button(page, problemLabel).count(), 0);
    assert.equal(await page.locator('a[href*="github.com/"][href*="/issues/"]').count(), 0);
    assert.deepEqual(activity, ["availability"]);
    console.log("Passed preview-only behavior on an isolated non-loopback origin");
  } finally {
    await page.close();
  }
}

// Worker doubles isolate review behavior. The dedicated MediaPipe suite checks the bundled WASM.
async function checkDeviceReview(browser) {
  const page = await browser.newPage({ reducedMotion: "reduce", viewport: { width: 390, height: 844 } });
  page.setDefaultTimeout(10000);
  try {
    const { submissions } = await fixtures(page);
    let availability = 0;
    await page.route("**/api/photo", route => {
      if (route.request().method() !== "GET") return route.fallback();
      availability++;
      if (availability === 1) return route.fulfill({ status: 503, json: { state: "unavailable" } });
      if (availability === 2) return route.fulfill({ json: { vision: "false" } });
      return route.fulfill({ json: { vision: false } });
    });
    await page.goto(origin);
    await startQuestionnaire(page, "Robin");
    await enterAnswers(page, "Robin", "18", "Talking Stage/Situationship");
    await button(page, "Next").click();
    await button(await checkGate(page), "I’m 18 or older").click();
    await page.locator('input[type=file][aria-label="Choose photos"]').setInputFiles(
      [await groupSample(2), sample("retry"), photos[1]]);
    for (let i = 0; i < 2; i++) {
      await button(page, "Check again").waitFor();
      assert.equal(await permission(page).count(), 0);
      assert.equal(await button(page, deviceCheck).count(), 0);
      const response = page.waitForResponse(origin + "/api/photo");
      await button(page, "Check again").click();
      await response;
    }
    await page.locator("form").getByText(deviceNotice, { exact: true }).waitFor();
    assert.equal(await permission(page).isChecked(), false);
    assert.ok(await button(page, deviceCheck).isDisabled());
    await permission(page).check();
    assert.deepEqual(await checks(page), []);
    await button(page, deviceCheck).click();
    await status(page, 1, "Select the person for this photo.");
    await status(page, 2, "Photo check unavailable. Try again.");
    await status(page, 3, "Ready");
    assert.equal(await page.locator("[data-local-cues]").count(), 0);
    assert.equal(await page.getByText(reviewComplete).count(), 0);
    await button(review(page, 1), "Face 1").press("Enter");
    await status(page, 1, "Ready");
    assert.equal(await button(review(page, 1), "Face 1").getAttribute("aria-pressed"), "true");
    assert.equal(await permission(page).isChecked(), false);
    const retry = button(review(page, 2), "Retry");
    assert.ok(await retry.isDisabled());
    await button(review(page, 1), "Face 2").press("Space");
    assert.equal(await button(review(page, 1), "Face 2").getAttribute("aria-pressed"), "true");
    assert.equal(await button(review(page, 1), "Face 1").getAttribute("aria-pressed"), "false");
    const before = await checks(page);
    await permission(page).check();
    await retry.click();
    await page.getByText(reviewComplete, { exact: true }).waitFor();
    assert.deepEqual((await checks(page)).slice(before.length).map(call => call.name), ["retry.png"]);
    await page.locator('input[aria-label="Replace photo 2"]').setInputFiles(photos[0]);
    await button(page, deviceCheck).waitFor();
    assert.equal(await permission(page).isChecked(), false);
    assert.equal(await page.getByText(reviewComplete).count(), 0);
    await permission(page).check();
    await button(page, deviceCheck).click();
    await page.getByText(reviewComplete, { exact: true }).waitFor();
    await status(page, 2, "Ready");
    assert.doesNotMatch(await page.locator("form").innerText(), /unknown|OpenAI|confidence|coordinates/i);
    for (const name of [deviceCheck, "Analyze photos", "Continue"]) assert.equal(await button(page, name).count(), 0);
    const finished = await checks(page);
    await page.locator("form").evaluate(form => form.requestSubmit());
    await page.getByText(reviewComplete, { exact: true }).waitFor();
    assert.deepEqual(await checks(page), finished);
    assert.equal(availability, 3);
    assert.equal(submissions.length, 0);
    assert.deepEqual(await page.evaluate(() => window.photoTokens), []);
    await reviewShot(page, "local-photo-review");
    console.log("Passed on-device suggestions, changed selections, retry and no uploads");
  } finally {
    await page.close();
  }
}

async function checkDeniedEligibility(browser) {
  const page = await browser.newPage({ reducedMotion: "reduce" });
  page.setDefaultTimeout(10000);
  try {
    const { submissions } = await fixtures(page);
    const checks = [];
    await page.route("**/api/photo", async route => {
      if (route.request().headers()["x-photo-request"] !== "eligibility") return route.fallback();
      checks.push(route.request().postDataJSON());
      await page.locator('[data-state="eligibility"]').waitFor();
      assert.equal(await button(page, problemLabel).count(), 0);
      return route.fulfill({ status: 422, json: { state: "rejected" } });
    });
    await page.goto(origin);
    await startQuestionnaire(page, "Robin");
    await enterAnswers(page, "Robin", "18", "Talking Stage/Situationship");
    await button(page, "Next").click();
    await button(await checkGate(page), "I’m 18 or older").click();
    await page.locator('input[type=file][aria-label="Choose photos"]').setInputFiles(photos[0]);
    await page.getByRole("checkbox", { name: /permission/ }).check();
    await button(page, "Analyze photos").click();
    await page.getByText(unavailable, { exact: true }).waitFor();
    await review(page, 1).waitFor();
    await button(page, "Take a photo").waitFor();
    assert.deepEqual(checks, [{ subjectAge: 18, uploaderAdult: true }]);
    assert.deepEqual(await page.evaluate(() => window.frameEvents), []);
    assert.equal(submissions.length, 0, "Denied age check must prevent image and report requests");
    console.log("Passed denied eligibility without processing or retry");
  } finally {
    await page.close();
  }
}

const actions = submissions => submissions.map(request => request.headers()["x-photo-request"]);

async function noContinue(page) {
  assert.equal(await page.getByRole("button", { name: "Continue", exact: true, disabled: false }).count(), 0);
}

async function checkLocalBlock(page, submissions) {
  await permission(page).check();
  await noContinue(page);
  const before = actions(submissions);
  assert.ok(before.every(action => action === "eligibility"));
  // Even a direct form submission must stop before challenge, preflight or transfer.
  await page.locator("form").evaluate(form => form.requestSubmit());
  assert.deepEqual(await page.evaluate(() => window.photoTokens), []);
  assert.deepEqual(actions(submissions), before);
  await noContinue(page);
}

async function reviewShot(page, name, fullPage = true) {
  const directory = process.env.REVIEW_SHOTS_DIR || process.env.SHOTS_DIR;
  if (directory) await page.screenshot({
    path: join(directory, name + ".png"), animations: "disabled", fullPage,
  });
}

async function checkReview(browser, files, verify, options) {
  const page = await browser.newPage({
    reducedMotion: "reduce", viewport: { width: 390, height: 844 }, hasTouch: true, timezoneId: options?.timezoneId,
  });
  page.setDefaultTimeout(10000);
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  try {
    const { submissions, requests } = await fixtures(page, options);
    if (options?.fixedTime) await page.clock.setFixedTime(options.fixedTime);
    await page.goto(origin);
    await startQuestionnaire(page, "Robin");
    await enterAnswers(page, "Robin", "18", "Talking Stage/Situationship");
    await button(page, "Next").click();
    await button(await checkGate(page), "I’m 18 or older").click();
    await page.locator('input[type=file][aria-label="Choose photos"]').setInputFiles(files);
    await permission(page).check();
    await button(page, "Analyze photos").click();
    await verify(page, submissions, requests);
    assert.deepEqual(errors, []);
  } catch (error) {
    await reviewShot(page, "review-failure").catch(console.error);
    throw error;
  } finally {
    await page.close();
  }
}

async function checkMissingChallenge(page, submissions) {
  await status(page, 1, "Ready");
  await page.evaluate(() => { delete window.__photoTurnstileToken; });
  await button(page, "Continue").click();
  await page.getByText(unavailable, { exact: true }).waitFor();
  await status(page, 1, "Ready");
  assert.deepEqual(actions(submissions), ["eligibility"]);
  assert.deepEqual(await page.evaluate(() => window.photoTokens), []);
  console.log("Passed missing verification without preflight or photo upload");
}

const admissionFailures = [
  { action: "eligibility", status: 429, json: { state: "limited" }, retry: 121,
    message: "Too many submissions. Try again in 3 minutes." },
  { action: "preflight", status: 429, json: { state: "limited" }, retry: 1,
    message: "Too many submissions. Try again in 1 second." },
  { action: "wrapped", status: 503, json: { state: "busy" },
    message: "All report slots are in use. Try again shortly." },
  { action: "preflight", status: 429, json: { state: "daily" }, retry: 3600,
    message: "Today’s report limit has been reached. Try again after 7:00 p.m." },
  { action: "wrapped", status: 409, json: { state: "uncertain" }, message: uncertain },
  { action: "preflight", status: 503, json: { state: "unavailable" }, message: unavailable },
  { action: "wrapped", status: 409, json: { state: "uncertain" }, stopped: true, message: uncertain },
  { action: "preflight", status: 503, json: { state: "unavailable" }, stopped: true, message: unavailable },
  { action: "wrapped", status: 409, truncated: true, stopped: true, message: uncertain },
  { action: "preflight", status: 503, truncated: true, stopped: true, message: unavailable },
  { action: "wrapped", lost: true, message: uncertain },
  { action: "wrapped", status: 422, json: { state: "rejected", reason: "rejected", photo: 1 },
    message: "Choose another photo." },
];

async function checkAdmission(page, submissions, requests) {
  await page.getByText(admissionFailures[0].message, { exact: true }).waitFor();
  assert.deepEqual(actions(submissions), ["eligibility"]);
  assert.deepEqual(await checks(page), []);
  assert.deepEqual(await page.evaluate(() => window.photoTokens), []);
  await button(page, "Analyze photos").click();
  await status(page, 1, "Ready");
  await status(page, 2, "Ready");
  const original = await checks(page);
  const expected = ["eligibility", "eligibility"];
  let firstManifest;
  for (const [index, failure] of admissionFailures.slice(1).entries()) {
    assert.deepEqual(actions(submissions), expected);
    await button(page, "Continue").click();
    await page.getByText(failure.message, { exact: true }).waitFor();
    if (index) expected.push("eligibility");
    expected.push("preflight");
    if (failure.action === "wrapped") expected.push("wrapped");
    await status(page, 2, "Ready");
    assert.equal(await permission(page).isChecked(), !failure.stopped);
    if (failure.stopped) {
      await status(page, 1, "Ready");
      await noContinue(page);
      if (!failure.truncated) await reviewShot(page, "review-stop-" + failure.status);
      await permission(page).check();
      assert.deepEqual(actions(submissions), expected, "Renewed permission alone must not submit a report");
    }
    assert.equal(await button(review(page, 1), "Face 1").getAttribute("aria-pressed"), "true");
    assert.equal(await button(review(page, 2), "Face 1").getAttribute("aria-pressed"), "true");
    assert.deepEqual(await checks(page), original);
    assert.equal(await page.evaluate(() => window.photoTokens.length), index + 1);
    assert.deepEqual(actions(submissions), expected, "No implicit retry or upload after a failed preflight");
    const { manifest } = submissions.at(failure.action === "wrapped" ? -2 : -1).postDataJSON();
    firstManifest ??= manifest;
    assert.equal(manifest, firstManifest, "Retries retain the approved photos and face selections");
    assert.equal(await page.locator(".wrapped").count(), 0);
    if (failure.lost) await reviewShot(page, "review-uncertain");
  }
  await noContinue(page);
  assert.equal(await button(review(page, 1), "Retry").count(), 0);
  assert.equal(await review(page, 1).locator('input[aria-label="Replace photo 1"]').count(), 1);
  await button(page, "Remove photo 1").click();
  assert.equal(await permission(page).isChecked(), false);
  await permission(page).check();
  assert.deepEqual(actions(submissions), expected);
  await button(page, "Continue").click();
  await page.locator('.wrapped[data-slide="score"]').waitFor();
  assert.deepEqual(actions(submissions), [...expected, "eligibility", "preflight", "wrapped"]);
  const retained = original.find(call => call.kind === "face" && call.name === photos[1].name);
  assert.equal(readBatch(submissions.at(-1)).photos[0].frame.photoId, retained.photoId);
  assert.deepEqual(await checks(page), original);
  assert.equal(requests.filter(request => request.method() === "GET").length, 1, "Stops keep the same session");
  console.log("Passed waits, daily reset, capacity, sitewide stops, lost responses, rejected files and deliberate recovery");
}

async function checkSessionExpiry(page, submissions, requests) {
  await status(page, 1, "Select the person for this photo.");
  await button(review(page, 1), "Face 2").click();
  await status(page, 1, "Ready");
  await status(page, 2, "Ready");
  await permission(page).check();
  const original = await checks(page);
  const activity = () => requests.map(req => req.method() === "GET" ? "GET" : req.headers()["x-photo-request"]);
  const firstAttempt = ["GET", "eligibility", "eligibility", "preflight", "wrapped"];
  await button(page, "Continue").click();
  await page.getByText("Your session expired. Confirm permission again.", { exact: true }).waitFor();
  assert.equal(await permission(page).isChecked(), false);
  await noContinue(page);
  assert.equal(await button(review(page, 1), "Face 2").getAttribute("aria-pressed"), "true");
  assert.equal(await button(review(page, 2), "Face 1").getAttribute("aria-pressed"), "true");
  assert.deepEqual(activity(), firstAttempt);
  await reviewShot(page, "review-session-expired");

  const expired = submissions.at(-1);
  await permission(page).check();
  assert.deepEqual(activity(), firstAttempt, "Renewed consent alone must not restart submission");
  await button(page, "Continue").click();
  await page.locator('.wrapped[data-slide="score"]').waitFor();
  assert.deepEqual(activity(), [...firstAttempt, "GET", "eligibility", "preflight", "wrapped"]);
  assert.deepEqual(await checks(page), original);
  assert.equal(await page.evaluate(() => window.frameEvents.filter(event => event === "worker").length), 2);
  const report = submissions.at(-1);
  assert.equal(expired.headers()["x-photo-approval"], "browser-grant-1");
  assert.equal(report.headers()["x-photo-approval"], "browser-grant-2");
  assert.deepEqual(readBatch(report), readBatch(expired));
  console.log("Passed expired session, renewed permission and retained face selections");
}

async function checkRecovery(page, submissions) {
  await status(page, 1, "Photo check unavailable. Try again.");
  await status(page, 2, "Ready");
  const pending = "Tap the person you mean.";
  await status(page, 3, pending);
  assert.equal(await review(page, 3).locator("[data-manual-target]").count(), 1);
  assert.equal(await button(review(page, 3), "Retry").count(), 0);
  for (const number of [4, 5]) {
    await status(page, number, "Photo check unavailable. Try again.");
    assert.ok(await button(review(page, number), "Retry").isEnabled());
  }
  await checkLocalBlock(page, submissions);
  await reviewShot(page, "review-errors");
  const original = await checks(page);
  assert.deepEqual(original.map(call => call.kind), Array(5).fill("face"));
  const retry = original.find(call => call.name === "retry.png");
  await button(review(page, 1), "Retry").click();
  await status(page, 1, "Ready");
  assert.deepEqual((await checks(page)).slice(original.length), [retry]);
  assert.deepEqual(actions(submissions), ["eligibility"]);

  const replace = async (number, file) => {
    await page.locator(`input[aria-label="Replace photo ${number}"]`).setInputFiles(file);
    await button(page, "Analyze photos").waitFor();
    assert.equal(await permission(page).isChecked(), false);
    assert.ok(await button(page, "Analyze photos").isDisabled());
    await permission(page).check();
    await button(page, "Analyze photos").click();
  };
  await replace(5, sample("uncertain"));
  await status(page, 5, "Use a photo of consenting adults only.");
  await noContinue(page);
  for (const number of [5, 4]) await button(page, "Remove photo " + number).click();
  await status(page, 3, pending);
  await checkLocalBlock(page, submissions);
  await button(page, "Remove photo 3").click();
  assert.equal(await permission(page).isChecked(), false);
  await noContinue(page);
  await permission(page).check();

  // Replacing the same bytes must invalidate consent and allocate a different photo ID.
  const before = await checks(page);
  await replace(2, photos[0]);
  await status(page, 1, "Ready");
  await status(page, 2, "Ready");
  const added = (await checks(page)).slice(before.length);
  assert.deepEqual(added.map(call => call.kind), ["face"]);
  assert.notEqual(added[0].photoId, original.find(call => call.name === "frame-0.png").photoId);
  assert.deepEqual(actions(submissions), ["eligibility", "eligibility", "eligibility"]);

  await button(page, "Continue").click();
  await status(page, 1, "Face selection could not be confirmed. Try again.");
  await status(page, 2, "Ready");
  await noContinue(page);
  assert.deepEqual(actions(submissions).slice(3), ["preflight", "wrapped"], "Stop after the rejected batch");
  const rejected = submissions.at(-1);
  assert.equal(readBatch(rejected).photos[0].frame.photoId, retry.photoId);
  assert.equal(rejected.headers()["x-photo-approval"], "browser-grant-1");
  await button(review(page, 1), "Retry").click();
  await status(page, 1, "Ready");
  assert.deepEqual((await checks(page)).slice(before.length + added.length), [retry]);
  assert.deepEqual(actions(submissions).slice(3), ["preflight", "wrapped", "eligibility"], "Retry only renews the grant and checks the affected photo");
  await button(page, "Continue").click();
  await page.locator('.wrapped[data-slide="score"]').waitFor();
  assert.deepEqual(actions(submissions).slice(3), ["preflight", "wrapped", "eligibility", "preflight", "wrapped"]);
  assert.equal(submissions.at(-1).headers()["x-photo-approval"], "browser-grant-2");
  assert.deepEqual(readBatch(submissions.at(-1)).photos.map(photo => photo.frame.photoId),
    [retry.photoId, added[0].photoId]);
  console.log("Passed mixed photo errors, replacement, recovery and server mismatch");

  // A changed answer requires a new report, even if the previous response had both candidates.
  const sent = submissions.length;
  await button(page, "Close Wrapped").click();
  await button(page, /^Attracted to/).click();
  await page.locator(".options").getByText("Female", { exact: true }).click();
  await button(page, "Save").click();
  await button(page, "Update Wrapped").waitFor();
  assert.equal(await button(page, "View Wrapped").count(), 0);
  assert.equal(await button(page, /^Attracted to/).locator("strong").textContent(), "Female");
  await button(page, "Update Wrapped").click();
  await permission(page).waitFor();
  assert.equal(await permission(page).isChecked(), false);
  assert.ok(await button(page, "Analyze photos").isDisabled());
  assert.equal(submissions.length, sent, "Editing attraction submitted photos without renewed permission");
  console.log("Passed fresh permission and report requirement after attraction edit");
}


async function checkSelectedRingTap(page, number, face) {
  const item = review(page, number);
  const choice = button(item, "Face " + face);
  const ring = item.locator('[data-ring="' + face + '"]');
  const marker = item.locator("[data-manual-marker]");
  assert.ok(await permission(page).isChecked());
  assert.equal(await ring.getAttribute("aria-pressed"), "true");

  // Tap off-centre inside the selected ring, letting Chrome hit-test the actual layers.
  await ring.scrollIntoViewIfNeeded();
  const box = await ring.boundingBox();
  await page.touchscreen.tap(box.x + box.width * 0.7, box.y + box.height * 0.4);
  await marker.waitFor();
  await status(page, number, "Ready");
  const point = await marker.boundingBox();
  const after = await ring.boundingBox();
  assert.ok(Math.abs(point.x + point.width / 2 - (after.x + after.width * 0.7)) < 3);
  assert.ok(Math.abs(point.y + point.height / 2 - (after.y + after.height * 0.4)) < 3);
  assert.equal(await choice.getAttribute("aria-pressed"), "false");
  assert.ok(!await permission(page).isChecked());
  await noContinue(page);

  await choice.click();
  assert.equal(await marker.count(), 0);
  assert.equal(await ring.getAttribute("aria-pressed"), "true");
  assert.ok(!await permission(page).isChecked());
  await permission(page).check();
}

async function checkTapSelection(page, submissions) {
  const target = number => review(page, number).locator("[data-manual-target]");
  const marker = number => review(page, number).locator("[data-manual-marker]");
  // The final group includes a person outside both suggested rings.
  const positions = { 2: [0.165, 0.825], 3: [0.4, 0.38], 5: [0.825, 0.165] };
  const tap = async number => {
    const area = target(number);
    const { width, height } = await area.boundingBox();
    const [x, y] = positions[number];
    await area.tap({ position: { x: width * x, y: height * y } });
    await marker(number).waitFor();
    await status(page, number, "Ready");
    assert.equal(await review(page, number).locator('[data-ring][aria-pressed="true"]').count(), 0);
    assert.ok(!await permission(page).isChecked());
  };

  // Missed, overflow and body-only detections all require an explicit point.
  for (const number of [1, 2, 3]) {
    await status(page, number, "Tap the person you mean.");
    assert.equal(await review(page, number).locator("[data-ring]").count(), 0);
  }
  await status(page, 4, "Ready");
  await status(page, 5, "Select the person for this photo.");
  const original = await checks(page);
  assert.deepEqual(original.map(call => call.kind), Array(5).fill("face"));
  await noContinue(page);
  await target(1).press("Shift+ArrowLeft");
  await marker(1).waitFor();
  assert.ok(!await permission(page).isChecked());
  await target(1).press("Shift+ArrowUp");
  await target(1).press("ArrowUp");
  await status(page, 1, "Ready");
  await tap(2);
  await tap(3);
  await tap(5);
  assert.equal(await button(review(page, 4), "Face 1").getAttribute("aria-pressed"), "true");
  await permission(page).check();
  await checkSelectedRingTap(page, 4, 1);

  // Move the point outside every box. Submit only the corrected position.
  positions[3] = [0.9, 0.9];
  await tap(3);
  await noContinue(page);
  await permission(page).check();
  assert.deepEqual(actions(submissions), ["eligibility"]);
  await reviewShot(page, "review-manual");
  await button(page, "Continue").click();
  await page.locator('.wrapped[data-slide="score"]').waitFor();
  assert.deepEqual(await checks(page), original);
  assert.deepEqual(actions(submissions), ["eligibility", "eligibility", "preflight", "wrapped"]);
  const uploaded = readBatch(submissions.at(-1)).photos;
  assert.deepEqual(uploaded.map(photo => photo.frame.photoId), original.map(call => call.photoId));
  assert.deepEqual(uploaded.map(photo => photo.frame.faces), [0, 0, 0, 1, 2]);
  assert.deepEqual(uploaded.map(photo => photo.region), [null, null, null, regions[0], null]);
  const keyboard = uploaded[0].point;
  assert.ok(Math.abs(keyboard.x - 0.4) < 0.001 && Math.abs(keyboard.y - 0.39) < 0.001);
  for (const index of [1, 2, 4]) {
    const { x, y } = uploaded[index].point;
    const [expectedX, expectedY] = positions[index + 1];
    assert.ok(Math.abs(x - expectedX) < 0.02 && Math.abs(y - expectedY) < 0.02);
  }
  assert.equal(await page.locator(".wrapped img").count(), 0, "The cover must not decorate with personal photos");
  console.log("Passed missed detections, body-only and overflow taps, manual overrides and retained selections");
}

// A centre crop of this 2:1 image would omit the person on the right.
async function checkWideCrop(page, submissions) {
  await status(page, 1, "Select the person for this photo.");
  const enlarge = button(page, "Enlarge photo 1");
  await enlarge.click();
  const dialog = page.getByRole("dialog", { name: "Photo 1" });
  const target = dialog.locator("[data-manual-target]");
  await dialog.locator("img").evaluate(image => image.decode());
  const size = await target.boundingBox();
  assert.ok(Math.abs(size.width / size.height - 2) < .02);
  await target.tap({ position: { x: size.width * .93, y: size.height * .75 } });
  const checkPoint = async root => {
    const [image, marker, surface] = await Promise.all(
      ["img", "[data-manual-marker]", "[data-manual-target]"].map(name => root.locator(name).boundingBox()));
    assert.deepEqual(image, surface);
    assert.ok(Math.abs((marker.x + marker.width / 2 - image.x) / image.width - .93) < .02);
    assert.ok(Math.abs((marker.y + marker.height / 2 - image.y) / image.height - .75) < .02);
  };
  await checkPoint(dialog);
  await page.setViewportSize({ width: 844, height: 390 });
  await checkPoint(dialog);
  await page.keyboard.press("Escape");
  await dialog.waitFor({ state: "hidden" });
  await checkPoint(review(page, 1));
  assert.ok(!await permission(page).isChecked());
  await button(review(page, 1), "Face 3").click();
  await permission(page).check();
  await button(page, "Continue").click();
  await page.locator('.wrapped[data-slide="score"]').waitFor();
  const { region } = readBatch(submissions.at(-1)).photos[0];
  const x = region.x + region.width / 2;
  assert.ok(x > 0.8);
  console.log("Passed full-frame enlargement, resizing, letterbox correction and off-centre group selection");
}

async function checkMissedPerson(page, submissions) {
  await status(page, 1, "Select the person for this photo.");
  await status(page, 2, "Ready");
  const group = review(page, 1);
  const choice = button(group, "Face 1");
  assert.equal(await choice.getAttribute("aria-pressed"), "false");
  await checkLocalBlock(page, submissions);
  await reviewShot(page, "review-missed-person");
  await choice.click();
  await status(page, 1, "Ready");
  assert.ok(!await permission(page).isChecked());
  await permission(page).check();
  await button(page, "Continue").click();
  await page.locator('.wrapped[data-slide="score"]').waitFor();
  const [explicit, automatic] = readBatch(submissions.at(-1)).photos;
  assert.equal(explicit.frame.faces, 1);
  assert.equal(explicit.region, null);
  assert.deepEqual(explicit.point, { x: 0.165, y: 0.165 });
  assert.equal(automatic.frame.faces, 1);
  assert.deepEqual(automatic.region, regions[0]);
  assert.ok(!Object.hasOwn(automatic, "point"));
  console.log("Passed single suggested face in a group, explicit choice and point only for the group");
}

async function checkManualSelection(page, submissions) {
  const counts = [2, 3, 4, 5, 6];
  for (const [index, count] of counts.entries()) {
    const item = review(page, index + 1);
    await status(page, index + 1, "Select the person for this photo.");
    assert.equal(await item.locator("[data-ring]").count(), count);
    const faces = item.getByRole("button", { name: /^Face \d+$/ });
    assert.deepEqual(await faces.evaluateAll(nodes => nodes.map(el => el.getAttribute("aria-pressed"))),
      Array(count).fill("false"));
  }
  await reviewShot(page, "review-select");
  for (const [width, height] of sizes) {
    await page.setViewportSize({ width, height });
    assert.ok(await page.locator(".photo-frame").evaluateAll(nodes => {
      const cards = nodes.map(node => node.getBoundingClientRect());
      const [a, b, c, d, e] = cards;
      return cards.length === 5 && a.y === b.y && b.y === c.y && d.y === e.y && d.top > c.bottom &&
        Math.abs(d.x - (a.x + b.x) / 2) <= 1 && Math.abs(e.x - (b.x + c.x) / 2) <= 1 &&
        cards.every(card => card.x >= 0 && card.right <= innerWidth) &&
        document.documentElement.scrollWidth <= innerWidth;
    }), "Balanced W layout at " + width);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await noContinue(page);
  const original = await checks(page);
  await button(review(page, 1), "Face 1").press("Space");
  await status(page, 1, "Ready");
  assert.equal(await permission(page).isChecked(), false);
  for (let i = 2; i <= counts.length; i++) {
    await noContinue(page);
    const item = review(page, i);
    await item.locator(`[data-ring="${i + 1}"]`).tap();
    await status(page, i, "Ready");
    assert.equal(await button(item, "Face " + (i + 1)).getAttribute("aria-pressed"), "true");
  }
  await permission(page).check();
  await button(review(page, 1), "Face 2").press("Enter");
  assert.equal(await permission(page).isChecked(), false);
  await noContinue(page);
  await permission(page).check();
  await checkSelectedRingTap(page, 1, 2);
  assert.deepEqual(actions(submissions), ["eligibility"]);
  await reviewShot(page, "review-chosen");
  assert.ok(await permission(page).isChecked());
  assert.equal(await button(review(page, 1), "Face 2").getAttribute("aria-pressed"), "true");
  assert.deepEqual(actions(submissions), ["eligibility"]);
  await button(page, "Continue").click();
  await page.locator('.wrapped[data-slide="score"]').waitFor();
  assert.deepEqual(await checks(page), original, "Changing targets must reuse prior checks");
  assert.deepEqual(actions(submissions), ["eligibility", "eligibility", "preflight", "wrapped"]);
  const report = submissions.at(-1);
  assert.equal(report.headers()["x-photo-approval"], "browser-grant-1");
  const { photos: uploaded, quiz } = readBatch(report);
  assert.deepEqual(quiz, { name: "Robin", age: 18, gender: "Other", attraction: "Both", relationship: "Talking Stage/Situationship" });
  assert.equal(uploaded.length, counts.length);
  for (const [index, count] of counts.entries()) {
    const { frame, region } = uploaded[index];
    assert.equal(frame.photoId, original.find(call => call.name === `faces-${count}.png`).photoId);
    assert.equal(frame.faces, count);
    assert.deepEqual(region, regions[count - 1]);
  }
  console.log("Passed manual selection of two through six faces, keyboard, touch and renewed permission");
}

async function checkRestrictedRestart(page, requests, age, screenshot) {
  const before = requests.length;
  await startQuestionnaire(page, "Robin");
  await enterAnswers(page, "Robin", age, "Talking Stage/Situationship");
  await button(page, "Next").click();
  const dialog = await checkGate(page);
  await button(dialog, "I’m under 18").press("Enter");
  await page.getByText("Photo submission is restricted to adults.", { exact: true }).waitFor();
  assert.equal(await page.locator("input[type=file], video").count(), 0);
  await screenshot("underage");
  await button(page, "Return home").click();
  assert.equal(await page.locator("#person").inputValue(), "");
  assert.equal(requests.length, before, "A denied uploader reached the photo API");
  assert.deepEqual(await page.evaluate(() => window.frameEvents), completedOrder);
}

async function checkDisclosure(page, consent, screenshot) {
  const form = page.locator("form");
  const notice = form.locator("#photo-notice");
  const summary = form.locator("details summary");
  const details = form.locator("details p");
  await consent.waitFor();
  assert.equal(await consent.getAttribute("aria-describedby"), "photo-notice");
  assert.deepEqual(await notice.locator("p").allTextContents(), [
    "Simulation only. No photos are sent to OpenAI.",
    "OpenAI would process the photos and answers, including exact age and attraction, for your Cheater Wrapped.",
  ]);
  assert.equal((await summary.textContent()).trim(), "What happens to my information?");
  assert.equal(await details.first().isVisible(), false);
  assert.ok(await button(page, "Analyze photos").isDisabled());
  await summary.evaluate(el => el.scrollIntoView({ block: "center", behavior: "instant" }));
  await screenshot("disclosure");
  await summary.press("Enter");
  await details.last().waitFor();
  assert.deepEqual(await details.allTextContents(), [
    "The Red Flag would check the subject’s age and your adult confirmation. Your browser would check for people and suggest faces for you to select.",
    "After you continue, OpenAI would receive the full photos, including everyone in the background, the subject’s first name, exact age, gender, who they’re into, your relationship to them and visible photographic details.",
    "For groups or manual selections, OpenAI would also receive the selected position as percentages from the top left of each photo.",
  ]);
  assert.ok(await form.evaluate(el => {
    const elements = ["#photo-notice", "summary", "details p:last-child", "input[type=checkbox]", "button.next"]
      .map(selector => el.querySelector(selector).getBoundingClientRect());
    return elements.every((rect, index) => rect.width > 0 && rect.left >= -1 && rect.right <= innerWidth + 1 &&
      (!index || rect.top >= elements[index - 1].bottom - 1)) && elements[1].height >= 44;
  }), "Notice, expanded details, permission and action must remain readable in order");
  assert.ok(await summary.evaluate(el => {
    const ring = getComputedStyle(el);
    const gap = el.nextElementSibling.getBoundingClientRect().top - el.getBoundingClientRect().bottom;
    return el.matches(":focus-visible") && gap > parseFloat(ring.outlineWidth) + parseFloat(ring.outlineOffset);
  }), "Keep the keyboard focus ring clear of the expanded text");
  await notice.evaluate(el => window.scrollBy({ top: el.getBoundingClientRect().top - 20, behavior: "instant" }));
  await screenshot("disclosure-details");
  await summary.press("Space");
  assert.equal(await details.first().isVisible(), false);
  await page.keyboard.press("Tab");
  assert.ok(await consent.evaluate(el => el === document.activeElement && !el.checked));
  await page.keyboard.press("Space");
  assert.equal(await consent.isChecked(), true);
  await summary.click();
  await details.last().waitFor();
  assert.equal(await consent.isChecked(), true);
  await summary.click();
}

async function questionnaire(page, { requests, submissions }, name, self, screenshot, attraction) {
  await page.goto(origin, { timeout: 90000 });
  const relationship = self ? "I am " + name : "Partner";
  await startQuestionnaire(page, name);
  for (const value of ["", "0", "17", "18.5", "126"]) await invalidAge(page, value);
  await enterAnswers(page, name, "27", relationship, attraction);
  await button(page, "Next").click();
  const dialog = await checkGate(page);
  await screenshot("uploader-age");
  if (self) await page.keyboard.press("Escape");
  else await button(dialog, "Back").click();
  await dialog.waitFor({ state: "hidden" });
  await progress(page, 4);
  assert.ok(await page.getByRole("radio", { name: relationship, exact: true }).isChecked());
  await button(page, "Continue").click();
  await button(page, "Next").click();
  await checkGate(page);
  assert.equal(requests.length, 0, "Photo API called before uploader confirmation");
  await button(dialog, "I’m 18 or older").press("Enter");
  await progress(page, 5);
  assert.ok(await button(page, "Take a photo").isVisible());
  const picker = page.locator('input[type=file][aria-label="Choose photos"]');
  const consent = permission(page);
  assert.equal(await page.locator("#photo-notice").count(), 0);
  await picker.setInputFiles(photos[0]);
  await checkDisclosure(page, consent, screenshot);
  assert.equal(submissions.length, 0, "Reading the notice cannot submit the form");
  await picker.setInputFiles(photos[1]);
  await page.locator(".photo-frame").nth(1).waitFor();
  assert.equal(await consent.isChecked(), false);
  assert.ok(await button(page, "Analyze photos").isDisabled());
  assert.equal(submissions.length, 0);
  await consent.check();
  await button(page, "Analyze photos").click();
  await status(page, 1, "Ready");
  await status(page, 2, "Ready");
  assert.equal(await consent.isChecked(), true);
  assert.equal(await page.locator("#photo-notice").count(), 1);
  assert.equal(await page.locator("form details[open]").count(), 0);
  assert.equal(await page.locator("[data-local-cues]").count(), 0);
  assert.equal(submissions.length, 1, "Photos must wait for explicit Continue");
  assert.deepEqual(await page.evaluate(() => window.frameEvents), normalOrder);
  await button(page, "Continue").click();
  await page.locator('.wrapped[data-slide="score"]').waitFor();
  assert.deepEqual(actions(submissions), ["eligibility", "preflight", "wrapped"]);
  assert.ok(submissions.every(req => req.method() === "POST"));
  assert.deepEqual(await page.evaluate(() => window.frameEvents), completedOrder);
  const [eligibility, preflight, report] = submissions;
  assert.equal(eligibility.headers()["x-photo-consent"], undefined);
  assert.deepEqual(eligibility.postDataJSON(), { subjectAge: 27, uploaderAdult: true });
  assert.equal(preflight.headers()["x-photo-approval"], "browser-approval-1");
  assert.equal(report.headers()["x-photo-approval"], "browser-grant-1");
  const { quiz, photos: frames } = readBatch(report);
  assert.deepEqual(quiz, { name, age: 27, gender: "Other", attraction, relationship: self ? "Self" : "Partner" });
  assert.equal(frames.length, 2);
  const calls = await checks(page);
  assert.notEqual(frames[0].frame.photoId, frames[1].frame.photoId);
  for (const [index, { frame, region, digest, size }] of frames.entries()) {
    assert.equal(size, photos[index].buffer.length);
    assert.equal(digest, createHash("sha256").update(photos[index].buffer).digest("hex"));
    const { photoId } = frame;
    assert.match(photoId, /^[0-9a-f-]{36}$/i);
    assert.deepEqual(calls.filter(call => call.photoId === photoId),
      [{ kind: "face", photoId, name: photos[index].name }]);
    assert.deepEqual(region, regions[0]);
    assert.deepEqual(frame, {
      photoId, faces: 1, framing: "square", brightness: "medium",
    });
  }
  for (const request of requests) {
    assert.equal(request.url(), origin + "/api/photo");
    assert.doesNotMatch(JSON.stringify(request.headers()), /attraction|\b(?:both|female|male)\b/i);
  }
}

async function checkBadReference(page, submissions) {
  await status(page, 1, "Ready");
  await button(page, "Continue").click();
  await page.getByText(unavailable, { exact: true }).waitFor();
  await status(page, 1, "Ready");
  assert.equal(await page.locator(".wrapped, .photo-labels").count(), 0);
  assert.deepEqual(actions(submissions), ["eligibility", "preflight", "wrapped"]);
  console.log("Passed rejection of an unsupported photo reference");
}

async function checkDelay(browser) {
  const stale = Promise.withResolvers();
  const slow = Promise.withResolvers();
  const queue = [stale, slow];
  await checkReview(browser, [sample("single")], async (page, submissions) => {
    await status(page, 1, "Ready");
    const cancel = button(page, "Cancel");
    await button(page, "Continue").click();
    await page.locator('[data-state="reporting"] [data-beat="active"]').waitFor();
    await page.waitForFunction(() => window.frameEvents.at(-1) === "wrapped");
    await cancel.click();
    stale.resolve();
    await status(page, 1, "Ready");
    assert.ok(!await permission(page).isChecked());
    await permission(page).check();
    await button(page, "Continue").click();
    const pending = page.locator('[data-beat="pending"]');
    await pending.waitFor({ timeout: 22000 });
    const settled = await page.locator('[data-beat="settled"]').allTextContents();
    assert.equal(new Set(settled).size, 6);
    assert.equal(await pending.innerText(), "Finalizing wrapped");
    assert.equal(await page.locator(".wrapped").count(), 0);
    await reviewShot(page, "review-wait", false);
    slow.resolve();
    await page.locator('[data-beat="final"]').waitFor();
    await page.locator('.wrapped[data-slide="score"]').waitFor();
    assert.equal(actions(submissions).filter(action => action === "wrapped").length, 2);
    console.log("Passed deliberate cancellation, late responses, six distinct beats and pending review");
  }, {
    async transform(reply) { await queue.shift().promise; return reply; },
  });
}

async function checkCamera(browser) {
  const page = await browser.newPage({ reducedMotion: "reduce", viewport: { width: 390, height: 844 } });
  try {
    const { submissions } = await fixtures(page);
    await page.addInitScript(() => {
      window.tracks = [];
      navigator.mediaDevices.getUserMedia = async ({ audio }) => {
        if (audio !== false) throw new Error("Unexpected audio");
        const source = document.createElement("canvas");
        source.width = 400;
        source.height = 260;
        const ctx = source.getContext("2d");
        ctx.fillStyle = "green";
        ctx.fillRect(0, 0, 250, 180);
        const stream = source.captureStream(5);
        window.tracks.push(stream.getTracks()[0]);
        return stream;
      };
    });
    await page.goto(origin);
    await startQuestionnaire(page, "Robin");
    await enterAnswers(page, "Robin", "28", "Ex");
    await button(page, "Next").click();
    await button(await checkGate(page), "I’m 18 or older").click();
    assert.equal(await page.locator(".gallery").getAttribute("data-count"), "0");
    await button(page, "Take a photo").click();
    await button(page, "Flip").click();
    await button(page, "Capture").click();
    await review(page, 1).waitFor();
    await button(page, "Take a photo").click();
    await button(page, "Cancel").click();
    assert.ok(await page.evaluate(() => window.tracks.length >= 2 && window.tracks.every(track => track.readyState === "ended")));
    const picker = page.locator('input[aria-label="Choose photos"]');
    await picker.setInputFiles({ ...sample("bad"), buffer: Buffer.from("bad") });
    await page.getByText(/Choose a still photo/).waitFor();
    await permission(page).check();
    await page.locator(".dropzone").evaluate((target, bytes) => {
      const dataTransfer = new DataTransfer();
      dataTransfer.items.add(new File([new Uint8Array(bytes)], "drop.png", { type: "image/png" }));
      target.dispatchEvent(new DragEvent("drop", { bubbles: true, dataTransfer }));
    }, [...photos[0].buffer]);
    await review(page, 2).waitFor();
    assert.ok(!await permission(page).isChecked());
    assert.deepEqual(submissions, []);
    console.log("Passed camera, flip, capture, cancellation, bad files and drop recovery");
  } finally {
    await page.close();
  }
}

async function runSuite(browser) {
  await checkLanding(browser);
  await checkCamera(browser);
  await checkLocalPreview(browser);
  await checkPublicPreview(browser);
  await checkDeviceReview(browser);
  await checkDeniedEligibility(browser);
  await checkReview(browser, [photos[0]], checkMissingChallenge);
  await checkDelay(browser);
  await checkReview(browser, photos, checkAdmission, {
    failures: admissionFailures, timezoneId: "America/New_York", fixedTime: new Date("2026-12-25T23:00:00Z"),
  });
  for (const photos of [[0], [2], [1, 1]]) {
    await checkReview(browser, [sample("single")], checkBadReference, {
      transform(reply) { reply.report.scoreLine.photos = photos; return reply; },
    });
  }
  await checkReview(browser, [sample("retry"), photos[0], await groupSample(0), sample("missing"), sample("timeout")],
    checkRecovery, { rejectFirstSelection: true });
  await checkReview(browser, [
    await groupSample(0), await groupSample(7), sample("body-only"),
    await groupSample(1), { ...await groupSample(3), name: "missed-third.png" },
  ], checkTapSelection);
  const wide = await groupSample(3);
  await checkReview(browser, [{
    name: "wide.png", mimeType: "image/png",
    buffer: await sharp(wide.buffer).resize(1024, 512, { fit: "fill" }).png().toBuffer(),
  }], checkWideCrop);
  await checkReview(browser, [{ ...await groupSample(2), name: "missed-second.png" }, await groupSample(1)],
    checkMissedPerson);
  await checkReview(browser, await Promise.all([2, 3, 4, 5, 6].map(groupSample)), checkManualSelection);
  await checkReview(browser, [await groupSample(2), photos[0]], checkSessionExpiry, { expireFirstUpload: true });
  for (const self of [true, false]) {
    const page = await browser.newPage({ reducedMotion: "reduce", viewport: { width: 390, height: 844 } });
    try {
      const mock = await fixtures(page);
      const screenshot = name => reviewShot(page, name);
      await questionnaire(page, mock, "Robin", self, screenshot, "Both");
      await button(page, "Close Wrapped").click();
      await button(page, "Start over").click();
      await checkRestrictedRestart(page, mock.requests, "125", screenshot);
    } finally {
      await page.close();
    }
  }
}

const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || "chrome" });
try {
  await runSuite(browser);
} finally {
  await browser.close();
}
