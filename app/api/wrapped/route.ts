import { defaultModel } from "../../../lib/gemini";
import { createWrappedReport } from "../../../lib/wrapped-report";

export const POST = createWrappedReport({
  key: process.env.GEMINI_API_KEY,
  model: process.env.GEMINI_WRAPPED_MODEL || defaultModel,
});
