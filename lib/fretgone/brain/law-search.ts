// 问到时现查本州法条（2026-12-21 jimmy 同意）：全部州的法条段落建一次语义索引放在 fretgone.law_passage，
// 用问的话和“法条腔”两种问法各找几段。考题（含例外推翻一般规定的刁钻题）见本地工具目录 lawindex.mjs 那一套。
import postgres from "postgres";

const MODEL = "alibaba/qwen3-embedding-8b";
const DIM = 512;
const CODES: Record<string, string> = Object.fromEntries("alabama:AL alaska:AK american samoa:AS arizona:AZ arkansas:AR california:CA colorado:CO connecticut:CT delaware:DE district of columbia:DC florida:FL georgia:GA guam:GU hawaii:HI idaho:ID illinois:IL indiana:IN iowa:IA kansas:KS kentucky:KY louisiana:LA maine:ME maryland:MD massachusetts:MA michigan:MI minnesota:MN mississippi:MS missouri:MO montana:MT nebraska:NE nevada:NV new hampshire:NH new jersey:NJ new mexico:NM new york:NY north carolina:NC north dakota:ND northern mariana islands:MP ohio:OH oklahoma:OK oregon:OR pennsylvania:PA puerto rico:PR rhode island:RI south carolina:SC south dakota:SD tennessee:TN texas:TX us virgin islands:VI utah:UT vermont:VT virginia:VA washington:WA west virginia:WV wisconsin:WI wyoming:WY".match(/[a-z ]+:[A-Z]{2}/g)!.map((x) => x.trim().split(":")));

export const stateCode = (state: string) => { const s = state.trim(); return /^[A-Z]{2}$/.test(s) ? s : CODES[s.toLowerCase()] ?? ""; };

let db: ReturnType<typeof postgres> | undefined;

export async function searchLaw(state: string, questions: string[]): Promise<{ url: string; text: string }[]> {
  const code = stateCode(state);
  const asked = questions.map((q) => q.trim().slice(0, 800)).filter(Boolean).slice(0, 2);
  const key = process.env.AI_GATEWAY_API_KEY?.trim() || process.env.VERCEL_OIDC_TOKEN?.trim();
  const url = process.env.POSTGRES_URL?.trim();
  if (!code || !asked.length || !key || !url) return [];
  const res = await fetch("https://ai-gateway.vercel.sh/v1/embeddings", { method: "POST", headers: { authorization: `Bearer ${key}`, "content-type": "application/json" }, body: JSON.stringify({ model: MODEL, input: asked }), signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error(`law embed ${res.status}`);
  const { data } = (await res.json()) as { data: { embedding: number[] }[] };
  db ??= postgres(url, { max: 1, idle_timeout: 5, prepare: false });
  const found = new Map<string, { url: string; text: string }>();
  for (const d of data) {
    const v = d.embedding.slice(0, DIM), n = Math.hypot(...v) || 1;
    const rows = await db`select id, url, body from fretgone.law_passage where state = ${code} order by v <=> ${`[${v.map((x) => (x / n).toFixed(4)).join(",")}]`}::halfvec limit 7`;
    for (const r of rows) found.set(r.id as string, { url: r.url as string, text: (r.body as string).slice(0, 1800) });
  }
  return [...found.values()];
}
