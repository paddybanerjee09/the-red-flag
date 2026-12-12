// DEMO BRANCH ONLY: never merge this into main.
//
// Fixed Wrapped results for the Jensen Huang demo. When `enabled` is true the
// photo step skips MediaPipe and Gemini entirely: pick any photo, tick the box
// and these cards play. Edit any line and save; the dev server reloads.
//
// Keep it to the public record: he admitted the affair (memo, Nov 8 2026), the
// spy claim is "alleged" (China denies it), and the woman is never named.

import type { Story } from "./story";

export const demo: { enabled: boolean; story: Story } = {
  enabled: true,
  story: {
    score: 97,
    scoreLine: "Confessed in a staff memo. Saved us the analysis.",
    caught: 100,
    caughtLine: "Not caught by his wife. Reportedly caught by U.S. intelligence.",
    lavender: 3,
    lavenderLine: "Very real marriage. Very real memo.",
    excuse: "It was ordinary business contact.",
    type: {
      title: "The Unsecured Endpoint",
      line: "Export controls on every chip. None on the CEO.",
    },
    spot: {
      id: "custom",
      place: "At a chip sales meeting",
      time: "Earnings season",
      alibi: "“Meeting a key customer”",
      line: "Record demand from China. Some of it personal.",
    },
    partner: {
      title: "The Chinese Entrepreneur",
      line: "Placed a bulk GPU order. Allegedly took notes.",
    },
  },
};
