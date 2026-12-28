// Run against npm start. Check local preview on the real disabled route first.
// The other runs simulate workers, photo API and sharing, and draw and download real PNGs.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { chromium } from "playwright";
import sharp from "sharp";
import { photos } from "./reference-photos.mjs";

const origin = new URL(process.env.BASE_URL || "http://localhost:3000").origin;
const viewports = [[390, 844], [844, 390], [768, 1024], [1024, 768], [900, 1440], [1440, 900]];
const slides = ["intro", "score", "excuse", "caught", "credibility", "type", "spot", "partner", "summary"];
const weakRole = roleId => ({
  roleId, customTitle: null, customLine: null, match: "weak", fallbackReason: "no_relevant_detail",
  titleCueRefs: [], lineCueRefs: [],
});
const standardPicks = {
  version: 2, score: 73, caught: 82, credibility: 46,
  scoreLine: "The mirror has been asked to sign a confidentiality agreement.",
  caughtLine: "The second phone rang during the denial.",
  credibilityLine: "The booking was for one. Both phones confirmed.",
  references: [],
  type: weakRole("cheater_player"),
  partners: {
    male: {
      role: weakRole("partner_m_tech_bro"),
      excuse: {
        firstPersonText: "I was holding his spare phone while he called mine.",
        readTime: "00:08", reactionLine: "The mirror reports no attempt to hand it back.",
      },
      scene: {
        venue: "The overnight phone repair counter", time: "23:56",
        alibi: "Checking the mirror for scratches",
        line: "The mirror puts both phones in the frame. Only one had an appointment.",
      },
      references: [{ field: "sceneLine", photo: 1, detail: "Square framing" }],
    },
    female: {
      role: weakRole("partner_f_crystal_girl"),
      excuse: {
        firstPersonText: "I held the mirror while she took the picture.",
        readTime: "12:00", reactionLine: "The square crop gives her no room to appeal.",
      },
      scene: {
        venue: "The portrait studio cloakroom", time: "11:30",
        alibi: "Straightening the mirror", line: "The mirror made a second copy. She requested the negative.",
      },
      references: [{ field: "reactionLine", photo: 1, detail: "Square framing" }],
    },
    best: "male",
  },
};
const observations = ["Mirror selfie", "Two or more phones"];
const mirror = { photo: 1, detail: observations[0] };
const phones = { photo: 2, detail: observations[1] };
const square = { photo: 2, detail: "Square framing" };
const customRole = (customTitle, customLine, titleCueRefs, lineCueRefs) => ({
  roleId: null, customTitle, customLine, titleCueRefs, lineCueRefs, match: "clear", fallbackReason: null,
});
const linkedPicks = {
  ...standardPicks,
  type: customRole("The Two-Line Operator", "The mirror kept a copy. The square crop left out the date.",
    [phones], [square, mirror]),
  partners: {
    male: {
      ...standardPicks.partners.male,
      role: customRole("The Backup Contact", "Both phones fit in the frame. His explanation needs a wider shot.",
        [phones], [phones, square]),
      references: [
        { field: "excuse", ...phones }, { field: "reactionLine", ...mirror },
        { field: "venue", ...phones }, { field: "alibi", ...mirror },
        { field: "sceneLine", ...mirror }, { field: "sceneLine", ...square },
      ],
    },
    female: {
      ...standardPicks.partners.female,
      role: customRole("The Mirror Witness", "She saw the entire exchange. Her statement came back reversed.",
        [mirror], [mirror]),
      references: [
        { field: "excuse", ...mirror }, { field: "reactionLine", photo: 1, detail: "Square framing" },
        { field: "venue", ...mirror }, { field: "alibi", photo: 1, detail: "Square framing" },
        { field: "sceneLine", ...mirror },
      ],
    },
    best: "male",
  },
  references: [
    { field: "scoreLine", ...mirror },
    { field: "caughtLine", ...phones },
    { field: "credibilityLine", ...phones },
  ],
};

const scores = ["score", "caught", "credibility"];
function expectedStory(picks, attraction) {
  const female = attraction === "Female";
  const { role, excuse, scene } = female ? picks.partners.female : picks.partners.male;
  const receipt = female ? "Read 12:00 p.m." : "Read 12:08 a.m.";
  const time = female ? "11:30 a.m." : "11:56 p.m.";
  const alibi = "“" + scene.alibi + "”";
  return {
    attraction, partnerPhoto: female ? 1 : 2, receipt, time, alibi,
    unused: female ? picks.partners.male : picks.partners.female,
    results: {
      score: { label: "Cheater Score", value: "73/100", line: picks.scoreLine },
      excuse: {
        label: "Go-to excuse", value: "“" + excuse.firstPersonText + "”",
        caption: excuse.reactionLine, line: receipt + " · " + excuse.reactionLine,
      },
      caught: { label: "Odds of getting caught", value: "82%", line: picks.caughtLine },
      credibility: { label: "Alibi credibility", value: "46%", line: picks.credibilityLine },
      type: { label: "Cheater type", value: picks.type.customTitle, line: picks.type.customLine },
      spot: {
        label: "Cheat where", value: scene.venue,
        caption: scene.line, line: time + " · Alibi: " + alibi + " · " + scene.line,
      },
      partner: { label: "Cheating with", value: role.customTitle, line: role.customLine },
    },
  };
}

function checkUnusedPartner(text, { unused: { role, excuse, scene } }) {
  for (const copy of [role.customTitle, role.customLine, excuse.firstPersonText, excuse.reactionLine,
    scene.venue, scene.alibi, scene.line]) {
    assert.ok(!text.toUpperCase().includes(copy.toUpperCase()), "Unselected partner or scene surfaced");
  }
}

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

function observed(photo, ids, customLabels = [], arrangements = []) {
  return {
    photo, imageQuality: "adequate", features: ids.map(id => ({ id, confidence: 0.95 })),
    customObjects: customLabels.map((label, i) => ({ id: "custom_" + (i + 1), label, confidence: 0.95 })),
    arrangements: arrangements.map(([item, relation, anchor]) => ({ item, relation, anchor, confidence: 0.95 })),
  };
}

const checks = page => page.evaluate(() => window.frameChecks);
const normalOrder = ["eligibility", "worker", "worker"];
const completedOrder = [...normalOrder, "challenge", "preflight", "wrapped"];
const unavailable = "Reports are currently unavailable. Please try again later.";
const uncertain = "We couldn’t confirm whether your report finished. Your photos won’t be sent again automatically.";

