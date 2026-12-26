import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";
import { createTurnstileChallenge } from "../app/turnstile.ts";
import { createTurnstileVerifier } from "../lib/photo/turnstile.ts";
import { batch, preflight, setup, verified } from "./mock-photo.ts";

const settings = { secret: randomUUID(), hostname: "example.test", allowedHostnames: ["example.test"] };
const answer = () => ({ ...verified(), "error-codes": [] });
const freshSignal = () => new AbortController().signal;
const container = () => ({ isConnected: true }) as HTMLElement;
const sitekey = randomUUID();

test("Siteverify uses the fixed POST destination, no visitor metadata, one preflight and no replay", async () => {
  const requests: Request[] = [];
  const verify = createTurnstileVerifier(settings, async request => {
    requests.push(request);
    return Response.json({ ...answer(), metadata: { ephemeral_id: "omit" } });
  });
  const a = setup({ verify });
  const body = await batch();
  const input = await preflight(body);
  const approval = await a.approve();
  const result = await a.post(JSON.stringify(input), approval);
  assert.equal(result.status, 200);
  assert.deepEqual(Object.keys(await result.json()), ["grant"]);
  assert.notEqual((await a.post(JSON.stringify(input), approval)).status, 200);
  assert.notEqual((await a.post(JSON.stringify({ ...input, runId: randomUUID() }), await a.approve())).status, 200);
  assert.equal(requests.length, 1);
  const [request] = requests;
  assert.equal(request.url, "https://challenges.cloudflare.com/turnstile/v0/siteverify");
  assert.equal(request.method, "POST");
  assert.equal(request.redirect, "error");
  assert.equal(request.credentials, "omit");
  assert.equal(request.cache, "no-store");
  assert.deepEqual([...request.headers], [["content-type", "application/json"]]);
  assert.deepEqual(await request.json(), { secret: settings.secret, response: input.token });
  assert.equal(a.sent.length, 0);
  assert.deepEqual(a.checks, []);
});

test("reject missing, test and ambiguous configuration and unusable tokens before any transport", async () => {
  let calls = 0;
  const send = async () => { calls++; return Response.json(answer()); };
  for (const entry of [
    { secret: "" }, { secret: "1x" + "0".repeat(31) + "AA" }, { allowedHostnames: [] },
    { allowedHostnames: ["other.test"] }, { allowedHostnames: ["*.test"] },
    { allowedHostnames: ["example.test", "https://example.test"] }, { hostname: "localhost" },
  ]) assert.throws(() => createTurnstileVerifier({ ...settings, ...entry }, send));
  assert.throws(() => createTurnstileChallenge("1x" + "0".repeat(20) + "AA", container()));
  const verify = createTurnstileVerifier(settings, send);
  for (const token of ["", " ", "a b", "a\nb", "x".repeat(2049), "XXXX.DUMMY.TOKEN.XXXX"]) {
    assert.deepEqual(await verify(token, freshSignal()), { success: false });
  }
  assert.equal(await verify(randomUUID(), AbortSignal.abort()), undefined);
  assert.equal(calls, 0);
});

test("accept only a recent success on the selected host and action, strip extra identifiers", async t => {
  const now = Date.UTC(2026, 2, 3, 6);
  t.mock.timers.enable({ apis: ["Date"], now });
  const good = answer();
  const bad = [
    { success: 1 }, { success: false }, { action: "wrapped_Generate" },
    { hostname: "sub.example.test" }, { hostname: "other.test" }, { hostname: "example.test." },
    { challenge_ts: "2026-02-31T06:00:00Z" }, { challenge_ts: "2026-03-03 06:00:00" },
    { challenge_ts: new Date(now + 1).toISOString() }, { challenge_ts: new Date(now - 300_000).toISOString() },
    { "error-codes": ["timeout-or-duplicate"] }, { "error-codes": undefined },
  ];
  for (const overrides of bad) {
    const verify = createTurnstileVerifier({ ...settings, allowedHostnames: ["example.test", "other.test"] },
      async () => Response.json({ ...good, ...overrides }));
    assert.deepEqual(await verify(randomUUID(), freshSignal()), { success: false });
  }
  const verify = createTurnstileVerifier(settings,
    async () => Response.json({ ...good, cdata: "private", metadata: { ephemeral_id: "omit" } }));
  assert.deepEqual(await verify("x".repeat(2048), freshSignal()), verified());
});

