import path from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = path.dirname(fileURLToPath(import.meta.url));

/** @type {import("next").NextConfig} */
const config = {
  agentRules: false,
  outputFileTracingRoot: projectRoot,
  outputFileTracingIncludes: {
    "/api/photo": [
      "./public/assets/demos/*.webp", "./lib/photo/decode.mjs",
      "./node_modules/sharp/**/*", "./node_modules/@img/**/*",
      "./node_modules/detect-libc/**/*", "./node_modules/semver/**/*",
    ],
  },
};

export default config;
