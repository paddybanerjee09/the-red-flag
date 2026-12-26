type WidgetOptions = {
  sitekey: string;
  action: "wrapped_generate";
  retry: "never";
  "response-field": false;
  "refresh-expired": "never";
  "refresh-timeout": "never";
  callback: (token: string) => void;
  "error-callback": () => void;
  "expired-callback": () => void;
  "timeout-callback": () => void;
  "unsupported-callback": () => void;
};

type Turnstile = {
  render(container: HTMLElement, options: WidgetOptions): string | undefined;
  remove(id: string): void;
};

const unavailable = () => new Error("Verification unavailable");
const active = new WeakSet<HTMLElement>();
let loaded: Promise<Turnstile> | undefined;

// Importing or configuring this module must not contact Cloudflare. Only a
// deliberate challenge after permission can load the official widget.
function loadTurnstile(): Promise<Turnstile> {
  if (loaded) return loaded;
  loaded = new Promise<Turnstile>((resolve, reject) => {
    const script = document.createElement("script");
    function finish(api?: Turnstile) {
      clearTimeout(timer);
      script.onload = script.onerror = null;
      if (api) return resolve(api);
      script.remove();
      reject(unavailable());
    }
    const timer = setTimeout(() => finish(), 10_000);
    script.async = true;
    script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    script.onload = () => finish((window as Window & { turnstile?: Turnstile }).turnstile);
    script.onerror = () => finish();
    document.head.append(script);
  }).catch(() => {
    loaded = undefined;
    throw unavailable();
  });
  return loaded;
}

// One fresh widget per attempt, with no hidden response field or cached token.
// A visible container must remain mounted until the asynchronous challenge ends.
export function createTurnstileChallenge(
  sitekey: string, container: HTMLElement, load: () => Promise<Turnstile> = loadTurnstile,
) {
  if (typeof sitekey !== "string" || !/^[A-Za-z0-9_-]{16,128}$/.test(sitekey) || /^[123]x0{20}/.test(sitekey)) {
    throw unavailable();
  }
  return async (parent: AbortSignal) => {
    if (parent.aborted || !container.isConnected || active.has(container)) throw unavailable();
    active.add(container);
    const signal = AbortSignal.any([parent, AbortSignal.timeout(120_000)]);
    const completed = Promise.withResolvers<string>();
    const fail = () => completed.reject(unavailable());
    signal.addEventListener("abort", fail, { once: true });
    let api: Turnstile | undefined;
    let id: string | undefined;
    try {
      // Race loading too. Closing the review must not wait for a stalled script.
      void load().then(widget => {
        if (signal.aborted || !container.isConnected) return fail();
        api = widget;
        id = widget.render(container, {
          sitekey, action: "wrapped_generate", retry: "never", "response-field": false,
          "refresh-expired": "never", "refresh-timeout": "never",
          "error-callback": fail, "expired-callback": fail, "timeout-callback": fail,
          "unsupported-callback": fail,
          callback(token) {
            if (typeof token !== "string" || !/^[!-~]{1,2048}$/.test(token)
              || token === "XXXX.DUMMY.TOKEN.XXXX") return fail();
            completed.resolve(token);
          },
        });
        if (!id) fail();
      }).catch(fail);
      const token = await completed.promise;
      if (!id || signal.aborted || !container.isConnected) throw unavailable();
      return token;
    } catch {
      throw unavailable();
    } finally {
      signal.removeEventListener("abort", fail);
      active.delete(container);
      if (id) removeWidget(api, id);
    }
  };
}

function removeWidget(api: Turnstile | undefined, id: string) {
  try {
    api?.remove(id);
  } catch {
    throw unavailable();
  }
}
