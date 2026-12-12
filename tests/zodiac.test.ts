import { strict as assert } from "node:assert";
import test from "node:test";
import { zodiacSign } from "../lib/zodiac.ts";

test("each birthday boundary switches signs on the first day of the new sign", () => {
  const signs = [
    "Capricorn", "Aquarius", "Pisces", "Aries", "Taurus", "Gemini", "Cancer",
    "Leo", "Virgo", "Libra", "Scorpio", "Sagittarius", "Capricorn",
  ];
  const starts = [20, 19, 21, 20, 21, 21, 23, 23, 23, 23, 22, 22];
  starts.forEach((day, index) => {
    assert.equal(zodiacSign(index + 1, day - 1), signs[index]);
    assert.equal(zodiacSign(index + 1, day), signs[index + 1]);
  });
});

test("month and day validation accepts leap birthdays and rejects incomplete or impossible dates", () => {
  assert.equal(zodiacSign(2, 29), "Pisces");
  assert.equal(zodiacSign(12, 31), "Capricorn");
  assert.equal(zodiacSign(1, 1), "Capricorn");
  for (const [month, day] of [[0, 1], [13, 1], [5, 0], [2, 30], [4, 31], [12, 32], [2, 1.5]]) {
    assert.equal(zodiacSign(month, day), "");
  }
});
