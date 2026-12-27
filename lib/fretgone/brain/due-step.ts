// 信到期那天，让 AI 在原来那段对话里接着走一步，得出要对用户说的话（2026-12-24）。
// 只做到“得出这句话”并写进发件表 fretgone.outbox：走哪个渠道送出去归送达层（jimmy 2026-12-24：不能只走网页，用户回了话才算送达）。
// 默认只有团队测试生效（?bare=1 加团队 cookie 的对话在服务器上存底稿），没有底稿就不调模型；真用户见下面的 FRETGONE_DUE_LIVE（默认开）。
// 借用 fretgone.funnel_event，step 都是 web:<浏览器号>：
//   flow='due_step'：ref 是 waiting（待走）/ told（正在走）/ said（话得出来了），detail 是 {case, letter, days?, reply?, photos?, words?}。
//   flow='trial_state' / 'trial_state_live'：团队测试 / 真用户对话的底稿（整段 state）。
import { cleanCaseFile, type CaseFile } from "./case-file";
import { setReminder } from "@/workers/gmail/reminder.mjs";
import postgres from "postgres";
import { datesToWatch } from "@/workers/gmail/filing-watch.mjs";
import { ownLetter } from "./own-letter";
import { ANSWERS_LABEL, PHOTO_LABEL, REPLY_LABEL } from "./own-words";
import { stateNamed } from "./states";

export { ANSWERS_LABEL, PHOTO_LABEL, REPLY_LABEL };

/** 给模型读的唯一一句话。jimmy 2026-12-24 批准的原话，一个字不改、不加；同日他又回“行”：只把 14 换成实际过了几天。后面接信的原文。 */
export const dueNotice = (days = 14) => `This is an automatic notice, not typed by the person: ${days} days have passed since they sent the letter below.`;
export const DUE_NOTICE = dueNotice();
export const dueWords = (letter: string, days?: number) => `${dueNotice(days)}\n\n${letter}`;

/** 对方回信到了的那一步给模型读的两行。jimmy 2026-12-24 点赞批准的原话：一个字不改、不加。排法：第一行、原信、第二行、回信。 */
export const REPLY_NOTICE = "This is an automatic notice, not typed by the person: someone they sent the letter below to has replied.";
export const replyWords = (letter: string, reply: string) => `${REPLY_NOTICE}\n\n${letter}\n\n${REPLY_LABEL}\n\n${reply.slice(0, 2000)}`;
/** 照片记录添了照片那一步给模型读的两行。jimmy 2026-12-24 20:32 回“行”批准的原句：一个字不改、不加。排法：第一行、原信、第二行、照片记录。 */
export const PHOTO_NOTICE = "This is an automatic notice, not typed by the person: they have added photos to their photo record. The letter from this conversation and the record are below.";
/** 那段对话里还没写过信：原信的位置放这一行（记录是关于什么的），通知也不提信（jimmy 2026-12-27：给模型读的话当普通代码改）。 */
export const RECORD_ABOUT = "Their photo record is about:";
export const PHOTO_ONLY_NOTICE = "This is an automatic notice, not typed by the person: they have added photos to their photo record.";
export const photoWords = (letter: string, photos: string) => `${letter.startsWith(RECORD_ABOUT) ? PHOTO_ONLY_NOTICE : PHOTO_NOTICE}\n\n${letter}\n\n${PHOTO_LABEL}\n\n${photos.slice(0, 2000)}`;
/** 每户表态收齐或到期那一步给模型读的两行。jimmy 2026-12-24 20:32 回“行”批准的原句：一个字不改、不加。排法：第一行、原信、第二行、每个选项一行票数。 */
export const ANSWERS_NOTICE = "This is an automatic notice, not typed by the person: the homes they asked have answered, or the time to answer has ended. The letter from this conversation and the answers are below.";
export const answersWords = (letter: string, answers: string) => `${ANSWERS_NOTICE}\n\n${letter}\n\n${ANSWERS_LABEL}\n\n${answers.slice(0, 2000)}`;
/** 这段对话里它最近写的那封信；没有就是空的。 */
export function lastLetter(messages: { role: string; content?: unknown }[]) {
  for (let i = messages.length - 1; i >= 0; i--) {
    const got = messages[i].role === "assistant" ? ownLetter(String(messages[i].content ?? "")) : undefined;
    if (got) return got.body;
  }
  return "";
}

