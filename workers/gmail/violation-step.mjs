// 违规案里业主回应了，接回发起的董事跟网站 AI 的那段对话（2026-12-26，接法同 escalation.mjs replyStep）。
// 只认董事从自己的私人链接操作时用的那个浏览器，而且那个浏览器里确实有一段对话：开案那一下没核验过人，记了会把业主的话接给别人。
// 记在 funnel_event 的 letter_ref 里，detail 是那位董事的编号。
import { replyStep, tappedFrom } from './escalation.mjs';

/** 这个浏览器在网站上有没有一段 AI 接得下去的对话。 */
export async function hasTalk(db, vid) {
  const [talk] = await db`select 1 as seen from fretgone.funnel_event where flow in ('trial_state', 'trial_state_live') and step = ${`web:${vid}`} and created_at > now() - interval '60 days' limit 1`;
  return !!talk;
}

/** 董事在私人页面上做了一步：记下是哪段对话。只记第一次。 */
export async function noteDirectorTap(db, ref, vid, personId = '') {
  if (!vid || (await tappedFrom(db, ref)) || !(await hasTalk(db, vid))) return false;
  await db`insert into fretgone.funnel_event (flow, step, ref, vid, detail) values ('letter_ref', 'tap', ${ref}, ${vid}, ${personId})`;
  return true;
}

/** 业主回应了。AI 接手、而且说的话能寄到那位董事邮箱（绑定过）时回他的编号：固定邮件不用再发给他。否则回 null，照旧发。 */
export async function ownerAnswered(db, ref, sender, reply, step) {
  const [c] = await db`select data ->> 'evidence' as evidence from fretgone.violation_case where ref = ${ref}`;
  if (!c || c.evidence === 'true') return null;
  const [tap] = await db`select vid, detail from fretgone.funnel_event where flow = 'letter_ref' and ref = ${ref} and vid is not null order by id limit 1`;
  if (!tap) return null;
  // 给业主寄出的最近一封信。
  const [sent] = await db`select body from fretgone.violation_outbox where ref = ${ref} and status in ('sent', 'unsure') order by sent_at desc limit 1`;
  if (!sent?.body) return null;
  if (!(await replyStep(db, { reference: ref, letter: sent.body }, sender, reply, step))) return null;
  const [director] = await db`select id, email from fretgone.violation_person where id = ${tap.detail} and ref = ${ref} and role = 'board' and active`;
  if (!director?.email) return null;
  const [a, b] = [`web:${tap.vid}`, `email:${director.email.toLowerCase()}`].sort();
  const [bound] = await db`select 1 as seen from fretgone.binding where a = ${a} and b = ${b}`;
  return bound ? director.id : null;
}
