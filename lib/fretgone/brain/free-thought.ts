// 先想，再干活（jimmy 2026-12-26：“光靠大模型自己的聪明智慧，能不能意识到关键点，然后再去采用轮子”“完全可以用多个模型做多种事情”）。
// 第一个模型只看他的话：没有说明、没有功能、没有法条。它想到的交给网站 AI 参考，由网站 AI 去查法条、挑功能、写信。
// 起因：同样六个帖子，光把帖子给 Haiku 想到 5 个关键点，带着我们全套说明的只想到 4 个。
// 现在只有团队测试带 thinker 才走。
import { gateway } from "./gateway";

/** 能试的几个（jimmy：便宜的随便试，不要 Opus 那一档）。 */
export const THINKERS: Record<string, string> = { haiku: "anthropic/claude-haiku-5.5", terra: "openai/gpt-6.1-terra", sonnet: "anthropic/claude-sonnet-5.6", luna: "openai/gpt-6-luna", gemini: "google/gemini-3.8-flash" };

export function freeThought(name: unknown, call: typeof gateway = gateway) {
  const model = typeof name === "string" && Object.hasOwn(THINKERS, name) ? THINKERS[name] : undefined;
  if (!model) return undefined;
  return async (said: string) => {
    const got = await call({ system: "", note: "", messages: [{ role: "user", content: said }], tools: [], model, timeout: 60_000, maxTokens: 6000 });
    return { text: String(got?.message.content ?? "").trim().slice(0, 9000), usd: got?.usd ?? 0 };
  };
}
