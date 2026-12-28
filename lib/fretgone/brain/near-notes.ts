/**
 * 读帖时记下的实用提醒（fretgone.route_book 里 note: 开头的行），招数库翻的时候用（moves.ts）。没配置返回空，出错返回 null。
 * MODEL、unit 装库脚本也用（scripts/route-load.mjs、route-english.mjs）。
 */
import { noted } from "./call-log";
import postgres from "postgres";
import { stateCode } from "./law-search";
import { stateNamed, statesListed } from "./states";

export const MODEL = "openai/text-embedding-3-small";
export const DIM = 512;
/** 余弦距离超过这个就算不像。 */
export const FAR = 0.55;

export const unit = (v: number[]) => {
  const cut = v.slice(0, DIM), n = Math.hypot(...cut) || 1;
  return cut.map((x) => +(x / n).toFixed(4));
};

const CHINESE = "[\u4e00-\u9fff]";
let db: ReturnType<typeof postgres> | undefined;

/** 他的话变成一串数字；同样的话只算一次。没有钥匙或没话就是空的。 */
let last: { words: string; q: Promise<string> } | undefined;
async function asked(said: string): Promise<{ q: string; sql: ReturnType<typeof postgres> } | undefined> {
  const key = process.env.AI_GATEWAY_API_KEY?.trim() || process.env.VERCEL_OIDC_TOKEN?.trim();
  const url = process.env.POSTGRES_URL?.trim();
  const words = said.trim().slice(0, 4000);
  if (!words || !key || !url) return undefined;
  if (last?.words !== words) {
    const q = (async () => {
      const res = await noted(fetch)("https://ai-gateway.vercel.sh/v1/embeddings", { method: "POST", headers: { authorization: `Bearer ${key}`, "content-type": "application/json" }, body: JSON.stringify({ model: MODEL, input: words }), signal: AbortSignal.timeout(8000) });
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

/** 提醒里写了州名的，只给那个州的人。 */
export const fitsState = (note: string, state: string) => { const named = statesListed(note).map(stateCode).filter(Boolean); return !named.length || named.includes(state); };

/** 最贴近的几条提醒（遇到什么情况，该问什么、该做什么）。和走法同一张表。
 *  不自动塞进附注：才四百来条，20 句里多数取到的不对题（2026-12-26 试过，没有哪条线分得开）。它自己去翻招数库时才给（moves.ts）。 */
export async function nearNotes(said: string, most = 5): Promise<string[] | null> {
  try {
    const got = await asked(said);
    if (!got) return [];
    const state = stateCode(stateNamed(said)[0] ?? "");
    const rows = await got.sql`select steps, vec <=> ${got.q}::halfvec as d from fretgone.route_book where source like ${"note:%"} and steps !~ ${CHINESE} order by vec <=> ${got.q}::halfvec limit 16`;
    return [...new Set(rows.filter((r) => Number(r.d) <= FAR && fitsState(r.steps as string, state)).map((r) => r.steps as string))].slice(0, most);
  } catch (e) {
    console.warn("near notes failed", e instanceof Error ? e.message.slice(0, 200) : "unknown");
    return null;
  }
}
