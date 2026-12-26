// 带计票标签的来信（征询 OS、摊派 SA、董事书面同意 BC、凑票 GA）没有人接时，照实回一封固定短信。
// 起因（2026-12-23）：通用邮件 AI 会替计票功能说“已记下您的票”这种假话，所以这四类不再走它；
// 可是各功能只在有人可转时才转，剩下的就没人理了：唯一的董事回信提问、只带附件没有正文、名单外的人、草稿和已撤回的案子。
// 规矩：
//  1) 功能自己已经给任何人发过信，就不再补。
//  2) 只说实话：没转给别人、不算票、什么都没变，再给他自己的页面。
//  3) 主题不带标签：他回这封就交给通用 AI 答，不会又绕回来。
//  4) 自动回复不理；同一个人同一件事一天最多三封，免得两个机器人对聊。
//  5) 凑票那边答应过发起人不给邻居写信：邻居的回信照旧不回，只回发起人；抄了别人的是他们之间在聊，不插嘴。
import { boardConsentReference, consentUrl } from './board-consent.mjs';
import { directorCan } from './board-consent-states.mjs';
import { NOT_A_PERSON } from './email-ai.mjs';
import { groupReference } from './group-tally.mjs';
import { surveyReference, surveyUrl } from './owner-survey.mjs';
import { boardCan } from './owner-survey-count.mjs';
import { whoReference, whoUrl } from './who-handles.mjs';
import { starterCan } from './who-handles-lines.mjs';
import { assessmentUrl } from './special-assessment-link.mjs';
import { assessmentReference } from './special-assessment.mjs';

const DAILY = 3;
const ASK = 'If you have a question, reply to this email. Our AI assistant will read it.';

/** 每个功能：编号、来信不算什么、这个人自己的页面、他在页面上能做什么（没写就不说）。 */
const FEATURES = [
  { of: surveyReference, isNot: 'an answer to the survey', page: async (db, ref, from) => (await db`select p.id, p.role, s.stage from fretgone.owner_survey_person p join fretgone.owner_survey s on s.ref = p.ref where p.ref=${ref} and p.active and lower(p.email)=${from} order by p.role limit 1`).map((p) => ({ url: surveyUrl(p.id), can: p.role === 'board' ? boardCan(p.stage) : '' }))[0] },
  { of: whoReference, isNot: 'an answer on the list', page: async (db, ref, from) => (await db`select p.id, p.starter, c.stage from fretgone.who_person p join fretgone.who_case c on c.ref = p.ref where p.ref=${ref} and p.active and lower(p.email)=${from} limit 1`).map((p) => ({ url: whoUrl(p.id), can: p.starter && !['closed', 'cancelled'].includes(p.stage) ? starterCan(p.stage) : '' }))[0] },
  { of: assessmentReference, isNot: 'a vote', page: async (db, ref, from) => (await db`select id from fretgone.special_assessment_person where ref=${ref} and active and lower(email)=${from} limit 1`).map((p) => ({ url: assessmentUrl(p.id) }))[0] },
  { of: boardConsentReference, isNot: 'a signature', page: async (db, ref, from) => (await db`select p.id, p.starter, c.stage from fretgone.board_consent_person p join fretgone.board_consent c on c.ref = p.ref where p.ref=${ref} and p.active and lower(p.email)=${from} limit 1`).map((p) => ({ url: consentUrl(p.id), can: directorCan(p.stage, p.starter) }))[0] },
];

export const automated = (h) => (h.get('auto-submitted') || 'no').toLowerCase() !== 'no' || h.has('list-id') || h.has('x-autoreply') || /bulk|list|junk|auto_reply/i.test(h.get('precedence') || '');
/** 去掉引用的旧信后，他自己写了字没有。 */
const wrote = (body) => {
  const lines = String(body || '').replace(/\r\n?/g, '\n').split('\n');
  const cut = lines.findIndex((l) => /^\s*>|^On .+ wrote:\s*$|^-{2,}\s*(Forwarded|Original) message|^From:\s.+@/i.test(l));
  return (cut >= 0 ? lines.slice(0, cut) : lines).join('').trim() !== '';
};

/** @param {{ isNot: string, page?: { url: string, can?: string }, text?: boolean }} o */
export function notPassedOn({ isNot, page, text = true }) {
  return {
    subject: 'Your email was not passed on',
    body: [
      text ? `We received your email but did not send it to anyone else. It does not count as ${isNot}, and nothing has changed.`
        : `Your email had no message we could read. We pass on text only, not attachments, so no one else received it. It does not count as ${isNot}. If you meant it for someone, please send it to them directly.`,
      '',
      ...(page ? [page.can || 'Everything on this matter is done on your own page.', '', 'Your page:', page.url]
        : ['Your address is not on the list for this matter. If you are part of it, write again from the address the board has for you, or contact the board directly.']),
      '', ASK].join('\n'),
  };
}

export function organizerNote(c) {
  return {
    subject: 'About your invitation to neighbors',
    body: [!c ? 'We have no invitation on file for this email, so we are not counting any replies.'
      : c.stage === 'closed' ? 'We have your email. The count for this invitation is closed, and nothing has changed.'
        : `We have your email, and nothing has changed. We are still counting replies until ${c.due} and will then email you the totals. To stop earlier, reply to our first email about this invitation with the single word DONE.`,
    '', ASK].join('\n'),
  };
}

/**
 * 先让功能自己处理；它一封都没发，再看要不要补这封短信。返回 true 表示补发了。
 * @param {{ db: any, send: any, handle: (send: any) => Promise<any>, headers: Map<string, string>, body: string, sender: string, mailbox: string }} o
 */
export async function answerIfSilent({ db, send, handle, headers, body, sender, mailbox }) {
  let sent = 0;
  // 第二个参数：没发信但话已经接给了发起人的对话（starter-talk.mjs），也算办了。
  await handle((...mail) => { sent++; return send(...mail); }, () => { sent++; });
  const from = String(sender || '').trim().toLowerCase();
  const own = String(mailbox).toLowerCase();
  if (sent || !from || from === own || NOT_A_PERSON.test(from) || automated(headers)) return false;
  const subject = headers.get('subject');
  let ref, note;
  const f = FEATURES.find((x) => x.of(subject));
  if (f) {
    ref = f.of(subject);
    note = notPassedOn({ isNot: f.isNot, page: await f.page(db, ref, from), text: wrote(body) });
  } else {
    ref = groupReference(subject);
    if (!ref) return false;
    const others = (`${headers.get('to') || ''},${headers.get('cc') || ''}`.match(/[^\s<>,;"]+@[^\s<>,;"]+/g) || []).map((x) => x.toLowerCase()).filter((x) => x !== from && x !== own);
    const [c] = await db`select organizer_email, stage, to_char(count_due, 'YYYY-MM-DD') as due from fretgone.group_case where reference=${ref}`;
    if (others.length || (c && c.organizer_email.toLowerCase() !== from)) return false;
    note = organizerNote(c);
  }
  const key = `${ref}:${from}`;
  const [{ n }] = await db`select count(*)::int as n from fretgone.funnel_event where flow='tally_mail' and ref=${key} and created_at > now() - interval '1 day'`;
  if (n >= DAILY) return false;
  await db`insert into fretgone.funnel_event (flow, step, ref) values ('tally_mail', 'not_passed_on', ${key})`;
  await send(from, note);
  return true;
}
