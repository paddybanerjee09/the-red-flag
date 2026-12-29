import { createRequire } from "node:module";
import { resolve } from "node:path";
import { readFile } from "node:fs/promises";
import { chromium } from "playwright";

// Build the actual picker, worker and selection code in memory. Playwright
// fulfils only these local assets. There is no listener or provider route.
async function compile() {
  const { webpack } = createRequire(import.meta.url)("next/dist/compiled/webpack/webpack");
  const compiler = webpack({
    mode: "production", target: "web", cache: false, devtool: false,
    entry: resolve("evaluation/check.ts"), output: { filename: "check.js", publicPath: "/" },
    resolve: { extensions: [".ts", ".tsx", ".js", ".mjs", ".json"] },
    module: { rules: [
      { test: /\.tsx?$/, use: resolve("tests/luna-player-loader.mjs") },
      { test: /\.module\.css$/, type: "asset/source", sideEffects: false },
    ] }, optimization: { minimize: false, splitChunks: false }, performance: false,
  });
  compiler.hooks.shouldEmit.tap("private-evaluation", () => false);
  return new Promise((ok, fail) => compiler.run((err, stats) => {
    if (err || stats.hasErrors()) return compiler.close(() => fail(err ?? Error(stats.toString({ all: false, errors: true }))));
    const scripts = new Map(stats.compilation.getAssets().map(a => ["/" + a.name, a.source.source()]));
    compiler.close(error => error ? fail(error) : ok(scripts));
  }));
}

export async function localReview() {
  const scripts = await compile();
  const origin = "http://127.0.0.1";
  const assets = new Set(["/models/face_landmarker.task", "/models/efficientdet_lite0.tflite",
    "/wasm/vision_wasm_internal.js", "/wasm/vision_wasm_internal.wasm"]);
  const loaded = new Set();
  const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || "chrome",
    args: ["--host-resolver-rules=MAP * ~NOTFOUND"] });
  try {
    const page = await browser.newPage({ serviceWorkers: "block" });
    await page.context().route("**/*", async route => {
      const request = route.request();
      const { origin: host, pathname } = new URL(request.url());
      if (host !== origin || request.method() !== "GET") return route.abort();
      if (pathname === "/") return route.fulfill({ contentType: "text/html", body: '<script src="/check.js"></script>' });
      if (scripts.has(pathname)) return route.fulfill({ contentType: "application/javascript", body: scripts.get(pathname) });
      if (!assets.has(pathname)) return route.abort();
      loaded.add(pathname);
      const contentType = pathname.endsWith(".js") ? "application/javascript" :
        pathname.endsWith(".wasm") ? "application/wasm" : "application/octet-stream";
      await route.fulfill({ contentType, body: await readFile("public" + pathname) });
    });
    await page.goto(origin);
    return {
      check: async (bytes, ext, point) => {
        let timer;
        const result = await Promise.race([
          page.evaluate(input => window.inspect(input), { data: bytes.toString("base64"), ext, point }),
          new Promise((_, reject) => { timer = setTimeout(() => reject(Error("Local decoding timeout")), 60_000); }),
        ]).finally(() => clearTimeout(timer));
        if (result.error) return result;
        if (loaded.size !== assets.size) throw Error("Model loading failed");
        return { file: new File([Buffer.from(result.encoded, "base64")], "photo", { type: result.mime }),
          selection: result.selection };
      },
      close: () => browser.close(),
    };
  } catch (e) {
    await browser.close();
    throw e;
  }
}
