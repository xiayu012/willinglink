// 董事会到期不动，业主自己开会（2026-12-27）。发起人用平常话说时间地点 → 我们写好通知给他看 →
// 贴上业主邮箱、回 YES 才发（自己发过了说一声就行）→ 之后转成对这件事凑票（委托票、计票、结果走 election-votes.mjs）。
import { addDays, fineToday } from './fine-dispute.mjs';
import { openingEmail } from './election-votes.mjs';
import { hold, held, used } from './owner-words.mjs';
import { electionMethod } from './proxy-rules.mjs';
import { calledNotice, callDateProblem, noticeTiming, selfCallNeed, selfCallRule, selfCallText } from './self-call.mjs';
import { aboutRemoval, REMOVAL_FACTS } from './special-meeting-states.mjs';
import { subjectFor } from './special-meeting.mjs';

export const MOST_NOTICED = 200;
const mail = (ref, what, lines) => ({ subject: subjectFor(ref, what), body: [...lines.filter((l) => l !== null), '', 'FretGone'].join('\n') });
const HOW = 'Tell us the date, time and place in your own words, for example: February 15 at 7 PM in the clubhouse.';
const signedHomes = (signers) => new Set(signers.map((s) => s.home_key || s.home)).size;

/** 现在能不能自己召集；不能返回一句话。 */
export function callBlocker(p, rule, signed, today) {
  if (!rule) return selfCallText(p.state, p.kind);
  if (['meeting', 'reminded'].includes(p.stage)) return 'The board has set a meeting date, so there is nothing to call. Reply STATUS for the signatures.';
  if (rule.type === 'after') {
    if (!p.board_sent_on) return `First the request has to reach the board: paste their email addresses here, or tell us the day you delivered it. ${selfCallText(p.state, p.kind)}`;
    const free = addDays(p.board_sent_on, rule.days + 1);
    if (today < free) return `Not yet. The board has ${rule.days} days from ${p.board_sent_on} to give notice (${rule.cite}). If it has not, you can call the meeting from ${free}.`;
  }
  const need = selfCallNeed(p, rule);
  if (!need) return 'How many homes are there? Reply "Number of homes: 48", then tell us the date again.';
  if (signed < need) return `${signed} homes have signed and ${need} are needed to call it (${rule.cite}). Collect the rest, then tell us the date again.`;
  return null;
}

const noticeOf = (p, signers) => calledNotice(p, selfCallRule(p.state, p.kind), signers, { date: p.meeting_on, place: p.meeting_place });

function draft(ref, p, rule, signers, to) {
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
    to?.length
      ? `Reply YES and we email the notice below to: ${to.join(', ')}. Nothing goes out until you do.`
      : `Paste the owners' email addresses in a reply (up to ${MOST_NOTICED}). Nothing goes out until you then reply YES. Delivered it yourself? Just tell us.`,
    'To change the date or place, just say the new one.',
    '',
    '---',
    noticeOf(p, signers),
    '---',
  ]);
}

/** words 是 {date, time, place}。写好通知给发起人看。 */
export async function proposeCall({ ref, p, words, sender, signers }, { db, send, event }) {
  const today = fineToday();
  const rule = selfCallRule(p.state, p.kind);
  const say = (what, line) => send(sender, mail(ref, what, [line]));
  const blocker = callBlocker(p, rule, signedHomes(signers), today);
  if (blocker) return say('About calling the meeting yourselves', blocker);
  const date = words.date || p.meeting_on;
  const place = [words.time, words.place].filter(Boolean).join(', ') || p.meeting_place;
  const problem = !date ? HOW : callDateProblem(rule, date, today, p.board_sent_on);
  if (problem) return say('Which date?', problem);
  if (!place) return say('Where and when?', `The notice for ${date} needs a time and place. ${HOW}`);
  const before = await held(db, ref);
  const to = before?.what === 'notice' ? before.to : [];
  await db`update fretgone.special_meeting_petition set stage='calling', meeting_on=${date}, meeting_place=${place}, updated_at=now() where reference=${ref}`;
  await hold(db, ref, { what: 'notice', to, date, place });
  await send(sender, draft(ref, { ...p, meeting_on: date, meeting_place: place }, rule, signers, to));
  return event('call_drafted', date);
}

/** 贴了邮箱：记下来，再给他看一遍，等 YES。 */
export async function addressNotice({ ref, p, to, sender, signers }, { db, send }) {
  if (to.length > MOST_NOTICED) return send(sender, mail(ref, 'Too many addresses', [`We send to up to ${MOST_NOTICED}. Deliver the rest yourself.`]));
  await hold(db, ref, { what: 'notice', to, date: p.meeting_on, place: p.meeting_place });
  return send(sender, draft(ref, p, selfCallRule(p.state, p.kind), signers, to));
}

/** to 是要代发的邮箱；空的表示他自己发过了。改成凑票。 */
export async function noticeOut({ ref, p, to, sender, signers }, { db, send, event }) {
  // 放久了，通知期可能已经不够。
  const stale = callDateProblem(selfCallRule(p.state, p.kind), p.meeting_on, fineToday(), p.board_sent_on);
  if (stale) return send(sender, mail(ref, 'Pick a new date', [stale, HOW]));
  const me = signers.find((s) => s.name === p.organizer_name);
  const next = { ...p, mode: 'vote', items: [(p.items || []).join('; ')], stage: 'collecting', name: p.organizer_name, home: me?.home };
  // 先改状态再发，回信重复进来不会发第二遍。
  const claimed = await db`update fretgone.special_meeting_petition set mode='vote', items=${db.array(next.items)}::text[], stage='collecting', board_due=null, deadline=null, notified_at=null, updated_at=now()
    where reference=${ref} and stage='calling' returning reference`;
  if (!claimed.length) return;
  await used(db, ref);
  const by = electionMethod(next).by;
  await db`update fretgone.special_meeting_signature set plan=${by}, told_at=null where reference=${ref} and email<>${sender}`;
  await db`update fretgone.special_meeting_signature set plan='come', told_at=now() where reference=${ref} and email=${sender}`;
  if (to.length) {
    const letter = { subject: subjectFor(ref, `Notice of special meeting, ${p.meeting_on}`), body: `${p.organizer_name || 'An owner'} asked FretGone to send this to every owner. Questions go to ${sender}.\n\n${noticeOf(p, signers)}\n\nFretGone records the time of this delivery.` };
    for (const e of to) await send(e, letter);
    await send(sender, mail(ref, 'Meeting notice sent', [`We emailed the notice on ${fineToday()} to ${to.length} addresses: ${to.join(', ')}.`, 'Mail or hand it to every other home, and keep proof.', '', 'Next we count votes. That email follows.']));
  }
  await send(sender, openingEmail(ref, next));
  return event('call_noticed', String(to.length));
}
