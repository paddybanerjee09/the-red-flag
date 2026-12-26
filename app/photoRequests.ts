import { personalBrowserMs } from "../lib/photo/edition";
import { hasFields } from "../lib/photo/context";
import { clockText } from "./scene";

const unavailable = "Reports are currently unavailable. Please try again later.";
const uncertain = "We couldn’t confirm whether your report finished. Your photos won’t be sent again automatically.";

export class SessionExpired extends Error {}
class ReportError extends Error {}
export class PermissionRequired extends ReportError {}

export function reportMessage(error: unknown) {
  return error instanceof ReportError ? error.message : unavailable;
}

// Display only local messages, never raw service or challenge diagnostics.
function failure(response: Response, value: unknown) {
  if (!hasFields(value, ["state"])) return unavailable;
  if (response.status === 409 && value.state === "uncertain") return uncertain;
  if (response.status === 503) {
    switch (value.state) {
      case "busy": return "All report slots are in use. Try again shortly.";
      case "credentials": return "Check the OpenAI key on the private server.";
      case "access": return "Check that this OpenAI project has access to Luna.";
      case "quota": return "Check the project’s grant credits and rate limits before trying again.";
      case "count-network": return "The connection failed during the input check. Check your connection and try again. No report was requested.";
      case "count-service": return "OpenAI couldn’t complete the input check. Try again later. No report was requested.";
      case "count": return "The input count couldn’t be verified. No report was requested.";
      case "too-large": return "This request is too large. Try fewer or smaller photos.";
      case "request": return "OpenAI declined this request.";
      case "report-refused": return "Luna declined to write a report for this selection. This request may have used credits.";
      case "report-incomplete": return "Luna stopped before completing the report. This request may have used credits.";
      case "invalid-report": return "Luna replied, but the report couldn’t be displayed. This request may have used credits.";
      case "cycle": return "The spending limit for this credit cycle has been reached.";
      default: return unavailable;
    }
  }
  const retry = response.headers.get("Retry-After");
  if (response.status !== 429 || !retry || !/^\d+$/.test(retry)) return unavailable;
  const seconds = Number(retry);
  if (!Number.isSafeInteger(seconds) || seconds < 1) return unavailable;
  if (value.state === "limited") {
    const count = seconds < 60 ? seconds : Math.ceil(seconds / 60);
    const unit = seconds < 60 ? "second" : "minute";
    return `Too many submissions. Try again in ${count} ${unit}${count === 1 ? "" : "s"}.`;
  }
  if (value.state === "daily") {
    const reset = new Date(Date.now() + seconds * 1000);
    const time = [reset.getHours(), reset.getMinutes()].map(n => String(n).padStart(2, "0")).join(":");
    return `Today’s report limit has been reached. Try again after ${clockText(time)}`;
  }
  return unavailable;
}

async function request(signal: AbortSignal, init: RequestInit = {}, uploading = false, personal = false) {
  try {
    const response = await fetch("/api/photo", {
      ...init, cache: "no-store", redirect: "error",
      signal: AbortSignal.any([signal, AbortSignal.timeout(personal ? personalBrowserMs : uploading ? 45_000 : 10_000)]),
    });
    if (response.status === 422 && response.headers.get("X-Photo-Session") === "expired") throw new SessionExpired();
    // A stop revokes permission even when the error body is incomplete.
    if ((response.status === 503 || response.status === 409) && response.headers.get("X-Photo-Permission") === "required") {
      throw new PermissionRequired(response.status === 409 ? uncertain : unavailable);
    }
    const value: unknown = await response.json();
    if (!response.ok && !(uploading && response.status === 422)) throw new ReportError(failure(response, value));
    return { response, value };
  } catch (error) {
    // A lost upload response could mean generation already started. Never replay it.
    if (uploading && (error instanceof TypeError || error instanceof DOMException || error instanceof SyntaxError)) throw new ReportError(uncertain);
    throw error;
  }
}

export type PersonalStatus = "ready" | "key" | "unavailable";
export type PhotoMode = "preview" | "local" | "mock" | { personal: PersonalStatus };

export function isLoopback() {
  return ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname);
}

export async function availability(signal: AbortSignal): Promise<PhotoMode> {
  const { value } = await request(signal);
  if (!isLoopback()) return "preview";
  if (location.hostname === "127.0.0.1" && hasFields(value, ["vision", "personal"]) && value.vision === false) {
    const { personal } = value;
    if (personal === "ready" || personal === "key" || personal === "unavailable") {
      return { personal };
    }
  }
  if (!hasFields(value, ["vision"])) return "preview";
  if (value.vision === false) return "local";
  return value.vision === true ? "mock" : "preview";
}

export async function checkEligibility(subjectAge: number, uploaderAdult: boolean, signal: AbortSignal) {
  const { value } = await request(signal, {
    method: "POST", headers: { "X-Photo-Request": "eligibility", "Content-Type": "application/json" },
    body: JSON.stringify({ subjectAge, uploaderAdult }),
  });
  if (!hasFields(value, ["approval"]) || typeof value.approval !== "string" || !value.approval.trim()) throw new Error();
  return value.approval;
}

const consent = "permission,luna,quiz";

// Only the local Chrome harness supplies this function. It receives no answers, metadata or photos.
type MockWindow = Window & { __photoTurnstileToken?: (signal: AbortSignal) => Promise<string> };

export async function preflight(body: Blob, approval: string, signal: AbortSignal, personal = false) {
  if (!isLoopback() || (personal && location.hostname !== "127.0.0.1")) throw new Error();
  const length = new DataView(await body.slice(0, 4).arrayBuffer()).getUint32(0);
  const manifest = await body.slice(4, 4 + length).text();
  signal.throwIfAborted();
  const token = personal ? undefined : await (window as MockWindow).__photoTurnstileToken?.(signal);
  signal.throwIfAborted();
  if (!personal && (typeof token !== "string" || !token.trim())) throw new Error();
  const { value } = await request(signal, {
    method: "POST",
    headers: {
      "X-Photo-Request": "preflight", "Content-Type": "application/json",
      "X-Photo-Approval": approval, "X-Photo-Consent": consent,
      ...(personal ? { "X-Photo-Personal": "grant-only,permission,one-report" } : {}),
    },
    body: JSON.stringify({ runId: crypto.randomUUID(), manifest, ...(personal ? {} : { token }) }),
  });
  if (!hasFields(value, ["grant"]) || typeof value.grant !== "string" || !value.grant.trim()) throw new Error();
  return value.grant;
}

export function requestReport(body: Blob, grant: string, signal: AbortSignal, personal = false) {
  return request(signal, {
    method: "POST",
    headers: {
      "X-Photo-Request": "wrapped", "Content-Type": "application/octet-stream",
      "X-Photo-Approval": grant, "X-Photo-Consent": consent,
    },
    body,
  }, true, personal);
}
