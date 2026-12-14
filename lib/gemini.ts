export const defaultModel = "gemma-4-31b-it";

export type GeminiConfig = {
  key?: string;
  model: string;
  transport?: typeof fetch;
};

type Generation = {
  instructions: string;
  text: string;
  signal: AbortSignal;
  maxOutputTokens: number;
  image?: { mime: string; bytes: Buffer };
  schema?: object;
};

// One stateless server request. Keep the key out of URLs, bodies and errors.
export async function generateText(
  { key, model, transport = fetch }: GeminiConfig,
  { instructions, text, signal, maxOutputTokens, image, schema }: Generation,
) {
  if (!key) throw new Error("Gemini is unavailable");
  const endpoint = "https://generativelanguage.googleapis.com/v1beta/models/" + encodeURIComponent(model);
  const response = await transport(endpoint + ":generateContent", {
    method: "POST", redirect: "error", cache: "no-store", signal,
    headers: { "x-goog-api-key": key, "Content-Type": "application/json" },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: instructions }] },
      contents: [{ role: "user", parts: [
        { text },
        ...(image ? [{ inlineData: { mimeType: image.mime, data: image.bytes.toString("base64") } }] : []),
      ] }],
      generationConfig: {
        maxOutputTokens,
        ...((model === defaultModel || model.startsWith("gemma-4")) && { thinkingConfig: { thinkingLevel: "MINIMAL" } }),
        ...(schema && { responseMimeType: "application/json", responseJsonSchema: schema }),
      },
    }),
  });
  if (!response.ok) {
    // Google's error status and message only; they never contain the key or the request.
    const error = await response.json().catch(() => undefined) as
      { error?: { status?: string; message?: string } } | undefined;
    const detail = [error?.error?.status, error?.error?.message?.slice(0, 200)].filter(Boolean).join(": ");
    throw new Error(`Gemini returned HTTP ${response.status}` + (detail ? ` (${detail})` : ""));
  }
  const result = await response.json();
  const candidate = result?.candidates?.[0];
  const parts = candidate?.content?.parts;
  if (!Array.isArray(result?.candidates) || result.candidates.length !== 1 ||
    candidate?.finishReason !== "STOP" || !Array.isArray(parts)) {
    const why = result?.promptFeedback?.blockReason ?? candidate?.finishReason ?? "no candidate";
    throw new Error(`Incomplete Gemini response (${why})`);
  }
  const output = parts.filter(part => !part?.thought);
  const answer: unknown = output[0]?.text;
  if (output.length !== 1 || typeof answer !== "string" || !answer.trim()) {
    throw new Error("Missing Gemini text");
  }
  return answer.trim();
}

// Gemma treats the response schema as a suggestion and sometimes wraps the
// object in a code fence or a sentence. Take the outermost object; the strict
// parsers that follow still validate every field.
export function parseJson(text: string): unknown {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start < 0 || end < start) {
    throw new SyntaxError(`the model returned no JSON object (${text.length} characters)`);
  }
  try {
    return JSON.parse(text.slice(start, end + 1));
  } catch {
    throw new SyntaxError(`the model returned malformed JSON (${text.length} characters)`);
  }
}
