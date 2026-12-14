import assert from "node:assert/strict";
import test from "node:test";
import { parseJson } from "../lib/gemini.ts";

test("model JSON survives code fences and surrounding prose, and failures stay content-free", () => {
  const value = { schema_version: "2.0", features: [{ id: "book_visible" }] };
  for (const text of [
    JSON.stringify(value), " " + JSON.stringify(value),
    "```json\n" + JSON.stringify(value, null, 2) + "\n```",
    "Here is the analysis:\n" + JSON.stringify(value) + "\nLet me know if you need more.",
  ]) assert.deepEqual(parseJson(text), value);
  for (const text of ["", "No objects are visible.", '{"features": [', "} {"]) {
    assert.throws(() => parseJson(text), (error: Error) =>
      error instanceof SyntaxError && error.message.includes(`(${text.length} characters)`) && !error.message.includes(text || "\0"));
  }
});
