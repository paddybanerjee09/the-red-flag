export async function readBounded(
  source: Request | Response, max: number, signal: AbortSignal,
  progress?: (received: number) => void, timeoutMs = 10_000,
) {
  const size = source.headers.get("content-length");
  if (!source.body) return;
  if (signal.aborted || (size !== null && (!/^\d+$/.test(size) || Number(size) > max))) {
    void source.body.cancel().catch(() => {});
    return;
  }
  const reader = source.body.getReader();
  const chunks: Uint8Array[] = [];
  let length = 0;
  let expired = false;
  const stop = () => {
    expired = true;
    void reader.cancel().catch(() => {});
  };
  signal.addEventListener("abort", stop, { once: true });
  const timer = setTimeout(stop, timeoutMs);
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      length += value.byteLength;
      progress?.(length);
      if (length > max) {
        stop();
        return;
      }
      chunks.push(value);
    }
    if (!expired && length && (size === null || length === Number(size))) return Buffer.concat(chunks);
  } finally {
    clearTimeout(timer);
    signal.removeEventListener("abort", stop);
    reader.releaseLock();
  }
}
