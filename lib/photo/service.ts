import { AdmissionError, MockAdmission, consentVersion, sessionSeconds, type LocalVerification, type Verification } from "./admission.ts";
import { createHash, randomUUID } from "node:crypto";
import { readManifest, uploadLimit } from "./batch.ts";
import { readBounded } from "./bounded.ts";
import { hasFields, isExpression, isRegion, isSubjectAge, type FrameSummary, type PhotoSelection, type Region } from "./context.ts";
import { normalizedLimit, personalPngLimit, personalProviderMs } from "./edition.ts";
import { normalizeBatchPhoto } from "./normalize.ts";
import { generateReport, type MockTransport } from "./report.ts";
import { ReportFailure } from "./report-failure.ts";

const noStore = { "Cache-Control": "private, no-store" };
const rejected = (photo?: number, reason = "rejected") => Response.json(
  photo ? { state: "rejected", photo, reason } : { state: "rejected" }, { status: 422, headers: noStore },
);
const checksum = (data: Uint8Array) => createHash("sha256").update(data).digest("hex");

function expiredSession(request: Request) {
  const response = rejected();
  const origin = request.headers.get("origin");
  if (origin === null || origin === new URL(request.url).origin) response.headers.set("X-Photo-Session", "expired");
  return response;
}

type DetectBatch = (images: readonly Buffer[], signal: AbortSignal) => Promise<unknown>;
type DetectFaces = (image: Buffer, signal: AbortSignal) => Promise<Region[]>;

function intersectionOverUnion(a: Region, b: Region) {
  const width = Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x);
  const height = Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y);
  const intersection = Math.max(0, width) * Math.max(0, height);
  const union = a.width * a.height + b.width * b.height - intersection;
  return union > 0 ? intersection / union : 0;
}

// The isolated detector receives only screened, normalized pixels. Resolve the
// selected region on this side of the pipe, without relying on detection order.
function verifiedFrame(value: unknown, png: Buffer, digest: string, selection: PhotoSelection): FrameSummary | null {
  const { frame, region } = selection;
  if (!region || !hasFields(value, ["digest", "width", "framing", "brightness", "faces"])
    || value.digest !== digest || !Array.isArray(value.faces) || value.faces.length !== frame.faces) return null;
  const width = png.readUInt32BE(16);
  const height = png.readUInt32BE(20);
  const framing = width === height ? "square" : width > height ? "landscape" : "portrait";
  const scaled = Math.max(1, Math.round(width * Math.min(1, 2048 / Math.max(width, height))));
  const { brightness } = value;
  if (value.framing !== framing || value.width !== scaled
    || (brightness !== "low" && brightness !== "medium" && brightness !== "high")) return null;
  let checked: FrameSummary | null = null;
  for (const face of value.faces) {
    if (!hasFields(face, ["region", "featuresVisible", "expression"]) || !isRegion(face.region)
      || typeof face.featuresVisible !== "boolean" || !isExpression(face.expression)) return null;
    if (!(intersectionOverUnion(face.region, region) >= 0.5)) continue;
    // A second geometric match always fails, even if only one has visible features.
    if (checked || !face.featuresVisible || face.region.width * scaled < 96 || region.width * scaled < 96) return null;
    checked = { ...frame, framing, brightness };
  }
  return checked;
}

