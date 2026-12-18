import type { GoogleGenAI } from "@google/genai";
import { chargeGemini } from "./meter";

// 2026-12-17 线上日志：聊天里偶发“写不出来”，原因是 Gemini 返回 503（高需求）和一次 429（额度），不是我们的检查太严。
// 这里统一：同一个便宜档模型重试一次（只对 503/500），再换同样便宜档的备用模型；每次都用新的超时信号，总时间封顶，免得拖过函数时限。
// 备用模型也必须是便宜档（FRETGONE_AGENT_FALLBACK_MODEL 可改）。
const RETRYABLE = /\b(404|429|500|502|503|504)\b|high demand|unavailable|quota|overloaded|aborted|timed? ?out|no longer available/i;
type Params = Parameters<GoogleGenAI["models"]["generateContent"]>[0];
type Result = Awaited<ReturnType<GoogleGenAI["models"]["generateContent"]>>;
type Client = { models: { generateContent: (p: Params) => Promise<Result> } };

export const isRetryable = (error: unknown) => RETRYABLE.test(error instanceof Error ? error.message : String(error));
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function generateWithRetry(client: Client, params: Params, timeoutMs: number, budgetMs = 26_000): Promise<Result> {
  const fallback = process.env.FRETGONE_AGENT_FALLBACK_MODEL?.trim() || "gemini-3.1-flash-lite";
  // 第一次最多等 14 秒：卡住的请求不能把总预算吃光，后面还要留给重试和备用模型。
  const plan: { model: string; wait: number }[] = [{ model: String(params.model), wait: 0 }, { model: String(params.model), wait: 700 }];
  if (fallback && fallback !== params.model) plan.push({ model: fallback, wait: 0 });
  const started = Date.now();
  let last: unknown;
  for (const step of plan) {
    if (step.wait) await sleep(step.wait);
    const left = budgetMs - (Date.now() - started);
    if (left < 1500) break;
    try {
      const res = await client.models.generateContent({ ...params, model: step.model, config: { ...params.config, abortSignal: AbortSignal.timeout(Math.min(timeoutMs, left, step === plan[0] ? 14_000 : left)) } });
      // 记下这次调用按牌价的花费（lib/fretgone/open/meter.ts），用来统计一段对话多少钱。
      chargeGemini(step.model, res.usageMetadata);
      return res;
    } catch (error) {
      last = error;
      if (!isRetryable(error)) throw error;
    }
  }
  throw last ?? new Error("Gemini unavailable");
}
