// 给存档的对话打一个数：他说的那些话离 HOA 有多近（jimmy 2026-12-28：“标签越简单越好，比较笼统也无所谓”“怕以后可能会忘记，搞个自动的”）。
// 每天跑一次（app/api/cron/hoa-near），只算停了半天以上、还没算过的；接着又聊了的重算。整批一次向量，不问任何模型。
// 量的是话题近不近，不是我们办没办到（HOA 会长的笑话也近，jimmy：算进来吧）。数字挤在中间一段，单看没意思，要排着看：
//   select distinct on (ref) ref, detail::float from fretgone.funnel_event where flow = 'hoa_near' order by ref, id desc;
import postgres from "postgres";
import { scrub } from "@/workers/gmail/brain.mjs";
import type { BrainState } from "./brain";
import { saidByDay } from "./chat-state";
import { MODEL, unit } from "./near-notes";
import { DOOR, personSaid } from "./own-words";

/** 一次最多算这么多段；剩下的明天接着。 */
const MOST = 100;
/** 拿来比的那一头：门口那份说明里“这种地方是怎么回事”的一段。 */
export const HOA = DOOR.split("\n\n")[1];

type Sql = ReturnType<typeof postgres>;
/** 他自己说过的话，邮箱电话抹掉。以前的存档没有整段来往（chat），只有说过的话（messages）：头一天 14 段全是这种，一个字没读出来。 */
export const wordsOf = (detail: string) => {
  try {
    const state = JSON.parse(detail) as BrainState;
    return scrub(saidByDay(state).map((x) => x.text).join("\n\n") || personSaid(state.messages ?? [])).trim().slice(0, 6000);
  } catch { return ""; }
};

/** 每段话离 HOA 多近，-1 到 1，越大越近。 */
export async function nearness(texts: string[], request: typeof fetch = fetch): Promise<number[]> {
  const key = process.env.AI_GATEWAY_API_KEY?.trim() || process.env.VERCEL_OIDC_TOKEN?.trim();
  const res = await request("https://ai-gateway.vercel.sh/v1/embeddings", { method: "POST", headers: { authorization: `Bearer ${key}`, "content-type": "application/json" }, body: JSON.stringify({ model: MODEL, input: [HOA, ...texts] }), signal: AbortSignal.timeout(40_000) });
  if (!res.ok) throw new Error(`embed ${res.status}`);
  const { data } = (await res.json()) as { data: { index?: number; embedding: number[] }[] };
  const [home, ...rest] = [...data].sort((a, b) => (a.index ?? 0) - (b.index ?? 0)).map((x) => unit(x.embedding));
  if (rest.length !== texts.length) throw new Error("embed came back short");
  return rest.map((v) => +v.reduce((sum, x, i) => sum + x * home[i], 0).toFixed(4));
}

/** 返回这次打了几个数。 */
export async function markNearness(request: typeof fetch = fetch, db?: Sql): Promise<number> {
  const url = process.env.POSTGRES_URL?.trim();
  if (!db && !url) return 0;
  const sql = db ?? postgres(url!, { max: 1, idle_timeout: 5 });
  try {
    const rows = await sql<{ step: string; cid: string; detail: string }[]>`
      with last as (
        select distinct on (step, cid) id, step, cid, created_at from (
          select id, step, created_at, substring(detail from '"cid":"([a-z0-9]{6,20})"') as cid from fretgone.funnel_event where flow = 'trial_state_live' and created_at > now() - interval '60 days'
        ) t where cid is not null order by step, cid, id desc)
      select l.step, l.cid, f.detail from last l join fretgone.funnel_event f on f.id = l.id
      where l.created_at < now() - interval '12 hours'
        and not exists (select 1 from fretgone.funnel_event n where n.flow = 'hoa_near' and n.ref = l.cid and n.detail is not null and n.created_at > l.created_at)
      order by l.id limit ${MOST}`;
    const said = rows.map((r) => ({ ...r, text: wordsOf(r.detail) })), full = said.filter((r) => r.text);
    const marks = full.length ? await nearness(full.map((r) => r.text), request) : [];
    // 读不出话的不记：记一行空的看着像算过了，坏了也没人知道。
    for (const [i, r] of full.entries()) await sql`insert into fretgone.funnel_event (flow, step, ref, detail) values ('hoa_near', ${r.step}, ${r.cid}, ${String(marks[i])})`;
    return full.length;
  } finally { if (!db) await sql.end().catch(() => {}); }
}