// Apply one deadline to the entire batch and stop waiting even when an
// injected detector ignores cancellation. A failed batch never falls back.
async function recheckSelections(
  service: MockService, images: Buffer[], digests: string[], photos: PhotoSelection[], parent: AbortSignal,
): Promise<FrameSummary[] | number> {
  const end = performance.now() + 10_000;
  const signal = AbortSignal.any([parent, AbortSignal.timeout(10_000)]);
  const cancelled = Promise.withResolvers<null>();
  const onAbort = () => cancelled.resolve(null);
  signal.addEventListener("abort", onAbort, { once: true });
  let photo = 1;
  try {
    if (signal.aborted) return photo;
    const detect = service.detectBatch;
    const rows = detect ? await Promise.race([detect([...images], signal), cancelled.promise]) : null;
    if (detect && !Array.isArray(rows)) return photo;
    if (Array.isArray(rows) && rows.length !== images.length) return photo;
    const frames: FrameSummary[] = [];
    for (const [i, image] of images.entries()) {
      photo = i + 1;
      if (signal.aborted || performance.now() >= end) return photo;
      if (Array.isArray(rows)) {
        const frame = verifiedFrame(rows[i], image, digests[i], photos[i]);
        if (!frame) return photo;
        frames.push(frame);
      } else {
        // Legacy deterministic fixtures supply rectangles only.
        const region = photos[i].region;
        if (!region) return photo;
        const faces = await Promise.race([service.detectFaces(image, signal), cancelled.promise]);
        if (!Array.isArray(faces) || faces.length !== photos[i].frame.faces) return photo;
        let matches = 0;
        for (const face of faces) {
          if (!isRegion(face)) return photo;
          if (intersectionOverUnion(face, region) >= 0.5) matches++;
        }
        if (matches !== 1) return photo;
        frames.push(photos[i].frame);
      }
    }
    return signal.aborted || performance.now() >= end ? photo : frames;
  } catch {
    return photo;
  } finally {
    signal.removeEventListener("abort", onAbort);
  }
}

export type ScreenInput = {
  kind: "specialist" | "general";
  stage: "original" | "normalized";
  photo: number;
  bytes: Buffer;
  digest: string;
};

export { normalizedLimit };

export type MockService = {
  admission: MockAdmission;
  origin: string;
  trustedAddress: () => string | undefined;
  verify: Verification;
  inputBound: (body: Parameters<MockTransport>[0]) => number;
  verifiedCost: (reply: unknown, inputBound: number) => number | "over-limit" | undefined;
  detectFaces: DetectFaces;
  // An optional isolated test worker replaces the rectangle fixture for the entire batch.
  detectBatch?: DetectBatch;
  screen: (input: ScreenInput, signal: AbortSignal) => Promise<unknown>;
  transport: MockTransport;
  escalate: () => void;
  // A test may tighten the bound to exercise overflow on tiny synthetic PNGs.
  maxNormalizedBytes: number;
};

export type PersonalService = Omit<MockService, "verify" | "detectFaces" | "detectBatch" | "screen" | "escalate"> & {
  personal: () => "ready" | "unavailable" | "key";
  verify: LocalVerification;
  providerFailure: (error: unknown) => {
    kind: "credentials" | "access" | "quota" | "count" | "count-network" | "count-service" | "too-large" | "request" | "over-limit" | "uncertain";
    beforeGeneration: boolean;
  };
};
type Service = MockService | PersonalService;

function enabled(service?: Service): service is Service {
  return service?.admission instanceof MockAdmission && typeof service.origin === "string"
    && typeof service.trustedAddress === "function"
    && typeof service.inputBound === "function" && typeof service.verifiedCost === "function"
    && ("personal" in service
      ? /^http:\/\/127\.0\.0\.1:\d{1,5}$/.test(service.origin) && typeof service.personal === "function"
        && typeof service.verify?.confirmProject === "function" && typeof service.providerFailure === "function"
      : typeof service.verify === "function" && typeof service.detectFaces === "function"
        && typeof service.screen === "function" && typeof service.escalate === "function"
        && (service.detectBatch === undefined || typeof service.detectBatch === "function"))
    && typeof service.transport === "function"
    && Number.isSafeInteger(service.maxNormalizedBytes)
    && service.maxNormalizedBytes > 0 && service.maxNormalizedBytes <= normalizedLimit;
}

