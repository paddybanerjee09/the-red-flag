import type { Verification } from "./admission.ts";
import { readBounded } from "./bounded.ts";

const siteverify = "https://challenges.cloudflare.com/turnstile/v0/siteverify";
const deadline = 5_000;
const maxReply = 8 * 1024;

type Settings = {
  secret: string;
  hostname: string;
  allowedHostnames: readonly string[];
};

function validHost(host: string) {
  return typeof host === "string" && host.length <= 253 && !host.endsWith(".localhost")
    && /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(host);
}

function fresh(value: unknown) {
  if (typeof value !== "string" || !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,9})?Z$/.test(value)) return false;
  const at = Date.parse(value);
  const age = Date.now() - at;
  return age >= 0 && age < 300_000 && new Date(at).toISOString().slice(0, 19) === value.slice(0, 19);
}

// Future server adapter only. The host comes from the configured site origin,
// never a request header. The caller supplies the transport. No default fetch.
export function createTurnstileVerifier(
  { secret, hostname, allowedHostnames }: Settings,
  send: (request: Request) => Promise<Response>,
): Verification {
  if (typeof secret !== "string" || !/^[A-Za-z0-9_-]{16,256}$/.test(secret) || /^[123]x0{20}/.test(secret)
    || !Array.isArray(allowedHostnames) || !allowedHostnames.every(validHost)
    || !validHost(hostname) || !allowedHostnames.includes(hostname) || typeof send !== "function") {
    throw new Error("Invalid Turnstile configuration");
  }

  async function check(token: string, signal: AbortSignal) {
    const request = new Request(siteverify, {
      method: "POST", signal, redirect: "error", cache: "no-store", credentials: "omit",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ secret, response: token }),
    });
    const reply = await send(request);
    if (signal.aborted || reply.status !== 200 || reply.redirected
      || reply.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json") {
      void reply.body?.cancel().catch(() => {});
      return;
    }
    const bytes = await readBounded(reply, maxReply, signal, undefined, deadline);
    if (!bytes || signal.aborted) return;
    const data = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
    if (data?.success !== true || data.hostname !== hostname || data.action !== "wrapped_generate"
      || !fresh(data.challenge_ts) || !Array.isArray(data["error-codes"]) || data["error-codes"].length) {
      return { success: false };
    }
    // Discard optional metadata, identifiers and unexpected provider fields.
    return { success: true, hostname, action: "wrapped_generate", challenge_ts: data.challenge_ts };
  }

  return async (token, parent) => {
    if (typeof token !== "string" || !/^[!-~]{1,2048}$/.test(token) || token === "XXXX.DUMMY.TOKEN.XXXX") {
      return { success: false };
    }
    if (parent.aborted) return;
    const signal = AbortSignal.any([parent, AbortSignal.timeout(deadline)]);
    const stopped = Promise.withResolvers<void>();
    const abort = () => stopped.resolve();
    signal.addEventListener("abort", abort, { once: true });
    try {
      const result = await Promise.race([check(token, signal), stopped.promise]);
      if (!signal.aborted) return result;
    } catch {
      // Treat unreadable bodies and transport errors as unavailable without logs.
      return;
    } finally {
      signal.removeEventListener("abort", abort);
    }
  };
}
