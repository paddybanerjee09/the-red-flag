import path from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = path.dirname(fileURLToPath(import.meta.url));

/** @type {import("next").NextConfig} */
const config = {
  agentRules: false,
  // Keep builds from writing an upgrade block into AGENTS.md.
  experimental: { agentUpgrade: false },
  // Both local workers request this large binary at the same time. Compressing
  // it on every loopback request can consume the whole face-check deadline.
  // Preserve ordinary compression on other hosts and revalidate on each load.
  async headers() {
    return [{
      source: "/wasm/vision_wasm_internal.wasm",
      has: [{ type: "header", key: "host", value: "(?:localhost|127[.]0[.]0[.]1|\\[::1\\])(?::[0-9]+)?" }],
      headers: [{ key: "Cache-Control", value: "public, max-age=0, must-revalidate, no-transform" }],
    }];
  },
  outputFileTracingRoot: projectRoot,
  outputFileTracingIncludes: {
    "/api/photo": [
      "./lib/photo/decode.mjs",
      "./node_modules/sharp/**/*", "./node_modules/@img/**/*",
      "./node_modules/detect-libc/**/*", "./node_modules/semver/**/*",
    ],
  },
};

export default config;
