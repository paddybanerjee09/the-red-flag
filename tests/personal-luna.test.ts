import assert from "node:assert/strict";
import test from "node:test";
import { toStrictJsonSchema } from "openai/lib/transform";
import { inputLimit, outputForCount, outputLimit } from "../lib/photo/budget.ts";
import { compactSchema } from "../lib/photo/compact.ts";
import { frame, quiz } from "./luna-fixtures.ts";
import { createPersonalLuna, PersonalLunaError } from "../lib/photo/personal-luna.ts";
import type { MockTransport } from "../lib/photo/report.ts";
import { writerRequest } from "../lib/photo/report.ts";
import { complete } from "./mock-photo.ts";
import { compactFixture } from "./compact-fixture.ts";

const key = "offline-placeholder";
const url = "https://api.openai.com/v1/responses";
const count = (input_tokens = 8001) => Response.json({ object: "response.input_tokens", input_tokens });
const answer = {
  ...complete(compactFixture()), model: "gpt-6-luna-2026-12-25", service_tier: "default",
  usage: { input_tokens: 8001, output_tokens: 2001, total_tokens: 10002 },
};
const signal = new AbortController().signal;
const error = { message: "Luna request failed" };

async function request(index = 0): Promise<Parameters<MockTransport>[0]> {
  const frames = Array.from({ length: index ? 5 : 1 }, () => frame);
  return writerRequest(quiz, frames, frames.map(() => Buffer.from("synthetic")), frames.map(() => null));
}

test("the SDK strict schema conversion preserves every questionnaire and batch shape", () => {
  for (const attraction of ["Male", "Female", "Both", "Other"]) {
    for (let photos = 1; photos <= 5; photos++) {
      const schema = compactSchema({ ...quiz, attraction }, photos);
      assert.deepEqual(toStrictJsonSchema(JSON.parse(JSON.stringify(schema))), schema);
    }
  }
});

test("the SDK counts the same fixed request once, then submits at standard rates once", async t => {
  const network = t.mock.method(globalThis, "fetch", async () => { throw new Error("No network"); });
  for (const index of [0, 1]) {
    const body = await request(index);
    const original = structuredClone(body);
    const sent: { target: string; init?: RequestInit }[] = [];
    const { transport, verifiedCost } = createPersonalLuna(key, async (target, init) => {
      sent.push({ target: String(target), init });
      if (sent.length === 1) {
        for (const part of body.input[0].content) {
          if (part.type === "input_image") part.image_url = "changed";
          else part.text = "changed";
        }
        body.text.format.schema.required.length = 0;
        body.input[0].content.length = 0;
        return count(120_000);
      }
      return Response.json(answer);
    });
    const first = transport(body, signal);
    await assert.rejects(transport(original, signal), error);
    const result = await first;
    assert.deepEqual(result, answer);
    assert.equal(verifiedCost(result, 120_000), 17001);
    await assert.rejects(transport(original, signal), error);
    assert.deepEqual(sent.map(row => row.target), [url + "/input_tokens", url]);
    for (const { init } of sent) {
      assert.equal(init?.method, "POST");
      assert.equal(init?.redirect, "error");
      assert.equal(init?.cache, "no-store");
      assert.deepEqual(init?.headers, {
        authorization: "Bearer " + key, "content-type": "application/json", "accept-encoding": "identity",
      });
      assert.ok(init.signal);
    }
    const counted = JSON.parse(String(sent[0].init?.body));
    assert.deepEqual({ ...counted, store: false, max_output_tokens: outputLimit }, original);
    assert.deepEqual(JSON.parse(String(sent[1].init?.body)), { ...original, service_tier: "default" });
  }
  assert.equal(network.mock.callCount(), 0);
});

test("a full output allowance including reasoning and a maximum count cost exactly five cents", async () => {
  const usage = {
    input_tokens: inputLimit, output_tokens: outputLimit, total_tokens: inputLimit + outputLimit,
    output_tokens_details: { reasoning_tokens: outputLimit - 1000 },
  };
  let calls = 0;
  const { transport, verifiedCost } = createPersonalLuna(key, async () =>
    ++calls === 1 ? count(inputLimit) : Response.json({ ...answer, usage }));
  const result = await transport(await request(), signal);
  assert.equal(verifiedCost(result, inputLimit), 50_000);
  assert.equal(calls, 2);
});

