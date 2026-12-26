/**
 * 跟他这件事最像的几条走法（fretgone.route_book，读帖积累的；以后我们自己走成的线也写进同一张表，source 以 run: 开头）。
 * 只给内行参考，不是法条。算不出来或没有够像的就返回空，不影响回话。
 * 库里统一英文（scripts/route-english.mjs）；还没翻的中文行不拿出来：看着中文走法，回话的语言会跟着跑（2026-12-26）。
 */
import postgres from "postgres";
import { isBill, stateCode, withScope } from "./law-search";
import { excerpt, type Linked, type Passage } from "./route-law";
import { stateNamed } from "./states";

export const MODEL = "openai/text-embedding-3-small";
export const DIM = 512;
/** 余弦距离超过这个就算不像。 */
export const FAR = 0.55;
/** 原帖是英文，中文的话天生离得远一些：对题的多在 0.45 到 0.59，不相干的在 0.75 以上（2026-12-26 量过）。 */
export const farFor = (said: string) => (/[\u4e00-\u9fff]/.test(said) ? 0.6 : FAR);
/** 两条走法彼此这么近，当同一件事（同一个人重发），只留一条。 */
const SAME = 0.95;

export const unit = (v: number[]) => {
  const cut = v.slice(0, DIM), n = Math.hypot(...cut) || 1;
  return cut.map((x) => +(x / n).toFixed(4));
};
const cosine = (a: number[], b: number[]) => a.reduce((t, x, i) => t + x * b[i], 0) / (Math.hypot(...a) * Math.hypot(...b) || 1);

export type Cited = Linked & { line: number };
export type Found = { endsWhen: string; steps: string; v: number[]; d: number; cites?: Cited[] };

export function pickRoutes(found: Found[], far = FAR, most = 3): Found[] {
  const kept: Found[] = [];
  for (const f of [...found].sort((a, b) => a.d - b.d)) {
    if (f.d > far || kept.some((k) => k.steps === f.steps || cosine(k.v, f.v) > SAME)) continue;
    kept.push(f);
    if (kept.length === most) break;
  }
  return kept;
}

/** 一条走法连同条号和原文节选。只给他那个州（和联邦）的条号；他没说州就只给步骤。 */
export function routeLines(f: Pick<Found, "endsWhen" | "steps" | "cites">, state = "", passages: Passage[] = [], about = "", most = 2000): string {
  const byId = new Map(passages.filter((p) => !isBill(p.url)).map((p) => [p.id, p]));
  const cites = state ? (f.cites ?? []).filter((c) => (c.state === state || c.state === "US") && byId.has(c.id)) : [];
  const name = (c: Cited) => `${c.act ? `${c.act} ` : ""}§ ${c.sec}`;
  const steps = f.steps.split("\n");
  const lines = steps.map((line, i) => {
    const here = cites.filter((c) => c.line === i).map(name);
    return here.length ? `${line} (${here.join(", ")})` : line;
  });
  let text = `${lines.join("\n")}\nEnds when: ${f.endsWhen}`;
  const seen = new Set<string>();
  let room = most;
  for (const c of cites) {
    if (seen.has(`${c.id} ${c.sec}`)) continue;
    seen.add(`${c.id} ${c.sec}`);
    const p = byId.get(c.id)!;
    // 只在部分县适用的限制跟着原文走（withScope 写在前面或另给一段）。
    const quote = withScope(c.state, [{ url: p.url, text: excerpt(p.body, c.sec, `${about} ${steps[c.line] ?? ""}`) }]).map((x) => x.text).join("\n").slice(0, Math.min(room, 1200));
    if (quote.length < 80) break;
    text += `\nText of ${name(c)}: ${quote}`;
    room -= quote.length;
  }
  return text;
}

const CHINESE = "[\u4e00-\u9fff]";
let db: ReturnType<typeof postgres> | undefined;

