// 信出口把关里“他说过没有”这一问（2026-12-24 电脑串试出：词面比对 41 句对 30，这个判断模型对 41）。
// 只判断、不聊天。一封回话的句子一次问完。下面两段给模型读的字照电脑串的试验脚本，改动要先问 jimmy。
const MODEL = process.env.FRETGONE_JUDGE_MODEL?.trim() || "google/gemini-decision-2";
const URL = "https://ai-gateway.vercel.sh/v1/decisions";
const Q = "This sentence claims that something already happened, or claims a fact about the person, that they did not say and that does not follow from what they said. A request, a wish, a promise, an acknowledgement or a statement of law is not such a claim.";

/** ok 为 false：没核对成（网关报错、超时、缺答案），信照出，要告诉他没核对过。不重试。 */
export type Verdict = { flagged: Set<string>; usd: number; ok: boolean };

export async function judgeSentences(said: string, list: string[], { request = fetch, key = process.env.AI_GATEWAY_API_KEY?.trim() || process.env.VERCEL_OIDC_TOKEN?.trim() } = {}): Promise<Verdict> {
  if (!list.length) return { flagged: new Set(), usd: 0, ok: true };
  let usd = 0;
  try {
    if (!key) throw new Error("no gateway key");
    const questions = list.map((s, i) => ({ type: "predicate", name: `s${i}`, instructions: `Sentence in a letter written for them: "${s}"\n${Q}` }));
    const res = await request(URL, { method: "POST", headers: { authorization: `Bearer ${key}`, "content-type": "application/json" }, body: JSON.stringify({ model: MODEL, input: `What the person said:\n${said}`, questions }), signal: AbortSignal.timeout(8000) });
    if (!res.ok) throw new Error(`judge ${res.status} ${(await res.text()).slice(0, 200)}`);
    const got = (await res.json()) as { answers?: { name: string; probability?: number }[]; provider_metadata?: { gateway?: { cost?: string } } };
    usd = Number(got.provider_metadata?.gateway?.cost ?? 0) || 0;
    const p = new Map((got.answers ?? []).map((a) => [a.name, a.probability]));
    if (list.some((_, i) => typeof p.get(`s${i}`) !== "number")) throw new Error("judge left sentences unanswered");
    return { flagged: new Set(list.filter((_, i) => p.get(`s${i}`)! >= 0.5)), usd, ok: true };
  } catch (e) {
    console.warn("letter judge failed", e instanceof Error ? e.message.slice(0, 300) : "unknown");
    return { flagged: new Set(), usd, ok: false };
  }
}
