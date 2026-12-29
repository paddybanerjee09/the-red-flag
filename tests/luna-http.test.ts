import assert from "node:assert/strict";
import { createServer } from "node:http";
import { once } from "node:events";
import test from "node:test";
import { lunaFetch } from "../lib/photo/luna-http.ts";

test("private fetch preserves cancellation, prevents redirects and never retries a lost request", async t => {
  let calls = 0;
  const controller = new AbortController();
  const server = createServer((req, res) => {
    calls++;
    if (req.url === "/redirect") res.writeHead(307, { location: "/" }).end();
    else if (req.url === "/lost") req.socket.destroy();
    else if (req.url === "/slow") controller.abort();
    else res.end("ok");
  });
  server.listen(0, "127.0.0.1");
  t.after(() => { server.closeAllConnections(); server.close(); });
  await once(server, "listening");
  const addr = server.address();
  assert.ok(addr && typeof addr === "object");
  const base = "http://127.0.0.1:" + addr.port;
  const options: RequestInit = { method: "POST", redirect: "error", body: "test" };
  assert.equal(await (await lunaFetch(base, options)).text(), "ok");
  await assert.rejects(lunaFetch(base + "/redirect", options));
  await assert.rejects(lunaFetch(base + "/lost", options));
  await assert.rejects(lunaFetch(base + "/slow", { ...options, signal: controller.signal }), { name: "AbortError" });
  assert.equal(calls, 4);
});
