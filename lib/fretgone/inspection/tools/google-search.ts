import "server-only";

import type { InspectionConfig } from "../config";
import type { InspectionEvidence } from "./types";

/** Google documents Search Grounding as supported on Gemini 4 Live's free tier. */
const SEARCH_MODEL = "gemini-4-live";
const SEARCH_TIMEOUT_MS = 20_000;

type GroundingChunk = {
  web?: { title?: string; uri?: string };
};
type LiveSearchMessage = {
  serverContent?: {
    modelTurn?: { parts?: Array<{ text?: string }> };
    outputTranscription?: { text?: string };
    groundingMetadata?: { groundingChunks?: GroundingChunk[] };
    turnComplete?: boolean;
  };
};
type LiveSearchSession = {
  sendClientContent: (payload: unknown) => void;
  close: () => void;
};
type LiveSearchClient = {
  live: {
    connect: (params: {
      model: string;
      config: Record<string, unknown>;
      callbacks: {
        onmessage: (message: LiveSearchMessage) => void;
        onerror: (error: unknown) => void;
      };
    }) => Promise<LiveSearchSession>;
  };
};

/** Extract only HTTPS web sources returned in Google's grounding metadata. */
export function extractGroundedSources(chunks: GroundingChunk[] = []) {
  const seen = new Set<string>();
  return chunks
    .flatMap((chunk) => {
      const url = chunk.web?.uri;
      if (!url) return [];
      try {
        const parsed = new URL(url);
        if (parsed.protocol !== "https:" || seen.has(parsed.href)) return [];
        seen.add(parsed.href);
        return [
          {
            title: (chunk.web?.title || "Source").slice(0, 160),
            url: parsed.href,
            publisher: parsed.hostname,
          },
        ];
      } catch {
        return [];
      }
    })
    .slice(0, 8);
}

/** Google Search Grounding through the Gemini Live API's free-tier model. */
export async function searchReferences(
  config: InspectionConfig,
  rawQuery: string
): Promise<InspectionEvidence> {
  const query = rawQuery.trim().replace(/\s+/g, " ");
  if (query.length < 4 || query.length > 300)
    throw new Error("Search query must be 4–300 characters.");
  if (!config.apiKey) throw new Error("Google AI is not configured.");

  const sdk = await import("@google/genai");
  const ai = new sdk.GoogleGenAI({
    apiKey: config.apiKey,
    httpOptions: { apiVersion: "v1beta" },
  }) as unknown as LiveSearchClient;
  let session: LiveSearchSession | undefined;
  let result: { summary: string; groundingChunks: GroundingChunk[] };
  try {
    result = await new Promise<{
      summary: string;
      groundingChunks: GroundingChunk[];
    }>((resolve, reject) => {
      const textParts: string[] = [];
      const groundingChunks: GroundingChunk[] = [];
      const seenUrls = new Set<string>();
      let settled = false;
      const timeout = setTimeout(() => {
        settled = true;
        session?.close();
        reject(new Error("Google Search timed out."));
      }, SEARCH_TIMEOUT_MS);

      void ai.live
        .connect({
          model: SEARCH_MODEL,
          config: {
            responseModalities: ["AUDIO"],
            outputAudioTranscription: {},
            tools: [{ googleSearch: {} }],
            systemInstruction: {
              parts: [
                {
                  text: [
                    "Use Google Search for the user's research question.",
                    "Prefer primary sources: government, statutes, court opinions, recognized standards publishers, and authoritative dictionaries.",
                    "Summarize only what the sources support. Distinguish a source's definition from whether it governs an HOA rule; do not give legal advice or infer applicability.",
                    "Be concise, state uncertainty, and do not claim sources that were not returned by Search.",
                  ].join(" "),
                },
              ],
            },
            temperature: 0.1,
          },
          callbacks: {
            onmessage(message) {
              if (settled) return;
              const content = message.serverContent;
              if (!content) return;
              const transcript = content.outputTranscription?.text;
              if (transcript) {
                textParts.push(transcript);
              } else {
                for (const part of content.modelTurn?.parts ?? []) {
                  if (part.text) textParts.push(part.text);
                }
              }
              for (const chunk of content.groundingMetadata?.groundingChunks ??
                []) {
                const url = chunk.web?.uri;
                if (url && !seenUrls.has(url)) {
                  seenUrls.add(url);
                  groundingChunks.push(chunk);
                }
              }
              if (content.turnComplete) {
                settled = true;
                clearTimeout(timeout);
                resolve({
                  summary: textParts.join(" ").trim(),
                  groundingChunks,
                });
              }
            },
            onerror(error) {
              if (settled) return;
              settled = true;
              clearTimeout(timeout);
              reject(
                error instanceof Error
                  ? error
                  : new Error("Live search failed.")
              );
            },
          },
        })
        .then((connected) => {
          session = connected;
          if (settled) {
            connected.close();
            return;
          }
          try {
            connected.sendClientContent({
              turns: [
                {
                  role: "user",
                  parts: [
                    {
                      text: `Research this narrow question using Google Search: ${query}`,
                    },
                  ],
                },
              ],
              turnComplete: true,
            });
          } catch (error) {
            settled = true;
            clearTimeout(timeout);
            reject(
              error instanceof Error ? error : new Error("Live search failed.")
            );
          }
        })
        .catch((error: unknown) => {
          if (settled) return;
          settled = true;
          clearTimeout(timeout);
          reject(
            error instanceof Error ? error : new Error("Live search failed.")
          );
        });
    });
  } finally {
    session?.close();
  }
  const sources = extractGroundedSources(result.groundingChunks);
  if (sources.length === 0) {
    throw new Error("Google Search returned no verifiable source URLs.");
  }
  return {
    id: `google-search-${crypto.randomUUID()}`,
    kind: "google_search",
    title: "Google Search Grounding",
    summary: (result.summary || "No grounded summary was returned.").slice(
      0,
      4_000
    ),
    facts: {},
    sources,
    queriedAt: new Date().toISOString(),
    limitations: [
      "Search results are references, not a determination that a definition controls the user's HOA documents.",
    ],
  };
}
