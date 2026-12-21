// 挑功能进购物车（2026-12-21 jimmy：挑功能和讲解分开，“并行”）：只做判断、不聊天的模型 Jev 逐个判每个功能对不对题，
// 挑出来的一定进购物车；聊天的 AI 只管讲。原来靠它自己记得亮按钮，常常忘，或者只在嘴上说。
export type Pickable = { id: string; title: string; what: string; pickNote?: string };

const URL = "https://ai-gateway.vercel.sh/typesafe/v1/systemone";
/** 低于这个把握不进车；最多三样，多了又成了让人自己挑。 */
export const MIN = 0.6;
export const MOST = 3;

export async function pickFeatures(said: string, features: Pickable[], { request = fetch, key = process.env.AI_GATEWAY_API_KEY?.trim() || process.env.VERCEL_OIDC_TOKEN?.trim(), min = MIN } = {}): Promise<{ ids: string[]; top: string; usd: number; ok?: boolean }> {
  const none = { ids: [], top: "", usd: 0 };
  if (!key || !said.trim()) return none;
  try {
    const questions = Object.fromEntries(features.map((f) => [f.id, { type: "noul", instructions: `This tool of ours: "${f.title}". ${f.what}${f.pickNote ? ` ${f.pickNote}` : ""}\nWould using it now move this person's own matter forward? Go by what they say last: it corrects and overrides what they said earlier, and a tool they turned down does not count.` }]));
    const res = await request(URL, { method: "POST", headers: { authorization: `Bearer ${key}`, "content-type": "application/json" }, body: JSON.stringify({ model: "typesafe-ai/jev", state: said.slice(-6000), questions }), signal: AbortSignal.timeout(8000) });
    if (!res.ok) throw new Error(`jev ${res.status} ${(await res.text()).slice(0, 200)}`);
    const got = (await res.json()) as { answers?: Record<string, { noul?: number }>; provider_metadata?: { gateway?: { cost?: string } } };
    const ranked = Object.entries(got.answers ?? {}).map(([id, a]) => [id, a.noul ?? 0] as const).sort((a, b) => b[1] - a[1]);
    // top 只记进日志，用来调门槛。
    return { ok: true, ids: ranked.filter(([, p]) => p >= min).slice(0, MOST).map(([id]) => id), top: ranked.slice(0, 6).map(([id, p]) => `${id} ${p.toFixed(2)}`).join(", "), usd: Number(got.provider_metadata?.gateway?.cost ?? 0) || 0 };
  } catch (e) {
    console.warn("picker failed", e instanceof Error ? e.message.slice(0, 300) : "unknown");
    return none;
  }
}
