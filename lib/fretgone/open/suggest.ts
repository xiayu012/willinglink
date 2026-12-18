import { GoogleGenAI } from "@google/genai";
import { fallbackThink, FEATURES } from "./assistant";
import { generateWithRetry } from "./gemini-call";

// 首页搜索框背后的那一个（2026-12-18 jimmy：搜索框的 AI 和右下角的聊天 AI 互相独立；搜索框直接简短吐出功能，让用户看要不要选）。
// 它不聊天、不评判、不给建议、不回答问题：只从我们已有的功能里挑最对路的几个，原样给出功能名和那一句说明，选不选由用户。
// 模型只负责排名（给 id）；名字、说明、链接全由代码从功能清单里取，不会编造功能。
export type Suggestion = { id: string; title: string; what: string; href: string };

const OFFERED = FEATURES.filter((f) => f.id !== "letters");
const IDS = OFFERED.map((f) => f.id) as string[];
const MAX = 3;

const SYSTEM = `A person describes their situation with an HOA, in their own words. Pick which of these site features fit it best, best first, at most ${MAX}. Pick a feature only when it clearly fits what they want to do; if none clearly fits, pick free-letter. The person may be a homeowner, a board member or a manager: pick what serves their role. Do not explain, advise or judge; return ids only.

Features:
${OFFERED.map((f) => `- ${f.id}: ${f.title}: ${f.what}`).join("\n")}`;

const toSuggestions = (ids: unknown): Suggestion[] => {
  const seen = new Set<string>();
  const out: Suggestion[] = [];
  for (const id of Array.isArray(ids) ? ids : []) {
    const f = OFFERED.find((x) => x.id === id);
    if (!f || seen.has(f.id)) continue;
    seen.add(f.id);
    out.push({ id: f.id, title: f.title, what: f.what, href: f.href });
    if (out.length === MAX) break;
  }
  return out;
};

/** 没有模型（或模型出错）时：用关键词那条路挑一个，挑不出就给“自己写信”。 */
export function suggestFallback(text: string): Suggestion[] {
  const b = fallbackThink(text);
  const id = b.feature ?? (b.facts.flow as string | undefined);
  return toSuggestions([id, "free-letter"]);
}

export async function suggest(text: string): Promise<Suggestion[]> {
  const message = text.trim().slice(0, 2000);
  if (!message) return [];
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (apiKey) {
    try {
      const res = await generateWithRetry(
        new GoogleGenAI({ apiKey }),
        {
          model: process.env.FRETGONE_AGENT_MODEL?.trim() || "gemini-3.5-flash-lite",
          contents: JSON.stringify({ message }),
          config: {
            systemInstruction: SYSTEM,
            responseMimeType: "application/json",
            responseJsonSchema: { type: "object", properties: { features: { type: "array", items: { type: "string", enum: IDS } } }, required: ["features"] },
            maxOutputTokens: 120,
          },
        },
        10_000,
      );
      const picked = toSuggestions((JSON.parse(res.text ?? "null") as { features?: unknown } | null)?.features);
      if (picked.length) return picked;
    } catch (error) {
      console.warn("Suggest model failed", error instanceof Error ? error.message.slice(0, 120) : "unknown");
    }
  }
  return suggestFallback(message);
}