async function cleared(
  service: MockService, kind: ScreenInput["kind"], stage: ScreenInput["stage"],
  photo: number, bytes: Buffer, parent: AbortSignal,
) {
  const signal = AbortSignal.any([parent, AbortSignal.timeout(10_000)]);
  if (signal.aborted) return false;
  const digest = checksum(bytes);
  const stopped = Promise.withResolvers<null>();
  const onAbort = () => stopped.resolve(null);
  signal.addEventListener("abort", onAbort, { once: true });
  try {
    const result = await Promise.race([
      service.screen({ kind, stage, photo, bytes, digest }, signal), stopped.promise,
    ]);
    if (signal.aborted || !hasFields(result, ["kind", "stage", "photo", "digest", "verdict"])
      || result.kind !== kind || result.stage !== stage || result.photo !== photo || result.digest !== digest
      || checksum(bytes) !== digest) return false;
    if (result.verdict === "escalate") service.escalate();
    return result.verdict === "allow";
  } catch {
    return false;
  } finally {
    signal.removeEventListener("abort", onAbort);
  }
}

async function processBatch(raw: Buffer, service: Service, signal: AbortSignal, transport: MockTransport) {
  if (raw.length <= 4) return rejected();
  const length = raw.readUInt32BE(0);
  let offset = 4 + length;
  if (offset >= raw.length) return rejected();
  const manifest = readManifest(raw.subarray(4, offset));
  if (!manifest) return rejected();
  const { quiz, photos } = manifest;
  const originals: Buffer[] = [];
  for (const entry of photos) {
    const file = raw.subarray(offset, offset + entry.size);
    if (file.length !== entry.size || checksum(file) !== entry.digest) return rejected(entry.position);
    originals.push(file);
    offset += entry.size;
  }
  if (offset !== raw.length) return rejected();

  const images: Buffer[] = [];
  const verified: string[] = [];
  let total = 0;
  try {
    // These injected content verdicts exist exclusively in synthetic tests. The private
    // path has no external screening service and never substitutes fake approvals.
    if (!("personal" in service)) for (const [i, file] of originals.entries()) {
      if (!await cleared(service, "specialist", "original", i + 1, file, signal)) return rejected(i + 1);
    }
    // Let one large private image borrow time from the original five 12-second slots.
    // Keep the overall conversion and provider budgets separate.
    const personal = "personal" in service;
    const conversionEnd = performance.now() + 60_000;
    for (const [i, file] of originals.entries()) {
      const entry = photos[i];
      if (signal.aborted || checksum(file) !== entry.digest) return rejected(entry.position);
      const remaining = service.maxNormalizedBytes - total;
      if (remaining <= 0) return rejected(entry.position, personal ? "batch-too-large" : undefined);
      const timeLeft = Math.ceil(conversionEnd - performance.now());
      if (personal && timeLeft <= 0) return rejected(entry.position, "conversion-timeout");
      const image = await normalizeBatchPhoto(file, entry.mime, remaining, personal
        ? { signal, singleLimit: personalPngLimit, timeoutMs: Math.min(timeLeft, 30_000) }
        : { signal }).catch(() => null);
      if (!image) return rejected(entry.position);
      if (typeof image === "string") return rejected(entry.position, personal ? image : undefined);
      if (personal) {
        // The chosen point is relative to the oriented image. A different aspect
        // category indicates a stale or incompatible preview. Never guess a new point.
        const width = image.readUInt32BE(16);
        const height = image.readUInt32BE(20);
        const framing = width === height ? "square" : width > height ? "landscape" : "portrait";
        if (entry.frame.framing !== framing) {
          image.fill(0);
          return rejected(entry.position, "selection");
        }
      }
      images.push(image);
      total += image.length;
      if (total > service.maxNormalizedBytes || signal.aborted) return rejected(entry.position);
      verified.push(checksum(image));
      if (!("personal" in service) && !await cleared(service, "specialist", "normalized", entry.position, image, signal)) return rejected(entry.position);
    }
    // No general moderation sees any image until every specialist check has passed.
    if (!("personal" in service)) for (const [i, image] of images.entries()) {
      if (checksum(image) !== verified[i] ||
        !await cleared(service, "general", "normalized", i + 1, image, signal)) return rejected(i + 1);
    }

    // A later screen could have kept a reference to an earlier image. Recheck
    // integrity before and after detection, and release no partial selections.
    const changed = () => signal.aborted || images.some((image, i) => checksum(image) !== verified[i]);
    if (changed()) return rejected();
    // Only the isolated comparison harness runs the historical face recheck.
    // In the demo a suggestion is optional. The manifest binds every point to its file.
    const frames = "personal" in service ? photos.map(photo => photo.frame)
      : await recheckSelections(service, images, verified, photos, signal);
    if (typeof frames === "number") return rejected(frames, "selection");
    if (changed()) return rejected();
    const points = photos.map(({ frame, region, point }) => {
      if (region === null) return point;
      if (frame.faces === 1) return null;
      return { x: region.x + region.width / 2, y: region.y + region.height / 2 };
    });
    const result = await generateReport(transport, quiz, frames, images, signal, points,
      personal ? personalProviderMs : undefined, personal ? "compact" : "rehearsal");
    return Response.json(result, { headers: noStore });
  } finally {
    for (const image of images) image.fill(0);
  }
}

