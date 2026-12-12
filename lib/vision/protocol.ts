import type { Analysis, Connections } from "./types";

export type Reply =
  | { type: "ready"; connections: Connections }
  | { type: "complete"; result: Omit<Analysis, "connections"> }
  | { type: "error"; message: string; fatal: boolean };
