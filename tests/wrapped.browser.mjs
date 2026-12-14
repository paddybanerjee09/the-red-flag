// Run against npm start. Only the frame worker, photo API and device share targets
// are simulated. The client validates a report and draws and downloads real PNGs.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { chromium } from "playwright";
import sharp from "sharp";

const origin = new URL(process.env.BASE_URL || "http://localhost:3000").origin;
const viewports = [[390, 844], [844, 390], [768, 1024], [1024, 768], [900, 1440], [1440, 900]];
const slides = ["intro", "score", "excuse", "caught", "lavender", "type", "spot", "partner", "premium", "summary"];
const picks = { score: 73, caught: 82, lavender: 46, type: 1, spot: "library", excuse: 0, partner: 0 };
const answers = ["73", "He’s just a friend.", "82%", "46%", "The Player", "In the library", "The Tech Bro"];
const button = (page, name) => page.getByRole("button", { name, exact: typeof name === "string" });
const photos = await Promise.all(["#ff479e", "#56f5b2"].map(async (background, i) => ({
  name: `frame-${i}.png`, mimeType: "image/png",
  buffer: await sharp({ create: { width: 64, height: 64, channels: 3, background } }).png().toBuffer(),
})));

async function fixtures(page) {
  const submissions = [];
  await page.route("**/api/photo", route => {
    const request = route.request();
    if (request.method() === "GET") return route.fulfill({ json: { vision: true } });
    submissions.push(request);
    if (request.headers()["x-photo-request"] === "wrapped") return route.fulfill({ json: { picks } });
    const edition = { source: "vision", observations: ["Solid colour"], cards: [{ title: "Colour", detail: "Solid" }] };
    const events = [{ state: "analyzing" }, { state: "complete", edition, proof: "browser-test" }];
    return route.fulfill({ body: events.map(event => JSON.stringify(event) + "\n").join("") });
  });
  await page.addInitScript(() => {
    window.Worker = class {
      postMessage(files) {
        const data = files.map(() => ({ faces: 0, poses: 0, framing: "square", brightness: "medium" }));
        queueMicrotask(() => this.onmessage({ data }));
      }
      terminate() {}
    };
    Object.defineProperty(navigator, "clipboard", { value: { writeText(text) { window.copied = text; } } });
    navigator.canShare = ({ files }) => files?.[0]?.type === "image/png";
    navigator.share = data => { window.shared = data; };
    window.digest = async blob => Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", await blob.arrayBuffer())));
  });
  return submissions;
}

async function questionnaire(page, submissions, name, self) {
  await page.goto(origin, { timeout: 90000 });
  await page.locator("#person").fill(name);
  await button(page, "Start questionnaire").click();
  const next = () => button(page, "Continue").click();
  await page.locator("#age").fill("0");
  await next();
  assert.equal(await page.locator("#age").evaluate(el => el.validity.valid), false);
  await page.locator("#age").fill("27");
  await next();
  await page.getByRole("combobox", { name: "Month" }).selectOption("2");
  await page.getByRole("combobox", { name: "Day" }).selectOption("29");
  await next();
  await page.getByRole("heading", { name: "Pisces" }).waitFor();
  await button(page, "Next").click();
  for (const value of ["Other", "Both", self ? "I am " + name : "Partner"]) {
    if (value === "Both") await page.getByRole("heading", { name: `Who is ${name} into?` }).waitFor();
    await page.locator(".options").getByText(value, { exact: true }).click();
    await next();
  }
  await button(page, "Next").click();
  const picker = page.locator('input[type=file][aria-label="Choose photos"]');
  const consent = page.getByRole("checkbox", { name: /permission/ });
  await picker.setInputFiles(photos[0]);
  await consent.check();
  await picker.setInputFiles(photos[1]);
  await page.locator(".photo-frame").nth(1).waitFor();
  assert.equal(await consent.isChecked(), false);
  assert.ok(await button(page, "Analyze photos").isDisabled());
  assert.equal(submissions.length, 0);
  await consent.check();
  await button(page, "Analyze photos").click();
  await page.locator('.wrapped[data-slide="intro"]').waitFor();
  assert.deepEqual(submissions.map(req => req.headers()["x-photo-consent"]),
    ["permission,gemini", "permission,gemini", "permission,gemini,quiz"]);
  assert.deepEqual(submissions[2].postDataJSON().quiz, {
    ageGroup: "25-34", sign: "Pisces", gender: "Other", attraction: "Both", relationship: self ? "Self" : "Partner",
  });
}