/** 回信接着走的开关（默认开，FRETGONE_REPLY_LIVE=0 关）。 */
export const replyLive = () => process.env.FRETGONE_REPLY_LIVE !== "0";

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

// “到期自己接着走”开给真用户的开关（默认开，2026-12-24 jimmy 点赞同意开、并说线上当测试级别；FRETGONE_DUE_LIVE=0 关）：
// 在服务器上存真用户网页对话的底稿，到期那一步读它。真用户的底稿单独记在 flow='trial_state_live'，开关一关就读不到。
// 底稿保存期限 60 天：只读 60 天以内的。库里的行目前没有自动删除。
export const dueLive = () => process.env.FRETGONE_DUE_LIVE !== "0";
export const stateFlows = () => (dueLive() ? ["trial_state", "trial_state_live"] : ["trial_state"]);
/** 这一轮网页对话的底稿要不要按真用户的存：开关开着、不是团队的人、走的是新路。 */
export const keepsLive = (channel: string, team: boolean, bare: boolean) => dueLive() && channel === "web" && !team && bare;

/** live：真用户的一轮。不带 live 的（团队测试、到期那一步、换渠道回话）接着记在这个键原来的那一类里。 */
export const saveTrialState = (key: string, state: unknown, live = false) =>
  withDb(undefined, async (sql) => {
    await sql`insert into fretgone.funnel_event (flow, step, detail) values (coalesce(
      ${live ? "trial_state_live" : null}::text,
      (select flow from fretgone.funnel_event where flow in ('trial_state', 'trial_state_live') and step = ${key} order by id desc limit 1),
      'trial_state'), ${key}, ${JSON.stringify(state)})`;
  });

// 邮件每封单独来，不带会话：卷宗（case-file.ts）按寄件人加往来（标题）存，不相干的事不混在一份里。只读 60 天以内的。
export const mailFile = (key: string, thread: string) =>
  withDb<CaseFile | undefined>(undefined, async (sql) => {
    const [r] = await sql`select detail from fretgone.funnel_event where flow = 'case_file' and step = ${`${key} ${thread}`} and created_at > now() - interval '60 days' order by id desc limit 1`;
    return r ? cleanCaseFile(parse(r.detail)) : undefined;
  });
export const saveMailFile = (key: string, thread: string, file: CaseFile) =>
  withDb(undefined, async (sql) => {
    await sql`insert into fretgone.funnel_event (flow, step, detail) values ('case_file', ${`${key} ${thread}`}, ${JSON.stringify(file)})`;
  });

/** 邮件代寄的信到了下一步时找它的卷宗：先按信的标题，没有就找这个人名下写过这封信的那份。 */
export const mailFileFor = (key: string, thread: string, letter: string) =>
  withDb<CaseFile | undefined>(undefined, async (sql) => {
    const head = JSON.stringify(letter.trim().slice(0, 60)).slice(1, -1);
    const [r] = await sql`select detail from fretgone.funnel_event where flow = 'case_file' and created_at > now() - interval '60 days'
      and (step = ${`${key} ${thread}`} or (starts_with(step, ${`${key} `}) and strpos(detail, ${head}) > 0))
      order by (step = ${`${key} ${thread}`}) desc, id desc limit 1`;
    return r ? cleanCaseFile(parse(r.detail)) : undefined;
  });

/** 几份底稿（新的在前）里挑写过这封信的那段；认不出就用最新的。 */
export function pickState(rows: unknown[], letter: string): unknown {
  const head = letter.trim().slice(0, 60);
  const states = rows.map((r) => parse<{ messages: { role: string; content?: unknown }[] }>(r));
  return states.find((s) => s.messages?.some((m) => m.role === "assistant" && String(m.content ?? "").includes(head))) ?? states.find((s) => s.messages);
}

export const trialState = (key: string, letter: string) =>
  withDb<unknown>(undefined, async (sql) =>
    pickState((await sql`select detail from fretgone.funnel_event where flow in ${sql(stateFlows())} and step = ${key} and created_at > now() - interval '60 days' order by id desc limit 8`).map((r) => r.detail), letter));

