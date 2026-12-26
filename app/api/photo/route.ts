import { createPhotoService } from "../../../lib/photo/service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Only isolated tests inject a transport, screening decisions and face detector.
// The app has no provider configuration or network fallback.
export const { GET, POST } = createPhotoService();
