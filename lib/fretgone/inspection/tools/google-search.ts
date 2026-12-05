import "server-only";

import type { InspectionConfig } from "../config";
import type { InspectionEvidence } from "./types";

type LiveSearchMessage = {
  serverContent?: {
    modelTurn?: { parts?: Array<{ text?: string }> };
    outputTranscription?: { text?: string };
    groundingMetadata?: {
      groundingChunks?: Array<{ web?: { title?: string; uri?: string } }>;
      webSearchQueries?: string[];
    };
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

/** Google Search Grounding through Gemini Live's free-tier supported tool. */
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
  const responsePromise = new Promise<{
    summary: string;
    groundingChunks: Array<{ web?: { title?: string; uri?: string } }>;
  }>((resolve, reject) => {
    const textParts: string[] = [];
    const groundingChunks: Array<{
      web?: { title?: string; uri?: string };
    }> = [];
    const seenUrls = new Set<string>();
    let settled = false;
    const timeout = setTimeout(() => {
      settled = true;
      session?.close();
      reject(new Error("Google Search timed out."));
    }, 16_000);
    void ai.live
      .connect({
        model: config.liveModel,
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
            const serverContent = message.serverContent;
            if (!serverContent) return;
            const transcript = serverContent.outputTranscription?.text;
            if (transcript) {
              textParts.push(transcript);
            } else {
              for (const part of serverContent.modelTurn?.parts ?? []) {
                if (part.text) textParts.push(part.text);
              }
            }
            for (const chunk of serverContent.groundingMetadata
              ?.groundingChunks ?? []) {
              const url = chunk.web?.uri;
              if (url && !seenUrls.has(url)) {
                seenUrls.add(url);
                groundingChunks.push(chunk);
              }
            }
            if (serverContent.turnComplete) {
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
              error instanceof Error ? error : new Error("Live search failed.")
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
  let result: Awaited<typeof responsePromise>;
  try {
    result = await responsePromise;
  } finally {
    session?.close();
  }
  const sources = result.groundingChunks
    .flatMap((chunk) => {
      const url = chunk.web?.uri;
      if (!url) return [];
      try {
        if (new URL(url).protocol !== "https:") return [];
      } catch {
        return [];
      }
      return [
        {
          title: (chunk.web?.title || "Source").slice(0, 160),
          url,
          publisher: new URL(url).hostname,
        },
      ];
    })
    .filter(
      (source, index, all) =>
        all.findIndex((item) => item.url === source.url) === index
    )
    .slice(0, 8);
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
    limitations: sources.length
      ? [
          "Search results are references, not a determination that a definition controls the user's HOA documents.",
        ]
      : [
          "No grounded source URLs were returned; this search cannot support a source-based conclusion.",
        ],
  };
}
