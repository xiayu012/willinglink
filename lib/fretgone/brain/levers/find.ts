// 翻招：AI 用自己的话说想要什么，这里按意思找（jimmy 2026-12-27：按“州 + 对方干了什么”翻太死板）。
// holds 里没写的州多半是没读到，不等于没有，所以照给并注明；招里也没有“明写不成立”这一格，所以不按州去掉。
// 招的向量按文字算一次，存在 fretgone.lever_vector；每次请求只算他要的那一句。
import { createHash } from "node:crypto";
import postgres from "postgres";
import { embed } from "../shelf";
import rowsA from "./rows/a";
import rowsB from "./rows/b";
import rowsC from "./rows/c";
import sweeps from "./rows/sweeps";
import { withStates } from "./states";
import { SAME_LEVERS } from "./same";
import { type Lever, STATES, type State } from "./types";

/** rows/ 里的招。每加一个文件在这里接一行。 */
export const LEVERS: Lever[] = withStates([...rowsA, ...rowsB, ...rowsC, ...sweeps]);

const MOST = 5;
/** 两条招像到这个程度就当同一招。 */
const SAME = 0.9;
/** 按 2026-12-27 的 20 句实测定：低于这个不给；比第一名低出 DROP 的也不给。 */
export const NEAR = 0.5;
const DROP = 0.1;
/** 第一名都不到这个，多半没有对题的：实测胡话 0.489，也有错的到过 0.7，所以只能提醒。 */
const SURE = 0.65;
/** AI 说得笼统时（“找他们上面的人”“让他越拖越吃亏”）靠这一句对上招的类别。和招的文字一起算向量。 */
const KIND: Record<Lever["kind"], string> = {
  silence: "If they keep ignoring it or stalling, the delay itself costs them: something counts as approved, a charge or lien fails, or a penalty builds up.",
  around: "A way around them that needs no reply or agreement from them: go straight to an insurer, an office or the other owners, or do it yourself.",
  above: "Someone above them who can make them answer or act: a court, a government office, the owners' vote or an insurer.",
};
const searched = (l: Lever) => `${l.text}\n${KIND[l.kind]}`;
/** 网关最贵那家的嵌入价（美元/字符，四个字符算一个词元）。 */
const USD_PER_CHAR = 1e-7 / 4;

export type Found = {
  id: string; text: string; kind: Lever["kind"]; needs: string[];
  /** needs 里还不能从州和房型看出他说过的。 */
  unknown: string[];
  risk?: string; how?: string; depends?: string;
  law?: { state: State; cite: string; url: string; read: boolean; note?: string; warning?: string };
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
export async function leverVectors<T = Lever>(levers: T[], { near = embed, store = saved }: Deps = {}, textOf = searched as unknown as (x: T) => string): Promise<{ vectors: number[][]; chars: number }> {
  const hashes = levers.map((l) => hashOf(textOf(l)));
  const missing = () => hashes.filter((h) => !kept.has(h));
  if (missing().length) for (const [h, v] of await store.get(missing())) kept.set(h, v);
  const fresh = levers.filter((_, i) => !kept.has(hashes[i])).map(textOf);
  if (fresh.length) {
    const got = await near(fresh);
    const rows = fresh.map((text, i) => [hashOf(text), got[i]] as [string, number[]]);
    for (const [h, v] of rows) kept.set(h, v);
    await store.put(rows);
  }
  return { vectors: hashes.map((h) => kept.get(h) as number[]), chars: fresh.join("").length };
}

type Row = Omit<NonNullable<Found["law"]>, "state" | "warning">;
const dot = (a: number[], b: number[]) => a.reduce((n, x, i) => n + x * b[i], 0);
/** 法条扫描那一行（sweep:主题）和从用了这个扫描的功能里摘的行，是同一招。 */
export const sameLever = (a: Lever, b: Lever) => {
  if (SAME_LEVERS.some((row) => { const ids = row.split(" "); return ids.includes(a.id) && ids.includes(b.id); })) return true;
  const of = (x: Lever, y: Lever) => x.id.startsWith("sweep:") && !y.id.startsWith("sweep:") && y.from.includes(x.id.slice(6));
  return of(a, b) || of(b, a);
};
const stateOf = (name?: string) => STATES.find((s) => s.toLowerCase() === name?.trim().toLowerCase());
const ASKS_STATE = /\bstate\b|州/i;
const ASKS_HOME = /condo|single[- ]family|town ?(?:house|home)|detached|home type|独栋|公寓/i;
const SAID_HOME = /condo|single[- ]family|town ?(?:house|home)|detached|独栋|公寓|联排/i;

/** want：AI 用自己的话说想要什么招；state：他的州（全名，大小写都行）；said：他说过的话。不抛错。 */
export async function findLevers(want: string, { state, said = "" }: { state?: string; said?: string }, deps: Deps = {}): Promise<{ levers: Found[]; none?: string; weak?: string; usd: number }> {
  const at = stateOf(state), words = want.trim().slice(0, 800);
  const possible = deps.levers ?? LEVERS;
  if (!words || !possible.length) return { levers: [], none: "No lever on file fits this.", usd: 0 };
  try {
    const near = deps.near ?? embed;
    const [{ vectors, chars }, [q]] = await Promise.all([leverVectors(possible, deps), near([words])]);
    const ranked = possible
      .map((l, i) => ({ l, v: vectors[i], score: dot(vectors[i], q) }))
      .sort((a, b) => b.score - a.score)
      .filter((x, _, all) => x.score >= NEAR && x.score >= all[0].score - DROP);
    // 四份招之间有重复：同一招只占一个位子。留排在前面的那条，它缺本州法条时用被并掉那条的。
    const picked: { l: Lever; v: number[]; score: number; here?: Row }[] = [];
    for (const x of ranked) {
      const here = at && x.l.holds !== "anywhere" ? x.l.holds[at] : undefined;
      const twin = picked.find((p) => sameLever(p.l, x.l) || dot(p.v, x.v) >= SAME);
      if (!twin) { if (picked.length < MOST) picked.push({ ...x, here }); }
      else if (here && (!twin.here || (here.read && !twin.here.read))) twin.here = here;
    }
    const levers = picked.map(({ l, score, here }): Found => ({
      id: l.id, text: l.text, kind: l.kind, needs: l.needs,
      unknown: l.needs.filter((n) => !(at && ASKS_STATE.test(n) && !ASKS_HOME.test(n)) && !(SAID_HOME.test(said) && ASKS_HOME.test(n) && !ASKS_STATE.test(n))),
      ...(l.risk ? { risk: l.risk } : {}),
      ...(l.how ? { how: l.how } : {}),
      ...(here ? { law: { state: at as State, ...here, ...(here.read ? {} : { warning: "statute text not read; do not cite it as law" }) } } : {}),
      ...(l.holds === "anywhere" ? {} : !at ? { depends: "depends on the state" } : here ? {} : { depends: `not found for ${at} in our research; that does not mean it is absent` }),
      score: +score.toFixed(3),
    }));
    const weak = levers.length && levers[0].score < SURE ? { weak: "None of these is a close match; they may not fit. Say what you want more concretely, or do not rely on them." } : {};
    return { levers, ...weak, ...(levers.length ? {} : { none: "No lever on file is close enough to this." }), usd: (chars + words.length) * USD_PER_CHAR };
  } catch (e) {
    console.warn("find levers failed", e instanceof Error ? e.message.slice(0, 200) : "unknown");
    return { levers: [], none: "The lever list could not be searched just now.", usd: 0 };
  }
}
