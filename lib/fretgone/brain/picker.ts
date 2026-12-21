// 挑功能进购物车（2026-12-21 jimmy：挑功能和讲解分开，“并行”）：只做判断、不聊天的模型逐个判每个功能对不对题，
// 挑出来的一定进购物车；聊天的 AI 只管讲。原来靠它自己记得亮按钮，常常忘，或者只在嘴上说。
export type Pickable = { id: string; title: string; what: string; pickNote?: string };

// 2026-12-21 拿我们自己的 12 道题比过六个（jimmy：别只认 Jev）：这一个 12 题全中、没挑错一次，也最省；
// Jev 1.16 全中但挑错 1–3 个，谷歌 Gemini Decision 2 漏 1 题、贵五倍。换模型前重跑同样的题。
const MODEL = process.env.FRETGONE_PICK_MODEL?.trim() || "perplexity/pplx-decider-v1.3";
const URL = "https://ai-gateway.vercel.sh/v1/decisions";
/** 低于这个把握不进车；最多三样，多了又成了让人自己挑。 */
export const MIN = 0.7;
export const MOST = 3;

export async function pickFeatures(said: string, features: Pickable[], { request = fetch, key = process.env.AI_GATEWAY_API_KEY?.trim() || process.env.VERCEL_OIDC_TOKEN?.trim(), min = MIN } = {}): Promise<{ ids: string[]; top: string; usd: number; ok?: boolean }> {
  const none = { ids: [], top: "", usd: 0 };
  if (!key || !said.trim()) return none;
  try {
    const questions = features.map((f) => ({ type: "predicate", name: f.id, instructions: `This tool of ours: "${f.title}". ${f.what}${f.pickNote ? `\nImportant limit, answer no outside it: ${f.pickNote}` : ""}\nIs this one of the two or three tools a sensible shop assistant would hand this person for what they are asking right now? Answer no for general follow-ups that fit almost any dispute, such as meetings, mediation or court, and for tools about a different kind of problem. Go by what they say last: it corrects and overrides what they said earlier, and a tool they turned down does not count.` }));
    const res = await request(URL, { method: "POST", headers: { authorization: `Bearer ${key}`, "content-type": "application/json" }, body: JSON.stringify({ model: MODEL, input: said.slice(-6000), questions }), signal: AbortSignal.timeout(8000) });
    if (!res.ok) throw new Error(`picker ${res.status} ${(await res.text()).slice(0, 200)}`);
    const got = (await res.json()) as { answers?: { name: string; probability?: number }[]; provider_metadata?: { gateway?: { cost?: string } } };
    const ranked = (got.answers ?? []).map((a) => [a.name, a.probability ?? 0] as const).sort((a, b) => b[1] - a[1]);
    // top 只记进日志，用来调门槛。
    const water = ranked.some(([id, p]) => p >= min && (id === "neighbor-leak" || id === "emergency"));
    return { ok: true, ids: ranked.filter(([id, p]) => p >= min && !(water && id === "water-start")).slice(0, MOST).map(([id]) => id), top: ranked.slice(0, 6).map(([id, p]) => `${id} ${p.toFixed(2)}`).join(", "), usd: Number(got.provider_metadata?.gateway?.cost ?? 0) || 0 };
  } catch (e) {
    console.warn("picker failed", e instanceof Error ? e.message.slice(0, 300) : "unknown");
    return none;
  }
}
