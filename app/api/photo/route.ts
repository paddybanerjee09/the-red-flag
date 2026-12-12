import { createPhotoService } from "../../../lib/photo/service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// No evaluated local classifier or specialist provider is installed.
// Even with the flag set, arbitrary bytes cannot reach the analyzer.
export const { GET, POST } = createPhotoService({
  publicUploads: process.env.PUBLIC_IMAGE_UPLOADS_ENABLED === "true",
  model: process.env.OPENAI_VISION_MODEL || "gpt-4.1-mini",
  key: process.env.OPENAI_API_KEY,
});
