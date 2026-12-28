// 切段和嵌入：page-parts.ts 用它在长网页里挑最接近问题的几段。
import { noted } from "./call-log";

const MODEL = "alibaba/qwen3-embedding-8b";
const DIM = 512;
const GATEWAY = "https://ai-gateway.vercel.sh/v1";

const authKey = () => process.env.AI_GATEWAY_API_KEY?.trim() || process.env.VERCEL_OIDC_TOKEN?.trim();

/** 按段落切，约一千四百字一段，标题行（“ARTICLE V”“Section 3.2”）跟着下一段走。 */
export function chunk(text: string): string[] {
  const paras = text.replace(/\r/g, "").split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  const out: string[] = [];
  let cur = "";
  for (const p of paras) {
    if (cur && (cur + "\n\n" + p).length > 1400) { out.push(cur); cur = ""; }
    if (p.length > 1800) {
      for (let i = 0; i < p.length; i += 1400) out.push((cur ? cur + "\n\n" : "") + p.slice(i, i + 1400)), (cur = "");
      continue;
    }
    cur = cur ? `${cur}\n\n${p}` : p;
  }
  if (cur) out.push(cur);
  return out;
}

export async function embed(inputs: string[]): Promise<number[][]> {
  const key = authKey();
  if (!key) throw new Error("no key");
  const out: number[][] = [];
  for (let i = 0; i < inputs.length; i += 32) {
    const res = await noted(fetch)(`${GATEWAY}/embeddings`, { method: "POST", headers: { authorization: `Bearer ${key}`, "content-type": "application/json" }, body: JSON.stringify({ model: MODEL, input: inputs.slice(i, i + 32) }), signal: AbortSignal.timeout(30_000) });
    if (!res.ok) throw new Error(`shelf embed ${res.status}`);
    const { data } = (await res.json()) as { data: { embedding: number[] }[] };
    for (const d of data) { const v = d.embedding.slice(0, DIM), n = Math.hypot(...v) || 1; out.push(v.map((x) => x / n)); }
  }
  return out;
}