async function checkPremium(page) {
  const list = page.locator(".locked li, .end-locked li");
  assert.equal(await list.count(), 3);
  for (const label of ["Physiological tests", "Couple prediction", "Hinge extension"]) {
    assert.equal(await list.filter({ hasText: label }).count(), 1);
  }
  await button(page, /Unlock/).click();
  await page.getByText("Premium is coming soon.", { exact: true }).waitFor();
}

async function puzzle(page, touch) {
  const piece = page.locator(".puzzle-piece");
  const slot = page.locator(".puzzle-slot");
  await page.waitForFunction(() => !document.documentElement.dataset.flow); // Measure after the card settles.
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
    const prompt = player.querySelector(".prompt").getBoundingClientRect();
    const hero = player.querySelector(".card-hero");
    return {
      full: stage.clientWidth === innerWidth && stage.clientHeight === innerHeight,
      overflow: document.documentElement.scrollWidth > innerWidth,
      arranged: innerWidth > innerHeight
        ? prompt.left < hero.getBoundingClientRect().left : prompt.top < hero.getBoundingClientRect().top,
      moving: player.getAnimations({ subtree: true }).some(a => a.playState === "running"),
    };
  });
  assert.ok(layout.full && !layout.overflow, `Viewport overflow or stage sizing on ${id}`);
  if (answers[slides.indexOf(id) - 1]) assert.ok(layout.arranged, `Question and answer layout on ${id}`);
  if (reduced) assert.equal(layout.moving, false, `Motion on ${id}`);
}

async function playback(page, reduced, screenshot) {
  const next = page.locator(".story-next");
  const forward = () => page.keyboard.press("ArrowRight");
  const slide = (id, shown = true) => page.locator(`.wrapped[data-slide="${id}"][data-shown="${shown}"] .stage > .card`); // the live card, not the copy leaving
  const { width, height } = page.viewportSize();
  for (const [index, id] of slides.entries()) {
    const answer = answers[index - 1];
    const start = slide(id, !answer);
    await start.waitFor();
    await checkLayout(page, id, reduced);
    assert.equal(await page.getByRole("progressbar").getAttribute("aria-valuenow"), String(index + 1));
    assert.ok(await page.locator(".story-share").isVisible());
    await screenshot(id);
    if (id === "intro" || id === "summary") {
      assert.ok(await start.locator("img").count() >= photos.length, "Both local portraits present");
    }
    if (answer) {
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
        case "lavender": {
          const flowers = page.locator(".flower-tile");
          assert.equal(await flowers.count(), 6);
          for (let n = 5; n >= 0; n--) {
            const tile = flowers.nth(n);
            if (n === 3) await tile.press("Space");
            else await tile.tap();
            assert.ok(await tile.isDisabled());
            if (n) assert.ok(await start.isVisible(), "Field completed too early");
          }
          break;
        }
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
      await page.waitForFunction(value => document.querySelector(".wrapped")?.textContent.includes(value), answer);
      await screenshot(id + "-answer");
      if (id === "score") {
        if (!reduced) await page.getByText(/Outside range/).waitFor();
        await page.locator(".story-share").click();
        const card = page.locator("dialog .preview img");
        assert.ok((await card.getAttribute("alt")).includes("73/100"));
        await page.keyboard.press("Escape");
        await page.getByRole("dialog").waitFor({ state: "hidden" });
        assert.ok(await slide("score").isVisible());
        assert.ok(await page.locator(".story-share").evaluate(el => el === document.activeElement));
      }
      if (id === "excuse" || id === "partner" || id === "type") {
        if (id === "excuse") await page.mouse.click(4, Math.round(height / 2));
        else if (id === "partner") await button(page, "Previous").click();
        else await page.keyboard.press("ArrowLeft");
        await slide(slides[index - 1]).waitFor();
        await forward();
        await slide(id).waitFor();
      }
    } else if (id === "premium") await checkPremium(page);
    await next.click();
  }
  await page.locator(".endscreen").waitFor();
  await screenshot("conclusion");
}

