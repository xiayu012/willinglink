import "server-only";

import postgres from "postgres";
import { noteLetterTap } from "./letter-tap";

// 流程检查点：只记"哪一步、哪个会议/文件、何时"，不记个人信息。写失败不影响主流程。
export async function recordStep(flow: string, step: string, ref?: string | null, detail?: string | null, vid?: string | null) {
  const url = process.env.POSTGRES_URL?.trim();
  if (!url) return;
  const sql = postgres(url, { max: 1, idle_timeout: 5 });
  try {
    await sql`insert into fretgone.funnel_event (flow, step, ref, detail, vid) values (${flow}, ${step}, ${ref ?? null}, ${detail ?? null}, ${vid ?? null})`;
  } catch {
    // 忽略
  } finally {
    await sql.end().catch(() => {});
  }
}

// 三个“发到每一户”的岔口各记三件事（2026-12-24，只记不用）：cart 由代码放进车、start 点了开始、sent 征询真的发给了业主。
// detail 是岔口名，同一段对话或同一次征询只记一次。看数：select detail, step, count(*) from fretgone.funnel_event where flow = 'fork' group by 1, 2;
async function write(query: (sql: ReturnType<typeof postgres>) => PromiseLike<unknown>) {
  const url = process.env.POSTGRES_URL?.trim();
  if (!url) return;
  const sql = postgres(url, { max: 1, idle_timeout: 5 });
  try {
    await query(sql);
  } catch {
    // 忽略
  } finally {
    await sql.end().catch(() => {});
  }
}

/** 点了发信：只记寄信人自己的那一下（letter-tap.ts）。回有没有记上。 */
export async function recordLetterTap(ref: string, vid: string | null) {
  let noted = false;
  await write(async (sql) => { noted = await noteLetterTap(sql, ref, vid); });
  return noted;
}

export const recordFork = (step: "cart" | "start", ref: string, fork: string, vid: string | null) =>
  write((sql) => sql`insert into fretgone.funnel_event (flow, step, ref, detail, vid) select 'fork', ${step}::text, ${ref}::text, ${fork}::text, ${vid}::text
    where not exists (select 1 from fretgone.funnel_event where flow = 'fork' and step = ${step} and ref = ${ref} and detail = ${fork})`);

/** 同一个浏览器 30 天内车里被代码放过征询那一步，这次发出才算在那个岔口上。联名是业主从自己邮箱发的，认不出是哪个浏览器，记不到。 */
export const recordForkSent = (ref: string, vid: string) =>
  write((sql) => sql`insert into fretgone.funnel_event (flow, step, ref, detail, vid) select 'fork', 'sent', ${ref}::text, e.detail, e.vid from fretgone.funnel_event e
    where e.flow = 'fork' and e.step = 'cart' and e.vid = ${vid} and e.detail <> 'run-the-vote' and e.created_at > now() - interval '30 days'
      and not exists (select 1 from fretgone.funnel_event where flow = 'fork' and step = 'sent' and ref = ${ref})
    order by e.created_at desc limit 1`);
