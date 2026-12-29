import { Agent } from "undici";
import { personalProviderMs } from "./edition.ts";

// A non-streaming response can arrive after the default five-minute header
// deadline. Only private provider calls use this dispatcher. The caller's
// shared AbortSignal still ends both passes and both counts together.
const dispatcher = new Agent({
  headersTimeout: personalProviderMs, bodyTimeout: personalProviderMs, pipelining: 0,
});

export const lunaFetch: typeof fetch = (target, init) => {
  const options = { ...init, dispatcher };
  return fetch(target, options);
};
