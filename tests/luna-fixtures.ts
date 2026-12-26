import type { StoryPicks } from "../app/story.ts";
import type { FrameSummary, Region } from "../lib/photo/context.ts";

export const quiz = { name: "Alex", age: 27, gender: "Male", attraction: "Both", relationship: "Partner" };
export const book = {
  photo: 1, imageQuality: "adequate", features: [{ id: "book_visible", confidence: 0.92 }],
  customObjects: [], arrangements: [],
};
export const frame: FrameSummary = {
  photoId: "cdc40543-7224-43db-aadb-225678941526", faces: 1, framing: "portrait", brightness: "medium",
};
export const landscape: FrameSummary = {
  photoId: "e8625196-b510-47d1-9d32-12156f9987d4", faces: 1, framing: "landscape", brightness: "high",
};
export const region: Region = { x: 0.125, y: 0.25, width: 0.25, height: 0.5 };

export function weakRole(roleId: string): StoryPicks["type"] {
  return {
    roleId, customTitle: null, customLine: null, match: "weak", fallbackReason: "no_relevant_detail",
    titleCueRefs: [], lineCueRefs: [],
  };
}

export function customRole(customTitle: string, customLine: string, photo: number, detail: string): StoryPicks["type"] {
  return {
    roleId: null, customTitle, customLine, match: "clear", fallbackReason: null,
    titleCueRefs: [{ photo, detail }], lineCueRefs: [{ photo, detail }],
  };
}

export const picks = {
  version: 2,
  score: 31, caught: 72, credibility: 10,
  scoreLine: "The book has one suspiciously well-read chapter.",
  caughtLine: "The returns desk keeps a record of every checkout.",
  credibilityLine: "The library closed an hour before the alleged visit.",
  type: weakRole("cheater_player"), references: [],
  partners: {
    best: "male",
    male: {
      role: weakRole("partner_m_tech_bro"),
      excuse: {
        firstPersonText: "I only stayed to return the book.", readTime: "00:00",
        reactionLine: "The returns slot has requested a witness.",
      },
      scene: {
        venue: "Library returns desk", time: "23:59", alibi: "Returning a library book",
        line: "The book was due back before dinner.",
      },
      references: [
        { field: "excuse", photo: 1, detail: "Book" },
        { field: "alibi", photo: 1, detail: "Book" },
        { field: "sceneLine", photo: 1, detail: "Book" },
      ],
    },
    female: {
      role: weakRole("partner_f_almond_mom"),
      excuse: {
        firstPersonText: "I was helping with the reading list.", readTime: "22:20",
        reactionLine: "The book club has no record of a second meeting.",
      },
      scene: {
        venue: "Reading room", time: "20:20", alibi: "Reviewing the reading list",
        line: "The bookmark lodged a formal objection.",
      },
      references: [
        { field: "venue", photo: 1, detail: "Book" },
        { field: "reactionLine", photo: 1, detail: "Book" },
      ],
    },
  },
} satisfies StoryPicks;
