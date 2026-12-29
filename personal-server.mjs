import { lunaFetch } from "./lib/photo/luna-http.ts";
import { createReadStream, readdirSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join } from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { pathToFileURL } from "node:url";
import { personalService, personalState, projectKey } from "./lib/photo/personal.ts";
import { personalServerMs } from "./lib/photo/edition.ts";
import { uploadLimit } from "./lib/photo/batch.ts";

const address = "127.0.0.1";
const types = new Map(Object.entries({
  ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".svg": "image/svg+xml",
  ".png": "image/png", ".woff": "font/woff", ".woff2": "font/woff2", ".task": "application/octet-stream",
  ".tflite": "application/octet-stream", ".txt": "text/plain; charset=utf-8",
  ".wasm": "application/wasm",
}));

// Serve exactly the built page and its browser assets. No runtime Next server,
// directory listing, arbitrary file paths, forwarded hosts or server actions.
function assets() {
  const files = new Map();
  function add(dir, path) {
    for (const item of readdirSync(dir, { withFileTypes: true })) {
      const url = path + "/" + item.name;
      const file = join(dir, item.name);
      if (item.isDirectory()) add(file, url);
      if (item.isFile() && types.has(extname(file)) &&
        (extname(file) !== ".txt" || url === "/models/efficientdet_lite0.txt")) files.set(url, file);
    }
  }
  add(".next/static", "/_next/static");
  for (const dir of ["assets", "wasm", "models"]) add(join("public", dir), "/" + dir);
  if (!statSync(".next/server/app/index.html").isFile()) throw Error("Build required");
  files.set("/", ".next/server/app/index.html");
  files.set("/icon.svg", "app/icon.svg");
  return files;
}

export function privateServer(port, options) {
  if (!Number.isInteger(port) || port < 1024 || port > 65535) throw Error("Invalid port");
  const host = address + ":" + port;
  const origin = "http://" + host;
  const service = personalService({ ...options, origin });
  const files = assets();
  async function handle(req, res) {
    const { headers, method, url } = req;
    res.setHeader("Cache-Control", "private, no-store");
    res.setHeader("Referrer-Policy", "no-referrer");
    res.setHeader("Cross-Origin-Resource-Policy", "same-origin");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Content-Security-Policy", "default-src 'self'; connect-src 'self'; img-src 'self' blob: data:; font-src 'self' data:; worker-src 'self' blob:; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval' blob:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'; object-src 'none'");
    const deny = status => res.writeHead(status, { Connection: "close" }).end();
    if (req.socket.remoteAddress !== address || headers.host !== host
      || (headers.origin !== undefined && headers.origin !== origin)
      || Object.keys(headers).some(name => /^(?:forwarded$|x-forwarded-|x-real-ip$)/i.test(name))
      || headers["transfer-encoding"] || headers["content-encoding"]) return deny(403);
    if (url === "/api/photo") {
      const post = method === "POST";
      if (!post && method !== "GET") return deny(405);
      if (post && (headers.origin !== origin || headers["sec-fetch-site"] !== "same-origin"
        || !/^[1-9]\d*$/.test(headers["content-length"] ?? "")
        || Number(headers["content-length"]) > uploadLimit)) return deny(403);
      const stop = new AbortController();
      const cancel = () => stop.abort();
      res.once("close", cancel);
      const signal = AbortSignal.any([stop.signal, AbortSignal.timeout(headers["x-photo-request"] === "wrapped" ? personalServerMs : 45_000)]);
      const request = new Request(origin + url, {
        method, headers, signal, ...(post ? { body: Readable.toWeb(req), duplex: "half" } : {}),
      });
      const response = await service[method](request);
      const data = Buffer.from(await response.arrayBuffer());
      if (signal.aborted) return res.destroy();
      res.writeHead(response.status, Object.fromEntries(response.headers));
      res.end(data);
      return;
    }
    if (method !== "GET" && method !== "HEAD") return deny(405);
    const path = url.split("?", 1)[0];
    const file = files.get(path);
    if (!file) return deny(404);
    res.setHeader("Content-Type", types.get(extname(file)));
    if (method === "HEAD") return res.end();
    await pipeline(createReadStream(file), res);
  }
  const server = createServer({ requestTimeout: 15_000, headersTimeout: 10_000 }, (req, res) => {
    handle(req, res).catch(() => {
      if (!res.headersSent && !res.destroyed) res.writeHead(503, { Connection: "close" }).end();
      else res.destroy();
    });
  });
  server.on("checkContinue", (_req, res) => res.writeHead(417).end());
  return {
    start: () => new Promise((resolve, reject) => {
      server.once("error", reject);
      server.listen(port, address, () => resolve(origin));
    }),
    stop() {
      service.stop();
      server.close();
      server.closeAllConnections();
    },
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const server = privateServer(Number(process.env.PERSONAL_PORT ?? 4173), {
      state: personalState(process.platform === "win32" ? "C:\\RedFlagReviews" : process.env.PERSONAL_STATE_PARENT),
      key: () => projectKey(".env.local", process.env.OPENAI_API_KEY ?? process.env.openai_api_key),
      send: lunaFetch,
    });
    const url = await server.start();
    process.once("SIGINT", server.stop);
    process.once("SIGTERM", server.stop);
    console.log("Personal review available at " + url);
  } catch {
    console.error("Personal review unavailable. Check the build, private folder and port.");
    process.exitCode = 1;
  }
}
