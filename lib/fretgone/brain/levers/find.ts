// 翻招：AI 用自己的话说想要什么，这里按意思找，只挡掉在他那个州里没有的（jimmy 2026-12-27：按“州 + 对方干了什么”翻太死板）。
// 招的向量按文字算一次，存在 fretgone.lever_vector；每次请求只算他要的那一句。
import { createHash } from "node:crypto";
import postgres from "postgres";
import { embed } from "../shelf";
import rowsA from "./rows/a";
import rowsB from "./rows/b";
import rowsC from "./rows/c";
import sweeps from "./rows/sweeps";
import { type Lever, STATES, type State } from "./types";

/** rows/ 里的招。每加一个文件在这里接一行。 */
export const LEVERS: Lever[] = [...rowsA, ...rowsB, ...rowsC, ...sweeps];

const MOST = 5;
/** 相似度低于这个就不给。还没用真向量量过：拿 scripts/levers-check.ts 的 20 句量了再改。 */
export const NEAR = 0.45;
/** 网关最贵那家的嵌入价（美元/字符，四个字符算一个词元）。 */
const USD_PER_CHAR = 1e-7 / 4;

export type Found = {
  id: string; text: string; kind: Lever["kind"]; needs: string[];
  /** needs 里还不能从州和房型看出他说过的。 */
  unknown: string[];
  risk?: string; how?: string; depends?: string;
  law?: { state: State; cite: string; url: string; read: boolean; note?: string };
  score: number;
};
export type Vectors = { get: (hashes: string[]) => Promise<Map<string, number[]>>; put: (rows: [string, number[]][]) => Promise<void> };
type Deps = { levers?: Lever[]; near?: (texts: string[]) => Promise<number[][]>; store?: Vectors };

let db: ReturnType<typeof postgres> | undefined;
const sql = () => {
  const url = process.env.POSTGRES_URL?.trim();
  return url ? (db ??= postgres(url, { max: 1, idle_timeout: 5, prepare: false })) : undefined;
};
/** 库连不上就当没存过：这次现算。 */
export const saved: Vectors = {
  async get(hashes) {
    const q = sql();
    const rows = q ? await q`select hash, vec::text as vec from fretgone.lever_vector where hash = any(${hashes})`.catch(() => []) : [];
    return new Map(rows.map((r) => [r.hash as string, JSON.parse(r.vec as string) as number[]]));
  },
  async put(rows) {
    const q = sql();
    if (q) for (const [hash, v] of rows) await q`insert into fretgone.lever_vector (hash, vec) values (${hash}, ${`[${v.map((x) => x.toFixed(5)).join(",")}]`}::halfvec) on conflict (hash) do nothing`.catch(() => {});
  },
};

const hashOf = (text: string) => createHash("sha256").update(`qwen3-512\n${text}`).digest("hex");
const kept = new Map<string, number[]>();

/** 每条招一个向量：先看内存，再看库，都没有才算，算完存上。 */
export async function leverVectors(levers: Lever[], { near = embed, store = saved }: Deps = {}): Promise<{ vectors: number[][]; chars: number }> {
  const hashes = levers.map((l) => hashOf(l.text));
  const missing = () => hashes.filter((h) => !kept.has(h));
  if (missing().length) for (const [h, v] of await store.get(missing())) kept.set(h, v);
  const fresh = levers.filter((_, i) => !kept.has(hashes[i])).map((l) => l.text);
  if (fresh.length) {
    const got = await near(fresh);
    const rows = fresh.map((text, i) => [hashOf(text), got[i]] as [string, number[]]);
    for (const [h, v] of rows) kept.set(h, v);
    await store.put(rows);
  }
  return { vectors: hashes.map((h) => kept.get(h) as number[]), chars: fresh.join("").length };
}

const stateOf = (name?: string) => STATES.find((s) => s.toLowerCase() === name?.trim().toLowerCase());
const ASKS_STATE = /\bstate\b|州/i;
const ASKS_HOME = /condo|single[- ]family|town ?(?:house|home)|detached|home type|独栋|公寓/i;
const SAID_HOME = /condo|single[- ]family|town ?(?:house|home)|detached|独栋|公寓|联排/i;

/** want：AI 用自己的话说想要什么招；state：他的州（全名，大小写都行）；said：他说过的话。不抛错。 */
export async function findLevers(want: string, { state, said = "" }: { state?: string; said?: string }, deps: Deps = {}): Promise<{ levers: Found[]; none?: string; usd: number }> {
  const at = stateOf(state), words = want.trim().slice(0, 800);
  const possible = (deps.levers ?? LEVERS).filter((l) => !at || l.holds === "anywhere" || l.holds[at]);
  if (!words || !possible.length) return { levers: [], none: "No lever on file fits this.", usd: 0 };
  try {
    const near = deps.near ?? embed;
    const [{ vectors, chars }, [q]] = await Promise.all([leverVectors(possible, deps), near([words])]);
    const levers = possible
      .map((l, i) => ({ l, score: vectors[i].reduce((n, x, k) => n + x * q[k], 0) }))
      .filter((x) => x.score >= NEAR)
      .sort((a, b) => b.score - a.score)
      .slice(0, MOST)
      .map(({ l, score }): Found => {
        const here = at && l.holds !== "anywhere" ? l.holds[at] : undefined;
        return {
          id: l.id, text: l.text, kind: l.kind, needs: l.needs,
          unknown: l.needs.filter((n) => !(at && ASKS_STATE.test(n) && !ASKS_HOME.test(n)) && !(SAID_HOME.test(said) && ASKS_HOME.test(n) && !ASKS_STATE.test(n))),
          ...(l.risk ? { risk: l.risk } : {}),
          ...(l.how ? { how: l.how } : {}),
          ...(here ? { law: { state: at as State, ...here } } : {}),
          ...(!at && l.holds !== "anywhere" ? { depends: "depends on the state" } : {}),
          score: +score.toFixed(3),
        };
      });
    return { levers, ...(levers.length ? {} : { none: "No lever on file is close enough to this." }), usd: (chars + words.length) * USD_PER_CHAR };
  } catch (e) {
    console.warn("find levers failed", e instanceof Error ? e.message.slice(0, 200) : "unknown");
    return { levers: [], none: "The lever list could not be searched just now.", usd: 0 };
  }
}
