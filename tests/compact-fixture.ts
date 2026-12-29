import { fixture } from "./story-fixture.mjs";
export function compactFixture(count = 1, attraction = "Both") {
  return fixture(78, count, attraction, "Partner");
}
