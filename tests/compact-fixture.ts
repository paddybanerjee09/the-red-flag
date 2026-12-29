import { fixture } from "./story-fixture.mjs";
import { validateReply } from "../lib/photo/reply.ts";
import { quiz, frame } from "./luna-fixtures.ts";
export function compactFixture(count = 1, attraction = "Both") {
  return validateReply(fixture(78, count, attraction, "Partner"), { ...quiz, attraction }, Array(count).fill(frame));
}
