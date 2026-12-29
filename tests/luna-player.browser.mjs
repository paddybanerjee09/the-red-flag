import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { isAbsolute, basename } from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "playwright";

const file = process.argv[2];
assert.ok(file && isAbsolute(file) && basename(file) === "review.html");
const url = pathToFileURL(file);
assert.equal(url.host, "");
// Exercise either the synthetic collection or a single private, reviewed
// story. Keep the profile, pictures and story text out of assertion output.
function expectations(html) {
  const payload = html.split('id="plays">')[1].split("</script>")[0];
  const { profile, examples } = JSON.parse(payload);
  const question = profile.relationship === "Self" ? "How likely are you to cheat?" :
    "How likely is " + profile.name + " to cheat?";
  return { question, branches: examples.map(({story}) => story.branch) };
}
const { question, branches } = expectations(await readFile(file, "utf8"));
const browser = await chromium.launch({ channel: "chrome", args: ["--disable-background-networking", "--host-resolver-rules=MAP * ~NOTFOUND"] });
try {
  for (const [width, height] of [[390, 844], [844, 390], [1440, 960]]) {
    const page = await browser.newPage({ viewport: { width, height }, offline: true, serviceWorkers: "block", reducedMotion: "reduce" });
    const errors = [];
    page.setDefaultTimeout(15000);
    page.on("pageerror", error => errors.push(error.message));
    page.on("console", message => { if (message.type() === "error") errors.push(message.text().slice(0, 200)); });
    page.on("request", request => {
      if (request.url() !== url.href && !/^(blob|data):/.test(request.url())) errors.push("Unexpected request");
    });
    await page.goto(url.href);
    await page.locator(".collection").waitFor();
    await page.evaluate(() => document.fonts.ready);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    const entries = page.locator(".collection button");
    const count = await entries.count();
    assert.ok(count > 0 && count <= 4);
    assert.equal(count, branches.length);
    for (let i = 0; i < count; i++) {
      await entries.nth(i).click();
      const slide = page.locator("main.wrapped");
      const step = async () => { await page.keyboard.press("ArrowRight"); };
      let cited = false;
      assert.ok(["high","low"].includes(branches[i]));
      const slides = branches[i] === "low" ? ["score", "comparison", "invitations", "archetype", "breakdown", "demand"] :
        ["score", "excuse", "caught", "credibility", "type", "partner"];
      for (const card of [...slides, "summary"]) {
        await page.locator('[data-slide="' + card + '"]').waitFor();
        if (card === "score") assert.ok((await slide.textContent()).includes(question));
        if (card === "partner") await step();
        if (await slide.getAttribute("data-shown") === "false") await step();
        await page.locator('[data-slide="' + card + '"][data-shown="true"]').waitFor();
        if (!cited && await page.locator(".evidence-photo").count()) {
          await page.locator(".evidence-photo").first().click();
          await page.locator("dialog.photo-viewer[open]").waitFor();
          assert.equal(await slide.getAttribute("data-paused"), "true");
          await page.keyboard.press("Escape");
          await page.locator("dialog.photo-viewer").waitFor({ state: "detached" });
          cited = true;
        }
        await step();
      }
      assert.ok(cited);
      await page.locator(".endscreen").waitFor();
      assert.equal(await page.getByRole("button", { name: "Copy link" }).count(), 0);
      if (i === 0 && width === 390) {
        await page.getByRole("button", {name:"Share summary"}).click();
        for (const [key, size] of [["story",1920], ["portrait",1350], ["square",1080]]) {
          await page.locator('input[value="' + key + '"]').check();
          const preview = page.locator(".preview img");
          await preview.waitFor();
          const bytes = await preview.evaluate(async el => {
            await el.decode();
            const reader = new FileReader();
            const data = await (await fetch(el.src)).blob();
            return new Promise(ok => {
              reader.onload = () => ok(reader.result.split(",")[1]);
              reader.readAsDataURL(data);
            });
          });
          const buffer = Buffer.from(bytes, "base64");
          assert.deepEqual([buffer.readUInt32BE(16), buffer.readUInt32BE(20)], [1080,size]);
          const downloaded = page.waitForEvent("download");
          await page.getByRole("button", { name: "Save image" }).click();
          const saved = await downloaded;
          assert.ok(buffer.equals(await readFile(await saved.path())));
          await saved.delete();
        }
        await page.keyboard.press("Escape");
      }
      await page.getByRole("button", { name: "Replay" }).click();
      await page.locator('[data-slide="score"]').waitFor();
      await page.keyboard.press("Escape");
      await entries.nth(i).waitFor();
      assert.equal(await entries.nth(i).evaluate(el => el === document.activeElement), true);
    }
    assert.deepEqual(errors, []);
    console.log("Passed standalone Wrapped", width, height, count, "reports");
    await page.close();
  }
} finally {
  await browser.close();
}
