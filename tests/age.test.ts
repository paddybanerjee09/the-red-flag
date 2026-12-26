import assert from "node:assert/strict";
import test from "node:test";
import { isQuizSummary, isSubjectAge, parseSubjectAge } from "../lib/photo/context.ts";

test("subject age is an integer from 18 to 125 in the form and the API", () => {
  for (const invalid of ["", "17", "126", "999", "18.5", "18.0", "2e1", "+18", " 18", "18 ", "0x20", "018"]) {
    assert.equal(parseSubjectAge(invalid), null);
  }
  for (const value of [null, undefined, true, {}, [], "18", NaN, Infinity, 17, 18.5, 126]) {
    assert.equal(isSubjectAge(value), false);
  }
  for (let years = 18; years <= 125; years++) {
    assert.equal(parseSubjectAge(String(years)), years);
    assert.equal(isSubjectAge(years), true);
  }
});

test("the questionnaire requires exactly five fields, including the exact adult age", () => {
  const quiz = { name: "Alex", age: 27, gender: "Other", attraction: "Both", relationship: "A friend" };
  for (let age = 18; age <= 125; age++) assert.ok(isQuizSummary({ ...quiz, age }));
  for (const attraction of ["Male", "Female", "Both", "Other"]) assert.ok(isQuizSummary({ ...quiz, attraction }));
  for (const field of Object.keys(quiz)) {
    assert.equal(isQuizSummary(Object.fromEntries(Object.entries(quiz).filter(([key]) => key !== field))), false);
  }
  for (const change of [
    { name: "" }, { name: " " }, { name: "x".repeat(61) }, { name: "x\ny" }, { age: 17 }, { age: 126 },
    { age: 21.5 }, { age: "27" }, { attraction: "Unknown" }, { gender: "Both" }, { relationship: "Invalid" },
    { sign: "legacy" }, { model: "override" }, { age: "25-34" },
  ]) assert.equal(isQuizSummary({ ...quiz, ...change }), false);
});