// 一件事只有一段对话（2026-12-26 从头走了一遍：董事会回了两次信，业主回到网页，AI 不知道，还叫她自己贴过来）。
// 董事会回信、信到期时，AI 在服务器那份底稿里已经接着走了；网页手里还是旧的。下一次说话时用走在前面的那一份。
type Told = { cid?: string; messages: { role: string; content?: unknown }[] };
/** stored 是不是同一段对话、而且比 mine 多走了几步：mine 的最后一条在 stored 里找得到，后面还有。 */
export function ahead<S extends Told>(stored: S | undefined, mine: Told): S | undefined {
  const last = mine.messages.at(-1);
  if (!stored?.messages || !mine.cid || stored.cid !== mine.cid || !last) return undefined;
  const at = stored.messages.findLastIndex((m) => m.role === last.role && String(m.content ?? "") === String(last.content ?? ""));
  return at >= 0 && at < stored.messages.length - 1 ? stored : undefined;
}
export const newerState = (key: string, mine: Told) =>
  withDb<unknown>(undefined, async (sql) => {
    const [r] = await sql`select detail from fretgone.funnel_event where flow in ${sql(stateFlows())} and step = ${key} and strpos(detail, ${`"cid":"${mine.cid ?? "-"}"`}) > 0 and created_at > now() - interval '60 days' order by id desc limit 1`;
    return r ? ahead(parse<Told>(r.detail) as Told, mine) : undefined;
  });

/** 认领一条（只认这个浏览器自己的，同时只走一次），返回信的原文；回信那一步连回信一起。 */
export const claimDue = (key: string, id: number) =>
  withDb({ case: "", letter: "", reply: "", photos: "", answers: "", thread: "", words: false, days: 14 }, async (sql) => {
    const [r] = await sql`update fretgone.funnel_event set ref = 'told' where flow = 'due_step' and step = ${key} and ref = 'waiting' and id = ${id} returning detail`;
    const got = parse<{ case: string; letter: string; reply: string; photos: string; answers: string; thread: string; words: boolean; days: number }>(r?.detail);
    return { case: String(got.case ?? ""), letter: String(got.letter ?? ""), reply: String(got.reply ?? ""), photos: String(got.photos ?? ""), answers: String(got.answers ?? ""), thread: String(got.thread ?? ""), words: got.words === true, days: Number(got.days) || 14 };
  });

/** 给一段网页对话记一条待办（到期、回信以外的事件用；收信程序里的两条在 escalation.mjs，同一张表）。回待办号。 */
export const queueDue = (key: string, detail: { case: string; letter: string; photos?: string; answers?: string }) =>
  withDb<number | undefined>(undefined, async (sql) => {
    const [r] = await sql`insert into fretgone.funnel_event (flow, step, ref, detail) values ('due_step', ${key}, 'waiting', ${JSON.stringify(detail)}) returning id::int as id`;
    return Number(r.id);
  });

/** 话得出来了就记下；没答上来放回去。mailed：这句话已经随邮件寄给他了（hands/send-next.ts），不再进发件表。 */
export const finishDue = (key: string, id: number, words: string, mailed = false) =>
  withDb<string | undefined>(undefined, async (sql) => {
    const [r] = await sql`select detail from fretgone.funnel_event where flow = 'due_step' and step = ${key} and id = ${id}`;
    if (!r) return undefined;
    const { case: about, reply, photos, answers } = parse<{ case: string; reply: string; photos: string; answers: string }>(r.detail);
    await sql`update fretgone.funnel_event set ref = ${words ? "said" : "waiting"}, detail = ${JSON.stringify({ ...parse(r.detail), ...(words ? { words } : {}) })} where id = ${id}`;
    // 交给送达层（fretgone.outbox：挑渠道、发、用户回了话才算送达）。这里只记要说的话，不发。同一件事对同一个人只记一条。
    if (words && !mailed) await sql`insert into fretgone.outbox (person_key, body, event) values (${key}, ${words}, ${answers ? `survey_done:${about ?? id}` : photos ? `photos_added:${about ?? id}:${id}` : reply ? `reply_received:${about ?? id}:${id}` : `follow_due:${about ?? id}`}) on conflict do nothing`;
    return about;
  });