test("invalid settings or a changed model, prompt, schema or image fail before the count", async () => {
  let sends = 0;
  const offline = async () => { sends++; return count(); };
  for (const bad of ["", " ", "bad\nheader"]) assert.throws(() => createPersonalLuna(bad, offline), error);
  assert.throws(() => createPersonalLuna(key, undefined as never), error);
  const body = await request();
  for (const override of [
    { model: "other" }, { instructions: "changed" }, { text: {} }, { tools: [{}] }, { tool_choice: "auto" },
    { store: true }, { service_tier: "priority" }, { max_output_tokens: outputLimit + 1 },
    { reasoning: { effort: "low" } }, { reasoning: { effort: "high" } },
  ]) {
    await assert.rejects(createPersonalLuna(key, offline).transport(Object.assign({}, body, override), signal), error);
  }
  const image = body.input[0].content[2];
  if (image.type === "input_image") image.image_url = "https://example.invalid/photo";
  await assert.rejects(createPersonalLuna(key, offline).transport(body, signal), error);
  assert.equal(sends, 0);
});

test("invalid counts and HTTP failures never send a report or leak diagnostics", async () => {
  const body = await request();
  for (const respond of [
    () => count(0), () => count(120_001), () => count(1.5), () => Response.json({ input_tokens: 18 }),
    () => Response.json({ object: "response.input_tokens", input_tokens: "18" }),
    () => Response.json({ object: "response.input_tokens", input_tokens: 18, private: "secret" }),
    () => Response.json("x".repeat(4097)), () => new Response("{}", { headers: { "content-type": "text/plain" } }),
    () => { throw new Error("private provider diagnostic"); },
    ...[307, 429, 500, 503].map(status => () => new Response("private", { status, headers: {
      "x-should-retry": "true", "retry-after": "0", location: "https://other.invalid",
    } })),
  ]) {
    let sends = 0;
    const { transport } = createPersonalLuna(key, async () => { sends++; return respond(); });
    await assert.rejects(transport(body, signal), error);
    await assert.rejects(transport(body, signal), error);
    assert.equal(sends, 1);
  }
});

function classified(kind: PersonalLunaError["kind"], beforeGeneration?: boolean) {
  return (value: unknown) => {
    assert.ok(value instanceof PersonalLunaError);
    assert.equal(value.message, error.message);
    assert.equal(value.kind, kind);
    if (beforeGeneration !== undefined) assert.equal(value.beforeGeneration, beforeGeneration);
    assert.equal(value.cause, undefined);
    assert.deepEqual(Object.keys(value), ["kind"]);
    return true;
  };
}

test("explicit denials at either endpoint expose only the local reason and never retry", async () => {
  const body = await request();
  const denials = [[400, "request"], [401, "credentials"], [403, "access"], [404, "access"],
    [413, "too-large"], [429, "quota"]] as const;
  for (const at of [1, 2]) for (const [status, kind] of denials) {
    let calls = 0;
    const { transport } = createPersonalLuna(key, async () => {
      if (++calls !== at) return count();
      return new Response("private provider diagnostic", { status,
        headers: { "x-should-retry": "true", "x-request-id": "private" } });
    });
    await assert.rejects(transport(body, signal), classified(kind, at === 1));
    assert.equal(calls, at);
  }
});

