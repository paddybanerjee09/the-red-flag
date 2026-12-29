// Run only against the ordinary disabled production build. All browser API
// traffic is fulfilled in memory. The workers, questionnaire and playback are real.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { chromium } from "playwright";
import { framingFixture } from "./face-service.mjs";

const base = new URL(process.env.BASE_URL || "http://127.0.0.1:3000");
assert.ok(base.protocol === "http:" && base.hostname === "127.0.0.1" && !base.username && !base.password,
  "Use the disabled server at http://127.0.0.1");
const endpoint = base.origin + "/api/photo";
const probe = await fetch(endpoint, { redirect: "error", signal: AbortSignal.timeout(10_000) });
assert.equal(probe.status, 200);
assert.deepEqual(await probe.json(), { vision: false }, "Refusing to exercise an enabled server");

assert.ok(process.env.MEDIAPIPE_SAMPLE, "Set MEDIAPIPE_SAMPLE to the approved public sample");
const buffer = await readFile(process.env.MEDIAPIPE_SAMPLE);
const digest = createHash("sha256").update(buffer).digest("hex");
assert.equal(digest, "1f61cf0603cef77ffca4e24848ddf8290b5651d03b957e93b742c9ef963b5c11");
const quiz = { name: "Robin", age: 28, gender: "Other", attraction: "Male", relationship: "Talking Stage/Situationship" };
const button = (page, name) => page.getByRole("button", { name, exact: true });
const permission = page => page.getByRole("checkbox", { name: /^I have permission/ });
const review = page => page.locator("[data-personal-review]");
const generate = page => button(page, "Generate");
const marked = '[data-ring][aria-pressed="true"]';

function intercept(ctx, run) {
  const req = ctx.request();
  if (req.method() === "GET") return ctx.fulfill({ json: { vision: false, personal: run.status } });
  assert.equal(req.method(), "POST");
  const headers = req.headers();
  const action = headers["x-photo-request"];
  run.posts.push(action);
  assert.equal(action, run.expected.shift(), "Unexpected submission or automatic retry");
  if (action === "eligibility") {
    assert.deepEqual(req.postDataJSON(), { subjectAge: quiz.age, uploaderAdult: true });
    return ctx.fulfill({ json: { approval: "test-age" } });
  }
  assert.equal(headers["x-photo-consent"], "permission,luna,quiz");
  if (action === "preflight") {
    assert.equal(headers["x-photo-personal"], "grant-only,permission,one-report");
    assert.equal(headers["x-photo-approval"], "test-age");
    const dataSent = req.postDataJSON();
    assert.deepEqual(Object.keys(dataSent).sort(), ["manifest", "runId"]);
    const { runId, manifest } = dataSent;
    assert.match(runId, /^[0-9a-f-]{36}$/i);
    assert.ok(!run.ids.has(runId), "A new attempt needs a fresh run ID");
    run.ids.add(runId);
    const data = JSON.parse(manifest);
    assert.deepEqual(data.quiz, quiz);
    assert.equal(data.photos.length, run.photoCount);
    for (const [index, photo] of data.photos.entries()) {
      assert.equal(photo.position, index + 1);
      assert.equal(photo.digest, digest);
      assert.equal(photo.frame.faces, 1);
      assert.deepEqual(Object.keys(photo).sort(), [
        "digest", "frame", "mime", ...(run.outcome === "success" ? ["point"] : []), "position", "region", "size",
      ], "Detector rectangles for the body must remain in the browser");
      assert.deepEqual(Object.keys(photo.frame).sort(), ["brightness", "faces", "framing", "photoId"]);
      if (run.outcome === "success") {
        assert.equal(photo.region, null);
        assert.ok(Math.abs(photo.point.x - 0.75) < 0.02 && Math.abs(photo.point.y - 0.75) < 0.02);
      } else {
        assert.ok(photo.region && !("point" in photo));
      }
    }
    run.manifest = manifest;
    if (run.outcome === "denied") return ctx.fulfill({ status: 403, json: { state: "rejected" } });
    return ctx.fulfill({ json: { grant: "test-grant" } });
  }
  assert.equal(action, "wrapped");
  assert.equal(headers["x-photo-approval"], "test-grant");
  const bytes = req.postDataBuffer();
  const end = 4 + bytes.readUInt32BE(0);
  assert.equal(bytes.toString("utf8", 4, end), run.manifest);
  assert.equal(bytes.length, end + buffer.length * run.photoCount);
  for (let i = end; i < bytes.length; i += buffer.length) {
    assert.ok(buffer.equals(bytes.subarray(i, i + buffer.length)), "Only approved originals may be sent");
  }
  if (run.outcome === "conversion-timeout") {
    return ctx.fulfill({ status: 422, json: { state: "rejected", reason: run.outcome, photo: 2 } });
  }
  if (run.outcome === "batch-too-large" || run.outcome === "png-too-large") {
    return ctx.fulfill({ status: 422, json: { state: "rejected", reason: run.outcome, photo: run.photoCount } });
  }
  if (run.outcome === "blocked") {
    return ctx.fulfill({ status: 422, json: { state: "rejected", reason: "selection", photo: 1 } });
  }
  if (run.outcome === "uncertain") return ctx.fulfill({ status: 409, json: { state: "uncertain" } });
  if (run.outcome === "lost") return ctx.abort("connectionfailed");
  if (["invalid-report", "report-refused", "report-incomplete", "quota"].includes(run.outcome)) {
    return ctx.fulfill({ status: 503, json: { state: run.outcome } });
  }
  assert.equal(run.outcome, "success");
  return ctx.fulfill({ json: framingFixture([JSON.parse(run.manifest).photos[0].frame]) });
}

