import { realpathSync, statSync } from "node:fs";
import { basename, dirname, isAbsolute, join, normalize } from "node:path";
import { detectBatch } from "./face-worker.mjs";

// Only server configuration can choose the interpreter. Do not search PATH,
// invoke a shell, or resolve a POSIX venv symlink to its system Python target.
function virtualPython(path) {
  if (typeof path !== "string" || !isAbsolute(path) || path.startsWith("//")) return false;
  const windows = process.platform === "win32";
  if (windows && !/^[A-Za-z]:[\\/]/.test(path)) return false;
  const bin = dirname(path);
  const venv = dirname(bin);
  if (windows
    ? basename(bin).toLowerCase() !== "scripts" || basename(path).toLowerCase() !== "python.exe"
    : basename(bin) !== "bin" || !/^python(?:3(?:\.\d+)?)?$/.test(basename(path))) return false;
  try {
    const executable = realpathSync.native(path);
    if (windows && !/^[A-Za-z]:[\\/]/.test(executable)) return false;
    return statSync(path).isFile() && statSync(join(venv, "pyvenv.cfg")).isFile();
  } catch {
    return false;
  }
}

/**
 * @param {string} pythonExecutable Absolute local virtual-environment interpreter.
 * @returns {(images: readonly Buffer[], signal: AbortSignal) => Promise<unknown>}
 */
export function createPersonalDetector(pythonExecutable) {
  if (!virtualPython(pythonExecutable)) throw Error("A local Python virtual environment is required.");
  const python = normalize(pythonExecutable);
  return (images, signal) => detectBatch(python, images, signal);
}
