import "server-only";

import { GoogleGenAI } from "@google/genai";

import type { InspectionConfig } from "../config";
import type { InspectionEvidence } from "./types";

/**
 * Google lists Search Grounding as free (up to 500 RPD) for this model.
 * Gemini 3.x Search requires the paid API tier even where token inference is
 * free, so keep this reference lookup on the documented free model.
 */
const SEARCH_MODEL = "gemini-2.5-flash-lite";
const SEARCH_TIMEOUT_MS = 20_000;

type GroundingChunk = {
  web?: { title?: string; uri?: string };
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

/** Google Search Grounding through the Gemini API's free-tier model. */
export async function searchReferences(
  config: InspectionConfig,
  rawQuery: string
): Promise<InspectionEvidence> {
  const query = rawQuery.trim().replace(/\s+/g, " ");
  if (query.length < 4 || query.length > 300)
    throw new Error("Search query must be 4–300 characters.");
  if (!config.apiKey) throw new Error("Google AI is not configured.");

  const ai = new GoogleGenAI({
    apiKey: config.apiKey,
    httpOptions: { apiVersion: "v1beta", timeout: SEARCH_TIMEOUT_MS },
  });
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), SEARCH_TIMEOUT_MS);
  let response;
  try {
    response = await ai.models.generateContent({
      model: SEARCH_MODEL,
      contents: `Research this narrow question using Google Search: ${query}`,
      config: {
        abortSignal: controller.signal,
        maxOutputTokens: 900,
        temperature: 0.1,
        systemInstruction: [
          "Use Google Search for the user's research question.",
          "Prefer primary sources: government, statutes, court opinions, recognized standards publishers, and authoritative dictionaries.",
          "Summarize only what the sources support. Distinguish a source's definition from whether it governs an HOA rule; do not give legal advice or infer applicability.",
          "Be concise, state uncertainty, and do not claim sources that were not returned by Search.",
        ].join(" "),
        tools: [{ googleSearch: {} }],
      },
    });
  } catch (error) {
    if (controller.signal.aborted) throw new Error("Google Search timed out.");
    throw error;
  } finally {
    clearTimeout(timeout);
  }

  const sources = extractGroundedSources(
    response.candidates?.[0]?.groundingMetadata?.groundingChunks as
      | GroundingChunk[]
      | undefined
  );
  if (sources.length === 0) {
    throw new Error("Google Search returned no verifiable source URLs.");
  }
  return {
    id: `google-search-${crypto.randomUUID()}`,
    kind: "google_search",
    title: "Google Search Grounding",
    summary: (response.text || "No grounded summary was returned.").slice(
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
