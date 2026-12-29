// The full browser path submits synthetic stills to a local interception. No
// provider, user data or pre-created result page is required.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { chromium } from "playwright";
import sharp from "sharp";

import {
  origin, button, sample, groupSample, permission, readBatch, fixtures, progress,
  checkGate, startQuestionnaire, enterAnswers,
} from "./wrapped-setup.mjs";

// Two distinguishable book illustrations correspond to the fixture's evidence.
const photos = await Promise.all(["#ff70af", "#56f5b2"].map(async (background, i) => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">
    <rect width="512" height="512" fill="${background}" />
    <path d="M0 310L512 80V180L0 410Z" fill="#fff" opacity=".18"/>
    <g transform="rotate(${i ? 9 : -8} 256 256)">
      <rect x="46" y="130" width="420" height="298" rx="18" fill="#2a0f5c"/>
      <path d="M256 140Q164 82 69 104V370Q160 350 256 408Q355 350 443 370V104Q355 82 256 140Z"
        fill="#fff1d6" stroke="#18111b" stroke-width="10"/>
      <path d="M256 140V408" stroke="#18111b" stroke-width="9"/>
      <path d="M182 104V232L204 207L226 232V124Z" fill="#e60019"/>
      ${i ? '<path d="M336 106V263L358 239L380 263V99Z" fill="#8957ff"/>' : ""}
      <g fill="none" stroke="#271138" stroke-width="9" stroke-linecap="round">
        <path d="M104 270L213 298M104 310L213 338M306 294L409 270M306 335L409 311"/>
      </g>
    </g></svg>`;
  return { ...sample("book-" + i), buffer: await sharp(Buffer.from(svg)).removeAlpha().png().toBuffer() };
}));

const high = ["score", "excuse", "caught", "credibility", "type", "partner", "summary"];
const low = ["score", "comparison", "invitations", "archetype", "breakdown", "demand", "summary"];
const shots = process.env.SHOTS_DIR;
const player = page => page.locator(".wrapped");
const live = page => page.locator(".stage > .card");
const active = (page, id, shown) => page.locator(`.wrapped[data-slide="${id}"][data-shown="${shown}"]`).waitFor();
const screenshot = async (page, name) => {
  if (shots) await page.screenshot({ path: join(shots, name + ".png") });
};

async function submit(page, { score, files = photos, name = "Robin", relationship = "Partner", attraction = "Both", transform }) {
  const api = await fixtures(page, { score, transform });
  await page.goto(origin, { timeout: 90000 });
  await startQuestionnaire(page, name);
  const choice = relationship === "Self" ? "I am " + name : relationship === "Undisclosed" ? "None of your business" : relationship;
  await enterAnswers(page, name, "27", choice, attraction);
  if (await page.locator("dialog.spouse-notice[open]").count()) await page.keyboard.press("Escape");
  await button(page, "Next").press("Enter");
  const dialog = await checkGate(page);
  assert.equal(api.requests.length, 0);
  await button(dialog, "I’m 18 or older").click();
  await progress(page, 5);
  await page.locator('input[type=file][aria-label="Choose photos"]').setInputFiles(files);
  await permission(page).check();
  await button(page, "Analyze photos").click();
  const next = button(page, "Continue");
  await next.waitFor();
  assert.equal(api.submissions.length, 1);
  await next.click();
  await active(page, "score", false);
  assert.deepEqual(api.submissions.map(request => request.headers()["x-photo-request"]), ["eligibility", "preflight", "wrapped"]);
  const [eligibility, preflight, report] = api.submissions;
  assert.deepEqual(eligibility.postDataJSON(), { subjectAge: 27, uploaderAdult: true });
  assert.equal(preflight.headers()["x-photo-approval"], "browser-approval-1");
  assert.equal(report.headers()["x-photo-approval"], "browser-grant-1");
  const { quiz, photos: frames } = readBatch(report);
  assert.deepEqual(quiz, { name, age: 27, gender: "Other", attraction, relationship });
  assert.equal(frames.length, files.length);
  for (const [i, frame] of frames.entries()) {
    assert.equal(frame.digest, createHash("sha256").update(files[i].buffer).digest("hex"));
    assert.equal(frame.size, files[i].buffer.length);
  }
  for (const request of api.requests) {
    assert.equal(request.url(), origin + "/api/photo");
    assert.doesNotMatch(JSON.stringify(request.headers()), /attraction|\b(?:both|female|male)\b/i);
  }
  return api;
}

async function inspect(page, expected) {
  const trigger = live(page).locator(".evidence-photo").first();
  assert.equal(await trigger.getAttribute("data-photo"), String(expected));
  await trigger.tap();
  const modal = page.locator("dialog.photo-viewer:modal");
  await modal.waitFor();
  assert.equal(await player(page).getAttribute("data-paused"), "true");
  const data = await modal.locator("img").evaluate(async image => window.digest(await (await fetch(image.src)).blob()));
  assert.deepEqual(data, [...createHash("sha256").update(photos[expected - 1].buffer).digest()]);
  await page.keyboard.press("Escape");
  await modal.waitFor({ state: "hidden" });
  assert.ok(await trigger.evaluate(el => el === document.activeElement));
  assert.equal(await player(page).getAttribute("data-paused"), "false");
}

// Observe the export canvas itself. A preview and a download can have the
// same digest while both omit a punchline or overprint the footer.
function observeExports() {
  const context = CanvasRenderingContext2D.prototype;
  const { fillText, drawImage } = context;
  let current;
  const trace = canvas => {
    if (current !== canvas) {
      current = canvas;
      window.png = { text: [], clipped: [], photos: [], footer: canvas.height };
    }
    return window.png;
  };
  context.fillText = function (text, x, y, ...rest) {
    if (this.canvas.width === 1080) {
      const png = trace(this.canvas);
      const metrics = this.measureText(text);
      const width = Math.min(metrics.width, rest[0] ?? Infinity);
      const left = x - (this.textAlign === "center" ? width / 2 : this.textAlign === "right" ? width : 0);
      const top = y - metrics.actualBoundingBoxAscent;
      const bottom = y + metrics.actualBoundingBoxDescent;
      if (left < 0 || left + width > this.canvas.width || top < 0 || bottom > this.canvas.height ||
          (this.textAlign !== "right" && bottom > png.footer)) png.clipped.push(text);
      // The footer is drawn before the heading, which can have the same words.
      if (text === "CHEATER WRAPPED" && png.footer === this.canvas.height) png.footer = top;
      png.text.push(text);
    }
    return fillText.call(this, text, x, y, ...rest);
  };
  context.drawImage = function (image, ...args) {
    drawImage.call(this, image, ...args);
    if (this.canvas.width !== 1080) return;
    // Sample the plain corner of the illustration after rotation and cropping.
    const [x, y, w, h] = args.slice(-4);
    const point = new DOMPoint(x + w * .12, y + h * .12).matrixTransform(this.getTransform());
    trace(this.canvas).photos.push([...this.getImageData(point.x, point.y, 1, 1).data].slice(0, 3));
  };
}

async function checkPaint(preview, id, name, photo = 0) {
  const { text, clipped, photos, alt } = await preview.evaluate(image => ({ ...window.png, alt: image.alt }));
  assert.deepEqual(clipped, [], id + " overflows its canvas or overlaps the footer");
  assert.deepEqual(photos, photo ? [photo === 1 ? [255, 112, 175] : [86, 245, 178]] : []);
  const compact = s => s.replace(/\s+/gu, "").toUpperCase();
  const painted = compact(text.join(""));
  const [title, ...content] = alt.slice("Share card preview: ".length).split(", ");
  for (const item of [title, ...content.join(", ").split(" · ")]) {
    assert.ok(painted.includes(compact(item)), `${id} is missing ${item}`);
  }
  if (!title.includes(name)) assert.ok(!painted.includes(compact(name)), "Hidden name in the PNG");
  assert.doesNotMatch(painted, /RECIPIENTSCANKEEP|BOOKCLUBCHAIR|PHOTO[1-5]|[{}]/);
  if (id === "cover") {
    assert.doesNotMatch(painted, /[0-9]%|\/100|LIBRARIAN|BOOKMARK|INVITATION|EXCUSE|MORALCONVICTION/);
  }
}

async function swipeLeft(page) {
  // A mouse drag cannot catch a browser taking over the horizontal pan.
  const session = await page.context().newCDPSession(page);
  try {
    // Slow down before lifting. A synthetic high-speed fling can suppress
    // Chrome's next tap even after the new card has settled.
    for (const x of [300, 270, 210, 126, 118, 118]) {
      await session.send("Input.dispatchTouchEvent", {
        type: x === 300 ? "touchStart" : "touchMove", touchPoints: [{ x, y: 170 }],
      });
      await page.waitForTimeout(20);
    }
    await session.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  } finally {
    await session.detach();
  }
}

async function share(page, id, score, name, formats) {
  const trigger = button(page, "Share this story");
  await trigger.click();
  const modal = page.locator("dialog.story-composer:modal");
  const preview = modal.locator(".preview img");
  const photoToggle = modal.getByLabel("Show photo");
  assert.equal(await photoToggle.isChecked(), false);
  assert.ok(await modal.getByText("Check the name and photo preview before sharing. Recipients can keep copies.").isVisible());
  await preview.waitFor();
  assert.ok((await preview.getAttribute("alt")).includes(name));
  await checkPaint(preview, id, name);
  await modal.getByLabel("Show name").uncheck();
  await preview.waitFor();
  await checkPaint(preview, id, name);
  const alt = await preview.getAttribute("alt");
  assert.ok(!alt.includes(name));
  if (id === "cover") {
    assert.equal(alt, "Share card preview: Cheater Wrapped, We have a lot to unpack.");
    assert.ok(await photoToggle.isDisabled());
  } else {
    if (id === "score" || id === "summary") assert.ok(alt.includes(score + "/100"));
    if (id === "score") assert.doesNotMatch(alt, /invitation|librarian|bookmark|alibi/i);
    if (id === "summary") assert.match(alt, score < 50 ? /Moral conviction/ : /Alibi Credibility/);
    await photoToggle.check();
  }
  for (const [key, height] of Object.entries(formats ? { story: 1920, portrait: 1350, square: 1080 } : { story: 1920 })) {
    if (key !== "story") await modal.locator(`input[value="${key}"]`).check();
    await preview.waitFor();
    const selector = modal.getByLabel("Cited photo");
    if (id === "score" && key === "square") {
      await selector.selectOption("1");
      await preview.waitFor();
    }
    const photo = { cover: 0, demand: 2, summary: 2, caught: 2, score: key === "square" ? 1 : 2 }[id] ?? 1;
    await checkPaint(preview, id, name, photo);
    const bytes = await preview.evaluate(async image => {
      await image.decode();
      return window.digest(await (await fetch(image.src)).blob());
    });
    const saved = page.waitForEvent("download");
    await button(modal, "Save image").click();
    const png = await readFile(await (await saved).path());
    const meta = await sharp(png).metadata();
    assert.deepEqual([meta.format, meta.width, meta.height], ["png", 1080, height]);
    assert.deepEqual([...createHash("sha256").update(png).digest()], bytes);
    if (shots) await sharp(png).resize(400).toFile(join(shots, `${score}-${id}-${key}-export.png`));
    await button(modal, "Share").click();
    assert.deepEqual(await page.evaluate(async () => [window.shared.url, await window.digest(window.shared.files[0])]), [origin, bytes]);
  }
  await button(modal, "Copy link").click();
  assert.equal(await page.evaluate(() => window.copied), origin);
  if (id === "summary" && page.viewportSize().width === 768) {
    await page.evaluate(() => { navigator.canShare = () => false; });
    const fallback = page.waitForEvent("download");
    await button(modal, "Share").click();
    const file = await readFile(await (await fallback).path());
    const bytes = await preview.evaluate(async image => window.digest(await (await fetch(image.src)).blob()));
    assert.deepEqual([...createHash("sha256").update(file).digest()], bytes);
  }
  await page.keyboard.press("Escape");
  await modal.waitFor({ state: "hidden" });
  assert.ok(await trigger.evaluate(el => el === document.activeElement));
}

async function layout(page, id) {
  const errors = await live(page).evaluate(card => {
    const issues = [];
    if (document.documentElement.scrollWidth > innerWidth) issues.push("Page overflow");
    const bounds = card.getBoundingClientRect();
    if (card.scrollHeight > card.clientHeight && getComputedStyle(card).overflowY !== "auto") issues.push("Clipped card");
    for (const el of card.querySelectorAll(".prompt, .line, .title, .number, button, .poster, .bubble, .ticket, .alibi")) {
      const box = el.getBoundingClientRect();
      if (box.x < bounds.left - 2 || box.right > bounds.right + 2) issues.push([el.className, box.x, box.right]);
      if (el.tagName === "BUTTON" && (el.offsetWidth < 44 || el.offsetHeight < 44)) issues.push(["Small button", el.className]);
    }
    return issues;
  });
  assert.deepEqual(errors, [], id);
}

async function run(browser, [width, height], score, relationship, invitations, motion) {
  const label = `${width}x${height}-${score}`;
  const page = await browser.newPage({ viewport: { width, height }, reducedMotion: "reduce", hasTouch: true,
    deviceScaleFactor: width === 720 ? 2 : 1 });
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  page.setDefaultTimeout(30000);
  const name = width === 768 ? "W".repeat(60) : "Robin";
  const sequence = score < 50 ? low : high;
  const card = live(page);
  try {
    const { submissions } = await submit(page, { score, name, relationship, transform: reply => {
      if (score < 50) {
        reply.report.invitations = invitations;
        reply.report.partyLine.text = invitations === 1 ? "The host needed somebody to run the book swap."
          : invitations ? "Every host needed somebody to run the book swap." : "Even the book club met without a quorum.";
      }
      if (width === 768) {
        reply.report.scoreLine.text = "The library received a written request to keep the evening confidential. It chose to omit the address and supplied a full record of the overdue titles for free.";
        assert.equal(reply.report.scoreLine.text.length, 160);
        reply.report.type.title = "The Director of Secondary Communications";
        reply.report.caught = reply.report.credibility = 100;
      }
      reply.report.scoreLine.photos = [2, 1];
      return reply;
    } });
    await page.evaluate(observeExports);
    assert.equal(await player(page).locator(".segments, .position, img").count(), 0);
    assert.equal(await card.locator(".prompt").textContent(), relationship === "Self"
      ? "How likely are you to cheat?" : `How likely is ${name} to cheat?`);
    if (motion) {
      await page.emulateMedia({ reducedMotion: "no-preference" });
      await button(page, "Sound effects").click();
      assert.equal(await button(page, "Sound effects").getAttribute("aria-pressed"), "false");
      await share(page, "cover", score, name, false);
    }
    for (const id of sequence) {
      await active(page, id, id === "summary");
      if (motion) await page.waitForTimeout(800);
      await layout(page, id);
      await screenshot(page, label + "-" + id + "-before");
      if (id === "summary") break;

      if (id === "partner") {
        assert.equal(await card.locator(".title").count(), 0);
        await button(card, "Unseal second clue").click();
        assert.equal(await card.locator(".line").count(), 2);
        if (motion) await share(page, "cover", score, name, false);
      }
      const action = {
        score: ".estimate button", excuse: ".reply-trigger", caught: ".dial", credibility: ".alibi button",
        partner: ".dossier", type: ".deck", archetype: ".deck", comparison: ".chart-action",
        invitations: ".ticket button", breakdown: ".disc button", demand: ".chart-action",
      }[id];
      await card.locator(action).first().tap();
      if (motion && id === "score") {
        await button(page, "Pause").click();
        await page.waitForTimeout(880);
        assert.equal(await player(page).getAttribute("data-phase"), "building");
        if (score < 50) {
          assert.match(await card.innerText(), /Congratulations/);
          assert.doesNotMatch(await card.innerText(), /figured out why/i);
        }
        await button(page, "Resume").click();
      }
      await active(page, id, true);
      if (motion) await page.waitForTimeout(1180);
      await layout(page, id);
      await screenshot(page, label + "-" + id);
      assert.doesNotMatch(await card.innerText(), /the (subject|target|individual)|\{name\}|\{their\}/i);
      if (id === "score") {
        assert.equal(await card.locator(".number").textContent(), score + "/100");
        assert.equal(await card.locator(".evidence-photo").count(), 2);
        await inspect(page, 2);
        if (score < 50) assert.match(await card.textContent(), /We figured out why\./);
      }
      if (id === "excuse") assert.match(await card.textContent(), /Read 10:08 p.m./);
      if (id === "credibility") assert.match(await card.textContent(), /I’m just returning my library book./);
      if (id === "partner") assert.match(await card.textContent(), /Night Librarian/);
      if (id === "comparison") assert.deepEqual(await card.locator(".bar strong").allTextContents(), ["84%", "6%"]);
      if (id === "invitations") assert.equal(await card.locator(".ticket strong").textContent(), invitations + (invitations === 1 ? "invitation" : "invitations"));
      if (id === "breakdown") {
        for (const [i, percent] of ["56%", "33%", "11%"].entries()) {
          await card.locator(".slice-key button").nth(i).click();
          assert.equal(await card.locator(".disc span").textContent(), percent);
        }
      }
      if (id === "demand") {
        assert.match(await card.locator(".closing-quote").textContent(), /4%/);
        await inspect(page, 2);
        const distance = await card.locator(".trading-range").evaluate(chart => {
          const box = chart.querySelector("svg").getBoundingClientRect();
          const marker = chart.querySelector(".market-point").getBoundingClientRect();
          return Math.hypot(marker.x - box.right, marker.y - (box.top + box.height * .96));
        });
        assert.ok(distance < 4, "Final demand point drifted " + distance + "px");
      }
      if (motion) await share(page, id, score, name, id === "score");
      if (motion && id === "score") {
        await page.mouse.move(300, 160);
        await page.mouse.down();
        await page.waitForTimeout(380);
        assert.equal(await player(page).getAttribute("data-paused"), "true");
        await page.mouse.up();
        await active(page, "score", true);
        await swipeLeft(page);
      } else await page.keyboard.press("ArrowRight");
    }
    assert.equal(await card.locator("img").count(), 0);
    assert.equal(await card.locator("dd").count(), 6);
    if (motion || width === 768) await share(page, "summary", score, name, true);
    await button(page, "Previous").click();
    await active(page, sequence.at(-2), true);
    await page.keyboard.press("ArrowRight");
    await active(page, "summary", true);
    await page.keyboard.press("ArrowRight");
    await page.locator(".endscreen").waitFor();
    assert.deepEqual(await page.locator("[data-result]").evaluateAll(rows => rows.map(row => row.dataset.result)), sequence.slice(0, -1));
    assert.equal(await page.locator(".endscreen img").count(), 0);
    await button(page, "Replay").click();
    await active(page, "score", false);
    await page.keyboard.press("Escape");
    await button(page, "View Wrapped").waitFor();
    await button(page, "View Wrapped").click();
    await active(page, "score", false);
    if (width === 768) {
      await page.keyboard.press("ArrowRight");
      await active(page, "score", true);
      assert.equal(await card.locator(".number").textContent(), score + "/100");
      await button(page, "Close Wrapped").click();
      await button(page, "View Wrapped").waitFor();
      assert.ok(await button(page, "View Wrapped").evaluate(el => el === document.activeElement));
      // Restoring the old age after a saved edit must not revive a retired story.
      for (const age of ["28", "27"]) {
        await button(page, /^Age/).click();
        await page.locator("#age").fill(age);
        await button(page, "Save").click();
        await button(page, "Update Wrapped").click();
        await permission(page).waitFor();
        assert.equal(await permission(page).isChecked(), false);
        await button(page, "Back").click();
      }
    }
    assert.equal(submissions.length, 3);
    assert.deepEqual(errors, []);
    console.log("Passed", label, relationship, motion ? "animated" : "reduced");
  } catch (error) {
    console.error("Failed", label, errors, (await page.locator("body").innerText().catch(() => "")).slice(0, 1100));
    await screenshot(page, label + "-failure").catch(console.error);
    throw error;
  } finally {
    await page.close();
  }
}

async function benchmark(browser) {
  const { audit } = await import("./wrapped.performance.mjs");
  const files = await Promise.all([1, 2, 3, 4, 5].map(async i => {
    const image = await groupSample(i);
    return { ...sample("sample-" + i), buffer: await sharp(image.buffer).resize(2000, 2000).png().toBuffer() };
  }));
  const page = await browser.newPage({ reducedMotion: "reduce" });
  await submit(page, { score: 83, files, transform: reply => {
    reply.report.scoreLine.photos = [1, 2];
    reply.report.type.line.photos = [3, 4];
    return reply;
  } });
  await audit(page, high);
  await page.close();
}

const performance = process.argv.includes("--performance");
if (!performance && !process.argv.includes("--player")) await import("./onboarding.browser.mjs");
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || "chrome" });
try {
  if (performance) await benchmark(browser);
  else {
    const cases = [
      [[390, 844], 49, "Self", 1, true],
      [[390, 844], 50, "Partner", 0, true],
      [[320, 568], 100, "Ex", 0, false],
      [[320, 568], 0, "A friend", 0, false],
      [[768, 1024], 100, "Undisclosed", 0, false],
      [[844, 390], 49, "Spouse", 10, false],
      [[844, 390], 50, "Talking Stage/Situationship", 0, false],
      // 1440 × 900 desktop at 200% zoom, modeled in CSS pixels and device scale.
      [[720, 450], 49, "Partner", 1, false],
      [[1024, 768], 49, "Ex", 1, false],
      [[1440, 900], 100, "A friend", 0, false],
      [[1920, 1080], 0, "Undisclosed", 10, false],
    ];
    for (const args of cases) {
      if (process.env.VIEWPORT && process.env.VIEWPORT !== args[0].join("x")) continue;
      if (process.env.MOTION && args[4] !== (process.env.MOTION === "no-preference")) continue;
      await run(browser, ...args);
    }
  }
} finally {
  await browser.close();
}
