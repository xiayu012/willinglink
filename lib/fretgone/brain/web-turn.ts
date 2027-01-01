// 网页上正在答的那一句，服务器也记一份（jimmy 2026-12-31：发出去后切去做别的，回来整段没了）。
// 手机会把切走的页面收掉或掐断连接；AI 这边照样答完，页面回来凭这一轮的编号把答案取走。
// 记在 funnel_event（flow='web_turn'，step=页面起的随机编号），只有拿着编号的页面取得到；三天后删。记不成不影响回话。
import { withSql } from "../handoff";

export const FLOW = "web_turn";
export const isTurnId = (id: unknown): id is string => typeof id === "string" && /^[0-9a-f-]{32,36}$/.test(id);

export type Turn = { status: "working" } | { status: "none" } | { status: "done"; done: Record<string, unknown>; more?: Record<string, unknown> };

type Line = { t: string; [k: string]: unknown };
type Store = { open: (id: string) => Promise<unknown>; save: (id: string, detail: string) => Promise<unknown>; drop: (id: string) => Promise<unknown> };

const db: Store = {
  open: (id) =>
    withSql(async (sql) => {
      await sql`delete from fretgone.funnel_event where flow = ${FLOW} and created_at < now() - interval '3 days'`;
      await sql`insert into fretgone.funnel_event (flow, step, detail) values (${FLOW}, ${id}, '')`;
    }),
  save: (id, detail) => withSql((sql) => sql`update fretgone.funnel_event set detail = ${detail} where flow = ${FLOW} and step = ${id}`),
  drop: (id) => withSql((sql) => sql`delete from fretgone.funnel_event where flow = ${FLOW} and step = ${id}`),
};

/** 这一轮流给页面的每一行都过一下这里：答完的存起来，没答成的划掉。没带编号的什么都不做。 */
export function turnKeeper(id: unknown, store: Store = db) {
  if (!isTurnId(id)) return { line: (_: Line) => {}, fail: () => {}, settled: async () => {} };
  const quiet = (e: unknown) => console.warn("web turn not kept", e instanceof Error ? e.message.slice(0, 120) : "unknown");
  let chain: Promise<unknown> = store.open(id).catch(quiet);
  const then = (run: () => Promise<unknown>) => { chain = chain.then(run).catch(quiet); };
  let done: Line | undefined;
  return {
    line(x: Line) {
      if (x.t === "done") { done = x; then(() => store.save(id, JSON.stringify({ done: x }))); }
      else if (x.t === "more" && done) { const first = done; then(() => store.save(id, JSON.stringify({ done: first, more: x }))); }
      else if (x.t === "failed") then(() => store.drop(id));
    },
    /** 半路出错：已经答完的留着。 */
    fail() { if (!done) then(() => store.drop(id)); },
    settled: () => chain.then(() => {}),
  };
}

export async function readTurn(id: string): Promise<Turn> {
  const [row] = await withSql((sql) => sql<{ detail: string | null }[]>`select detail from fretgone.funnel_event where flow = ${FLOW} and step = ${id} order by id desc limit 1`);
  if (!row) return { status: "none" };
  if (!row.detail) return { status: "working" };
  return { status: "done", ...(JSON.parse(row.detail) as { done: Record<string, unknown>; more?: Record<string, unknown> }) };
}
