// 信到期那天，让 AI 在原来那段对话里接着走一步，得出要对用户说的话（2026-12-24）。
// 只做到“得出这句话”并写进发件表 fretgone.outbox：走哪个渠道送出去归送达层（jimmy 2026-12-24：不能只走网页，用户回了话才算送达）。
// 目前只有团队测试生效：只有 ?bare=1 加团队 cookie 的对话会在服务器上存底稿，没有底稿就不调模型。
// 借用 fretgone.funnel_event，step 都是 web:<浏览器号>：
//   flow='due_step'：ref 是 waiting（待走）/ told（正在走）/ said（话得出来了），detail 是 {case, letter, words?}。
//   flow='trial_state'：团队测试对话的底稿（整段 state）。
import postgres from "postgres";
import { ownLetter } from "./own-letter";

/** 给模型读的唯一一句话。jimmy 2026-12-24 点赞批准的原话：一个字不改、不加；后面接信的原文。 */
export const DUE_NOTICE = "This is an automatic notice, not typed by the person: 14 days have passed since they sent the letter below.";
export const dueWords = (letter: string) => `${DUE_NOTICE}\n\n${letter}`;

type Sql = ReturnType<typeof postgres>;
const parse = <T>(text: unknown): Partial<T> => {
  try {
    return JSON.parse(String(text)) as Partial<T>;
  } catch {
    return {};
  }
};

async function withDb<T>(fallback: T, run: (sql: Sql) => Promise<T>): Promise<T> {
  const url = process.env.POSTGRES_URL?.trim();
  if (!url) return fallback;
  const sql = postgres(url, { max: 1, idle_timeout: 5 });
  try {
    return await run(sql);
  } catch (e) {
    console.warn("due step failed", e instanceof Error ? e.message.slice(0, 160) : "unknown");
    return fallback;
  } finally {
    await sql.end().catch(() => {});
  }
}

export const saveTrialState = (key: string, state: unknown) =>
  withDb(undefined, async (sql) => {
    await sql`insert into fretgone.funnel_event (flow, step, detail) values ('trial_state', ${key}, ${JSON.stringify(state)})`;
  });

/** 几份底稿（新的在前）里挑写过这封信的那段；认不出就用最新的。 */
export function pickState(rows: unknown[], letter: string): unknown {
  const head = letter.trim().slice(0, 60);
  const states = rows.map((r) => parse<{ messages: { role: string; content?: unknown }[] }>(r));
  return states.find((s) => s.messages?.some((m) => m.role === "assistant" && String(m.content ?? "").includes(head))) ?? states.find((s) => s.messages);
}

export const trialState = (key: string, letter: string) =>
  withDb<unknown>(undefined, async (sql) =>
    pickState((await sql`select detail from fretgone.funnel_event where flow = 'trial_state' and step = ${key} and created_at > now() - interval '60 days' order by id desc limit 8`).map((r) => r.detail), letter));

/** 认领一条（只认这个浏览器自己的，同时只走一次），返回信的原文。 */
export const claimDue = (key: string, id: number) =>
  withDb("", async (sql) => {
    const [r] = await sql`update fretgone.funnel_event set ref = 'told' where flow = 'due_step' and step = ${key} and ref = 'waiting' and id = ${id} returning detail`;
    return r ? String(parse<{ letter: string }>(r.detail).letter ?? "") : "";
  });

/** 话得出来了就记下；没答上来放回去。 */
export const finishDue = (key: string, id: number, words: string) =>
  withDb(undefined, async (sql) => {
    const [r] = await sql`select detail from fretgone.funnel_event where flow = 'due_step' and step = ${key} and id = ${id}`;
    if (!r) return;
    await sql`update fretgone.funnel_event set ref = ${words ? "said" : "waiting"}, detail = ${JSON.stringify({ ...parse(r.detail), ...(words ? { words } : {}) })} where id = ${id}`;
    // 交给送达层（fretgone.outbox：挑渠道、发、用户回了话才算送达）。这里只记要说的话，不发。同一件事对同一个人只记一条。
    if (words) await sql`insert into fretgone.outbox (person_key, body, event) values (${key}, ${words}, ${`follow_due:${parse<{ case: string }>(r.detail).case ?? id}`}) on conflict do nothing`;
  });

export const dueSaid = (key: string) =>
  withDb<{ id: number; words: string }[]>([], async (sql) =>
    (await sql`select id::int as id, detail from fretgone.funnel_event where flow = 'due_step' and step = ${key} and ref = 'said' and created_at > now() - interval '60 days' order by id desc limit 3`)
      .map((r) => ({ id: Number(r.id), words: String(parse<{ words: string }>(r.detail).words ?? "") })));

/** 测试用的信：这个案号是这个浏览器点出去的、个案也建了，就用个案里的原文；否则取这个浏览器最近回话里 AI 写的信。 */
export function testLetter(caseLetter: string | undefined, replies: string[]) {
  if (caseLetter) return caseLetter;
  for (const a of replies) {
    const got = ownLetter(a);
    if (got) return got.body;
  }
  return "";
}

/** 团队测试：不等 14 天，当场给自己这个浏览器生成一条待办。不读不改真案子的到期日。 */
export const makeTestDue = (key: string, ref: string) =>
  withDb<number | undefined>(undefined, async (sql) => {
    // 个案里的原文只给点出它的那个浏览器（最早那次点击）：案号印在标题上，收信人也看得到。
    const [mine] = await sql`select c.letter from fretgone.escalation_case c where c.reference = ${ref}
      and ${key} = (select 'web:' || vid from fretgone.funnel_event where flow = 'letter_ref' and ref = ${ref} and vid is not null order by id limit 1)`;
    const rows = mine ? [] : await sql`select detail from fretgone.funnel_event where flow = 'plate' and step = ${key} order by id desc limit 6`;
    const letter = testLetter(mine?.letter as string | undefined, rows.map((r) => String(parse<{ a: string }>(r.detail).a ?? "")));
    if (!letter) return undefined;
    const [r] = await sql`insert into fretgone.funnel_event (flow, step, ref, detail) values ('due_step', ${key}, 'waiting', ${JSON.stringify({ case: ref, letter })}) returning id::int as id`;
    return Number(r.id);
  });