/** 他的话变成一串数字；同一轮走法和提醒都要用，只算一次。没有钥匙或没话就是空的。 */
let last: { words: string; q: Promise<string> } | undefined;
async function asked(said: string): Promise<{ q: string; sql: ReturnType<typeof postgres> } | undefined> {
  const key = process.env.AI_GATEWAY_API_KEY?.trim() || process.env.VERCEL_OIDC_TOKEN?.trim();
  const url = process.env.POSTGRES_URL?.trim();
  const words = said.trim().slice(0, 4000);
  if (!words || !key || !url) return undefined;
  if (last?.words !== words) {
    const q = (async () => {
      const res = await fetch("https://ai-gateway.vercel.sh/v1/embeddings", { method: "POST", headers: { authorization: `Bearer ${key}`, "content-type": "application/json" }, body: JSON.stringify({ model: MODEL, input: words }), signal: AbortSignal.timeout(8000) });
      if (!res.ok) throw new Error(`route embed ${res.status}`);
      const { data } = (await res.json()) as { data: { embedding: number[] }[] };
      return `[${unit(data[0].embedding).join(",")}]`;
    })();
    q.catch(() => { if (last?.q === q) last = undefined; });
    last = { words, q };
  }
  db ??= postgres(url, { max: 1, idle_timeout: 5, prepare: false });
  return { q: await last.q, sql: db };
}

export async function nearRoutes(said: string): Promise<Found[]> {
  const got = await asked(said);
  if (!got) return [];
  const { q, sql: db } = got;
  const rows = await db`select ends_when, steps, cites, vec::text as vec, vec <=> ${q}::halfvec as d from fretgone.route_book where source not like ${"note:%"} and steps !~ ${CHINESE} order by vec <=> ${q}::halfvec limit 12`;
  return rows.map((r) => ({ endsWhen: r.ends_when as string, steps: r.steps as string, v: JSON.parse(r.vec as string) as number[], d: Number(r.d), cites: (typeof r.cites === "string" ? JSON.parse(r.cites) : r.cites) as Cited[] }));
}

export async function similarRoutes(said: string): Promise<string[]> {
  if (/[\u4e00-\u9fff]/.test(said) && process.env.FRETGONE_ROUTES_ZH === "0") return [];
  try {
    const picked = pickRoutes(await nearRoutes(said), farFor(said));
    const state = stateCode(stateNamed(said)[0] ?? "");
    const ids = state ? [...new Set(picked.flatMap((f) => (f.cites ?? []).filter((c) => c.state === state || c.state === "US").map((c) => c.id)))] : [];
    const passages = ids.length && db ? ((await db`select id, url, body from fretgone.law_passage where id in ${db(ids)}`) as unknown as Passage[]) : [];
    return picked.map((f) => routeLines(f, state, passages, said));
  } catch (e) {
    console.warn("similar routes failed", e instanceof Error ? e.message.slice(0, 200) : "unknown");
    return [];
  }
}

/** 提醒里写了州名的，只给那个州的人。 */
export const fitsState = (note: string, state: string) => { const named = stateNamed(note).map(stateCode).filter(Boolean); return !named.length || named.includes(state); };

/** 读帖时记下的实用提醒（遇到什么情况，该问什么、该做什么），最贴近的几条。来源 note: 开头，和走法同一张表。
 *  不自动塞进附注：才四百来条，20 句里多数取到的不对题（2026-12-26 试过，没有哪条线分得开）。它自己去翻招数库时才给（moves.ts）。 */
export async function nearNotes(said: string, most = 5): Promise<string[]> {
  try {
    const got = await asked(said);
    if (!got) return [];
    const state = stateCode(stateNamed(said)[0] ?? "");
    const rows = await got.sql`select steps, vec <=> ${got.q}::halfvec as d from fretgone.route_book where source like ${"note:%"} and steps !~ ${CHINESE} order by vec <=> ${got.q}::halfvec limit 16`;
    return [...new Set(rows.filter((r) => Number(r.d) <= FAR && fitsState(r.steps as string, state)).map((r) => r.steps as string))].slice(0, most);
  } catch (e) {
    console.warn("near notes failed", e instanceof Error ? e.message.slice(0, 200) : "unknown");
    return [];
  }
}
