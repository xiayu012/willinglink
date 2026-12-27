// 董事会到期不动，业主自己开会（2026-12-27）。发起人回 CALL 日期、时间、地点 → 我们写好通知给他看 →
// 他回 SEND 邮箱（或自己寄完回 NOTICED）才发 → 之后转成对这件事凑票（委托票、计票、结果走 election-votes.mjs）。
import { addDays, fineToday } from './fine-dispute.mjs';
import { afterDate, openingEmail, readDate } from './election-votes.mjs';
import { electionMethod } from './proxy-rules.mjs';
import { calledNotice, callDateProblem, noticeTiming, selfCallNeed, selfCallRule, selfCallText } from './self-call.mjs';
import { aboutRemoval, REMOVAL_FACTS } from './special-meeting-states.mjs';
import { subjectFor } from './special-meeting.mjs';

export const MOST_NOTICED = 200;
const mail = (ref, what, lines) => ({ subject: subjectFor(ref, what), body: [...lines.filter((l) => l !== null), '', 'FretGone'].join('\n') });
const emailsIn = (text) => [...new Set((String(text).match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g) || []).map((e) => e.toLowerCase()))];
const firstLine = (text) => String(text || '').split('\n').map((l) => l.trim()).find(Boolean) || '';

/** 这封发起人回信归不归这里管。 */
export function isOwnerCall(p, text) {
  if (p.mode !== 'meeting') return false;
  const first = firstLine(text);
  return /^(call|noticed)\b/i.test(first) || (p.stage === 'calling' && /^(send|sent)\b/i.test(first));
}

/** 现在能不能自己召集；不能返回一句话。 */
export function callBlocker(p, rule, signed, today) {
  if (!rule) return selfCallText(p.state, p.kind);
  if (['meeting', 'reminded'].includes(p.stage)) return 'The board has set a meeting date, so there is nothing to call. Reply STATUS for the signatures.';
  if (rule.type === 'after') {
    if (!p.board_sent_on) return `First the request has to reach the board: reply SEND with their addresses, or SENT and the date you delivered it. ${selfCallText(p.state, p.kind)}`;
    const free = addDays(p.board_sent_on, rule.days + 1);
    if (today < free) return `Not yet. The board has ${rule.days} days from ${p.board_sent_on} to give notice (${rule.cite}). If it has not, you can call the meeting from ${free}.`;
  }
  const need = selfCallNeed(p, rule);
  if (!need) return 'How many homes are there? Reply "Number of homes: 48", then CALL again.';
  if (signed < need) return `${signed} homes have signed and ${need} are needed to call it (${rule.cite}). Collect the rest, then reply CALL again.`;
  return null;
}

function draft(ref, p, rule, signers, when) {
  const removal = aboutRemoval(p.items) ? /** @type {Record<string, any>} */ (REMOVAL_FACTS)[p.state] : null;
  return mail(ref, 'Check your meeting notice', [
    selfCallText(p.state, p.kind),
    '',
    noticeTiming(rule, p.state),
    ...(removal ? [`Removing a director has its own voting rules (${removal.cite}): ${removal.mechanism.consequence} Use a secret ballot if the law or your documents ask for one.`] : []),
    '',
    ...(electionMethod({ ...p, mode: 'vote' }).by === 'ballot' ? ['This vote goes by ballot, not proxy. Ballots normally come from the association, so ask the board in writing for them when you send the notice. If it will not issue them, that is a matter for court.'] : []),
    'Every owner must get this notice, not just those who signed. Email may not count unless your documents or that owner agreed to it, so also mail or hand it to every home, and keep proof.',
    'Have the signers sign their names on a printed copy of the request and keep it with your proof of delivery.',
    '',
    `Read the notice below. Nothing goes out until you answer. Then reply SEND and the owners' email addresses (up to ${MOST_NOTICED}), or deliver it yourself and reply NOTICED.`,
    'To change the date or place, reply CALL again.',
    '',
    '---',
    calledNotice(p, rule, signers, when),
    '---',
  ]);
}

