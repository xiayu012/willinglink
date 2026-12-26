// 正好那一刻，把正好那几个功能放到 AI 手边（2026-12-26）。
// 全目录给它就死板，全拿掉它又想不起来（14 件事 9 件根本没去找）。这里按意思找：他说的话和每个功能的名字、简介各变成一串数字，取最近的几个。
// 离线试 20 件（中英文、长短都有）：对的功能在前六里的有 18 件；按字面找只有 8 件。不调聊天模型，一次不到一分钱的百分之一。
// 给它看的就是原来目录里那几行，没有新写的字。算不出来（网关不通、超时）就不给，照旧。
import { ALL_FEATURES } from "@/lib/fretgone/features/registry";

const MODEL = "openai/text-embedding-3-large";
type Listed = { id: string; title: string; what: string; when?: string };
type Vec = number[];
export type Embed = (texts: string[]) => Promise<Vec[]>;

const gateway: Embed = async (texts) => {
  const key = process.env.AI_GATEWAY_API_KEY?.trim() || process.env.VERCEL_OIDC_TOKEN?.trim();
  if (!key) throw new Error("no gateway key");
  const res = await fetch("https://ai-gateway.vercel.sh/v1/embeddings", { method: "POST", headers: { authorization: `Bearer ${key}`, "content-type": "application/json" }, body: JSON.stringify({ model: MODEL, input: texts }), signal: AbortSignal.timeout(6000) });
  if (!res.ok) throw new Error(`embed ${res.status}`);
  const { data } = (await res.json()) as { data: { embedding: Vec }[] };
  return data.map((d) => { const n = Math.hypot(...d.embedding) || 1; return d.embedding.map((x) => x / n); });
};

// 功能那一份每个实例只算一次；没算成下次再算。
let kept: Promise<Vec[]> | undefined;
const features = (embed: Embed) => (kept ??= embed((ALL_FEATURES as Listed[]).map((f) => `${f.title}. ${f.what} ${f.when ?? ""}`)).catch((e) => { kept = undefined; throw e; }));

/** 离他说的事最近的功能编号，近的在前。算不出来是空的。
 *  now 是他刚说的这一句：聊了几轮以后，新提的要求会被前面的话盖住（2026-12-26：要账本的事聊到第四轮，他说“经理不接电话，你能替我打吗”，
 *  七个里没有会打电话的那个，它就回说自己不能打）。所以这一句单独再找一遍，两份轮流排，这一句的在前。 */
export async function atHand(said: string, now = "", embed: Embed = gateway): Promise<string[]> {
  if (!said.trim()) return [];
  const latest = now.trim() && now.trim() !== said.trim() ? now : "";
  try {
    const [all, ...mine] = await Promise.all([features(embed), ...[latest, said].filter(Boolean).map((t) => embed([t.slice(-6000)]).then(([v]) => v))]);
    const lists = mine.map((v) => (ALL_FEATURES as Listed[]).map((f, i) => ({ id: f.id, near: all[i].reduce((n, x, k) => n + x * v[k], 0) })).filter((x) => x.near > 0.25).sort((a, b) => b.near - a.near).map((x) => x.id));
    return [...new Set(ALL_FEATURES.flatMap((_, i) => lists.flatMap((l) => l[i] ?? [])))];
  } catch (e) {
    console.warn("at hand failed", e instanceof Error ? e.message.slice(0, 120) : "unknown");
    return [];
  }
}
