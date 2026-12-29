// Exercise the actual loopback HTTP bridge without opening .env.local, using
// the owner's allowance, or invoking any remote service.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { createServer } from "node:net";
import { crc32 } from "node:zlib";
import { chromium } from "playwright";
import sharp from "sharp";
import { privateServer } from "../personal-server.mjs";
import { PersonalBudget } from "../lib/photo/personal-budget.ts";
import { complete } from "./mock-photo.ts";
import { compactFixture } from "./compact-fixture.ts";

const buffer = await readFile(process.env.MEDIAPIPE_SAMPLE);
assert.equal(createHash("sha256").update(buffer).digest("hex"),
  "1f61cf0603cef77ffca4e24848ddf8290b5651d03b957e93b742c9ef963b5c11",
  "Use the approved public sample only");
// Pad the verified fixture with ancillary chunks without changing the pixels.
function sampleAt(size) {
  const chunk = length => {
    const part = Buffer.alloc(length);
    part.writeUInt32BE(length - 12);
    part.write("raNd", 4);
    part.writeUInt32BE(crc32(part.subarray(4, -4)), length - 4);
    return part;
  };
  const spare = size - buffer.length;
  const first = Math.floor(spare / 2);
  return Buffer.concat([buffer.subarray(0, 33), chunk(first), chunk(spare - first), buffer.subarray(33)]);
}
const probe = createServer();
await new Promise(resolve => probe.listen(0, "127.0.0.1", resolve));
const port = probe.address().port;
await new Promise(resolve => probe.close(resolve));
const calls = [];
const state = new PersonalBudget(":memory:");
const pair = ["/v1/responses/input_tokens", "/v1/responses"];
const requestPair = [...pair, ...pair];
const offlineKey = "sk-" + "offline".repeat(5);
process.env.REDFLAG_VERIFIED_GRANT_JSON = JSON.stringify({
  keyHash: createHash("sha256").update(offlineKey).digest("hex"),
  grantOnly: true, expires: Date.now() + 86_400_000, cycleCeilingMicros: 200_000,
});
const privateApp = privateServer(port, {
  key: () => offlineKey,
  state,
  send: async (url, init) => {
    const run = Math.floor(calls.length / requestPair.length);
    const path = new URL(url).pathname;
    assert.equal(run < 2, true, "Only two explicit submissions are expected");
    assert.equal(state.inspect().runs, run + 1, "Reserve each run before counting");
    assert.equal(path, requestPair[calls.length % requestPair.length]);
    calls.push(path);
    const request = JSON.parse(init.body);
    const { questionnaire } = JSON.parse(request.input[0].content[0].text);
    assert.equal(questionnaire.age, 27 + run, "Use the reviewed answers for both transfers");
    const editor = request.text.format.name === "wrapped_review";
    assert.equal(editor, (calls.length - 1) % 4 >= 2);
    assert.equal(request.reasoning.effort, "xhigh");
    if (editor) {
      assert.equal(request.input[0].content.length, 1);
    } else {
      assert.equal(request.input[0].content.at(-1).type, "input_image");
      const scene = JSON.parse(request.input[0].content[1].text);
      assert.deepEqual(Object.keys(scene).sort(), ["brightness", "framing", "photo"]);
      assert.equal(scene.photo, 1);
    }
    if (path.endsWith("input_tokens")) return Response.json({ object: "response.input_tokens", input_tokens: 10000 });
    return Response.json({ ...complete(editor ? { edits: [] } : compactFixture()), model: "gpt-6-luna", service_tier: "default",
      usage: { input_tokens: 10000, output_tokens: 1000, total_tokens: 11000 } });
  },
});
const origin = await privateApp.start();
let browser;
try {
  const status = async () => (await fetch(origin + "/api/photo")).json();
  assert.deepEqual(await status(), { vision: false, personal: "ready" });
  for (const path of ["/.env.local", "/owner-code.txt", "/api/photo?x", "/lib/photo/personal.ts"]) {
    assert.equal((await fetch(origin + path)).status, 404);
  }
  for (const headers of [{ origin: "https://example.org" }, { forwarded: "host=example.org" }, { "x-forwarded-host": "example.org" }]) {
    assert.equal((await fetch(origin + "/api/photo", { headers })).status, 403);
  }
  browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || "chrome",
    args: ["--disable-background-networking", "--no-proxy-server", "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1"] });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce", serviceWorkers: "block" });
  const violations = [];
  const posts = [];
  page.setDefaultTimeout(20_000);
  page.on("pageerror", error => violations.push(error.name));
  page.on("response", res => {
    if (res.request().method() === "POST") posts.push(res.status());
  });
  page.on("requestfailed", request => {
    if (request.method() === "POST") violations.push(request.failure()?.errorText);
  });
  await page.route(url => url.origin !== origin, route => {
    violations.push("External request");
    return route.abort();
  });
  const button = name => page.getByRole("button", { name, exact: true });
  await page.goto(origin);
  await page.locator("#person").fill("Alex");
  await button("Start questionnaire").click();
  await page.locator("#age").fill("27");
  await page.locator("#age").press("Enter");
  for (const value of ["Male", "Both", "Partner"]) {
    await page.locator(".options").getByText(value, { exact: true }).click();
    await button("Continue").click();
  }
  await button("Next").click();
  await button("I’m 18 or older").click();
  const picker = page.locator('input[type=file][aria-label="Choose photos"]');
  const limit = 12 * 1024 * 1024;
  await page.getByText("64 MiB · 72 MP each").waitFor();
  const frame = (width, height) => sharp({ create: { width, height, channels: 4, background: "#d0e0f066" } });
  await picker.setInputFiles({ name: "too-wide.png", buffer: await frame(16385, 8).png().toBuffer(), mimeType: "image/png" });
  await page.getByText(/Choose a still photo up to 64 MiB, 72 MP and 16,384 pixels per side/).waitFor();

  // Exercise orientation, excess bytes, transparency and browser-only formats
  // together. None of these copies should leave the browser.
  const large = await frame(5000, 3400).withMetadata({ orientation: 6 }).jpeg().toBuffer();
  await picker.setInputFiles([
    { name: "camera.jpeg", buffer: large, mimeType: "image/jpeg" },
    { name: "padded.png", buffer: sampleAt(limit + 1), mimeType: "image/png" },
    { name: "transparent.webp", buffer: await frame(3000, 1500).webp().toBuffer(), mimeType: "image/webp" },
    { name: "still.avif", buffer: await frame(320, 160).avif().toBuffer(), mimeType: "image/avif" },
    { name: "still.gif", buffer: await frame(160, 320).gif().toBuffer(), mimeType: "image/gif" },
  ]);
  const notice = page.getByText(/Full-frame PNG copies/);
  await notice.waitFor();
  await page.locator('[data-photo="5"] img').waitFor();
  const previews = await page.locator("[data-photo] img").evaluateAll(images =>
    Promise.all(images.map(async image => {
      await image.decode();
      const canvas = document.createElement("canvas");
      const context = canvas.getContext("2d");
      context.drawImage(image, 0, 0);
      return { size: [image.naturalWidth, image.naturalHeight], alpha: context.getImageData(2, 2, 1, 1).data[3] };
    })));
  assert.deepEqual(previews[0].size, [1393, 2048]);
  assert.ok(Math.max(...previews[1].size) <= 2048);
  assert.deepEqual(previews[2], { size: [2048, 1024], alpha: 102 });
  assert.deepEqual(previews[3].size, [320, 160]);
  assert.deepEqual(previews[4].size, [160, 320]);
  assert.deepEqual(posts, []);
  assert.deepEqual(calls, []);
  for (let number = 5; number > 0; number--) await button("Remove photo " + number).click();
  assert.equal(await notice.count(), 0);
  const blank = await sharp({ create: { width: 480, height: 320, channels: 3, background: "#fafafa" } })
    .png().toBuffer();
  await picker.setInputFiles([
    { name: "sample.png", buffer: sampleAt(limit), mimeType: "image/png" },
    { name: "empty.png", buffer: blank, mimeType: "image/png" },
  ]);
  const permission = page.getByRole("checkbox", { name: /^I have permission/ });
  await permission.check();
  await button("Check photos on this device").click();
  await page.locator('[data-photo="2"]').getByText("This photo appears blank. Replace or remove it.", { exact: true }).waitFor();
  await page.getByText(/Select the same person in every photo/).waitFor();
  const selected = page.locator('[data-photo="1"] [data-ring][aria-pressed="true"]');
  assert.ok(await selected.isVisible());
  assert.equal(await page.locator('[data-photo="2"] [data-manual-target]').count(), 0);
  assert.equal(await page.locator("[data-personal-review]").count(), 0);
  assert.ok(await button("Generate").isVisible() && await button("Generate").isDisabled());
  assert.deepEqual(posts, []);
  assert.deepEqual(calls, []);
  assert.equal(state.inspect().runs, 0, "A local rejection must leave the allowance untouched");
  await button("Remove photo 2").click();
  assert.ok(await selected.isVisible());
  assert.ok(!await permission.isChecked());
  await permission.check();
  const intro = page.locator('.wrapped[data-slide="score"]');
  const errors = page.locator('form [role="alert"]').filter({ hasText: /\S/ });
  const consent = page.locator("[data-personal-consent]");
  const grant = page.locator("[data-personal-grant]");
  async function generate(run) {
    const review = page.locator("[data-personal-review]");
    await review.waitFor();
    assert.equal(await review.locator("dd").nth(1).textContent(), String(27 + run));
    assert.equal(await page.locator("[data-personal-code]").count(), 0);
    assert.ok(!await consent.isChecked() && !await grant.isChecked());
    assert.ok(await button("Generate").isDisabled());
    await consent.check();
    assert.ok(await button("Generate").isDisabled());
    await grant.check();
    assert.ok(await button("Generate").isEnabled());
    assert.equal(posts.length, 3 * run, "Reviewing and consenting must not upload anything");
    assert.equal(calls.length, 4 * run);
    assert.equal(state.inspect().runs, run);
    await button("Generate").click();
    // Surface the failed phase instead of waiting on the player after a rejection.
    await intro.or(errors).first().waitFor({ timeout: 65_000 }).catch(() => {});
    assert.ok(await intro.isVisible(), JSON.stringify({ posts, calls, violations,
      alerts: await errors.allTextContents(), state: await page.locator("[data-state]").first().getAttribute("data-state", { timeout: 200 }).catch(() => null) }));
    assert.deepEqual(posts, Array(3 * (run + 1)).fill(200));
    assert.deepEqual(calls, run ? [...requestPair, ...requestPair] : requestPair);
    assert.equal(state.inspect().runs, run + 1);
    assert.deepEqual(await status(), { vision: false, personal: "ready" });
  }

  await generate(0);
  // Keep the exact same temporary server, session and original image. A profile
  // edit must produce a fresh review and a distinct deliberate second dispatch.
  await button("Close Wrapped").click();
  await page.getByRole("button", { name: /^Age/ }).click();
  await page.locator("#age").fill("28");
  await button("Save").click();
  await button("Update Wrapped").click();
  await permission.waitFor();
  assert.ok(!await permission.isChecked());
  assert.equal(await button("Generate").count(), 0);
  await permission.check();
  await button("Check photos on this device").click();
  await selected.waitFor();
  await generate(1);
  assert.deepEqual(violations, []);
  console.log("Offline loopback rejected the mixed batch and completed two separate, confirmed reports with the retained 12 MiB sample.");
} finally {
  await browser?.close();
  privateApp.stop();
}