async function checkedSelection(page, retry = false) {
  // A declined selection still has its original ring. Wait for the old error to
  // disappear and for a new worker verdict before examining permission.
  if (retry) await page.getByText(/Face selection could not be confirmed/).waitFor({ state: "hidden" });
  const photo = page.locator('[data-state="select"] [data-photo="1"]');
  await photo.locator('[role="alert"], [role="status"]').first().waitFor();
  assert.deepEqual(await photo.getByRole("alert").allTextContents(), [],
    retry ? "Local face recheck failed after Retry" : "Initial local face check failed");
  assert.ok(await photo.locator(marked).isVisible(), "The public sample must have one selected face");
  if (retry && !await permission(page).isChecked()) {
    // Even a small change to a newly detected region revokes the last permission.
    assert.equal(await review(page).count(), 0);
    assert.ok(await generate(page).isVisible() && await generate(page).isDisabled());
    await permission(page).check();
  }
  await review(page).waitFor();
}

async function checkPhoto(page, run) {
  await page.goto(base.origin);
  await page.locator("#person").fill(quiz.name);
  await button(page, "Start questionnaire").click();
  await page.locator("#age").fill(String(quiz.age));
  await page.locator("#age").press("Enter");
  for (const value of [quiz.gender, quiz.attraction, quiz.relationship]) {
    await page.locator(".options").getByText(value, { exact: true }).click();
    await button(page, "Continue").click();
  }
  await button(page, "Next").click();
  await button(page, "I’m 18 or older").click();
  if (run.status === "key") {
    await page.getByText(/Generate needs an OpenAI key/).waitFor();
    assert.equal(await generate(page).count(), 0);
    run.status = "ready";
    await button(page, "Check again").click();
  }
  await page.getByText(/Private review. Only Generate|OpenAI receives these images for analysis/).waitFor();
  await page.locator('input[type=file][aria-label="Choose photos"]').setInputFiles({
    name: "sample.png", mimeType: "image/png", buffer,
  });
  const check = button(page, "Check photos on this device");
  assert.ok(await check.isDisabled());
  await permission(page).check();
  assert.equal(await generate(page).count(), 0);
  await check.click();
  await checkedSelection(page);
  assert.deepEqual(await review(page).locator("dd").allTextContents(),
    [quiz.name, String(quiz.age), quiz.gender, quiz.attraction, quiz.relationship]);
  assert.match(await review(page).textContent(), /Photo 1 · Face 1 of 1/);
  assert.doesNotMatch(await review(page).textContent(), /US\$|credit cycle/);
  assert.ok(await page.getByText("OpenAI receives these images for analysis", { exact: true }).isVisible());
  const summary = review(page).locator("summary");
  await summary.press("Enter");
  assert.ok(await review(page).locator("dl").isVisible());
  await summary.press("Space");
  assert.ok(!await review(page).locator("dl").isVisible());
  assert.deepEqual(run.posts, []);
}