function failure(request: Request, error: unknown, stopped: boolean) {
  let state = error instanceof AdmissionError ? error.state : "unavailable";
  if (stopped && state !== "uncertain") state = "unavailable";
  if (state === "expired") return expiredSession(request);
  if (state === "rejected") return rejected();
  const headers = new Headers(noStore);
  if (stopped) headers.set("X-Photo-Permission", "required");
  if (state === "daily") headers.set("Retry-After", String(Math.ceil((86_400_000 - Date.now() % 86_400_000) / 1000)));
  if (state === "limited" && error instanceof AdmissionError) headers.set("Retry-After", String(error.wait));
  const status = state === "uncertain" ? 409 : state === "daily" || state === "limited" ? 429 : 503;
  return Response.json({ state }, { headers, status });
}

async function readJson(request: Request, max: number, signal: AbortSignal): Promise<unknown> {
  if (request.headers.get("content-type") !== "application/json") return;
  const bytes = await readBounded(request, max, signal);
  if (!bytes) return;
  try {
    return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
  } catch {
    return;
  } finally {
    bytes.fill(0);
  }
}

async function upload(
  request: Request, service: Service, actor: ReturnType<MockAdmission["actor"]>, id: string, parent: AbortSignal,
) {
  const store = service.admission;
  const grant = store.begin(actor, id);
  let received = 0;
  let dispatched = false;
  let settled = false;
  let inFlight = false;
  let bytes: Buffer | undefined;
  try {
    const expected = 4 + grant.manifestBytes + grant.photoBytes;
    const size = request.headers.get("content-length");
    if (expected > uploadLimit || (size !== null && size !== String(expected))) return rejected();
    const signal = AbortSignal.any([parent, AbortSignal.timeout(store.leaseMs)]);
    bytes = await readBounded(request, expected, signal, count => { received = count; });
    if (!bytes || !store.matches(grant, bytes)) return rejected();
    return await processBatch(bytes, service, signal, async (body, child) => {
      // Reserve the full bound before handing the request to the adapter.
      const bound = service.inputBound(body);
      child.throwIfAborted();
      store.dispatch(actor, grant, bound);
      dispatched = true;
      const started = Date.now();
      inFlight = true;
      try {
        const value = await service.transport(body, child);
        // A late result can settle its own hold, never a new run reusing an expired ID.
        const cost = service.verifiedCost(value, bound);
        const now = Date.now();
        if (!store.available || cost === undefined || now - started >= 48 * 60 * 60_000
          || !store.budget.settle(grant.runId, now, cost)) throw new AdmissionError("uncertain");
        settled = true;
        return value;
      } catch (error) {
        // Cancellation can finish the outer request first. Settle against this
        // transport's actual dispatch stage, never an HTTP status shared by both endpoints.
        if ("personal" in service && service.providerFailure(error).beforeGeneration) {
          const now = Date.now();
          if (now - started < 48 * 60 * 60_000) store.budget.settle(grant.runId, now, 0);
        }
        throw error;
      } finally {
        inFlight = false;
        store.release(grant);
      }
    });
  } catch (error) {
    if ("personal" in service && dispatched) {
      if (settled) throw new AdmissionError(error instanceof ReportFailure ? error.reason : "invalid-report");
      const { kind } = service.providerFailure(error);
      if (kind === "over-limit") store.budget.settle(grant.runId, Date.now(), "over-limit");
      else if (kind !== "uncertain") throw new AdmissionError(kind);
    }
    if (dispatched && !settled) throw new AdmissionError("uncertain");
    throw error;
  } finally {
    bytes?.fill(0);
    // Cancellation can beat a transport that ignores its signal. Leave its lease
    // in place until that transport actually finishes or the lease expires.
    store.finish(grant, received, inFlight);
  }
}

