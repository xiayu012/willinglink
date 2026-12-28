import { noteModel } from "./call-log";

// 带工具的模型调用（Vercel AI Gateway，OpenAI 兼容格式）。系统提示逐字不变，打上缓存断点：目录很长，每一步都重付一遍太贵。
export type ToolCall = { id: string; type: "function"; function: { name: string; arguments: string } };
export type GatewayMessage = { role: "user" | "assistant" | "tool"; content: string | null; /** 一起递给它看的图（data URL）。 */ images?: string[]; tool_calls?: ToolCall[]; tool_call_id?: string; /** 模型的思考记录，带工具的下一步要原样交回。 */ reasoning_details?: unknown[] };
// 2026-12-19 jimmy：五到九美分太贵。Sonnet 5.5 约 5–9 美分一段，Haiku 5.5 和 GPT-6 Luna 单价一样，都约 0.2–0.4。
// 八篇真实帖子对比：Luna 更老实（写完会自己校对、指出断句和不符的地方；过户前四天提醒找过户代理和律师；门弹簧崩了提醒先别开门），
// Haiku 会描述自己没看到的信。所以用 Luna。
export const BRAIN_MODEL = process.env.FRETGONE_BRAIN_MODEL?.trim() || "openai/gpt-6-luna";

type Usage = { cost?: number };
type Chunk = { choices?: { delta?: { reasoning_details?: { index?: number; type?: string; text?: string; signature?: string; data?: string }[]; content?: string | null; tool_calls?: { index?: number; id?: string; function?: { name?: string; arguments?: string } }[] } }[]; usage?: Usage; error?: { message?: string } };

/** 带图的消息换成接口认的分段格式。 */
export function withImages<M extends { content: string | null; images?: string[] }>({ images, ...m }: M) {
  return images?.length ? { ...m, content: [{ type: "text", text: m.content ?? "" }, ...images.map((url) => ({ type: "image_url", image_url: { url } }))] } : m;
}

/** 逐字流回：onText 每收到一小段就叫一次，人不用对着空白等。 */
export async function gateway({ system, note, messages, tools, model = BRAIN_MODEL, onText, urgent = false, json = false, timeout = 50_000, maxTokens = 4000, effort, toolChoice, why }: { /** 为了什么叫的，只写进记录（call-log.ts）。 */ why?: string; /** 思考力度。 */ effort?: string; urgent?: boolean; json?: boolean; timeout?: number; maxTokens?: number; system: string; note: string; messages: GatewayMessage[]; tools: unknown[]; model?: string; onText?: (piece: string) => void; /** 指定必须调的那个工具。 */ toolChoice?: string }): Promise<{ message: GatewayMessage; usd: number; /** “length”：写到上限被截断了。 */ finish?: string; /** 这一问想过的，原样。 */ thought?: unknown[] } | null> {
  const key = process.env.AI_GATEWAY_API_KEY?.trim() || process.env.VERCEL_OIDC_TOKEN?.trim();
  if (!key) return null;
  const answered = noteModel({ name: model, why, system, note, messages, tools });
  let content = "";
  try {
    const res = await fetch("https://ai-gateway.vercel.sh/v1/chat/completions", {
      method: "POST",
      headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
      body: JSON.stringify({
        model,
        max_tokens: maxTokens,
        ...(json ? { response_format: { type: "json_object" } } : {}),
        stream: true,
        stream_options: { include_usage: true },
        // 系统提示拆成两段时缓存不生效（2026-12-19 实测写入 0）：所以日期和渠道放进第一句用户消息，系统提示一字不变。
        messages: [...(system ? [{ role: "system", content: system }] : []), ...messages.map((m, i) => (i === 0 && note ? { ...m, content: `[${note}]\n${m.content}` } : m)).map(withImages)],
        providerOptions: { gateway: { caching: "auto" } },
        ...(tools.length ? { tools } : {}),
        ...(toolChoice ? { tool_choice: { type: "function", function: { name: toolChoice } } } : {}),
        ...(effort ? { reasoning: { effort } } : {}),
      }),
      signal: AbortSignal.timeout(timeout),
    });
    if (!res.ok || !res.body) throw new Error(`gateway ${res.status} ${(await res.text()).slice(0, 200)}`);
    let usage: Usage = {};
    const calls: ToolCall[] = [];
    const thought: Record<string, unknown>[] = [];
    let finish = "";
    const read = (raw: string) => {
      const l = raw.trim();
      if (!l.startsWith("data:") || l === "data: [DONE]") return;
      const d = JSON.parse(l.slice(5)) as Chunk;
      if (d.error) throw new Error(d.error.message ?? "stream error");
      if (d.usage) usage = d.usage;
      const delta = d.choices?.[0]?.delta;
      finish = (d.choices?.[0] as { finish_reason?: string } | undefined)?.finish_reason || finish;
      if (delta?.content) {
        content += delta.content;
        onText?.(delta.content);
      }
      // 思考记录分段流回：同一段的文字接起来，签名原样收着。
      for (const r of delta?.reasoning_details ?? []) {
        const at = r.index ?? 0;
        const kept = (thought[at] ??= {});
        const before = String(kept.text ?? "");
        Object.assign(kept, r);
        if (r.text !== undefined) kept.text = before + r.text;
      }
      for (const c of delta?.tool_calls ?? []) {
        const at = c.index ?? 0;
        calls[at] ??= { id: "", type: "function", function: { name: "", arguments: "" } };
        if (c.id) calls[at].id = c.id;
        if (c.function?.name) calls[at].function.name = c.function.name;
        calls[at].function.arguments += c.function?.arguments ?? "";
      }
    };
    const decoder = new TextDecoder();
    const reader = res.body.getReader();
    let rest = "";
    for (;;) {
      const { done, value } = await reader.read();
      rest += done ? decoder.decode() : decoder.decode(value, { stream: true });
      const lines = rest.split("\n");
      rest = done ? "" : (lines.pop() ?? "");
      for (const l of lines) read(l);
      if (done) break;
    }
    const tool_calls = calls.filter(Boolean).map((c) => ({ ...c, function: { ...c.function, arguments: c.function.arguments || "{}" } }));
    // 说完话顺手做了个动作，下一步常常就没有话可补了（2026-12-20 实测：整条回复因此作废）。正常收尾的空回复照样交回去。
    if (!content && !tool_calls.length && !finish) throw new Error("empty reply");
    const usd = Number(usage.cost ?? 0);
    answered({ content, tool_calls, usd });
    // thought：这一问想过的，说完话那一步的也在里面。message 里只有带工具的才放，因为最后那句会存进会话。
    return { usd, ...(finish ? { finish } : {}), ...(thought.length ? { thought: thought.filter(Boolean) } : {}), message: { role: "assistant", content: content || null, ...(tool_calls.length ? { tool_calls } : {}), ...(thought.length && tool_calls.length ? { reasoning_details: thought.filter(Boolean) } : {}) } };
  } catch (error) {
    answered({ content, error: error instanceof Error ? error.message : "unknown" });
    console.warn("Brain model failed", error instanceof Error ? error.message.slice(0, 260) : "unknown");
    return null;
  }
}