async function prepare(page) {
  await review(page).waitFor();
  const sharing = page.locator("[data-personal-consent]");
  const grant = page.locator("[data-personal-grant]");
  assert.equal(await page.locator("[data-personal-code]").count(), 0);
  assert.ok(!await sharing.isChecked() && !await grant.isChecked());
  assert.ok(await generate(page).isDisabled());
  await grant.check();
  assert.ok(await generate(page).isDisabled());
  await grant.uncheck();
  await sharing.check();
  assert.ok(await generate(page).isDisabled());
  await grant.check();
  assert.ok(await generate(page).isEnabled());
  // Enter on either a declaration or the action must never upload photos.
  await grant.press("Enter");
  await generate(page).press("Enter");
  assert.ok(await generate(page).isEnabled());
}

async function submit(page, run, outcome, photoCount = 1) {
  assert.deepEqual(run.expected, []);
  await prepare(page);
  run.outcome = outcome;
  run.photoCount = photoCount;
  run.expected = ["eligibility", "preflight"];
  if (outcome !== "denied") run.expected.push("wrapped");
  await generate(page).click();
}

async function expectSizeBlock(page, alert, message) {
  await alert.waitFor();
  assert.equal(await alert.textContent(), message);
  assert.ok(!await permission(page).isChecked());
  await permission(page).check();
  assert.ok(await alert.isVisible());
  assert.equal(await review(page).count(), 0);
  assert.ok(await generate(page).isVisible() && await generate(page).isDisabled());
  assert.equal(await button(page, "Retry").count(), 0);
}

