import postgres from "postgres";
import { scrub } from "@/workers/gmail/brain.mjs";
import { BOOK } from "./move-book";
import { nearNotes } from "./near-notes";

// 招数库（jimmy 2026-12-20 同意“每次想到的好招，核实后存下来，下次直接用”）。借用 fretgone.funnel_event（flow = 'move'），不改表结构：
// step 是州（或 any），ref 是来源网址，detail 是“什么局面：什么招”。只收带得出来源的招；访客能间接影响它，所以读出来时注明是参考资料、要重新核对。
const DAILY = 30;

async function withDb<T>(fallback: T, run: (sql: ReturnType<typeof postgres>) => Promise<T>): Promise<T> {
  const url = process.env.POSTGRES_URL?.trim();
  if (!url) return fallback;
  const sql = postgres(url, { max: 1, idle_timeout: 5 });
  try {
    return await run(sql);
  } catch (e) {
    console.warn("move library failed", e instanceof Error ? e.message.slice(0, 160) : "unknown");
    return fallback;
  } finally {
    await sql.end().catch(() => {});
  }
}

export async function recallMoves(words: string, state: string) {
  const want = String(words).toLowerCase().split(/[^a-z0-9§.-]+/).filter((w) => w.length > 3).slice(0, 8);
  const where = String(state || "any");
  const book = BOOK.filter((m) => (m.state === "any" || m.state.toLowerCase() === where.toLowerCase()) && want.some((w) => m.move.toLowerCase().includes(w)));
  // null 是没查成（没配库也算）。
  const found = await withDb<{ state: string; move: string; source: string }[] | null>(null, async (sql) => {
    if (!want.length) return [];
    const rows = await sql`select step, ref, detail from fretgone.funnel_event where flow = 'move' and detail ilike any(${want.map((w) => `%${w}%`)})
      and step in ('any', ${where}) order by created_at desc limit 12`;
    return rows.map((r) => ({ state: r.step, move: r.detail, source: r.ref }));
  });
  // 分身读帖时记下的实用提醒，按意思找（中文写的）。
  const notes = await nearNotes(`${words}${state && state !== "any" ? ` in ${state}` : ""}`);
  const moves = [...book, ...(found ?? [])];
  // 书里的和提醒照给；什么都没拿到、又有一路没查成，就照实说，不给一张空单子。
  if ((!found || !notes) && !moves.length && !notes?.length) return { error: "The look-up failed, so this says nothing about earlier research. Call recall_moves once more." };
  return { moves, ...(notes?.length ? { notes } : {}), note: "Found in earlier research. Reference only: check the source again before relying on it." };
}

/** seen：这一轮查到、打开过的内容。来源网址必须在里面出现过，编不出来。 */
export async function saveMove(a: { situation?: unknown; move?: unknown; state?: unknown; source?: unknown }, seen: string) {
  const source = String(a.source ?? "").trim().slice(0, 400);
  const detail = String(scrub(`${a.situation ?? ""}: ${a.move ?? ""}`)).slice(0, 700);
  if (!/^https:\/\/\S+$/.test(source) || !seen.includes(source)) return { saved: false, why: "give a source address you actually found or opened in this reply" };
  if (detail.length < 30) return { saved: false, why: "say the situation and the move" };
  return withDb<unknown>({ saved: false }, async (sql) => {
    const [n] = await sql`select count(*)::int as n from fretgone.funnel_event where flow = 'move' and created_at > now() - interval '1 day'`;
    if (Number(n?.n ?? 0) >= DAILY) return { saved: false };
    const [dup] = await sql`select 1 as x from fretgone.funnel_event where flow = 'move' and ref = ${source} and detail = ${detail} limit 1`;
    if (!dup) await sql`insert into fretgone.funnel_event (flow, step, ref, detail) values ('move', ${String(a.state || "any").slice(0, 40)}, ${source}, ${detail})`;
    return { saved: true };
  });
}
