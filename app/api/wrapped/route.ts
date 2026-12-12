import { createWrappedReport } from "../../../lib/wrapped-report";

export const POST = createWrappedReport({
  key: process.env.OPENAI_API_KEY,
  model: process.env.OPENAI_WRAPPED_MODEL || "gpt-4.1-mini",
});