async function checkConversionRecovery(page, run) {
  // Use four copies of the approved sample. Only intercepted responses simulate conversion failures.
  const before = run.posts.length;
  await page.locator('input[type=file][aria-label="Choose photos"]').setInputFiles(
    [2, 3, 4].map(n => ({ name: "sample-" + n + ".png", mimeType: "image/png", buffer })),
  );
  const check = button(page, "Check photos on this device");
  await check.waitFor();
  assert.ok(!await permission(page).isChecked());
  await permission(page).check();
  await check.click();

  await review(page).waitFor();
  const toggle = number => button(page.locator(`[data-photo="${number}"]`), "Face 1").click();
  await toggle(2);
  await toggle(4);
  const help = page.locator("#generate-help");
  assert.match(await help.textContent(), /Select a person in Photos 2 and 4\./);
  assert.ok(await generate(page).isVisible() && await generate(page).isDisabled());
  await toggle(2);
  assert.match(await help.textContent(), /Select a person in Photo 4\./);
  await toggle(4);
  assert.match(await help.textContent(), /Confirm photo permission/);
  assert.equal(run.posts.length, before);
  await permission(page).check();

  // A timeout allows the same checked photos to be submitted again with fresh permission.
  await submit(page, run, "conversion-timeout", 4);
  const alerts = page.locator('[data-state="select"]').getByRole("alert");
  await alerts.waitFor();
  assert.equal(await alerts.textContent(),
    "Photo 2 took too long to convert. Nothing was sent to OpenAI. Confirm permission to try again.");
  assert.equal(await page.locator("[data-photo]").getByRole("alert").count(), 0);
  assert.equal(await page.locator(marked).count(), 4);
  assert.equal(await check.count(), 0);
  assert.ok(!await permission(page).isChecked());
  assert.ok(await generate(page).isVisible() && await generate(page).isDisabled());
  const timedOutManifest = run.manifest;
  await permission(page).check();
  assert.equal(run.posts.length, before + 3, "Renewing permission must not resubmit a timed-out conversion");

  await submit(page, run, "batch-too-large", 4);
  const batchWarning = "These photos exceed 60 MiB after PNG conversion. Remove or replace a photo.";
  await expectSizeBlock(page, alerts, batchWarning);
  assert.equal(run.manifest, timedOutManifest, "A deliberate retry must preserve the reviewed selection");
  const firstFace = button(page.locator('[data-photo="1"]'), "Face 1");
  await firstFace.click();
  await firstFace.click();
  await expectSizeBlock(page, alerts, batchWarning);
  assert.equal(await page.locator("[data-photo]").getByRole("alert").count(), 0);
  const frames = JSON.parse(run.manifest).photos.map(photo => photo.frame);

  // Any contributing file can resolve a batch failure, even when the fourth PNG crossed the limit.
  await button(page, "Remove photo 1").click();
  assert.ok(!await permission(page).isChecked());
  assert.equal(await alerts.count(), 0);
  assert.equal(await page.locator(marked).count(), 3);
  assert.equal(await check.count(), 0);
  await permission(page).check();
  await submit(page, run, "png-too-large", 3);
  const tooLarge = "This photo exceeds 20 MB after PNG conversion. Replace or remove it.";
  await expectSizeBlock(page, page.locator('[data-photo="3"]').getByRole("alert"), tooLarge);
  assert.deepEqual(JSON.parse(run.manifest).photos.map(photo => photo.frame), frames.slice(1));

  // An individual warning stays with the file as the photo numbers change.
  await button(page, "Remove photo 1").click();
  await expectSizeBlock(page, page.locator('[data-photo="2"]').getByRole("alert"), tooLarge);
  await button(page, "Remove photo 2").click();
  assert.ok(!await permission(page).isChecked());
  assert.equal(await alerts.count(), 0);
  assert.ok(await page.locator(marked).isVisible());
  await permission(page).check();
  await prepare(page);
  assert.equal(run.posts.length, before + 9, "Only the three explicit submissions may send photos");
}

