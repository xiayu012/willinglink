// 只判断、不聊天的模型（网关 /v1/decisions）的公用调用：一次请求问多条是非题，8 秒超时；超时或 5xx 再问一次，别的（401/402 等）问一次就算。
// 问话是给模型读的字，写在各自的调用处，新增或改动先问 jimmy。花费交回给调用方记进这一轮的账。
import { noted } from "./call-log";

const URL = "https://ai-gateway.vercel.sh/v1/decisions";
export const JUDGE_MODEL = process.env.FRETGONE_JUDGE_MODEL?.trim() || "google/gemini-decision-2";

/** p 按题目顺序给每条“是”的概率；null 是没问成（网关报错、超时、缺答案），调用方按没核对处理。 */
export type Judged = { p: number[] | null; usd: number };

export async function judge(input: string, questions: string[], { request = fetch, key = process.env.AI_GATEWAY_API_KEY?.trim() || process.env.VERCEL_OIDC_TOKEN?.trim(), model = JUDGE_MODEL } = {}): Promise<Judged> {
  if (!questions.length) return { p: [], usd: 0 };
  let usd = 0;
  for (let tries = 0; ; tries++) try {
    if (!key) throw new Error("no gateway key");
    const res = await noted(request)(URL, { method: "POST", headers: { authorization: `Bearer ${key}`, "content-type": "application/json" }, body: JSON.stringify({ model, input, questions: questions.map((instructions, i) => ({ type: "predicate", name: `s${i}`, instructions })) }), signal: AbortSignal.timeout(8000) });
    if (!res.ok) throw Object.assign(new Error(`${res.status} ${(await res.text()).slice(0, 200)}`), { again: res.status >= 500 });
    const got = (await res.json()) as { answers?: { name: string; probability?: number }[]; provider_metadata?: { gateway?: { cost?: string } } };
    usd = Number(got.provider_metadata?.gateway?.cost ?? 0) || 0;
    const byName = new Map((got.answers ?? []).map((a) => [a.name, a.probability]));
    const p = questions.map((_, i) => byName.get(`s${i}`));
    if (p.some((x) => typeof x !== "number")) throw new Error("questions left unanswered");
    return { p: p as number[], usd };
  } catch (e) {
    console.warn("judge failed", e instanceof Error ? e.message.slice(0, 300) : "unknown");
    if (tries === 0 && ((e as { again?: boolean }).again || (e as Error).name === "TimeoutError")) continue;
    return { p: null, usd };
  }
}
