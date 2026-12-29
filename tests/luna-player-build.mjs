import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { resolve } from "node:path";

// Reuse the locked Next installation. Compilation stays in memory, with no server,
// runtime module loading, local path in the bundle, or second production route.
function compile() {
  const { webpack } = createRequire(import.meta.url)("next/dist/compiled/webpack/webpack");
  const compiler = webpack({
    mode: "production",
    target: "web",
    cache: false,
    devtool: false,
    entry: resolve("tests/luna-player.tsx"),
    output: { filename: "player.js" },
    resolve: { extensions: [".ts", ".tsx", ".js", ".mjs", ".json"] },
    module: { rules: [
      { test: /\.tsx?$/, use: resolve("tests/luna-player-loader.mjs") },
      // Only Portrait is used. The camera and picker are excluded.
      { test: /\.module\.css$/, type: "asset/source", sideEffects: false },
    ] },
    performance: false,
    optimization: { minimize: false, splitChunks: false },
  });
  compiler.hooks.shouldEmit.tap("local-player", () => false);
  return new Promise((ok, fail) => {
    compiler.run((error, stats) => {
      if (error || stats.hasErrors()) {
        const details = error ?? new Error(stats.toString({ all: false, errors: true }));
        return compiler.close(() => fail(details));
      }
      const assets = stats.compilation.getAssets();
      const bundle = assets.length === 1 && assets[0].name === "player.js"
        ? assets[0].source.source().toString() : null;
      compiler.close(err => err || !bundle ? fail(err ?? new Error("Unexpected player assets")) : ok(bundle));
    });
  });
}

const base64 = async file => (await readFile(file)).toString("base64");
const font = async (family, weight, path) =>
  '@font-face{font-family:"' + family + '";font-style:normal;font-weight:' + weight
  + ';src:url(data:font/woff2;base64,' + await base64("node_modules/" + path) + ') format("woff2")}';

async function styles() {
  const [inter, space, barlow, grain, globals, local] = await Promise.all([
    font("Inter Variable", "100 900", "@fontsource-variable/inter/files/inter-latin-wght-normal.woff2"),
    font("Space Grotesk Variable", "300 700", "@fontsource-variable/space-grotesk/files/space-grotesk-latin-wght-normal.woff2"),
    font("Barlow Condensed", "900", "@fontsource/barlow-condensed/files/barlow-condensed-latin-900-normal.woff2"),
    base64("public/assets/grain.svg"), readFile("app/globals.css", "utf8"), readFile("tests/luna-player.css", "utf8"),
  ]);
  let css = globals.replace("/assets/grain.svg", "data:image/svg+xml;base64," + grain);
  for (const match of globals.matchAll(/@import "\.\/([a-z-]+\.css)";/g)) {
    const text = await readFile("app/" + match[1], "utf8");
    css = css.replace(match[0], () => text);
  }
  return [inter, space, barlow, css, local].join("\n");
}

let assets;
export function preparePlayer() {
  return assets ??= Promise.all([compile(), styles()]);
}

export async function playerPage(data) {
  const [bundle, css] = await preparePlayer();
  const js = bundle.replaceAll("\r\n", "\n");
  if (/<\/script/i.test(js) || /<\/style/i.test(css)) throw new Error("Unsafe inline asset");
  const hash = createHash("sha256").update(js).digest("base64");
  const policy = "default-src 'none'; script-src 'sha256-" + hash + "'; style-src 'unsafe-inline'; "
    + "img-src blob: data:; font-src data:; base-uri 'none'; form-action 'none'; connect-src blob:";
  return '<!doctype html><html lang="en"><head><meta charset="utf-8">'
    + '<meta http-equiv="Content-Security-Policy" content="' + policy + '">'
    + '<meta name="viewport" content="width=device-width,initial-scale=1">'
    + '<title>The Red Flag · Offline Wrapped</title><style>' + css + '</style></head><body>'
    + '<div id="root"></div><script type="application/json" id="plays">'
    + JSON.stringify(data).replaceAll("<", "\\u003c") + '</script><script>' + js + '</script></body></html>';
}
