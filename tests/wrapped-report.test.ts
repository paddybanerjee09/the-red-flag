import assert from "node:assert/strict";
import test from "node:test";
import { createWrappedReport } from "../lib/wrapped-report.ts";
import { scenes } from "../lib/story.ts";

const input = { attraction: "Other", choices: [1, 0, 2] };
const caption = "The karaoke host has already booked the reunion.";
const success = {
  status: "completed",
  output: [{ type: "message", content: [{ type: "output_text", text: caption }] }],
};

function request(data: unknown, headers = {}) {
  return new Request("https://example.test/api/wrapped", {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Wrapped-Request": "1", ...headers },
    body: JSON.stringify(data),
  });
}

test("Wrapped sends partner pronouns and authored scene choices, returning just the closing line", async () => {
  const sent: Request[] = [];
  const post = createWrappedReport({
    model: "test-model", key: "mock",
    transport: async (url, init) => {
      sent.push(new Request(url, init));
      return Response.json(success);
    },
  });
  for (const [attraction, pronouns] of [["Male", "he/him"], ["Female", "she/her"], ["Other", "they/them"]]) {
    const response = await post(request({ ...input, attraction }));
    assert.equal(response.status, 200);
    assert.match(response.headers.get("cache-control") ?? "", /no-store/);
    assert.deepEqual(await response.json(), { detail: caption });
    const outbound = sent.shift()!;
    assert.equal(outbound.url, "https://api.openai.com/v1/responses");
    const body = await outbound.json();
    assert.equal(body.store, false);
    assert.equal(body.model, "test-model");
    assert.deepEqual(JSON.parse(body.input), {
      datePartnerPronouns: pronouns,
      scenes: scenes(input.choices[0]).map(({ prompt, answers }, i) => ({
        prompt, answer: answers[input.choices[i]],
      })),
    });
  }
});

test("invalid or untrusted requests never contact the text provider", async () => {
  let calls = 0;
  const post = createWrappedReport({
    model: "test-model", key: "mock",
    transport: async () => { calls++; return Response.json(success); },
  });
  for (const invalid of [
    request({ ...input, birthday: "February 29" }),
    request({ ...input, attraction: "constructor" }),
    request({ ...input, attraction: ["Male"] }),
    request(input, { "Sec-Fetch-Site": "cross-site" }),
    request(input, { Origin: "https://other.test" }),
    request(input, { "Content-Type": "text/plain" }),
    request(input, { "X-Wrapped-Request": "0" }),
    request("X".repeat(129)),
    ...[[], [0, 1], [2, 1, 2, 0], [3, 2, 0], [1, -1, 0], [1, 2, "0"]].map(choices =>
      request({ ...input, choices })),
  ]) assert.equal((await post(invalid)).status, 400);
  assert.equal(calls, 0);
});

test("keyless, unavailable, refused and malformed reports keep the local ending", async () => {
  const noKey = createWrappedReport({ model: "test", transport: async () => Response.json(success) });
  assert.equal((await noKey(request(input))).status, 204);
  for (const reply of [
    new Response(null, { status: 503 }),
    Response.json({ ...success, status: "incomplete" }),
    Response.json({ status: "completed", output: [{ type: "message", content: [{ type: "refusal" }] }] }),
    ...["", "X".repeat(141), "Two\nlines", "Fictional example"].map(text => Response.json({
      status: "completed", output: [{ type: "message", content: [{ type: "output_text", text }] }],
    })),
  ]) {
    const post = createWrappedReport({ model: "test", key: "mock", transport: async () => reply });
    const result = await post(request(input));
    assert.equal(result.status, 204);
    assert.equal(await result.text(), "");
  }
});
