// 让 AI SDK 用我们自己的 gateway()（照旧记账、逐字流回、限时、带缓存），一轮轮叫工具由 SDK 管。
// 不另开一套联网：网站上问模型只有 gateway.ts 一个口子，花了多少一处算得清。
import type { LanguageModelV3, LanguageModelV3Prompt } from "@ai-sdk/provider";
import { ENGINE_MODEL } from "./engine";
import type { gateway, GatewayMessage } from "./gateway";

type Ask = { call: typeof gateway; /** 谁来答；不说就是主模型。 */ model?: string; /** 为了什么叫的，只写进记录。 */ why?: string; /** 这一回带的照片，跟着他这一回发来的那句。 */ images?: string[]; onText?: (piece: string) => void; spent: (usd: number) => void; /** 问不成时，还来不来得及再问一次。 */ again: () => boolean; /** 这一问最多等多久。 */ timeout: () => number };

const textOf = (content: readonly { type: string }[]) => content.flatMap((p) => (p.type === "text" ? [(p as { type: "text"; text: string }).text] : [])).join("\n\n");

export function chatModel({ call, model = ENGINE_MODEL, why = "chat", images = [], onText, spent, again, timeout }: Ask): LanguageModelV3 {
  // 带工具的下一步要把思考记录原样交回。只在这一回里用，不进来往。
  const thought = new Map<string, unknown[]>();
  const said = (t: string) => `said:${t}`;
  let withPhotos = -1;
  const messagesOf = (prompt: LanguageModelV3Prompt): GatewayMessage[] => {
    // 照片一直跟着他发来的那一句。循环里回头看时后面又多了一条，照片挪过去就等于改了前面说过的话，接口会拒收。
    if (withPhotos < 0) withPhotos = prompt.findLastIndex((m) => m.role === "user");
    return prompt.flatMap((m, i): GatewayMessage[] => {
      if (m.role === "user") return [{ role: "user", content: textOf(m.content), ...(i === withPhotos && images.length ? { images } : {}) }];
      if (m.role === "tool") return m.content.map((p) => ({ role: "tool", tool_call_id: p.toolCallId, content: "value" in p.output ? (typeof p.output.value === "string" ? p.output.value : JSON.stringify(p.output.value)) : "" }));
      if (m.role !== "assistant") return [];
      const calls = m.content.flatMap((p) => (p.type === "tool-call" ? [{ id: p.toolCallId, type: "function" as const, function: { name: p.toolName, arguments: JSON.stringify(p.input ?? {}) } }] : []));
      const kept = thought.get(calls[0]?.id ?? said(textOf(m.content)));
      return [{ role: "assistant", content: textOf(m.content) || null, ...(calls.length ? { tool_calls: calls } : {}), ...(kept ? { reasoning_details: kept } : {}) }];
    });
  };
  return {
    specificationVersion: "v3", provider: "fretgone-gateway", modelId: model, supportedUrls: {},
    async doGenerate({ prompt, tools = [] }) {
      const system = prompt.flatMap((m) => (m.role === "system" ? [m.content] : [])).join("\n\n");
      const ask = () => call({ why, system, note: "", messages: messagesOf(prompt), tools: tools.flatMap((t) => (t.type === "function" ? [{ type: "function", function: { name: t.name, description: t.description, parameters: t.inputSchema } }] : [])), model, effort: "high", timeout: timeout(), maxTokens: 20_000, onText }).catch(() => null);
      const r = (await ask()) ?? (again() ? await ask() : null);
      if (!r) throw new Error("no answer from the model");
      spent(r.usd);
      const calls = (r.message.tool_calls ?? []).map((c) => {
        // 断在半截的参数原样带回去，下一次请求会被接口拒收：换成空的，工具会告诉它哪几格是空的。
        let input = "{}";
        try { const x = JSON.parse(c.function.arguments || "{}"); if (x && typeof x === "object" && !Array.isArray(x)) input = JSON.stringify(x); } catch {}
        return { type: "tool-call" as const, toolCallId: c.id, toolName: c.function.name, input };
      });
      // 说话那一步想过的也留着：循环里回头看时它还记得自己为什么这么说（2026-12-28 查出来：只有动工具那几步的留着）。
      const mind = r.thought ?? r.message.reasoning_details;
      if (mind) thought.set(calls[0]?.toolCallId ?? said(r.message.content ?? ""), mind);
      const none = undefined;
      return { content: [...(r.message.content ? [{ type: "text" as const, text: r.message.content }] : []), ...calls], finishReason: calls.length ? "tool-calls" : r.finish === "length" ? "length" : "stop", usage: { inputTokens: { total: none, noCache: none, cacheRead: none, cacheWrite: none }, outputTokens: { total: none, text: none, reasoning: none } }, warnings: [] };
    },
    doStream: () => { throw new Error("text already streams through onText"); },
  };
}
