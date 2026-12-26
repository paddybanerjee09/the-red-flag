import assert from "node:assert/strict";
import { mkdir, mkdtemp, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { capture } from "./luna-counts.ts";
import { outsideGit } from "./luna-output.ts";
import { cases } from "./luna-rehearsal.ts";

// Export only the exact screened synthetic images and model inputs. The writers
// see no expected observations, scores, examples, watch position or answer key.
globalThis.fetch = async () => { throw new Error("Network disabled during preparation"); };
if (process.argv.length !== 3) throw new Error("Supply a private output directory outside Git");
const root = await outsideGit(process.argv[2]);
const fresh = await mkdtemp(join(root, "luna-writing-"));
assert.equal(await outsideGit(fresh), fresh);
for (const [i, plan] of cases.entries()) {
  const { count, photos } = await capture(plan);
  const dir = join(fresh, String(i + 1));
  await mkdir(dir, { mode: 0o700 });
  const save = (name: string, data: string | Buffer) =>
    writeFile(join(dir, name), data, { flag: "wx", mode: 0o600 });
  const context = [];
  let index = 0;
  for (const entry of count.input[0].content) {
    if (entry.type === "input_text") {
      context.push(JSON.parse(entry.text));
    } else {
      assert.equal(entry.type, "input_image");
      assert.ok(entry.image_url.startsWith("data:image/png;base64,"));
      const photoFile = "frame-" + (++index) + ".png";
      await save(photoFile, Buffer.from(entry.image_url.split(",")[1], "base64"));
      context.push({ photoFile, detail: entry.detail });
    }
  }
  assert.equal(index, photos);
  await save("instructions.txt", count.instructions);
  await save("schema.json", JSON.stringify(count.text.format.schema));
  await save("context.json", JSON.stringify(context));
}
console.log(fresh);