// The deployed route passes no configuration. Only the separate loopback
// process checks the selected project and has a provider transport.
export function createPhotoService(config?: Service) {
  function GET(request: Request) {
    const url = new URL(request.url);
    const configured = enabled(config) && config.origin === url.origin;
    // Checking status during a pause must not replace the cookie that ties usage to the session.
    if (configured && config.admission.stopped) return Response.json({ vision: false }, { headers: noStore });
    const on = configured && config.admission.available;
    const session = on ? config.admission.cookie(request) : randomUUID();
    const secure = url.protocol === "https:" ? "; Secure" : "";
    const status = configured && "personal" in config
      ? { vision: false, personal: on ? config.personal() : "unavailable" }
      : { vision: on };
    return Response.json(status, { headers: {
      ...noStore, "Set-Cookie": "photo_session=" + session + "; HttpOnly; Path=/api/photo; SameSite=Strict; Max-Age=" + sessionSeconds + secure,
    } });
  }

  async function POST(request: Request) {
    const url = new URL(request.url);
    const action = request.headers.get("x-photo-request");
    if (!enabled(config) || request.method !== "POST"
      || ("personal" in config ? request.headers.get("sec-fetch-site") !== "same-origin" : url.protocol !== "https:")
      || url.origin !== config.origin || request.headers.get("origin") !== config.origin
      || (request.headers.has("sec-fetch-site") && request.headers.get("sec-fetch-site") !== "same-origin")
      || request.headers.has("content-encoding") || url.search || request.signal.aborted
      || (action !== "eligibility" && action !== "preflight" && action !== "wrapped")) return rejected();
    if ("personal" in config) {
      if (url.pathname !== "/api/photo" || config.personal() !== "ready") return failure(request, null, false);
      if (action === "preflight" && request.headers.get("x-photo-personal") !== "grant-only,permission,one-report") return rejected();
    }
    const store = config.admission;
    const stop = store.stopSignal;
    const signal = AbortSignal.any([request.signal, stop]);
    try {
      const actor = store.actor(request, config.trustedAddress());
      if (action !== "wrapped") store.small(actor);
      if (action === "eligibility") {
        const input = await readJson(request, 256, signal);
        stop.throwIfAborted();
        if (!hasFields(input, ["subjectAge", "uploaderAdult"]) || !isSubjectAge(input.subjectAge)
          || input.uploaderAdult !== true || request.signal.aborted) return rejected();
        return Response.json({ approval: store.approve(actor, input.subjectAge) }, { headers: noStore });
      }
      const id = request.headers.get("x-photo-approval");
      if (!id || request.headers.get("x-photo-consent") !== consentVersion) return rejected();
      if (action === "preflight") {
        // The bounded JSON envelope includes the escaped manifest, token and run ID.
        const data = await readJson(request, 64 * 1024, signal);
        stop.throwIfAborted();
        const grant = await store.preflight(actor, id, data, config.verify, url.hostname, signal);
        stop.throwIfAborted();
        return Response.json({ grant }, { headers: noStore });
      }
      if (request.headers.get("content-type") !== "application/octet-stream") return rejected();
      const response = await upload(request, config, actor, id, signal);
      // A completed transport can settle its cost even if the report must be withheld.
      stop.throwIfAborted();
      return response;
    } catch (error) {
      return failure(request, error, stop.aborted);
    }
  }

  return { GET, POST };
}
