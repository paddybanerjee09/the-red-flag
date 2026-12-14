import path from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = path.dirname(fileURLToPath(import.meta.url));

/** @type {import("next").NextConfig} */
const config = {
  agentRules: false,
  // Keep builds from writing an upgrade block into AGENTS.md.
  experimental: { agentUpgrade: false },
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
