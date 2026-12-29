import { fixture } from "./story-fixture.mjs";
import type { FrameSummary, Region } from "../lib/photo/context.ts";

export const quiz = { name: "Alex", age: 27, gender: "Male", attraction: "Both", relationship: "Partner" };
const example = fixture(78,1,"Both","Partner");
export const picks = example.report;
export const book = example.observations[0];
export const frame: FrameSummary = {
  photoId: "cdc40543-7224-43db-aadb-225678941526", faces: 1, framing: "portrait", brightness: "medium",
};
export const landscape: FrameSummary = {
  photoId: "e8625196-b510-47d1-9d32-12156f9987d4", faces: 1, framing: "landscape", brightness: "high",
};
export const region: Region = { x: 0.125, y: 0.25, width: 0.25, height: 0.5 };