async function conclusion(page, name) {
  assert.match(await page.locator(".end-profile").textContent(), /February 29 · Pisces/);
  const rows = await page.locator(".tracklist li").allTextContents();
  assert.equal(rows.length, answers.length);
  answers.forEach((answer, i) => assert.ok(rows[i].includes(answer), `Missing ${answer} in row ${i + 1}`));
  assert.equal(await page.locator(".end-profile img").count(), photos.length);
  assert.equal(await page.locator(".end-photos img").count(), photos.length);
  assert.ok((await page.locator(".end-profile").textContent()).includes(name));
  await checkPremium(page);

  const image = page.locator(".preview img");
  const showName = page.getByRole("checkbox", { name: "Show name" });
  const showPhoto = page.getByRole("checkbox", { name: "Show photo" });
  assert.equal(await showName.isChecked(), true);
  assert.equal(await showPhoto.isChecked(), false);
  assert.ok((await image.getAttribute("alt")).includes(name));
  const digest = () => image.evaluate(async el => window.digest(await (await fetch(el.src)).blob()));
  const share = () => button(page, "Share").click();
  for (const [label, height] of [["Story", 1920], ["Portrait", 1350], ["Square", 1080]]) {
    await page.getByRole("radio", { name: new RegExp("^" + label) }).check();
    const size = await image.evaluate(async el => {
      await el.decode();
      return [el.naturalWidth, el.naturalHeight];
    });
    assert.deepEqual(size, [1080, height]);
    const preview = await digest();
    const saved = page.waitForEvent("download");
    await button(page, "Save image").click();
    const data = await readFile(await (await saved).path());
    assert.deepEqual([...createHash("sha256").update(data).digest()], preview);
    await share();
    assert.deepEqual(await page.evaluate(() => window.digest(window.shared.files[0])), preview);
    assert.equal(await page.evaluate(() => window.shared.url), origin);
    if (label === "Story") {
      await showPhoto.check();
      const withPhoto = await digest();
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

async function keyboardReplay(page) {
  for (const id of slides.slice(2, 8)) {
    await page.keyboard.press("ArrowRight");
    await page.locator(`.wrapped[data-slide="${id}"][data-phase="hidden"]`).waitFor();
    if (id === "lavender") {
      const tiles = page.locator(".flower-tile:enabled");
      assert.equal(await tiles.count(), 6);
      for (let n = 6; n > 0; n--) await tiles.first().press("Space");
    } else if (id === "partner") {
      await page.locator(".puzzle-piece").press("Enter");
      assert.equal(await page.locator(".wrapped").getAttribute("data-phase"), "hidden");
      await page.locator(".puzzle-slot").press("Space");
    } else await page.keyboard.press("ArrowRight");
    await page.locator(`.wrapped[data-slide="${id}"][data-shown="true"]`).waitFor();
  }
}

async function replayAndEdit(page, submissions) {
  if (page.viewportSize().width === 900) {
    await button(page, /Edit profile/i).click();
  } else {
    await button(page, /Replay/).click();
    await page.locator('.wrapped[data-slide="intro"]').waitFor();
    await page.keyboard.press("ArrowRight");
    await page.locator('.wrapped[data-slide="score"][data-shown="false"]').waitFor();
    await page.keyboard.press("ArrowRight");
    await page.locator('.wrapped[data-slide="score"][data-shown="true"]').waitFor();
    await page.waitForFunction(() => document.querySelector(".wrapped").textContent.includes("73"));
    if (page.viewportSize().width === 390) await keyboardReplay(page);
    await page.keyboard.press("Escape");
  }
  const view = button(page, "View Wrapped");
  await view.waitFor();
  assert.ok(await view.evaluate(el => el === document.activeElement));
  await button(page, /^Age/).click();
  await page.locator("#age").fill("28");
  await button(page, "Save").click();
  await view.click();
  await button(page, "Close Wrapped").click();
  await button(page, /^Age/).click();
  await page.locator("#age").fill("38");
  await button(page, "Save").click();
  await button(page, "Update Wrapped").click();
  const consent = page.getByRole("checkbox", { name: /permission/ });
  await consent.waitFor();
  assert.equal(await consent.isChecked(), false);
  await button(page, "Back").click();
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
    const submissions = await fixtures(page);
    const name = width === 768 && reduced ? "W".repeat(60) : "Robin";
    await questionnaire(page, submissions, name, width > height);
    await playback(page, reduced, screenshot);
    await conclusion(page, name);
    if (width !== 1440 || !reduced) await replayAndEdit(page, submissions);
    await button(page, /Start over/i).click();
    assert.equal(await page.locator("#person").inputValue(), "");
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

const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || "chrome" });
try {
  const sizes = process.env.VIEWPORT ? [process.env.VIEWPORT.split("x").map(Number)] : viewports;
  const modes = process.env.MOTION ? [process.env.MOTION] : ["reduce", "no-preference"];
  for (const [w, h] of sizes) {
    await Promise.all(modes.map(mode => run(browser, w, h, mode)));
  }
} finally {
  await browser.close();
}
