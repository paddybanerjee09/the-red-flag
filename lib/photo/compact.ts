// Compact and offline writers now use the same numbered observations and
// closed branch schema. No lossy expansion or default writing on either path.
export const compactEffort = "xhigh";
export { replySchema as compactSchema, validateReply as expandCompact } from "./reply.ts";