test("Siteverify denies errors, bad JSON, oversized or partial bytes and network failures without retries", async () => {
  for (const reply of [
    () => Response.json(answer(), { status: 503 }),
    () => new Response(JSON.stringify(answer())),
    () => new Response("{", { headers: { "Content-Type": "application/json" } }),
    () => Response.json(answer(), { headers: { "Content-Length": "48" } }),
    () => Response.json(answer(), { headers: { "Content-Length": "8193" } }),
    () => Response.json({ ...answer(), padding: "0".repeat(8192) }),
    () => { throw new Error("private network details"); },
  ]) {
    let count = 0;
    const verify = createTurnstileVerifier(settings, async () => { count++; return reply(); });
    assert.equal(await verify(randomUUID(), freshSignal()), undefined);
    assert.equal(count, 1);
  }
});

test("five-second verifier deadline and parent cancellation stop even an unresponsive transport", async t => {
  const deadline = new AbortController();
  t.mock.method(AbortSignal, "timeout", (ms: number) => {
    assert.equal(ms, 5_000);
    return deadline.signal;
  });
  for (const stalled of [false, true]) {
    const parent = new AbortController();
    const response = Promise.withResolvers<Response>();
    let outgoing: Request | undefined;
    const verify = createTurnstileVerifier(settings, request => {
      outgoing = request;
      return response.promise;
    });
    const result = verify(randomUUID(), parent.signal);
    const reason = stalled ? deadline : parent;
    reason.abort();
    assert.equal(await result, undefined);
    assert.ok(outgoing?.signal.aborted);
    response.resolve(Response.json(answer()));
  }
});

type Widget = Awaited<ReturnType<NonNullable<Parameters<typeof createTurnstileChallenge>[2]>>>;
type Options = Parameters<Widget["render"]>[1];

test("a fresh explicit widget runs for each submission and is removed after success or failure", async () => {
  const host = container();
  const removed: string[] = [];
  const configurations: Options[] = [];
  const next = () => createTurnstileChallenge(sitekey, host, async () => ({
    render(mount, config) {
      assert.equal(mount, host);
      configurations.push(config);
      return String(configurations.length);
    },
    remove(id) { removed.push(id); },
  }));
  const run = next();
  assert.equal(configurations.length, 0);
  for (const token of ["first", "second"]) {
    const result = run(freshSignal());
    await assert.rejects(next()(freshSignal()), /Verification unavailable/);
    const config = configurations.at(-1)!;
    assert.equal(config.action, "wrapped_generate");
    assert.equal(config.retry, "never");
    assert.equal(config["response-field"], false);
    assert.equal(config["refresh-expired"], "never");
    assert.equal(config["refresh-timeout"], "never");
    config.callback(token);
    assert.equal(await result, token);
  }
  assert.deepEqual(removed, ["1", "2"]);
  for (const event of ["error-callback", "expired-callback", "timeout-callback", "unsupported-callback"] as const) {
    const result = run(freshSignal());
    await Promise.resolve();
    const config = configurations.at(-1)!;
    config[event]();
    config.callback("late-success");
    await assert.rejects(result, /Verification unavailable/);
  }
  assert.equal(removed.length, 6);
  assert.equal(configurations.length, 6);
});

test("widget cancellation suppresses late loaders, stale callbacks and invalid responses", async () => {
  const host = container();
  const later = Promise.withResolvers<Widget>();
  const init = new AbortController();
  const first = createTurnstileChallenge(sitekey, host, () => later.promise)(init.signal);
  init.abort();
  await assert.rejects(first);
  let renders = 0;
  let removed = 0;
  let last: Options | undefined;
  const widget: Widget = {
    render(_host, config) { renders++; last = config; return randomUUID(); },
    remove() { removed++; },
  };
  later.resolve(widget);
  await Promise.resolve();
  assert.equal(renders, 0);
  const run = createTurnstileChallenge(sitekey, host, async () => widget);
  const controller = new AbortController();
  const waiting = run(controller.signal);
  await Promise.resolve();
  controller.abort();
  await assert.rejects(waiting);
  last!.callback("ignored");
  for (const token of ["", "x".repeat(2049), "XXXX.DUMMY.TOKEN.XXXX"]) {
    const next = run(freshSignal());
    await Promise.resolve();
    last!.callback(token);
    await assert.rejects(next);
  }
  assert.equal(removed, 4);
  assert.equal(renders, 4);
  await assert.rejects(createTurnstileChallenge(sitekey, host, async () => {
    throw new Error("private reasons");
  })(freshSignal()), /Verification unavailable/);
});