/** 他说递了投诉、寄了挂号信、立了案、哪天开庭、对方答应哪天答复：记下来，到日子由收信程序问他（workers/gmail/filing-watch.mjs）。同一件事只记一次。 */
/** 网站 AI 定的提醒（workers/gmail/reminder.mjs）。库连不上就如实说没记上，它不会对人说记好了。 */
export const remindOn = (key: string) => (ask: { on?: unknown; about?: unknown }) =>
  withDb<Record<string, unknown>>({ error: "could not save it just now" }, (sql) => setReminder(sql, key, ask, new Date().toLocaleDateString("en-CA", { timeZone: "America/Los_Angeles" })));

export const queueFiling = (key: string, said: string, all: string) => {
  const watches = datesToWatch(said, { state: stateNamed(all)[0] ?? "", condo: /\bcondo|公寓/i.test(all), today: new Date().toLocaleDateString("en-CA", { timeZone: "America/Los_Angeles" }) });
  return watches.length ? withDb(false, async (sql) => {
    let added = false;
    for (const watch of watches) {
      // 他说改期了：原来那个日子的提醒不再发。
      if (watch.moved) await sql`update fretgone.funnel_event set ref = 'moved' where flow = 'filing_watch' and step = ${key} and ref = 'waiting' and strpos(detail, ${`"kind":"${watch.kind}"`}) > 0 and strpos(detail, ${`"key":"${watch.key}"`}) = 0`;
      // 递投诉那一种按编号认（30 天内）；别的按“哪一种 + 哪一天”认。
      const rows = watch.key
        ? await sql`insert into fretgone.funnel_event (flow, step, ref, detail) select 'filing_watch', ${key}, 'waiting', ${JSON.stringify(watch)}
            where not exists (select 1 from fretgone.funnel_event where flow = 'filing_watch' and step = ${key} and ref <> 'moved' and strpos(detail, ${`"key":"${watch.key}"`}) > 0) returning id`
        : await sql`insert into fretgone.funnel_event (flow, step, ref, detail) select 'filing_watch', ${key}, 'waiting', ${JSON.stringify(watch)}
            where not exists (select 1 from fretgone.funnel_event where flow = 'filing_watch' and step = ${key} and created_at > now() - interval '30 days' and strpos(detail, '"kind":') = 0 and strpos(detail, ${`"number":${JSON.stringify(watch.number)}`}) > 0) returning id`;
      added = rows.length > 0 || added;
    }
    return added;
  }) : Promise.resolve(false);
};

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

// 换渠道回话（2026-12-24 实走：从邮箱回发件表里那句话，后半段扯到这个邮箱以前的另一件事）：
// 回的是哪句话，就接回那句话来源的那段对话，不混这个渠道自己的旧往来。只有团队测试存了底稿，别人走原路。
export type SentRow = { person_key: string; body: string; tried: string[]; sent_at: unknown[]; status: string; replied_at: unknown };

const DAY = 864e5;
const when = (x: unknown) => (x ? new Date(x as string).getTime() : NaN);

/** 发件表里哪几条算“他现在回的可能是它”（新的在前）：7 天内真发到过这个键；已记回过话的，只认 3 天内的。 */
export const answering = (rows: SentRow[], key: string, now = Date.now()) =>
  rows.filter((r) => r.tried.some((t, i) => t === key && now - when(r.sent_at[i]) < 7 * DAY) && (r.status !== "replied" || now - when(r.replied_at) < 3 * DAY));

/** 底稿后面接上那句话（到期那一步存的底稿本来就以它结尾，不接两遍）。 */
export function withSaid<S extends { messages: { role: string; content?: unknown }[] }>(state: S, body: string): S {
  const last = state.messages.at(-1);
  return last?.role === "assistant" && String(last.content ?? "").includes(body.trim()) ? state : { ...state, messages: [...state.messages, { role: "assistant", content: body }] };
}

export const resumeFor = (key: string) =>
  withDb<{ origin: string; state: unknown } | undefined>(undefined, async (sql) => {
    const rows = await sql<SentRow[]>`select person_key, body, tried, sent_at, status, replied_at from fretgone.outbox where ${key} = any(tried) order by id desc limit 8`;
    for (const r of answering([...rows], key)) {
      const state = await trialState(r.person_key, r.body);
      if (state) return { origin: r.person_key, state: withSaid(state as { messages: { role: string; content?: unknown }[] }, r.body) };
    }
    return undefined;
  });
