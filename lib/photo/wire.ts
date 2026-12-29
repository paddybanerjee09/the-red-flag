import { validateReply } from "./reply.ts";

// Decode the provider contract before either the independent editor or
// browser can see any story content.
export const decodeWriter = validateReply;
