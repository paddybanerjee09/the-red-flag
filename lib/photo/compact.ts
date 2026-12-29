// Compact and offline writers now use the same numbered observations and
// closed branch schema. No lossy expansion or default writing on either path.
export const compactEffort = "xhigh";
export { replySchema as compactSchema } from "./reply.ts";
export { decodeWriter as expandCompact } from "./wire.ts";