async function exercise(browser, blocked) {
  const context = await browser.newContext({
    reducedMotion: "reduce", viewport: { width: 390, height: 844 }, serviceWorkers: "block",
  });
  const run = { status: blocked ? "key" : "ready", posts: [], expected: [], ids: new Set() };
  const models = new Set();
  const issues = [];
  try {
    await context.route("**/*", async route => {
      const request = route.request();
      const url = new URL(request.url());
      try {
        if (request.url() === endpoint) return await intercept(route, run);
        assert.equal(url.origin, base.origin, "Nonlocal request blocked");
        assert.equal(request.method(), "GET", "Unexpected upload blocked");
        assert.ok(!url.pathname.startsWith("/api/"), "Unexpected API blocked");
        if (url.pathname.startsWith("/models/")) models.add(url.pathname);
        await route.continue();
      } catch (error) {
        issues.push(error);
        await route.abort();
      }
    });
    await context.routeWebSocket("**/*", socket => { issues.push(Error("Socket blocked")); socket.close(); });
    const page = await context.newPage();
    page.on("pageerror", error => issues.push(error));
    page.setDefaultTimeout(15_000);
    await checkPhoto(page, run);
    assert.deepEqual([...models].sort(), ["/models/efficientdet_lite0.tflite", "/models/face_landmarker.task"]);
    if (blocked) {
      await prepare(page);
      await permission(page).uncheck();
      assert.equal(await review(page).count(), 0);
      await permission(page).check();
      assert.deepEqual(run.posts, []);
      await submit(page, run, "denied");
      await page.getByText("Reports are currently unavailable. Please try again later.", { exact: true }).waitFor();
      assert.deepEqual(run.posts, ["eligibility", "preflight"]);
      assert.equal(await generate(page).count(), 0);
      await button(page, "Check again").click();
      await page.getByText(/Private review. Only Generate|OpenAI receives these images for analysis/).waitFor();
      assert.ok(!await permission(page).isChecked());
      await permission(page).check();
      await submit(page, run, "blocked");
      await page.getByText(/Face selection could not be confirmed/).waitFor();
      assert.ok(!await permission(page).isChecked());
      assert.ok(await page.locator(marked).isVisible());
      assert.ok(await button(page, "Retry").isDisabled());
      await permission(page).check();
      await button(page, "Retry").click();
      await checkedSelection(page, true);
      assert.equal(run.posts.length, 5, "Retry checks the face locally");
      const recovery = {
        uncertain: /confirm whether your report finished/,
        lost: /confirm whether your report finished/,
        "report-refused": /Luna declined to write a report.+may have used credits/,
        "report-incomplete": /Luna stopped before completing.+may have used credits/,
        "invalid-report": /Luna replied, but the report.+may have used credits/,
        quota: /grant credits and rate limits before trying again/,
      };
      for (const [outcome, warning] of Object.entries(recovery)) {
        const before = run.posts.length;
        await submit(page, run, outcome);
        await page.getByText(warning).waitFor();
        assert.ok(await page.locator(marked).isVisible());
        assert.equal(await generate(page).count(), 0);
        assert.ok(!await permission(page).isChecked());
        await button(page, "Check again").click();
        await page.getByText(/Private review. Only Generate|OpenAI receives these images for analysis/).waitFor();
        assert.ok(!await permission(page).isChecked());
        await permission(page).check();
        await review(page).waitFor();
        assert.ok(await generate(page).isDisabled());
        assert.ok(!await page.locator("[data-personal-consent]").isChecked());
        assert.ok(!await page.locator("[data-personal-grant]").isChecked());
        assert.equal(run.posts.length, before + 3, "The availability check must never resubmit");
      }
      await checkConversionRecovery(page, run);
    } else {
      const target = page.locator("[data-manual-target]");
      const { width, height } = await target.boundingBox();
      // Manual placement works outside all suggestions and requires fresh permission.
      await target.click({ position: { x: width - 2, y: height * 0.07 } });
      await page.locator("[data-manual-marker]").waitFor();
      assert.ok(!await permission(page).isChecked());
      assert.equal(await review(page).count(), 0);
      assert.ok(await generate(page).isVisible() && await generate(page).isDisabled());
      await permission(page).check();
      await review(page).waitFor();
      assert.match(await review(page).textContent(), /Photo 1 · Manual selection/);
      assert.deepEqual(run.posts, []);
      // A new point on the jacket invalidates the previous selection.
      await target.click({ position: { x: width * 0.75, y: height * 0.75 } });
      await page.locator("[data-manual-marker]").waitFor();
      assert.equal(await page.locator(marked).count(), 0);
      assert.ok(!await permission(page).isChecked());
      assert.equal(await review(page).count(), 0);
      await permission(page).check();
      await review(page).waitFor();
      assert.match(await review(page).textContent(), /Photo 1 · Manual selection/);
      assert.deepEqual(run.posts, []);
      await submit(page, run, "success");
      await page.locator('.wrapped[data-slide="score"]').waitFor();
      assert.deepEqual(run.posts, ["eligibility", "preflight", "wrapped"]);
    }
    assert.deepEqual(run.expected, []);
  } finally {
    await context.close();
    if (issues.length) throw issues[0];
  }
}

const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || "chrome",
  args: ["--no-proxy-server", "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1"] });
try {
  await exercise(browser, true);
  await exercise(browser, false);
  console.log("Passed private review, manual overrides and corrected points, explicit submission, denial, conversion timeout and PNG size recovery, lost responses without automatic retry and mocked playback");
} finally {
  await browser.close();
}
