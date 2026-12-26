import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { mkdir, mkdtemp, readdir, readFile, realpath, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, dirname, join } from "node:path";
import test, { type TestContext } from "node:test";
import { writeReview } from "./luna-output.ts";

async function sandbox(t: TestContext) {
  const root = await realpath(tmpdir());
  const dir = await mkdtemp(join(root, "luna-writer-test-"));
  t.after(async () => {
    assert.equal(await realpath(dir), dir);
    assert.equal(dirname(dir), root);
    await rm(dir, { recursive: true });
  });
  return dir;
}

test("the writer respects the host Git boundary and never overwrites an existing review", async t => {
  const parent = await sandbox(t);
  const existing = join(parent, "review.html");
  await writeFile(existing, "original", { flag: "wx" });
  // Some Windows profiles track their entire home folder, including TEMP.
  // In that environment the correct result is a refusal before directory creation.
  for (let dir = parent; ; dir = dirname(dir)) {
    if (existsSync(join(dir, ".git"))) {
      await assert.rejects(writeReview("blocked", parent), /outside Git/);
      assert.deepEqual(await readdir(parent), ["review.html"]);
      assert.equal(await readFile(existing, "utf8"), "original");
      return;
    }
    if (dir === dirname(dir)) break;
  }
  const first = await writeReview("<p>One</p>", parent);
  const second = await writeReview("<p>Two</p>", parent);
  assert.notEqual(first, second);
  for (const file of [first, second]) {
    assert.equal(dirname(dirname(file)), parent);
    assert.equal(basename(file), "review.html");
    assert.deepEqual(await readdir(dirname(file)), ["review.html"]);
  }
  assert.equal(await readFile(existing, "utf8"), "original");
  assert.equal(await readFile(first, "utf8"), "<p>One</p>");
  assert.equal(await readFile(second, "utf8"), "<p>Two</p>");
});

for (const marker of ["file", "directory"]) {
  test("refuses an ancestor .git " + marker, async t => {
    const root = await sandbox(t);
    const nested = join(root, "repo", "sub");
    await mkdir(nested, { recursive: true });
    const git = join(root, "repo", ".git");
    if (marker === "file") await writeFile(git, "gitdir: elsewhere", { flag: "wx" });
    else await mkdir(git);
    await assert.rejects(writeReview("blocked", nested), /outside Git/);
    await t.test("refuses the same path through a directory link", async linkTest => {
      const alias = join(root, "alias");
      try {
        await symlink(nested, alias, process.platform === "win32" ? "junction" : "dir");
      } catch (error) {
        if (error instanceof Error && "code" in error && error.code === "EPERM") {
          return linkTest.skip("This host prevents creating directory links");
        }
        throw error;
      }
      await assert.rejects(writeReview("blocked", alias), /outside Git/);
    });
    assert.deepEqual(await readdir(nested), []);
  });
}
