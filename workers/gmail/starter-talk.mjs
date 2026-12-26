// 董事会几个功能的回信、票齐、到期接回发起人的网页对话（2026-12-26）。原来对方回了信只停在那个功能自己的固定邮件里，发起人的 AI 不知道。
// 和 escalation.mjs 的 replyStep 走同一张待办表。回 true 表示 AI 接手了，调用处不再给发起人另发内容重复的固定邮件；回 false 照旧发。
// 哪段对话只认一种凭证：打开发给发起人本人邮箱的私密链接、点“发出”的那个浏览器，而且它在服务器上有对话底稿。
// 网页上填表那一下不认：谁都能填别人的邮箱，认了就等于把别人的回信交给填表的人。
import { bindKeys } from './binding.mjs';
import { replyStep, tappedFrom } from './escalation.mjs';

async function hasTalk(db, vid) {
  const flows = process.env.FRETGONE_DUE_LIVE === '0' ? ['trial_state'] : ['trial_state', 'trial_state_live'];
  const [r] = await db`select 1 as seen from fretgone.funnel_event where flow in ${db(flows)} and step = ${`web:${vid}`} and created_at > now() - interval '60 days' limit 1`;
  return !!r;
}

/** 发起人在自己的私密页上点了发出：记下是哪段对话。记不上不影响发信。 */
export async function bindStarter(db, ref, vid, email) {
  if (!vid) return false;
  try {
    if (await tappedFrom(db, ref) || !await hasTalk(db, vid)) return false;
    await db`insert into fretgone.funnel_event (flow, step, ref, vid) values ('letter_ref', 'tap', ${ref}, ${vid})`;
    await db`insert into fretgone.funnel_event (flow, step, ref, detail) values ('starter_talk', 'bound', ${ref}, ${vid})`;
    await bindKeys(db, `web:${vid}`, `email:${email}`, 'case_mail');
    return true;
  } catch (e) {
    console.warn('starter talk not noted', ref, e.message);
    return false;
  }
}

// letter_ref 网页端谁都能记（/api/fretgone/event），案号又印在标题上；所以还要有服务器自己记的那一条对得上。
async function talkOf(db, ref) {
  const tap = await tappedFrom(db, ref);
  if (!tap) return undefined;
  const [mine] = await db`select 1 as seen from fretgone.funnel_event where flow = 'starter_talk' and step in ('bound', 'opened') and ref = ${ref} and detail = ${tap.vid}`;
  return mine && await hasTalk(db, tap.vid) ? tap : undefined;
}

/**
 * 有人回了话。c 是 {reference, letter}：letter 是发给对方的那封信。sender 是回话人（去重和次数上限按它算）。
 * words 只放发起人本来就看得到的内容。调用处先核验发件人（binding.mjs signedBySender）、排除自动回复。
 */
export async function tellStarter(db, c, sender, words, step) {
  return await talkOf(db, c.reference) ? replyStep(db, c, sender, String(words || '').trim().slice(0, 2000), step) : false;
}

/** 票齐了或到期了。answers 是一行一个结果；同一个 mark 只接一次。step 只交出待办号，提交以后再叫网站。 */
export async function tellAnswers(db, { reference, letter, answers }, mark, step) {
  if (process.env.FRETGONE_REPLY_LIVE === '0' || !answers) return false;
  const tap = await talkOf(db, reference);
  if (!tap) return false;
  const [seen] = await db`select 1 as seen from fretgone.funnel_event where flow = 'starter_talk' and step = 'answers' and ref = ${reference} and detail = ${mark}`;
  if (seen) return false;
  await db`insert into fretgone.funnel_event (flow, step, ref, detail) values ('starter_talk', 'answers', ${reference}, ${mark})`;
  const [made] = await db`insert into fretgone.funnel_event (flow, step, ref, detail) values ('due_step', ${`web:${tap.vid}`}, 'waiting', ${JSON.stringify({ case: reference, letter, answers: String(answers).slice(0, 2000) })}) returning id::int as id`;
  step?.({ vid: tap.vid, id: made.id });
  return true;
}
