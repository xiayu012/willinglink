// 发起人用平常话回信（2026-12-27：口令太难记，只让人回一个 YES）。时间地点、票数由模型认；
// 邮箱和 YES 由代码认。认出来的东西都先给本人看，发给别人的要回 YES。模型用不了时返回 null，退回代码能认的写法。
import { think } from './brain.mjs';

const KINDS = ['plan_meeting', 'board_set_date', 'delivered_to_board', 'handed_out_notice', 'vote_result', 'other'];
const system = (today) => `You read one email from the owner who is organizing neighbors. Say what it tells us. Today is ${today}.
plan_meeting: they give the date, time or place for a meeting the owners will hold themselves (or move it). board_set_date: the board set a meeting date. delivered_to_board: they already delivered the petition or letter to the board. handed_out_notice: they already mailed or handed the meeting notice to the owners. vote_result: the vote counts. other: anything else.
Only report what the email says. date is YYYY-MM-DD. Do not reply to the person.`;

/** @returns {Promise<{ kind: string, date?: string, time?: string, place?: string, votes_for?: number, votes_against?: number } | null>} */
export async function readWords(sql, { text, today }, ai = think) {
  const got = await ai({
    sql, purpose: 'owner_words', maxSteps: 1, timeout: 15_000, system: system(today), user: String(text).slice(0, 1500),
    answer: { kind: { type: 'string', enum: KINDS }, date: { type: 'string' }, time: { type: 'string' }, place: { type: 'string' }, votes_for: { type: 'integer' }, votes_against: { type: 'integer' } },
    required: ['kind'],
  });
  return tidy(got, text);
}

/** 模型交上来的东西只留对得上的：日期要是日期，票数要在原文里出现过。 */
export function tidy(got, text) {
  if (!got || !KINDS.includes(got.kind)) return null;
  const line = (x) => String(x || '').replace(/\s+/g, ' ').trim().slice(0, 120);
  const said = (n) => (Number.isInteger(n) && n >= 0 && (new RegExp(`(^|\\D)${n}(\\D|$)`).test(text) || (n === 0 && /\b(no one|nobody|none|zero)\b/i.test(text))) ? n : undefined);
  return {
    kind: got.kind, date: /^20\d\d-\d\d-\d\d$/.test(got.date || '') && !Number.isNaN(Date.parse(got.date)) ? got.date : undefined,
    time: line(got.time), place: line(got.place), votes_for: said(got.votes_for), votes_against: said(got.votes_against),
  };
}

export const emailsIn = (text) => [...new Set((String(text || '').match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g) || []).map((e) => e.toLowerCase()))].filter((e) => !e.endsWith('@fretgone.com'));

// 给本人看过、等他回 YES 的那一份。用掉就作废，同一个 YES 不会发两遍。
export const hold = (db, ref, data) => db`insert into fretgone.funnel_event (flow, step, ref, detail) values ('special_meeting', 'ready', ${ref}, ${JSON.stringify(data)})`;
export const used = (db, ref) => db`insert into fretgone.funnel_event (flow, step, ref) values ('special_meeting', 'ready_used', ${ref})`;
export async function held(db, ref) {
  const [row] = await db`select step, detail from fretgone.funnel_event where flow='special_meeting' and step in ('ready','ready_used') and ref=${ref} order by created_at desc limit 1`;
  return row?.step === 'ready' ? JSON.parse(row.detail) : null;
}
