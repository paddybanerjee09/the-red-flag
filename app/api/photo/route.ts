import { defaultModel } from "../../../lib/gemini";
import { createPhotoService } from "../../../lib/photo/service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const { GET, POST } = createPhotoService({
  model: process.env.GEMINI_VISION_MODEL || defaultModel,
  key: process.env.GEMINI_API_KEY,
});
