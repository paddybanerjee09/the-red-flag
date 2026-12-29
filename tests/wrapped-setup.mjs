import { fixture } from "./story-fixture.mjs";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import sharp from "sharp";
import { photos } from "./reference-photos.mjs";

const origin = new URL(process.env.BASE_URL || "http://localhost:3000").origin;
const button = (page, name) => page.getByRole("button", { name, exact: typeof name === "string" });
// Names select synthetic worker responses. All images are generated test fixtures.
const sample = name => ({ ...photos[0], name: name + ".png" });
const regions = Array.from({ length: 7 }, (_, i) => ({
  x: [0.04, 0.37, 0.7][i % 3], y: [0.04, 0.37, 0.7][Math.floor(i / 3)], width: 0.25, height: 0.25,
}));

// Position drawn markers independently of the UI so a bad ring offset is visible in screenshots.
async function groupSample(count) {
  const colors = ["#fca485", "#f6d089", "#ae6841", "#e38f59", "#8d5037", "#f9bb85", "#cc7b53"];
  const shirts = ["#f14d88", "#bdff57", "#768cff", "#f19c22", "#00bb98", "#c183ef", "#ff716b"];
  const markers = regions.slice(0, count).map((box, i) => {
    const x = (box.x + box.width / 2) * 512;
    const y = (box.y + box.height / 2) * 512;
    return `<g transform="translate(${x} ${y})">
      <path d="M-75 86 Q0 0 75 86Z" fill="${shirts[i]}"/>
      <rect x="-15" y="26" width="30" height="39" rx="14" fill="${colors[i]}"/>
      <ellipse rx="42" ry="50" fill="${colors[i]}"/>
      <path d="M-43 -5 Q-53 -58 0 -56 T43 -6 L25 -32 Q0 -12 -31 -25Z" fill="#251f2c"/>
      <g fill="#231f2c"><circle cx="-16" cy="0" r="4"/><circle cx="16" cy="0" r="4"/></g>
      <path d="M-14 22 Q0 ${i ? 24 : 35} 14 22" fill="none" stroke="#391b20" stroke-width="4"/>
    </g>`;
  });
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">
    <rect width="512" height="512" fill="#414b78"/>
    <path d="M0 290 L512 120 V512 H0Z" fill="#272d54"/>
    <circle cx="430" cy="452" r="136" fill="#3c5089"/>${markers.join("")}
  </svg>`;
  return { ...sample("faces-" + count), buffer: await sharp(Buffer.from(svg)).png().toBuffer() };
}

const review = (page, number) => page.locator(`[data-photo="${number}"]`);
const status = (page, number, text) => review(page, number).getByText(text, { exact: true }).waitFor();
const permission = page => page.getByRole("checkbox", { name: /permission/ });

// Parse the wire format independently so the harness also catches broken lengths, order and hashes.
function readBatch(request) {
  const headers = request.headers();
  assert.equal(headers["x-photo-request"], "wrapped");
  assert.equal(headers["x-photo-consent"], "permission,luna,quiz");
  assert.equal(headers["content-type"], "application/octet-stream");
  assert.equal(headers["x-photo-selection"], undefined);
  const bytes = request.postDataBuffer();
  const end = 4 + bytes.readUInt32BE(0);
  const manifest = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes.subarray(4, end)));
  assert.deepEqual(Object.keys(manifest).sort(), ["photos", "quiz"]);
  assert.deepEqual(Object.keys(manifest.quiz).sort(), ["age", "attraction", "gender", "name", "relationship"]);
  let offset = end;
  for (const [index, photo] of manifest.photos.entries()) {
    assert.deepEqual(Object.keys(photo).sort(), photo.region === null
      ? ["digest", "frame", "mime", "point", "position", "region", "size"]
      : ["digest", "frame", "mime", "position", "region", "size"]);
    assert.deepEqual(Object.keys(photo.frame).sort(), ["brightness", "faces", "framing", "photoId"]);
    if (photo.region === null) {
      assert.deepEqual(Object.keys(photo.point).sort(), ["x", "y"]);
      for (const value of Object.values(photo.point)) assert.ok(Number.isFinite(value) && value >= 0 && value <= 1);
    }
    assert.equal(photo.position, index + 1);
    assert.equal(photo.mime, "image/png");
    assert.ok(Number.isInteger(photo.size) && photo.size > 0);
    const data = bytes.subarray(offset, offset + photo.size);
    assert.equal(data.length, photo.size);
    assert.equal(createHash("sha256").update(data).digest("hex"), photo.digest);
    offset += photo.size;
  }
  assert.equal(offset, bytes.length);
  return manifest;
}

const checks = page => page.evaluate(() => window.frameChecks);
const normalOrder = ["eligibility", "worker", "worker"];
const completedOrder = [...normalOrder, "challenge", "preflight", "wrapped"];
const unavailable = "Reports are currently unavailable. Please try again later.";
const uncertain = "We couldn’t confirm whether your report finished. Your photos won’t be sent again automatically.";

async function fixtures(page, {
  rejectFirstSelection = false, expireFirstUpload = false, score = 78, transform = reply => reply, failures = [],
} = {}) {
  let approvals = 0;
  let approval;
  const tokens = new Set();
  const runIds = new Set();
  const grants = new Map();
  const pending = [...failures];
  const requests = [];
  const submissions = [];
  await page.route("**/api/photo", async route => {
    const request = route.request();
    requests.push(request);
    if (request.method() === "GET") return route.fulfill({ json: { vision: true } });
    submissions.push(request);
    const headers = request.headers();
    const action = headers["x-photo-request"];
    await page.evaluate(name => window.frameEvents.push(name), action);
    const failure = pending[0]?.action === action && pending.shift();
    const fail = () => failure.lost ? route.abort("failed") : route.fulfill({
      status: failure.status,
      ...(failure.truncated ? { body: "{", contentType: "application/json" } : { json: failure.json }),
      headers: {
        ...(failure.retry && { "Retry-After": String(failure.retry) }),
        ...(failure.stopped && { "X-Photo-Permission": "required" }),
      },
    });
    if (action === "eligibility") {
      if (failure) return fail();
      approval = "browser-approval-" + ++approvals;
      return route.fulfill({ json: { approval } });
    }
    if (action === "preflight") {
      assert.equal(headers["content-type"], "application/json");
      assert.equal(headers["x-photo-consent"], "permission,luna,quiz");
      assert.ok(approval && headers["x-photo-approval"] === approval, "Expected a fresh eligibility approval");
      approval = undefined;
      const payload = request.postDataJSON();
      assert.deepEqual(Object.keys(payload).sort(), ["manifest", "runId", "token"]);
      const { runId, token, manifest } = payload;
      assert.match(runId, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
      const issued = await page.evaluate(() => window.photoTokens);
      assert.equal(issued.length, tokens.size + 1);
      assert.equal(token, issued.at(-1));
      assert.ok(!runIds.has(runId) && !tokens.has(token) && token !== runId);
      runIds.add(runId);
      tokens.add(token);
      assert.equal(typeof manifest, "string");
      assert.deepEqual(Object.keys(JSON.parse(manifest)).sort(), ["photos", "quiz"]);
      if (failure) return fail();
      const grant = "browser-grant-" + runIds.size;
      grants.set(grant, manifest);
      return route.fulfill({ json: { grant } });
    }
    const { quiz, photos } = readBatch(request);
    const grant = headers["x-photo-approval"];
    assert.ok(grants.has(grant), "Each batch needs a one-use preflight grant");
    const bytes = request.postDataBuffer();
    assert.deepEqual(bytes.subarray(4, 4 + bytes.readUInt32BE(0)), Buffer.from(grants.get(grant), "utf8"));
    grants.delete(grant);
    if (failure) return fail();
    if (expireFirstUpload) {
      expireFirstUpload = false;
      return route.fulfill({ status: 422, headers: { "X-Photo-Session": "expired" }, json: { state: "rejected" } });
    }
    if (rejectFirstSelection) {
      rejectFirstSelection = false;
      return route.fulfill({ status: 422, json: { state: "rejected", reason: "selection", photo: 1 } });
    }
    const reply = fixture(score, photos.length, quiz.attraction, quiz.relationship);
    const json = await transform(reply, quiz);
    return route.fulfill({ json });
  });
  await page.addInitScript(boxes => {
    let failOnce = true;
    window.frameEvents = [];
    window.frameChecks = [];
    window.photoTokens = [];
    window.__photoTurnstileToken = async signal => {
      signal.throwIfAborted();
      window.frameEvents.push("challenge");
      const token = crypto.randomUUID();
      window.photoTokens.push(token);
      return token;
    };
    window.Worker = class {
      constructor() { window.frameEvents.push("worker"); }
      postMessage({ kind, photoId, file }) {
        const name = file.name;
        window.frameChecks.push({ kind, photoId, name });
        const respond = data => queueMicrotask(() => this.onmessage?.({ data: { photoId, ...data } }));
        const fail = () => queueMicrotask(() => this.onerror?.(new ErrorEvent("error")));
        if (kind !== "face" || name === "missing.png") return fail();
        if (name === "timeout.png") return;
        if (name === "retry.png" && failOnce) {
          failOnce = false;
          return respond({ eligibility: "allowed", faces: null });
        }
        const count = Number(/^faces-(\d+)\.png$/.exec(name)?.[1] ?? 1);
        let faces = boxes.slice(0, count).map(region => ({ region }));
        let people = [];
        if (name === "wide.png") {
          return respond({ eligibility: "allowed", width: 1024, framing: "landscape",
            brightness: "medium", faces: boxes.slice(0, 3).map(region => ({ region })), people });
        }
        if (name === "body-only.png") {
          faces = [];
          people = [{ x: 0.25, y: 0.15, width: 0.35, height: 0.65 }];
        } else if (name === "missed-third.png") {
          faces = boxes.slice(0, 2).map(region => ({ region }));
          people = boxes.slice(0, 3);
        } else if (name === "missed-second.png") {
          // Only the second person has body evidence. Only the first has a face.
          people = [boxes[1]];
        }
        respond({ eligibility: name === "uncertain.png" ? "uncertain" : "allowed",
          width: 512, framing: "square", brightness: "medium", faces, people });
      }
      terminate() {}
    };
    Object.defineProperty(navigator, "clipboard", { value: { writeText(text) { window.copied = text; } } });
    navigator.canShare = ({ files }) => files?.[0]?.type === "image/png";
    navigator.share = data => { window.shared = data; };
    window.digest = async blob => Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", await blob.arrayBuffer())));
  }, regions);
  return { requests, submissions };
}

async function progress(page, step) {
  await page.getByText(`Question ${step} of 5`, { exact: true }).waitFor();
  assert.equal(await page.locator(".progress i").count(), 5);
  assert.equal(await page.locator('.progress i[data-filled="true"]').count(), step);
}

async function checkGate(page) {
  const dialog = page.locator("dialog:modal");
  await dialog.getByRole("heading", { name: "Are you 18 or older?", exact: true }).waitFor();
  assert.ok(await dialog.evaluate(el => el.contains(document.activeElement)));
  assert.equal(await page.locator("input[type=file], video").count(), 0);
  assert.equal(await button(page, "Take a photo").count(), 0);
  return dialog;
}

async function invalidAge(page, value) {
  const input = page.locator("#age");
  await input.fill(value);
  await input.press("Enter");
  await progress(page, 1);
  assert.equal(await input.evaluate(el => el.validity.valid), false, `Accepted age "${value}"`);
  if (value === "17") {
    assert.equal(await page.locator("form").getByRole("alert").textContent(), "Enter an age from 18 to 125.");
  }
}

async function startQuestionnaire(page, name) {
  await page.locator("#person").fill(name);
  await button(page, "Start questionnaire").click();
  await progress(page, 1);
  assert.equal(await page.locator("#age").inputValue(), "");
}

async function enterAnswers(page, name, age, relationship, attraction = "Both") {
  const input = page.locator("#age");
  await input.fill(age);
  await input.press("Enter");
  for (const [step, value] of [[2, "Other"], [3, attraction], [4, relationship]]) {
    await progress(page, step);
    if (step === 3) await page.getByRole("heading", { name: `Who is ${name} into?` }).waitFor();
    await page.locator(".options").getByText(value, { exact: true }).click();
    await button(page, "Continue").click();
  }
}

export {
  origin, button, sample, regions, groupSample, review, status, permission, readBatch,
  checks, normalOrder, completedOrder, unavailable, uncertain, fixtures, progress, checkGate,
  invalidAge, startQuestionnaire, enterAnswers,
};
