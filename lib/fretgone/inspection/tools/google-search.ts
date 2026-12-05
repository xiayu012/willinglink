import "server-only";

import type { InspectionConfig } from "../config";
import type { InspectionEvidence } from "./types";

type SearchResult = {
  text?: () => string | undefined;
  candidates?: Array<{
    groundingMetadata?: {
      groundingChunks?: Array<{ web?: { title?: string; uri?: string } }>;
    };
  }>;
};
type SearchClient = {
  models: {
    generateContent: (args: Record<string, unknown>) => Promise<SearchResult>;
  };
};

/** Google Search Grounding, invoked only through the registered Live tool. */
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
  }) as unknown as SearchClient;
  const result = await ai.models.generateContent({
    model: "gemini-3.8-flash",
    contents: [
      {
        role: "user",
        parts: [
          {
            text: [
              `Research this narrow question: ${query}`,
              "Use Google Search Grounding. Prefer primary sources: government, statutes, court opinions, recognized standards publishers, and authoritative dictionaries.",
              "Summarize only what the sources support. Distinguish a source's own definition from whether it governs an HOA rule; do not give legal advice or infer applicability.",
              "Keep the summary concise and include uncertainties. The application will retain grounding source URLs separately.",
            ].join("\n"),
          },
        ],
      },
    ],
    config: {
      tools: [{ googleSearch: {} }],
      temperature: 0.1,
      maxOutputTokens: 700,
    },
  });
  const sources = (result.candidates ?? [])
    .flatMap((candidate) => candidate.groundingMetadata?.groundingChunks ?? [])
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
  return {
    id: `google-search-${crypto.randomUUID()}`,
    kind: "google_search",
    title: "Google Search Grounding",
    summary: (result.text?.() || "No grounded summary was returned.").slice(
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
