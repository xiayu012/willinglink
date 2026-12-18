import { AsyncLocalStorage } from "node:async_hooks";

// 一段对话花了多少钱（2026-12-18 jimmy：统计一个用户从开始到对话结束多少钱）。
// 一次请求里所有模型调用把自己的花费记到这里，接口最后取总数。只在服务器上用。
// usd = 全部调用按牌价算的钱；paid = 其中走付费线路（AI Gateway）真实扣的钱。Gemini 直连那部分是按牌价估的。
export type Meter = { usd: number; paid: number; calls: number };
const store = new AsyncLocalStorage<Meter>();

export async function metered<T>(fn: () => Promise<T>): Promise<{ value: T } & Meter> {
  const m: Meter = { usd: 0, paid: 0, calls: 0 };
  const value = await store.run(m, fn);
  return { value, ...m };
}
export function charge(usd: number, paid = false) {
  const m = store.getStore();
  if (!m || !Number.isFinite(usd) || usd < 0) return;
  m.usd += usd;
  if (paid) m.paid += usd;
  m.calls += 1;
}

// Gemini 直连的牌价（美元 / 百万 token，2026-12-18 查 AI Gateway 的价目表）。不认识的型号按贵的那档算。
const GEMINI_PRICE: Record<string, { in: number; out: number }> = {
  "gemini-3.5-flash-lite": { in: 0.3, out: 2.5 },
  "gemini-3.1-flash-lite": { in: 0.25, out: 1.5 },
};
export function chargeGemini(model: string, usage: { promptTokenCount?: number; candidatesTokenCount?: number; thoughtsTokenCount?: number } | undefined) {
  if (!usage) return;
  const p = GEMINI_PRICE[model] ?? GEMINI_PRICE["gemini-3.5-flash-lite"];
  charge(((usage.promptTokenCount ?? 0) * p.in + ((usage.candidatesTokenCount ?? 0) + (usage.thoughtsTokenCount ?? 0)) * p.out) / 1e6);
}
