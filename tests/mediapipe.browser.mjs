// Real Chrome and local WASM. Never fetch a picture, send a POST or replace a worker.
// Set MEDIAPIPE_SAMPLE to Google's public business-person.png outside the repository.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { chromium } from "playwright";
import sharp from "sharp";

const origin = new URL(process.env.BASE_URL || "http://127.0.0.1:3000").origin;
assert.ok(["127.0.0.1", "localhost", "[::1]"].includes(new URL(origin).hostname));
const png = (buffer, name) => ({ buffer, name: name + ".png", mimeType: "image/png" });
const blank = png(await sharp({ create: { width: 480, height: 320, channels: 3, background: "#fafafa" } })
  .png().toBuffer(), "blank");
// A distant silhouette in very low light. No personal file or detector hit is required.
const dim = png(await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">
  <rect width="512" height="512" fill="#0c0c0c"/>
  <circle cx="256" cy="251" r="2" fill="#181818"/>
  <path d="M256 253v6m-4-3 4-2 4 2m-7 7 3-4 3 4" stroke="#181818" stroke-width="2" fill="none"/>
</svg>`)).png().toBuffer(), "dim");
const compare = Boolean(process.env.FACE_RECHECK_PYTHON);
const service = process.env.FACE_RECHECK_SERVICE === "1";
const startup = process.env.FACE_RECHECK_STARTUP === "1";
if (service) assert.ok(compare && !startup, "Set FACE_RECHECK_PYTHON and disable the startup comparison");
if (startup) assert.ok(compare, "FACE_RECHECK_PYTHON is required for the startup comparison");
const order = ["one", "five", "group", "tilt", "rotated", "blank"];
const collected = new Map();
const file = process.env.MEDIAPIPE_SAMPLE;
if (compare) assert.ok(file, "MEDIAPIPE_SAMPLE is required for the face comparison");
const portrait = file ? await readFile(file) : null;
if (portrait) {
  assert.equal(createHash("sha256").update(portrait).digest("hex"),
    "1f61cf0603cef77ffca4e24848ddf8290b5651d03b957e93b742c9ef963b5c11",
    "Use the approved public test fixture only");
}

const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || "chrome",
  args: ["--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1, EXCLUDE localhost, EXCLUDE [::1]"] });
const button = (page, name) => page.getByRole("button", { name, exact: true });
const completed = "Photo review complete. Report generation is unavailable.";
const check = "Check photos on this device";
const permission = page => page.getByRole("checkbox", { name: /permission/ });
const violations = [];
const assets = new Set();
const faceModel = "/models/face_landmarker.task";
const personModel = "/models/efficientdet_lite0.tflite";

async function open(context, collect) {
  const page = await context.newPage();
  page.setDefaultTimeout(12_000);
  page.on("pageerror", error => { throw error; });
  // Observe real worker output shapes and durations without retaining any mesh or landmark values.
  await page.addInitScript(collect => {
    window.checks = [];
    if (collect) window.comparisonFaces = new Map();
    const transmit = Worker.prototype.postMessage;
    Worker.prototype.postMessage = function (data, ...rest) {
      if (data?.kind === "face" || data?.kind === "pose") {
        const entry = { kind: data.kind, status: "pending" };
        const fixture = collect && data.kind === "face" ? data.file.name : null;
        window.checks.push(entry);
        const start = performance.now();
        this.addEventListener("message", ({ data: result }) => {
          entry.duration = Math.round(performance.now() - start);
          entry.status = result ? "ok" : "failed";
          entry.raw = /"(landmarks?|categories|coefficients|nose|worldLandmarks|faceBlendshapes|visibility|score|files?|pose|poseReason|expression|cues|featuresVisible)":/i
            .test(JSON.stringify(result));
          if (result?.faces) entry.count = result.faces.length;
          if (Array.isArray(result?.people)) entry.people = result.people.length;
          // Keep compact comparison data separate from the timing log.
          if (fixture && ["mediapipe", "blank"].includes(result?.source) && result.photoId === data.photoId) {
            const { width, framing, brightness, faces } = result;
            window.comparisonFaces.set(fixture, {
              width, framing, brightness,
              faces: faces.map(({ region }) => ({ region })),
            });
          }
        }, { once: true });
      }
      return transmit.call(this, data, ...rest);
    };
  }, collect);
  await page.goto(origin);
  await page.locator("#person").fill("Robin");
  await button(page, "Start questionnaire").click();
  await page.locator("#age").fill("28");
  await page.locator("#age").press("Enter");
  for (const value of ["Other", "Both", "Talking Stage/Situationship"]) {
    await page.locator(".options").getByText(value, { exact: true }).click();
    await button(page, "Continue").click();
  }
  await button(page, "Next").click();
  await button(page, "I’m 18 or older").click();
  return page;
}

async function collectBatch(page, files, name) {
  const results = await page.evaluate(names => names.map((fixture, i) => {
    const ring = document.querySelector(`[data-photo="${i + 1}"] [data-ring][aria-pressed="true"]`);
    return { browser: window.comparisonFaces.get(fixture), selected: ring ? Number(ring.dataset.ring) - 1 : null };
  }), files.map(file => file.name));
  assert.ok(results.every(item => item.browser), "Missing comparison result");
  assert.deepEqual(results.map(item => item.selected), files.map(() => name === "blank" ? null : name === "group" ? 1 : 0));
  const photos = files.map(({ buffer, mimeType }, i) => ({ buffer, mimeType, ...results[i] }));
  collected.set(name, { name, photos });
}

async function review(context, files, expected, name) {
  const collect = compare && order.includes(name);
  const page = await open(context, collect);
  let workers = 0;
  page.on("worker", () => { workers++; });
  try {
    await page.locator('input[type=file][aria-label="Choose photos"]').setInputFiles(files);
    await button(page, check).waitFor();
    assert.ok(await button(page, check).isDisabled());
    assert.equal(await page.evaluate(() => window.checks.length), 0);
    assert.equal(workers, 0, "Models must wait for permission and an explicit action");
    await permission(page).check();
    assert.equal(workers, 0);
    const start = Date.now();
    await button(page, check).click();
    await page.locator("form [data-manual-target], form [role=alert]").first().waitFor({ timeout: 40_000 });
    const elapsed = Date.now() - start;
    const results = await page.evaluate(() => window.checks);
    console.log(name, elapsed + "ms", workers + " workers", JSON.stringify(results));
    assert.ok(results.every(entry => !entry.raw));
    assert.equal(await button(page, "Continue").count(), 0);
    assert.equal(violations.length, 0);
    if (!compare && process.env.SHOTS_DIR && ["one", "tilt", "group"].includes(name)) {
      await page.screenshot({ path: join(process.env.SHOTS_DIR, "local-" + name + ".png"), fullPage: true });
    }
    assert.equal(workers, 1, "Both detectors should share a single worker per batch");
    assert.deepEqual(results.map(entry => entry.kind), files.map(() => "face"));
    assert.equal(await page.locator("[data-local-cues]").count(), 0);
    const needsPoint = expected === "manual" || expected === "missed";
    if (expected === "blank") {
      const issue = page.locator('[data-photo="1"]').getByRole("alert");
      await issue.waitFor();
      assert.equal(await issue.textContent(), "This photo appears blank. Replace or remove it.");
      assert.equal(await button(page, "Retry").count(), 0);
      assert.equal(await page.locator("[data-ring], [data-manual-target]").count(), 0);
      assert.equal(await page.getByText(completed, { exact: true }).count(), 0);
      assert.equal(results[0].count, 0);
      assert.equal(results[0].people, 0);
    } else if (needsPoint) {
      assert.equal(results[0].count, 0);
      if (expected === "missed") assert.equal(results[0].people, 0);
      else assert.ok(results[0].people > 0, "The person model should still suggest the sample");
      await page.getByText("Tap the person you mean.", { exact: true }).waitFor();
      assert.equal(await page.locator("[data-ring]").count(), 0);
      assert.equal(await page.getByText(completed, { exact: true }).count(), 0);
    } else {
      assert.equal(await page.locator("[data-ring]").count(), expected);
      if (name === "one") assert.ok(results[0].people > 0, "Both models must recognize the public sample");
      if (name === "group") {
        assert.equal(await page.locator('[data-ring][aria-pressed="true"]').count(), 0);
        await button(page, "Face 2").click();
        assert.ok(!await permission(page).isChecked());
        await permission(page).check();
      }
      await page.getByText(completed, { exact: true }).waitFor();
      assert.equal(await page.locator('[data-ring][aria-pressed="true"]').count(), files.length);
      assert.ok(results.every(entry => entry.status === "ok"));
      if (name === "rotated") {
        const box = await page.locator("[data-ring]").boundingBox();
        const image = await page.getByAltText("Selected portrait").first().boundingBox();
        assert.ok(box && image && image.height > image.width && box.y - image.y < image.height / 4);
      }
    }
    if (collect) await collectBatch(page, files, name);
    if (needsPoint || name === "one") {
      const target = page.locator("[data-manual-target]");
      await target.press("Enter");
      await page.locator("[data-manual-marker]").waitFor();
      assert.equal(await page.locator('[data-ring][aria-pressed="true"]').count(), 0);
      assert.ok(!await permission(page).isChecked());
      await permission(page).check();
      await page.getByText(completed, { exact: true }).waitFor();
      if (name === "one") {
        await button(page, "Face 1").click();
        assert.equal(await page.locator("[data-manual-marker]").count(), 0);
        assert.ok(!await permission(page).isChecked());
        assert.equal(await page.evaluate(() => window.checks.length), 1);
      }
    }
  } finally {
    await page.close();
  }
}

try {
  const context = await browser.newContext({
    reducedMotion: "reduce", viewport: { width: 390, height: 844 }, serviceWorkers: "block",
  });
  let blocked = "";
  await context.route("**/*", route => {
    const url = new URL(route.request().url());
    if (url.origin !== origin || route.request().method() !== "GET") {
      violations.push(route.request().method());
      return route.abort();
    }
    if (/^\/(wasm|models)\//.test(url.pathname)) assets.add(url.pathname);
    if (url.pathname === blocked) return route.abort();
    return route.continue();
  });
  await context.routeWebSocket("**/*", socket => { violations.push("socket"); socket.close(); });
  await review(context, [blank], "blank", "blank");
  assert.ok(assets.has(faceModel));
  assert.ok(assets.has(personModel));
  await review(context, [dim], "missed", "dim silhouette");
  blocked = personModel;
  await review(context, [dim], "missed", "missing person model");
  await review(context, [blank], "blank", "blank without person model");
  blocked = "";
  assert.ok([...assets].some(asset => asset.endsWith(".wasm")));
  if (portrait) {
    const photo = png(portrait, "sample");
    await review(context, [photo], 1, "one");
    blocked = faceModel;
    await review(context, [photo], "manual", "missing face");
    blocked = personModel;
    await review(context, [photo], 1, "face only");
    blocked = "";
    // Cover the facial features in memory. Both detectors run on the same frame.
    const covered = await sharp(portrait).composite([{
      input: { create: { width: 320, height: 360, channels: 3, background: "#333" } },
      left: 315, top: 105,
    }]).png().toBuffer();
    await review(context, [png(covered, "covered")], "manual", "covered face");
    // A rotated source remains selectable.
    const tilt = await sharp(portrait).rotate(20, { background: "#fff" }).png().toBuffer();
    await review(context, [png(tilt, "tilt")], 1, "tilt");
    const jpeg = await sharp(portrait).rotate(270).withMetadata({ orientation: 6 }).jpeg().toBuffer();
    await review(context, [{ name: "oriented.jpg", mimeType: "image/jpeg", buffer: jpeg }], 1, "rotated");
    const close = await sharp(portrait).extract({ left: 210, top: 0, width: 520, height: 720 }).png().toBuffer();
    const group = await sharp({ create: { width: 1040, height: 720, channels: 3, background: "#fff" } })
      .composite([{ input: close, left: 0, top: 0 }, { input: close, left: 520, top: 0 }]).png().toBuffer();
    await review(context, [png(group, "group")], 2, "group");
    await review(context, Array.from({ length: 5 }, (_, i) => png(portrait, "sample-" + i)), 5, "five");
  }
  assert.deepEqual([...assets].filter(asset => asset.startsWith("/models/")).sort(), [personModel, faceModel]);
  await context.close();
  assert.deepEqual(violations, []);
  console.log("Passed real Face and person checks, loopback GET only");
} finally {
  await browser.close();
}

if (compare) {
  const batches = order.map(name => collected.get(name));
  assert.ok(batches.every(Boolean), "Missing comparison batch");
  if (service) {
    const { verifyFaceService } = await import("./face-service.mjs");
    await verifyFaceService(batches);
  } else if (startup) {
    const { compareStartup } = await import("./startup-comparison.mjs");
    await compareStartup(batches);
  } else {
    const { compareBatches } = await import("./face-comparison.mjs");
    await compareBatches(batches);
  }
}
