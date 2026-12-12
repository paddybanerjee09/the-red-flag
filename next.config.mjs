import path from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = path.dirname(fileURLToPath(import.meta.url));

/** @type {import("next").NextConfig} */
const config = {
  agentRules: false,
  outputFileTracingRoot: projectRoot,
};

export default config;
