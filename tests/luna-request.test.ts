import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";
import { storyCatalog } from "../app/story.ts";
import { featureNames } from "../lib/photo/calibration.ts";
import { createOfflineLunaAdapter } from "../lib/photo/luna-adapter.ts";
import { lunaReportInstructions } from "../lib/photo/luna-prompt.ts";
import { replySchema } from "../lib/photo/reply.ts";
import { createPhotoService } from "../lib/photo/service.ts";
import { book, frame, landscape, picks, quiz } from "./luna-fixtures.ts";
import { allow, batch, complete, endpoint, rejected, setup } from "./mock-photo.ts";

const text = (data: unknown) => ({ type: "input_text", text: JSON.stringify(data) });
const noNetwork = async () => { throw new Error("Unexpected network request"); };

for (const attraction of ["Male", "Female", "Both", "Other"]) {
  test("offline SDK sends exactly one approved Responses request for " + attraction, async t => {
    const network = t.mock.method(globalThis, "fetch", noNetwork);
    const answers = { ...quiz, attraction, gender: "Other", name: "Zoë 李", age: 125, relationship: "A friend" };
    const frames = attraction === "Both"
      ? [frame, landscape, ...Array.from({ length: 3 }, () => ({ ...frame, photoId: randomUUID() }))]
      : [frame];
    const partners = attraction === "Male" ? { male: picks.partners.male }
      : attraction === "Female" ? { female: picks.partners.female } : picks.partners;
    const reply = {
      observations: frames.map((_, i) => ({ ...book, photo: i + 1 })),
      report: { ...picks, partners },
    };
    const calls: unknown[] = [];
    const adapter = createOfflineLunaAdapter(async request => {
      const { path, method, body, signal } = request;
      calls.push({ path, method, body: JSON.parse(body), keys: Object.keys(request).sort(), aborted: signal.aborted });
      return Response.json({ ...complete(reply), model: "gpt-6-luna",
        usage: { input_tokens: 8000, output_tokens: 2000, total_tokens: 10000 } });
    });
    const client = setup(adapter);
    const pngs: string[] = [];
    const worker = setup({ ...adapter, admission: client.store, screen: async input => {
      if (input.kind === "general") pngs.push("data:image/png;base64," + input.bytes.toString("base64"));
      return allow(input);
    } });
    const body = await batch(frames, answers);
    const headers = { ...await client.permit(body, answers.age), cookie: client.cookie, "x-photo-model": "client-choice" };
    const result = await worker.post(body, headers);
    assert.equal(result.status, 200);
    assert.deepEqual(await result.json(), reply);
    await rejected(await client.post(body, headers));
    assert.equal(network.mock.callCount(), 0);
    assert.equal(client.store.budget.inspect().dailyMicros, 2000);

    // Compare the complete wire body so extra fields, identifiers and reordered photos fail.
    assert.equal(new Set(pngs).size, frames.length);
    const content = [
      text({ questionnaire: answers, photoCount: frames.length, catalog: storyCatalog(attraction), featureNames }),
      ...frames.flatMap(({ framing, brightness }, i) => [
        text({ photo: i + 1, framing, brightness }),
        { type: "input_image", image_url: pngs[i], detail: "auto" },
      ]),
    ];
    const schema = replySchema(answers, frames.length);
    assert.deepEqual([...schema.properties.report.properties.partners.required].sort(), Object.keys(partners).sort());
    assert.deepEqual(calls, [{
      path: "/v1/responses", method: "POST", keys: ["body", "method", "path", "signal"], aborted: false,
      body: {
        model: "gpt-6-luna", store: false, tools: [], tool_choice: "none",
        reasoning: { effort: "low" }, max_output_tokens: 8192,
        instructions: lunaReportInstructions(attraction), input: [{ role: "user", content }],
        text: { format: { type: "json_schema", name: "cheater_wrapped", strict: true, schema } },
      },
    }]);
  });
}

test("an approved offline batch cannot enable the unconfigured photo route", async t => {
  const network = t.mock.method(globalThis, "fetch", noNetwork);
  const send = t.mock.fn(noNetwork);
  const client = setup(createOfflineLunaAdapter(send));
  const body = await batch();
  const headers = { ...await client.permit(body), origin: client.service.origin, cookie: client.cookie };
  const { GET, POST } = createPhotoService();
  assert.deepEqual(await GET(new Request(endpoint)).json(), { vision: false });
  const request = new Request(endpoint, { method: "POST", body, headers });
  await rejected(await POST(request));
  assert.equal(request.bodyUsed, false);
  assert.equal(client.store.budget.inspect().runs, 0);
  assert.equal(send.mock.callCount(), 0);
  assert.equal(network.mock.callCount(), 0);
});
