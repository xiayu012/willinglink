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
  const asked = questions.map((q) => q.trim().slice(0, 800)).filter(Boolean).slice(0, 3);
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
    const vq = `[${v.map((x) => (x / n).toFixed(4)).join(",")}]`;
    const byVec = await db`select id, url, body from fretgone.law_passage where state = ${code} order by v <=> ${vq}::halfvec limit 12`;
    // 词面一路：问题里的英文词（法条腔那种问法）用 OR 查全文；语义抓意思，词面抓条文里的原话，两路用 RRF 合并取前 6。
    // 2026-12-22 实测：逾期年会这类自然问法，纯语义只找回 2/5，合并后 5/5，刁钻题不降。
    const words = [...new Set(asked[data.indexOf(d)].toLowerCase().match(/[a-z]{4,}/g) ?? [])].slice(0, 24);
    let byWord: typeof byVec = [] as never;
    if (words.length >= 3) {
      const tq = words.join(" | ");
      byWord = await db`select id, url, body from fretgone.law_passage where state = ${code} and to_tsvector('english', body) @@ to_tsquery('english', ${tq}) order by ts_rank_cd(to_tsvector('english', body), to_tsquery('english', ${tq})) desc limit 12`.catch(() => [] as never);
    }
    const score = new Map<string, { r: (typeof byVec)[number]; s: number }>();
    for (const list of [byVec, byWord]) list.forEach((r, i) => { const o = score.get(r.id as string) ?? { r, s: 0 }; o.s += 1 / (60 + i); score.set(r.id as string, o); });
    const rows = [...score.values()].sort((x, y) => y.s - x.s).slice(0, 6).map((o) => o.r);
    for (const r of rows) found.set(r.id as string, { url: r.url as string, text: (r.body as string).slice(0, 1800) });
  }
  return [...found.values()];
}

const norm = (s: string) => s.replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"').replace(/\s+/g, " ").trim().toLowerCase();

/** 信里没有法律依据时，现查本州条文补一句：引的原句必须逐字在条文里，对不上就不放（2026-12-21 jimmy：现查要进功能流程）。 */
export async function legalBasis(state: string, about: string, ask: (system: string, user: string) => Promise<string>, search: typeof searchLaw = searchLaw): Promise<string | null> {
  const passages = await search(state, [about, `${about}. What the statute requires of the association or gives the owner, any deadline, and exceptions.`]).catch(() => []);
  if (!passages.length) return null;
  const raw = await ask(
    'From the statute passages, pick the one sentence or clause that most directly gives this owner a right, or puts a duty or deadline on the association, for the matter described. Answer only JSON: {"cite":"the section number as written in the passage","quote":"that sentence copied exactly, at most 300 characters"}. If no passage says so plainly, answer {"cite":"","quote":""}. Skip passages that are summaries or commentary.',
    `${passages.map((p) => p.text).join("\n---\n")}\n\nState: ${state}\nMatter: ${about}`,
  ).catch(() => "");
  const j = raw.match(/\{[\s\S]*\}/)?.[0];
  if (!j) return null;
  let o: { cite?: string; quote?: string };
  try { o = JSON.parse(j); } catch { return null; }
  const quote = String(o.quote ?? "").trim().slice(0, 320);
  const cite = String(o.cite ?? "").trim().slice(0, 60);
  if (quote.length < 30 || !cite) return null;
  return passages.some((p) => norm(p.text).includes(norm(quote))) ? `The statute I am relying on (${cite}): "${quote}"` : null;
}