test("count failures, size limits, uncertain dispatches and verified overruns stay distinct", async () => {
  const body = await request();
  for (const at of [1, 2]) {
    for (const [kind, fail] of [
      ["count-service", () => new Response("private", { status: 500 })],
      ["count-service", () => new Response("private", { status: 503 })],
      ["count", () => Response.json({})],
      ["count", () => new Response("{", { headers: { "content-type": "application/json" } })],
      ["count-network", () => { throw new Error("private provider diagnostic"); }],
      ["count-network", () => { throw new PersonalLunaError("credentials"); }],
    ] as const) {
      let calls = 0;
      const { transport } = createPersonalLuna(key, async () => ++calls === at ? fail() : count());
      await assert.rejects(transport(body, signal), classified(at === 2 ? "uncertain" : kind));
      assert.equal(calls, at);
    }
  }
  for (const size of [0, -1, 120_001, 120_000.5]) {
    let calls = 0;
    const { transport } = createPersonalLuna(key, async () => { calls++; return count(size); });
    await assert.rejects(transport(body, signal), classified(size === 120_001 ? "too-large" : "count"));
    assert.equal(calls, 1);
  }
  for (const [usage, kind] of [
    [undefined, "uncertain"],
    [{ input_tokens: 8002, output_tokens: 1, total_tokens: 1 }, "uncertain"],
    [{ input_tokens: 8002, output_tokens: 1, total_tokens: 8003 }, "over-limit"],
    [{ input_tokens: 8001, output_tokens: outputForCount(8001) + 1, total_tokens: outputForCount(8001) + 8002 }, "over-limit"],
  ] as const) {
    let calls = 0;
    const { transport } = createPersonalLuna(key, async () =>
      ++calls === 1 ? count() : Response.json({ ...answer, usage }));
    await assert.rejects(transport(body, signal), classified(kind));
    assert.equal(calls, 2);
  }
});

test("usage must fit the counted bound and responses must fit 1 MiB with no retries", async () => {
  const body = await request();
  for (const respond of [
    () => Response.json({ ...answer, usage: undefined }),
    () => Response.json({ ...answer, usage: { ...answer.usage, total_tokens: 1 } }),
    () => Response.json({ ...answer, usage: { input_tokens: 8002, output_tokens: 1, total_tokens: 8003 } }),
    () => Response.json({ ...answer, usage: { input_tokens: 8001, output_tokens: outputForCount(8001) + 1, total_tokens: outputForCount(8001) + 8002 } }),
    () => Response.json({ ...answer, service_tier: "priority" }),
    () => Response.json({ ...answer, model: "other" }),
    () => Response.json({ ...answer, padding: "x".repeat(1024 * 1024) }),
    () => Response.json(answer, { headers: { "content-length": "1048577" } }),
    () => new Response("private", { status: 429 }),
  ]) {
    let sends = 0;
    const { transport } = createPersonalLuna(key, async () => ++sends === 1 ? count() : respond());
    await assert.rejects(transport(body, signal), error);
    assert.equal(sends, 2);
  }
});

test("cancelling either step stops even an uncooperative sender", { timeout: 15000 }, async () => {
  const body = await request();
  for (const step of [0, 1, 2]) {
    const controller = new AbortController();
    const late = Promise.withResolvers<Response>();
    let sends = 0;
    const { transport } = createPersonalLuna(key, async () => {
      if (++sends < step) return count();
      controller.abort();
      return late.promise;
    });
    if (!step) controller.abort();
    await assert.rejects(transport(body, controller.signal), classified(step === 2 ? "uncertain" : "count", step < 2));
    late.resolve(count());
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(sends, step);
  }
});

test("exact count sets the wire ceiling and a smaller billed input cannot raise it", async () => {
  for (const observed of [8_001, 68_929, 119_999]) {
    const cap = outputForCount(observed);
    for (const output of [cap, cap + 1]) {
      let sent = 0;
      const { transport, verifiedCost } = createPersonalLuna(key, async (_, init) => {
        if (++sent === 1) return count(observed);
        assert.equal(JSON.parse(String(init?.body)).max_output_tokens, cap);
        return Response.json({ ...answer, usage: {
          input_tokens: 100, output_tokens: output, total_tokens: output + 100,
        } });
      });
      const pending = transport(await request(), signal);
      if (output > cap) await assert.rejects(pending, classified("over-limit"));
      else assert.equal(verifiedCost(await pending, observed), Math.ceil(observed / 8) + Math.ceil((100 + 4 * output) / 8));
      assert.equal(sent, 2);
    }
  }
});
