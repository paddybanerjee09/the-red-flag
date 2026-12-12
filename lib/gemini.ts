export const defaultModel = "gemini-3.6-flash";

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
        ...(model === defaultModel && { thinkingConfig: { thinkingLevel: "MINIMAL" } }),
        ...(schema && { responseMimeType: "application/json", responseJsonSchema: schema }),
      },
    }),
  });
  if (!response.ok) throw new Error("Gemini request failed");
  const result = await response.json();
  const candidate = result?.candidates?.[0];
  const parts = candidate?.content?.parts;
  if (!Array.isArray(result?.candidates) || result.candidates.length !== 1 ||
    candidate?.finishReason !== "STOP" || !Array.isArray(parts)) {
    throw new Error("Incomplete Gemini response");
  }
  const output = parts.filter(part => !part?.thought);
  const answer: unknown = output[0]?.text;
  if (output.length !== 1 || typeof answer !== "string" || !answer.trim()) {
    throw new Error("Missing Gemini text");
  }
  return answer.trim();
}