async function fixtures(page, {
  rejectFirstSelection = false, expireFirstUpload = false, picks = standardPicks, failures = [],
  photoDetails = [observed(1, ["mirror_selfie", "phone_visible"]), observed(2, ["multiple_phones", "phone_visible"])],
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
    const partners = quiz.attraction === "Male" ? { male: picks.partners.male }
      : quiz.attraction === "Female" ? { female: picks.partners.female } : picks.partners;
    return route.fulfill({ json: {
      observations: photoDetails.slice(0, photos.length), report: { ...picks, partners },
    } });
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

const deviceNotice = "Face and person checks run on this device. Photos stay in this tab.";
const deviceCheck = "Check photos on this device";
const reviewComplete = "Photo review complete. Report generation is unavailable.";
const previewOnly = "Photo analysis is unavailable. Selected files stay in this browser.";
const problemLabel = "Report a problem";
const problemDialog = page => page.getByRole("dialog", { name: problemLabel, exact: true });

async function checkProblemDialog(page) {
  const trigger = button(page, problemLabel);
  const dialog = problemDialog(page);
  const description = dialog.getByRole("textbox", { name: /^Description/ });
  const submit = button(dialog, "Test submission");
  const storage = () => Promise.all([
    page.context().storageState({ indexedDB: true }), page.evaluate(() => ({ ...sessionStorage })),
  ]);
  const before = await storage();
  const network = [];
  const block = route => {
    network.push(route.request().method());
    return route.abort();
  };
  await page.route(/^https?:/, block);
  const open = async () => {
    await trigger.click();
    await dialog.getByText("Local preview. No one will receive this report.", { exact: true }).waitFor();
    assert.ok(await dialog.evaluate(el => el.matches(":modal") && el.contains(document.activeElement)));
    assert.equal(await dialog.getByRole("radio", { checked: true }).count(), 0);
    assert.equal(await description.inputValue(), "");
    assert.ok(await submit.isDisabled());
  };
  const closed = async () => {
    await page.locator("dialog:modal").waitFor({ state: "hidden" });
    assert.ok(await trigger.evaluate(el => document.activeElement === el));
  };

  await open();
  const category = dialog.getByRole("group", { name: "Category" });
  for (const name of ["Technical issue", "Inappropriate result", "Unauthorized photo use", "Safety concern"]) {
    assert.equal(await category.getByRole("radio", { name, exact: true }).count(), 1);
  }
  assert.equal(await dialog.locator("input, textarea, select").count(), 5);
  assert.ok(await category.locator("input:required").count());
  assert.equal(await description.getAttribute("maxlength"), "500");
  assert.equal(await description.getAttribute("required"), null);
  await dialog.getByText("Leave out names, contact details and links.", { exact: true }).waitFor();
  await reviewShot(page, "problem-form", false);
  await description.fill("x".repeat(501));
  assert.equal((await description.inputValue()).length, 500);
  assert.ok(await submit.isDisabled());
  await category.getByRole("radio", { name: "Technical issue" }).check();
  await page.keyboard.press("Escape");
  await closed();

  await open();
  await category.getByRole("radio", { name: "Safety concern" }).check();
  assert.ok(await submit.isEnabled(), "Description must be optional");
  await description.fill("Synthetic test description");
  await submit.click();
  const completed = page.locator("dialog:modal");
  await completed.getByText("Test complete. Nothing was sent or saved.", { exact: true }).waitFor();
  assert.equal(await completed.locator("input, textarea, select, button").count(), 1);
  await reviewShot(page, "problem-complete", false);
  const close = button(completed, "Close");
  assert.ok(await close.evaluate(el => el === document.activeElement &&
    el.getAttribute("aria-describedby") === el.closest("dialog").querySelector('[role="status"]').id));
  await close.click();
  await closed();
  await open();
  await page.keyboard.press("Escape");
  await closed();
  assert.deepEqual(await storage(), before);
  await page.unroute(/^https?:/, block);
  assert.deepEqual(network, [], "Problem form must stay in the browser");
  console.log("Passed local reporting, draft reset, keyboard focus and zero delivery or storage");
}

// Exercise the local production route once without substituting the API or the worker.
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
    await page.goto(origin, { timeout: 90000 });
    await page.getByText("Take or select one to five photos. Preview them in this browser.", { exact: true }).waitFor();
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
    await button(page, problemLabel).click();
    await problemDialog(page).waitFor();
    await reviewShot(page, "problem-landscape", false);
    await button(problemDialog(page), "Close").click();
    assert.ok(await permission(page).isChecked());

    await page.reload();
    await startQuestionnaire(page, "Robin");
    await enterAnswers(page, "Robin", "18", "Talking Stage/Situationship");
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
    await page.goto(host);
    await button(page, "About").click();
    await page.getByText(previewOnly, { exact: true }).waitFor();
    await button(page, "Close").click();
    await startQuestionnaire(page, "Robin");
    await enterAnswers(page, "Robin", "18", "Talking Stage/Situationship");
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
  await page.locator('.wrapped[data-slide="intro"]').waitFor();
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
  await page.locator('.wrapped[data-slide="intro"]').waitFor();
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
  await page.locator('.wrapped[data-slide="intro"]').waitFor();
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

// Synthetic detections attached to the existing group fixtures. No pixel classifier runs here.
const towelOnBench = "Towel hanging over the edge of the bench";
const phoneUnderBook = "Phone partly under book";
const cakeOnBox = "Cake topper on pizza box";
const towelPlacement = ["towel_visible", "hanging over the edge of", "bench_visible"];
const stagedDetails = [
  observed(1, ["towel_visible", "bench_visible"], [], [towelPlacement]),
  observed(2, ["tight_crop"]),
  observed(3, ["towel_visible", "bench_visible"], ["Cake topper", "Pizza box"],
    [towelPlacement, ["custom_1", "on", "custom_2"]]),
  observed(4, ["book_visible", "phone_visible"], [], [["phone_visible", "partly under", "book_visible"]]),
  observed(5, ["towel_visible", "bench_visible"], [], [towelPlacement]),
];
const stagedCitations = [towelOnBench, "Tight crop", cakeOnBox, phoneUnderBook, towelOnBench];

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
  await page.locator('.wrapped[data-slide="intro"]').waitFor();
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
  for (const [width, height] of [[1440, 900], [390, 844]]) {
    await page.setViewportSize({ width, height });
    const crops = await page.locator(".wrapped .stage > .card .photo-spread img").evaluateAll(images =>
      images.map(image => getComputedStyle(image).objectPosition.split(" ").map(value => parseFloat(value) / 100)));
    assert.equal(crops.length, uploaded.length);
    for (const [index, { region, point }] of uploaded.entries()) {
      const expected = region ? { x: region.x + region.width / 2, y: region.y + region.height / 2 } : point;
      assert.ok(Math.abs(crops[index][0] - expected.x) < 0.001 && Math.abs(crops[index][1] - expected.y) < 0.001);
    }
    const anchored = await page.locator(".wrapped .figure img").evaluate((image, expected) => {
      const css = getComputedStyle(image);
      const [x, y] = css.objectPosition.split(" ").map(value => parseFloat(value) / 100);
      const [ox, oy] = css.transformOrigin.split(" ").map(parseFloat);
      return Math.abs(expected.x - x) < 0.001 && Math.abs(expected.y - y) < 0.001
        && Math.abs(ox - x * image.clientWidth) < 1 && Math.abs(oy - y * image.clientHeight) < 1;
    }, keyboard);
    assert.ok(anchored);
  }
  console.log("Passed missed detections, body-only and overflow taps, manual overrides and retained selections");
}

// A centre crop of this 2:1 image would omit the person on the right.
async function checkWideCrop(page, submissions) {
  await status(page, 1, "Select the person for this photo.");
  await button(review(page, 1), "Face 3").click();
  await permission(page).check();
  await button(page, "Continue").click();
  await page.locator('.wrapped[data-slide="intro"]').waitFor();
  const { region } = readBatch(submissions.at(-1)).photos[0];
  const x = region.x + region.width / 2;
  assert.ok(x > 0.8);
  for (const id of slides.slice(1)) {
    await button(page, "Next").click();
    const card = page.locator(`.wrapped[data-slide="${id}"]`);
    await card.waitFor();
    if (await card.getAttribute("data-shown") === "false") await button(page, "Next").click();
    if (id === "partner") {
      const point = await page.locator(".puzzle-photo img").evaluate(async (img, x) => {
        await img.decode();
        const box = img.parentElement.clientWidth;
        const width = Math.max(img.clientWidth, img.clientHeight * img.naturalWidth / img.naturalHeight);
        const origin = parseFloat(getComputedStyle(img).objectPosition) / 100;
        return (width * x + (img.clientWidth - width) * origin) / box;
      }, x);
      assert.ok(point > 0 && point < 0.8, "Selection must be inside the puzzle body");
    }
  }
  await button(page, "See everything & share").click();
  await page.locator(".endscreen").waitFor();
  await page.evaluate(() => {
    const draw = CanvasRenderingContext2D.prototype.drawImage;
    CanvasRenderingContext2D.prototype.drawImage = function(image, ...args) {
      if (image instanceof ImageBitmap && image.width === 1024 && args.length === 8) {
        window.selectedCrop = [args[0], args[2]];
      }
      return draw.call(this, image, ...args);
    };
  });
  await page.getByRole("checkbox", { name: "Show photo" }).check();
  await page.waitForFunction(() => window.selectedCrop);
  const [left, width] = await page.evaluate(() => window.selectedCrop);
  assert.ok(left < 1024 * x && 1024 * x < left + width);
  await button(page, "Replay").click();
  await page.locator('.wrapped[data-slide="intro"]').waitFor();
  const position = await page.locator(".photo-spread img").evaluate(img => parseFloat(getComputedStyle(img).objectPosition));
  assert.ok(Math.abs(position / 100 - x) < 0.001);
  assert.equal(actions(submissions).filter(action => action === "wrapped").length, 1);
  console.log("Passed off-centre group selection through puzzle, opt-in PNG and replay");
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
  await page.locator('.wrapped[data-slide="intro"]').waitFor();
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
  await checkProblemDialog(page);
  assert.ok(await permission(page).isChecked());
  assert.equal(await button(review(page, 1), "Face 2").getAttribute("aria-pressed"), "true");
  assert.deepEqual(actions(submissions), ["eligibility"]);
  await button(page, "Continue").click();
  await page.locator('.wrapped[data-slide="intro"]').waitFor();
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
  await button(page, "Next").click();
  await button(page, "Next").click();
  const labels = page.locator(".stage > .card .photo-labels button");
  await labels.nth(4).waitFor();
  assert.deepEqual(await labels.allTextContents(), ["Photo 1", "Photo 2", "Photo 3", "Photo 4", "Photo 5"]);
  assert.ok(await labels.evaluateAll(list => list.every(button => {
    const rect = button.getBoundingClientRect();
    return rect.left >= 0 && rect.right <= innerWidth && rect.width >= 44 && rect.height >= 44;
  })));
  await reviewShot(page, "five-labels");
  for (const photo of [2, 3, 4, 5]) {
    const file = await groupSample(photo + 1);
    await checkPhotoViewer(page, labels.nth(photo - 1), photo, [stagedCitations[photo - 1]],
      name => reviewShot(page, "five-" + photo + "-" + name), photo === 4, file);
  }
  assert.equal(submissions.length, 4, "Viewing a source sent another submission");
  console.log("Passed five photo labels, tight crop and custom and built-in arrangements");
}

async function checkRestrictedRestart(page, requests, age, screenshot) {
  const before = requests.length;
  await startQuestionnaire(page, "Robin");
  // This option normally skips the relationship reply. It must still open a fresh gate.
  await enterAnswers(page, "Robin", age, "Talking Stage/Situationship");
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
    "No photos are sent to OpenAI.",
    "The Red Flag would receive your selected photos and answers to create a personalized Cheater Wrapped. You’d see the result.",
    "OpenAI would process the photos for The Red Flag. It would also receive the subject’s exact age and who they’re into.",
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
  const consent = page.getByRole("checkbox", {
    name: "I have permission to use these photos. Everyone shown in the images is 18+ and agreed to The Red Flag processing them.",
    exact: true,
  });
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
  await page.locator('.wrapped[data-slide="intro"]').waitFor();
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

async function puzzle(page, touch) {
  const piece = page.locator(".puzzle-piece");
  const slot = page.locator(".puzzle-slot");
  await page.locator(".ghosts[data-flow]").waitFor({ state: "detached" }); // Measure after the card settles.
  await piece.scrollIntoViewIfNeeded();
  const from = await piece.boundingBox();
  const to = await slot.boundingBox();
  if (touch) {
    // Playwright's touchscreen.tap() cannot hold a pointer through a drag.
    const session = await page.context().newCDPSession(page);
    const drag = async target => {
      const send = (type, box) => session.send("Input.dispatchTouchEvent", {
        type, touchPoints: box ? [{ x: box.x + from.width / 2, y: box.y + from.height / 2 }] : [],
      });
      await send("touchStart", from);
      await send("touchMove", target);
      await send("touchEnd");
    };
    await drag({ x: from.x - from.width, y: from.y + from.height / 4 });
    assert.equal(await page.locator(".wrapped").getAttribute("data-phase"), "hidden", "Missed drop");
    await piece.scrollIntoViewIfNeeded(); // Wait for the loose piece to settle again.
    await drag(to);
    await session.detach();
    return;
  }
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, { steps: 10 });
  await page.mouse.up();
}

async function checkLayout(page, id, reduced) {
  const layout = await page.locator(".wrapped").evaluate(player => {
    const stage = player.querySelector(".stage");
    const prompt = stage.querySelector(":scope > .card .prompt").getBoundingClientRect();
    const hero = stage.querySelector(":scope > .card .card-hero");
    return {
      full: stage.clientWidth === innerWidth && stage.clientHeight === innerHeight,
      overflow: document.documentElement.scrollWidth > innerWidth,
      arranged: innerWidth > innerHeight
        ? prompt.left < hero.getBoundingClientRect().left : prompt.top < hero.getBoundingClientRect().top,
      moving: player.getAnimations({ subtree: true }).some(a => a.playState === "running"),
    };
  });
  assert.ok(layout.full && !layout.overflow, `Viewport overflow or stage sizing on ${id}`);
  if (slides.slice(1, -1).includes(id)) assert.ok(layout.arranged, `Question and answer layout on ${id}`);
  if (reduced) assert.equal(layout.moving, false, `Motion on ${id}`);
}

async function checkPhotoViewer(page, trigger, photo, details, screenshot, keyboard, expected = photos[photo - 1]) {
  if (keyboard) await trigger.press("Enter");
  else await trigger.tap();
  const viewer = page.getByRole("dialog", { name: "Photo " + photo, exact: true });
  await viewer.waitFor();
  const player = page.locator(".wrapped");
  const position = await player.getAttribute("data-slide");
  assert.equal(await player.getAttribute("data-paused"), "true");
  assert.equal(await viewer.evaluate(el => el.matches(":modal") && el.contains(document.activeElement)), true);
  assert.deepEqual(await viewer.locator("li").allTextContents(), details);
  const image = viewer.locator("img");
  const pixels = await image.evaluate(async img => {
    await img.decode();
    if (!img.src.startsWith("blob:") || getComputedStyle(img).objectFit !== "contain") return null;
    return window.digest(await (await fetch(img.src)).blob());
  });
  assert.deepEqual(pixels, [...createHash("sha256").update(expected.buffer).digest()]);
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowLeft");
  assert.equal(await player.getAttribute("data-slide"), position);
  assert.equal(await player.getAttribute("data-paused"), "true");
  await screenshot("source-" + position);
  if (keyboard) await button(viewer, "Close photo").press("Space");
  else await page.keyboard.press("Escape");
  await viewer.waitFor({ state: "hidden" });
  assert.equal(await player.getAttribute("data-slide"), position);
  assert.equal(await player.getAttribute("data-shown"), "true");
  assert.equal(await player.getAttribute("data-paused"), "false");
  assert.ok(await trigger.evaluate(el => el === document.activeElement));
}

async function checkLabels(card, id, partnerPhoto) {
  const title = card.locator(id === "spot" ? ".destination .venue-sources button" : ".card-hero .photo-labels button");
  const line = card.locator(".card-copy .photo-labels button");
  const alibi = card.locator(".destination .alibi-sources button");
  const grouped = partnerPhoto === 1;
  const expected = {
    score: [[], ["Photo 1"]],
    excuse: grouped ? [["Photo 1"], []] : [["Photo 2"], ["Photo 1"]],
    caught: [[], ["Photo 2"]],
    credibility: [[], ["Photo 2"]],
    type: [["Photo 2"], ["Photo 1", "Photo 2"]],
    spot: grouped ? [["Photo 1"], []] : [["Photo 2"], ["Photo 1", "Photo 2"]],
    partner: [["Photo " + partnerPhoto], []],
  };
  assert.deepEqual([await title.allTextContents(), await line.allTextContents()], expected[id]);
  assert.deepEqual(await alibi.allTextContents(), id === "spot" && !grouped ? ["Photo 1"] : []);
  const labels = card.locator(".photo-labels button");
  assert.equal(await labels.count(), await title.count() + await line.count() + await alibi.count());
  assert.ok(await labels.evaluateAll(buttons => buttons.every(el => el.offsetWidth >= 44 && el.offsetHeight >= 44)));
  return { title, line, alibi };
}

async function checkReferences(page, card, id, screenshot, partnerPhoto) {
  const { title, line, alibi } = await checkLabels(card, id, partnerPhoto);
  const width = page.viewportSize().width;
  if (id === "score") await checkPhotoViewer(page, line.first(), 1, [observations[0]], screenshot, false);
  if (id === "partner") {
    const details = partnerPhoto === 1 ? [observations[0]] : [observations[1], "Square framing"];
    await checkPhotoViewer(page, title.first(), partnerPhoto, details, screenshot, true);
  }
  if (id === "type" && width === 390) {
    await checkPhotoViewer(page, line.last(), 2, ["Square framing"], screenshot, false);
    await checkPhotoViewer(page, title.first(), 2, [observations[1]], screenshot, true);
  }
  if (id === "excuse" || id === "spot") {
    if (partnerPhoto === 1) {
      // All fields cite the same photo. Only the first row survives and repeated details collapse.
      await checkPhotoViewer(page, title.first(), 1, [observations[0], "Square framing"], screenshot, true);
    } else if (width === 390) {
      await checkPhotoViewer(page, title.first(), 2, [observations[1]], screenshot, false);
      await checkPhotoViewer(page, line.first(), 1, [observations[0]], step => screenshot(step + "-line"), true);
      if (id === "spot") {
        await checkPhotoViewer(page, alibi.first(), 1, [observations[0]], step => screenshot(step + "-alibi"), false);
        await checkPhotoViewer(page, line.last(), 2, ["Square framing"], step => screenshot(step + "-frame"), true);
      }
    }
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

async function checkResult(card, id, expected) {
  const { value, line, caption } = expected.results[id];
  checkUnusedPartner(await card.textContent(), expected);
  if (scores.includes(id)) {
    assert.equal(await card.locator(".number").textContent(), value);
  } else if (id === "excuse") {
    assert.equal(await card.locator(".received").textContent(), value);
    assert.equal(await card.locator(".receipt").textContent(), expected.receipt);
  } else if (id === "spot") {
    assert.equal(await card.locator(".map-pin .lucide-building").count(), 1);
    assert.equal(await card.locator(".destination strong").textContent(), value);
    const details = card.locator(".destination dd:not(.alibi-sources)");
    assert.equal(await details.nth(1).textContent(), expected.time);
    assert.equal(await details.nth(2).textContent(), expected.alibi);
    assert.equal(await details.nth(3).textContent(), "Checked in");
  } else {
    assert.equal(await card.locator(".title").textContent(), value + ".");
    if (id === "partner") assert.equal(await card.locator(".diagram svg.lucide-puzzle").count(), 1);
  }
  assert.equal(await card.locator(".line").textContent(), caption ?? line);
}

const shareWarning = "Check the name and photo preview before sharing. Recipients can keep copies.";

async function checkShareWarning(root) {
  const composer = root.locator(".share");
  const warning = composer.getByText(shareWarning, { exact: true });
  await warning.waitFor();
  assert.equal(await warning.getAttribute("id"), "share-warning");
  assert.ok(!(await composer.getByRole("status").innerText()).includes(shareWarning));
  assert.ok(await warning.evaluate(el => {
    const scope = el.closest(".share");
    const options = scope.querySelector(".toggles").getBoundingClientRect();
    const actions = scope.querySelector(".share-actions").getBoundingClientRect();
    const rect = el.getBoundingClientRect();
    return options.bottom <= rect.top + 1 && rect.bottom <= actions.top + 1 &&
      rect.left >= actions.left - 1 && rect.right <= actions.right + 1 && el.scrollWidth <= el.clientWidth + 1;
  }), "Keep the warning between the privacy toggles and share actions");
  for (const label of ["Share", "Save image"]) {
    assert.equal(await button(composer, label).getAttribute("aria-describedby"), await warning.getAttribute("id"));
  }
}

async function checkSpotlight(page, id, expected, allFormats, screenshot) {
  const { label, value, line } = expected.results[id];
  await page.locator(".story-share").click();
  const dialog = page.getByRole("dialog");
  const preview = dialog.locator(".preview img");
  const verify = async height => {
    assert.ok((await preview.getAttribute("alt")).endsWith(label + " · " + value));
    const { size, painted, clipped } = await preview.evaluate(async image => {
      await image.decode();
      return {
        size: [image.naturalWidth, image.naturalHeight],
        painted: window.exportText.join(" "), clipped: window.clippedText,
      };
    });
    assert.deepEqual(size, [1080, height]);
    assert.doesNotMatch(painted, /Photo [1-5]|Mirror selfie|Two or more phones|Square framing/i);
    await checkShareWarning(dialog);
    assert.ok(!painted.includes(shareWarning));
    checkUnusedPartner(painted, expected);
    assert.ok(painted.includes(label.toUpperCase() + " " + line + " " + value.toUpperCase()), painted);
    assert.deepEqual(clipped, [], `${label} text outside the PNG or overlapping the footer`);
  };
  await verify(1920);
  if (id === "score") await screenshot("share-warning");
  if (allFormats) {
    await dialog.getByRole("checkbox", { name: "Show photo" }).check();
    await verify(1920);
    for (const [format, height] of [["Portrait", 1350], ["Square", 1080]]) {
      await dialog.getByRole("radio", { name: new RegExp("^" + format) }).check();
      await verify(height);
    }
  }
  await page.keyboard.press("Escape");
  await dialog.waitFor({ state: "hidden" });
  assert.ok(await page.locator(".story-share").evaluate(el => el === document.activeElement));
}

async function playback(page, reduced, screenshot, expected) {
  // Observe the text painted into each real PNG, including captions that wrap across lines.
  await page.evaluate(() => {
    const fillText = CanvasRenderingContext2D.prototype.fillText;
    let latest;
    let footerTop;
    CanvasRenderingContext2D.prototype.fillText = function (text, ...args) {
      if (this.canvas.width === 1080) {
        if (latest !== this.canvas) {
          window.exportText = [];
          window.clippedText = [];
          latest = this.canvas;
          footerTop = this.canvas.height;
        }
        window.exportText.push(text);
        const [x, y, maxWidth = Infinity] = args;
        const metrics = this.measureText(text);
        const width = Math.min(metrics.width, maxWidth);
        const left = x - (this.textAlign === "center" ? width / 2 : this.textAlign === "right" ? width : 0);
        const top = y - metrics.actualBoundingBoxAscent;
        const bottom = y + metrics.actualBoundingBoxDescent;
        if (left < 0 || left + width > this.canvas.width || top < 0 || bottom > this.canvas.height ||
            (this.textAlign !== "right" && bottom > footerTop)) window.clippedText.push(text);
        // The footer is painted before the results. Only the right-aligned site shares its row.
        if (text === "DON’T GET YOUR HOPES UP.") footerTop = top;
      }
      return fillText.call(this, text, ...args);
    };
  });
  const next = page.locator(".story-next");
  const forward = () => page.keyboard.press("ArrowRight");
  const slide = (id, shown = true) => page.locator(`.wrapped[data-slide="${id}"][data-shown="${shown}"] .stage > .card`); // the live card, not the copy leaving
  const { width, height } = page.viewportSize();
  for (const [index, id] of slides.entries()) {
    const result = expected.results[id];
    const answer = result?.value;
    const start = slide(id, !answer);
    await start.waitFor();
    await checkLayout(page, id, reduced);
    assert.equal(await page.getByRole("progressbar").getAttribute("aria-valuenow"), String(index + 1));
    assert.ok(await page.locator(".story-share").isVisible());
    assert.equal(await start.locator(".photo-labels").count(), 0);
    if (id === "excuse" || id === "spot") {
      assert.equal(await start.locator(".received, .receipt, .destination, .map-pin .lucide-building").count(), 0);
      assert.ok(!(await start.textContent()).includes(result.caption));
      if (id === "spot") {
        const map = await start.locator(".map-trigger").boundingBox();
        assert.ok(map && map.height > map.width / 2, "Keep the full map before reveal");
      }
    }
    await screenshot(id);
    if (id === "intro" || id === "summary") {
      assert.ok(await start.locator("img").count() >= photos.length, "Both local portraits present");
    }
    if (id === "summary") {
      assert.equal(await page.getByRole("progressbar").getAttribute("aria-valuemax"), String(slides.length));
      assert.equal(await page.locator(".segments i").count(), slides.length);
      await page.keyboard.press("ArrowLeft");
      await slide("partner").waitFor();
      await forward();
      await start.waitFor();
      const rows = await start.locator(".poster dl > div").allTextContents();
      checkUnusedPartner(rows.join(" "), expected);
      const labels = { caught: "Getting caught", type: "Type", excuse: "Excuse", spot: "Cheat spot" };
      for (const [key, { label, value }] of Object.entries(expected.results)) {
        assert.ok(rows.includes((labels[key] ?? label) + value), "Missing summary entry " + key);
      }
    }
    if (answer) {
      assert.equal(await start.locator(".line").count(), 0);
      assert.ok((await start.locator(".card-hero").textContent()).includes("?"), `Placeholder on ${id}`);
      assert.ok(!(await start.textContent()).includes(answer), `Answer leaked on ${id}`);
      switch (id) {
        case "score":
          if (reduced) await page.keyboard.press("Space");
          else await page.locator(".estimate button").first().click();
          break;
        case "excuse":
          await next.click();
          break;
        case "caught":
          await page.touchscreen.tap(width - 4, Math.round(height / 2));
          break;
        case "credibility":
          assert.equal(await start.locator(".kicker").textContent(), "Alibi Credibility");
          assert.equal(await start.locator(".prompt").textContent(), "How well does the alibi hold up?");
          assert.equal(await start.locator(".flower-tile, .estimate, [role=slider]").count(), 0);
          assert.equal(await start.locator(".card-hero button").count(), 1);
          if (reduced) await next.click();
          else await button(start, "Reveal result").tap();
          break;
        case "type":
          await forward();
          break;
        case "spot":
          await page.locator(".map-trigger").click();
          if (!reduced) {
            assert.equal(await page.locator(".wrapped").getAttribute("data-phase"), "building");
            await forward(); // Never leave the map during the zoom.
            if (width === 390) {
              await page.mouse.move(5, height / 2);
              await page.mouse.down();
              await page.locator('.wrapped[data-paused="true"]').waitFor();
              await page.waitForTimeout(1600); // Hold beyond the full 1.5 s zoom.
              assert.equal(await page.locator(".wrapped").getAttribute("data-phase"), "building");
              await page.mouse.up(); // Releasing on the left edge must not go back.
            }
          }
          break;
        case "partner":
          await puzzle(page, width === 390);
          break;
      }
      await slide(id).waitFor();
      await checkResult(slide(id), id, expected);
      if (id === "partner" && width === 390 && height === 844 && reduced) {
        const visible = await slide(id).evaluate(card => {
          const bounds = card.getBoundingClientRect();
          const line = card.querySelector(".line").getBoundingClientRect();
          const title = card.querySelector(".title").getBoundingClientRect();
          const piece = card.querySelector(".puzzle-piece").getBoundingClientRect();
          const prompt = card.querySelector(".prompt").getBoundingClientRect();
          return card.scrollTop === 0 && prompt.top >= bounds.top && prompt.bottom <= piece.top &&
            piece.bottom <= title.top && line.bottom <= bounds.bottom;
        });
        assert.ok(visible, "The full 40-character title and 160-character line should fit the phone on reveal");
      }
      const maxScene = (id === "excuse" || id === "spot") && width === 390 && reduced;
      if (maxScene) {
        // The player may scroll vertically. Text and source controls must stay inside its scrollable area.
        const accessible = await slide(id).evaluate(card => {
          const bounds = card.getBoundingClientRect();
          const top = bounds.top - card.scrollTop;
          const items = card.querySelectorAll(".received, .receipt, .destination strong, dd, .line, .photo-labels button");
          return [...items].every(item => {
            const rect = item.getBoundingClientRect();
            return rect.width > 0 && rect.left >= bounds.left - 1 && rect.right <= bounds.right + 1 &&
              rect.top >= top - 1 && rect.bottom <= top + card.scrollHeight + 1;
          });
        });
        assert.ok(accessible, "Clipped maximum-length " + id + " content");
      }
      if (id === "excuse") {
        await page.waitForFunction(() => getComputedStyle(document.querySelector(".wrapped .figure")).opacity === "0");
      }
      if (id === "spot") {
        const map = await slide(id).locator(".map-trigger").boundingBox();
        assert.ok(map && (height > width ? map.height < map.width / 2 : map.height > map.width / 2));
      }
      await screenshot(id + "-answer");
      if (width === 390 && (id === "spot" || id === "excuse")) {
        const card = slide(id);
        await card.evaluate(el => { el.scrollTop = el.scrollHeight; });
        const bottom = await card.evaluate(el => {
          const last = el.querySelector(".card-copy .photo-labels") ?? el.querySelector(".line");
          return last.getBoundingClientRect().bottom <= el.getBoundingClientRect().bottom + 1;
        });
        assert.ok(bottom, "Final " + id + " text and references are reachable");
        await screenshot(id + "-details");
        await card.evaluate(el => { el.scrollTop = 0; });
      }
      await checkReferences(page, slide(id), id, screenshot, expected.partnerPhoto);
      if (id === "score" && !reduced) await page.getByText(/Outside range/).waitFor();
      await checkSpotlight(page, id, expected, width === 390 && reduced, screenshot);
      assert.ok(await slide(id).isVisible());
      if (id === "excuse" || id === "partner" || id === "type") {
        if (id === "excuse") await page.mouse.click(4, Math.round(height / 2));
        else if (id === "partner") await button(page, "Previous").click();
        else await page.keyboard.press("ArrowLeft");
        await slide(slides[index - 1]).waitFor();
        await forward();
        await slide(id).waitFor();
      }
    }
    await next.click();
  }
  await page.locator(".endscreen").waitFor();
  await screenshot("conclusion");
}

async function conclusion(page, name, expected) {
  assert.equal(await page.locator(".photo-labels, .photo-viewer").count(), 0);
  assert.deepEqual(await page.locator(".end-profile dt").allTextContents(),
    ["Name", "Age", "Gender", "Into", "Relationship", "Photos"]);
  assert.equal(await page.locator(".end-profile dd").nth(1).textContent(), "27");
  assert.equal(await page.locator(".end-profile dd").nth(3).textContent(), expected.attraction);
  checkUnusedPartner(await page.locator(".endscreen").textContent(), expected);
  const rows = page.locator(".tracklist li");
  assert.deepEqual(await rows.evaluateAll(list => list.map(row => row.dataset.result)), slides.slice(1, -1));
  for (const [id, { label, value, line }] of Object.entries(expected.results)) {
    const row = page.locator(`.tracklist li[data-result="${id}"]`);
    assert.deepEqual(await row.locator(".track-label, strong").allTextContents(), [label, value]);
    assert.equal(await row.locator("p").textContent(), line);
  }
  assert.equal(await page.locator(".end-profile img").count(), photos.length);
  assert.equal(await page.locator(".end-photos img").count(), photos.length);
  assert.ok((await page.locator(".end-profile").textContent()).includes(name));
  assert.deepEqual(await page.locator(".end-details h2").allTextContents(), ["Everything", "Profile"]);
  assert.equal(await page.getByRole("button", { name: /unlock|premium/i }).count(), 0);

  const image = page.locator(".preview img");
  const showName = page.getByRole("checkbox", { name: "Show name" });
  const showPhoto = page.getByRole("checkbox", { name: "Show photo" });
  await checkShareWarning(page);
  assert.equal(await showName.isChecked(), true);
  assert.equal(await showPhoto.isChecked(), false);
  assert.ok((await image.getAttribute("alt")).includes(name));
  const digest = () => image.evaluate(async el => window.digest(await (await fetch(el.src)).blob()));
  const share = () => button(page, "Share").click();
  const checkSummary = async label => {
    const { painted, clipped } = await page.evaluate(() => ({
      painted: window.exportText.join(" "), clipped: window.clippedText,
    }));
    assert.deepEqual(clipped, [], `${label} summary outside the PNG or overlapping the footer`);
    if (label === "Story") assert.ok(painted.includes(expected.results.score.line), "Missing Story score line");
    return painted;
  };
  for (const [label, height] of [["Story", 1920], ["Portrait", 1350], ["Square", 1080]]) {
    await page.getByRole("radio", { name: new RegExp("^" + label) }).check();
    const size = await image.evaluate(async el => {
      await el.decode();
      return [el.naturalWidth, el.naturalHeight];
    });
    assert.deepEqual(size, [1080, height]);
    const painted = await checkSummary(label);
    assert.doesNotMatch(painted, /Photo [1-5]|Mirror selfie|Two or more phones|Square framing/i);
    assert.ok(!painted.includes(shareWarning));
    assert.ok(painted.includes("CHEATER SCORE 73 /100 GETTING CAUGHT 82 %"), painted);
    assert.doesNotMatch(painted, /ALIBI CREDIBILITY/);
    checkUnusedPartner(painted, expected);
    for (const id of ["type", "partner", ...(label === "Square" ? [] : ["excuse", "spot"])]) {
      assert.ok(painted.includes(expected.results[id].value), "Missing " + id + " on " + label + " PNG");
    }
    const preview = await digest();
    const saved = page.waitForEvent("download");
    await button(page, "Save image").click();
    const data = await readFile(await (await saved).path());
    assert.deepEqual([...createHash("sha256").update(data).digest()], preview);
    await share();
    await checkShareWarning(page);
    assert.deepEqual(await page.evaluate(() => window.digest(window.shared.files[0])), preview);
    assert.equal(await page.evaluate(() => window.shared.url), origin);
    if (label === "Story") {
      await showPhoto.check();
      const withPhoto = await digest();
      await checkSummary(label);
      assert.notDeepEqual(withPhoto, preview);
      await showName.uncheck();
      assert.notDeepEqual(await digest(), withPhoto);
    }
  }
  await button(page, "Copy link").click();
  assert.equal(await page.evaluate(() => window.copied), origin);
  await page.evaluate(() => { navigator.canShare = () => false; });
  await share();
  assert.equal(await page.evaluate(() => window.shared.url), origin);
  await page.evaluate(() => { navigator.share = undefined; window.copied = ""; });
  await share();
  assert.equal(await page.evaluate(() => window.copied), origin);
}

async function checkReplay(page, id, expected) {
  const card = page.locator(`.wrapped[data-slide="${id}"][data-shown="true"] .stage > .card`);
  await checkResult(card, id, expected);
  await checkLabels(card, id, expected.partnerPhoto);
}

async function keyboardReplay(page, expected) {
  for (const id of slides.slice(2, -1)) {
    await page.keyboard.press("ArrowRight");
    await page.locator(`.wrapped[data-slide="${id}"][data-phase="hidden"]`).waitFor();
    if (id === "partner") {
      await page.locator(".puzzle-piece").press("Enter");
      assert.equal(await page.locator(".wrapped").getAttribute("data-phase"), "hidden");
      await page.locator(".puzzle-slot").press("Space");
    } else await page.keyboard.press("ArrowRight");
    await page.locator(`.wrapped[data-slide="${id}"][data-shown="true"]`).waitFor();
    await checkReplay(page, id, expected);
  }
}

async function replayAndEdit(page, submissions, expected) {
  if (page.viewportSize().width === 900) {
    await button(page, /Edit profile/i).click();
  } else {
    await button(page, /Replay/).click();
    await page.locator('.wrapped[data-slide="intro"]').waitFor();
    await page.keyboard.press("ArrowRight");
    await page.locator('.wrapped[data-slide="score"][data-shown="false"]').waitFor();
    await page.keyboard.press("ArrowRight");
    await page.locator('.wrapped[data-slide="score"][data-shown="true"]').waitFor();
    await checkReplay(page, "score", expected);
    if (page.viewportSize().width === 390) await keyboardReplay(page, expected);
    await page.keyboard.press("Escape");
  }
  const view = button(page, "View Wrapped");
  await view.waitFor();
  assert.ok(await view.evaluate(el => el === document.activeElement));
  assert.deepEqual(await page.locator(".summary button span").allTextContents(),
    ["Age", "Gender", "Attracted to", "Relationship", "Photo edition"]);
  await button(page, /^Age/).click();
  await invalidAge(page, "17");
  await button(page, "Back").click();
  assert.equal(await button(page, /^Age/).locator("strong").textContent(), "27");
  await view.click();
  await button(page, "Close Wrapped").click();

  await button(page, /^Age/).click();
  await button(page, "Save").click();
  await view.waitFor();

  // Returning to the original age after a saved edit must not revive a retired story.
  for (const age of ["28", "38", "27"]) {
    await button(page, /^Age/).click();
    await page.locator("#age").fill(age);
    await button(page, "Save").click();
    await button(page, "Update Wrapped").click();
    const consent = page.getByRole("checkbox", { name: /permission/ });
    await consent.waitFor();
    assert.equal(await page.locator("dialog:modal").count(), 0);
    assert.equal(await consent.isChecked(), false);
    await button(page, "Back").click();
  }
  assert.equal(submissions.length, 3, "Playback or editing sent a second report without permission");
}

async function run(browser, width, height, reducedMotion) {
  const label = `${width}x${height}-${reducedMotion}`;
  const reduced = reducedMotion === "reduce";
  const page = await browser.newPage({ viewport: { width, height }, reducedMotion, hasTouch: true });
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  page.setDefaultTimeout(10000);
  const screenshot = async step => {
    if (process.env.SHOTS_DIR) await page.screenshot({
      path: join(process.env.SHOTS_DIR, `${label}-${step}.png`), animations: "disabled", fullPage: step === "conclusion",
    });
  };
  try {
    const attraction = reduced && [768, 900].includes(width) ? "Female"
      : width === 844 && reduced ? "Male" : width === 1440 && !reduced ? "Other" : "Both";
    const picks = { ...linkedPicks };
    if (width === 390 && reduced) {
      picks.scoreLine = "The mirror received a written request to keep the evening confidential. It chose to omit the address and supplied a second view of everything else at no charge.";
      picks.caughtLine = "Both phones went silent at the start of dinner. When the waiter asked which anniversary they were celebrating, two different dates lit up on the mahogany table.";
      picks.credibilityLine = "The second phone was listed as a spare in case the first one died. Both batteries were full. The spare had already sent a message confirming the first one died.";
      picks.type = {
        ...picks.type,
        customTitle: "The Curator of Two Independent Calendars",
        customLine: "The mirror shows exactly what fits inside the square. The rest of the evening is now available by appointment, provided these two calendars can agree on a date.",
      };
      const { male } = picks.partners;
      const role = {
        ...male.role,
        customTitle: "The Director of Secondary Communications",
        customLine: "He takes both phones to dinner and leaves just enough room in the square for the itemized receipt. When asked who paid, he requests one copy for each household.",
      };
      const excuse = {
        ...male.excuse,
        firstPersonText: "I was holding his spare phone when he called mine to see which one still worked. I saved his number under the dentist because I had to remember the appointment.",
        reactionLine: "The mirror watched the entire handover. The phone changed hands twice and returned to its original owner with a new dentist and an appointment on Tuesday night.",
      };
      const scene = {
        ...male.scene,
        venue: "The after-hours desk for unclaimed mobile phones",
        alibi: "I was checking the mirror for a crack along the bottom edge.",
        line: "The mirror at the desk gave a perfect view of the handover. He claimed the phone, signed the register and came back nine minutes later to claim the same number.",
      };
      for (const line of [picks.scoreLine, picks.caughtLine, picks.credibilityLine, picks.type.customLine,
        role.customLine, excuse.firstPersonText, excuse.reactionLine, scene.line]) {
        assert.equal(Array.from(line).length, 160);
        assert.ok(line.endsWith("."));
      }
      assert.deepEqual([picks.type.customTitle, role.customTitle, scene.venue, scene.alibi]
        .map(text => Array.from(text).length), [40, 40, 48, 60]);
      picks.partners = { ...picks.partners, male: { ...male, role, excuse, scene } };
    } else if (reduced && [768, 1024].includes(width)) {
      const key = attraction === "Female" ? "female" : "male";
      const candidate = picks.partners[key];
      const firstPersonText = key === "female" ? "I asked her to check the mirror before the picture."
        : "I only rang him because I had both phones.";
      picks.partners = {
        ...picks.partners, [key]: { ...candidate, excuse: { ...candidate.excuse, firstPersonText } },
      };
    }
    const expected = expectedStory(picks, attraction);
    const api = await fixtures(page, { picks });
    const name = width === 768 && reduced ? "W".repeat(60) : "Robin";
    await questionnaire(page, api, name, width > height, screenshot, attraction);
    await playback(page, reduced, screenshot, expected);
    await conclusion(page, name, expected);
    if (width !== 1440 || !reduced) await replayAndEdit(page, api.submissions, expected);
    await button(page, /Start over/i).click();
    assert.equal(await page.locator("#person").inputValue(), "");
    await checkRestrictedRestart(page, api.requests, width > height ? "18" : "125", screenshot);
    assert.deepEqual(errors, []);
    console.log("Passed", label);
  } catch (error) {
    console.error("Failed", label, errors, await page.locator("body").allInnerTexts().catch(() => []));
    await screenshot("failure").catch(console.error);
    throw error;
  } finally {
    await page.close();
  }
}

async function benchmark(browser) {
  const { audit } = await import("./wrapped.performance.mjs");
  const files = await Promise.all([1, 2, 3, 4, 5].map(async i => {
    const image = await groupSample(i);
    return { ...sample("sample-" + i), buffer: await sharp(image.buffer).resize(2048, 2048).png().toBuffer() };
  }));
  await checkReview(browser, files, page => audit(page, slides), {
    photoDetails: files.map((_, i) => observed(i + 1, ["mirror_selfie", "phone_visible"])),
  });
}

const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || "chrome" });
try {
  if (process.argv.includes("--performance")) await benchmark(browser);
  else await runSuite(browser);
} finally {
  await browser.close();
}

async function runSuite(browser) {
  await checkLocalPreview(browser);
  await checkPublicPreview(browser);
  await checkDeviceReview(browser);
  await checkDeniedEligibility(browser);
  await checkReview(browser, [photos[0]], checkMissingChallenge);
  await checkReview(browser, photos, checkAdmission, {
    failures: admissionFailures, timezoneId: "America/New_York", fixedTime: new Date("2026-12-25T23:00:00Z"),
  });
  await checkReview(browser, [photos[0]], checkBadReference, {
    picks: { ...standardPicks, references: [{ field: "scoreLine", photo: 1, detail: observations[1] }] },
  });
  await checkReview(browser, [photos[0]], checkBadReference, {
    photoDetails: [observed(1, ["phone_visible", "book_visible"])],
    picks: { ...standardPicks, references: [{ field: "scoreLine", photo: 1, detail: phoneUnderBook }] },
  });
  await checkReview(browser, [photos[0]], checkBadReference, {
    photoDetails: [observed(1, [], ["Cake topper", "Pizza box"])],
    picks: { ...standardPicks, references: [{ field: "scoreLine", photo: 1, detail: cakeOnBox }] },
  });
  await checkReview(browser, [sample("retry"), photos[0], await groupSample(0), sample("missing"), sample("timeout")],
    checkRecovery, { rejectFirstSelection: true, photoDetails: [1, 2].map(i => observed(i, ["mirror_selfie", "phone_visible"])) });
  await checkReview(browser, [
    await groupSample(0), await groupSample(7), sample("body-only"),
    await groupSample(1), { ...await groupSample(3), name: "missed-third.png" },
  ], checkTapSelection, { photoDetails: [1, 2, 3, 4, 5].map(i => observed(i, [1, 3].includes(i) ? ["mirror_selfie", "phone_visible"] : [])) });
  const wide = await groupSample(3);
  const widePicks = structuredClone(standardPicks);
  for (const partner of [widePicks.partners.male, widePicks.partners.female]) {
    partner.references[0].detail = "Landscape framing";
  }
  await checkReview(browser, [{
    name: "wide.png", mimeType: "image/png",
    buffer: await sharp(wide.buffer).resize(1024, 512, { fit: "fill" }).png().toBuffer(),
  }], checkWideCrop, { picks: widePicks });
  await checkReview(browser, [{ ...await groupSample(2), name: "missed-second.png" }, await groupSample(1)],
    checkMissedPerson);
  await checkReview(browser, await Promise.all([2, 3, 4, 5, 6].map(groupSample)), checkManualSelection, {
    photoDetails: stagedDetails,
    picks: {
      ...standardPicks, scoreLine: "Tight crop. A cake topper. The towel is still hanging on to its alibi.",
      references: [5, 1, 4, 2, 3].map(photo => ({ field: "scoreLine", photo, detail: stagedCitations[photo - 1] })),
    },
  });
  await checkReview(browser, [await groupSample(2), photos[0]], checkSessionExpiry, {
    expireFirstUpload: true, photoDetails: [observed(1, []), observed(2, ["mirror_selfie", "phone_visible"])],
  });
  const sizes = process.env.VIEWPORT ? [process.env.VIEWPORT.split("x").map(Number)] : viewports;
  const modes = process.env.MOTION ? [process.env.MOTION] : ["reduce", "no-preference"];
  for (const [w, h] of sizes) {
    await Promise.all(modes.map(mode => run(browser, w, h, mode)));
  }
}