export async function handleOwnerCall({ ref, p, text, sender, signers }, { db, send, event }) {
  const today = fineToday();
  const rule = selfCallRule(p.state, p.kind);
  const first = firstLine(text);
  const signed = new Set(signers.map((s) => s.home_key || s.home)).size;
  const blocker = callBlocker(p, rule, signed, today);
  if (blocker) return send(sender, mail(ref, 'About calling the meeting yourselves', [blocker]));

  const call = first.match(/^call\b[\s:,-]*(.*)$/i);
  if (call) {
    const date = readDate(call[1], today);
    const problem = !date ? 'Reply CALL with the date, time and place, like: CALL 2027-02-15, 7 PM, Clubhouse' : callDateProblem(rule, date, today, p.board_sent_on);
    if (problem) return send(sender, mail(ref, 'Which date?', [problem]));
    const place = afterDate(call[1]);
    if (!place) return send(sender, mail(ref, 'Where and when?', [`The notice needs a time and place. Reply like: CALL ${date}, 7 PM, Clubhouse`]));
    await db`update fretgone.special_meeting_petition set stage='calling', meeting_on=${date}, meeting_place=${place}, updated_at=now() where reference=${ref}`;
    await send(sender, draft(ref, p, rule, signers, { date, place }));
    return event('call_drafted', date);
  }
  if (p.stage !== 'calling') return send(sender, mail(ref, 'First the date', ['Reply CALL with the date, time and place, like: CALL 2027-02-15, 7 PM, Clubhouse']));

  // 放久了，通知期可能已经不够。
  const stale = callDateProblem(rule, p.meeting_on, today, p.board_sent_on);
  if (stale) return send(sender, mail(ref, 'Pick a new date', [stale, 'Reply CALL with the new date, time and place.']));
  let to = [];
  if (/^send\b/i.test(first)) {
    to = emailsIn(text).filter((e) => e !== sender && !e.endsWith('@fretgone.com'));
    if (!to.length || to.length > MOST_NOTICED) return send(sender, mail(ref, 'Which addresses?', [`Reply SEND and the owners' email addresses, up to ${MOST_NOTICED}. Or deliver the notice yourself and reply NOTICED.`]));
  }
  // 先改状态再发，回信重复进来不会发第二遍。
  const me = signers.find((s) => s.name === p.organizer_name);
  const next = { ...p, mode: 'vote', items: [(p.items || []).join('; ')], stage: 'collecting', name: p.organizer_name, home: me?.home };
  const claimed = await db`update fretgone.special_meeting_petition set mode='vote', items=${db.array(next.items)}::text[], stage='collecting', board_due=null, deadline=null, notified_at=null, updated_at=now()
    where reference=${ref} and stage='calling' returning reference`;
  if (!claimed.length) return;
  const by = electionMethod(next).by;
  await db`update fretgone.special_meeting_signature set plan=${by}, told_at=null where reference=${ref} and email<>${sender}`;
  await db`update fretgone.special_meeting_signature set plan='come', told_at=now() where reference=${ref} and email=${sender}`;
  if (to.length) {
    const notice = calledNotice(p, rule, signers, { date: p.meeting_on, place: p.meeting_place });
    const letter = { subject: subjectFor(ref, `Notice of special meeting, ${p.meeting_on}`), body: `${p.organizer_name || 'An owner'} asked FretGone to send this to every owner. Questions go to ${sender}.\n\n${notice}\n\nFretGone records the time of this delivery.` };
    for (const e of to) await send(e, letter);
    await send(sender, mail(ref, 'Meeting notice sent', [`We emailed the notice on ${today} to ${to.length} addresses: ${to.join(', ')}.`, 'Mail or hand it to every other home, and keep proof.', '', 'Next we count votes. That email follows.']));
  }
  await send(sender, openingEmail(ref, next));
  return event('call_noticed', String(to.length));
}
