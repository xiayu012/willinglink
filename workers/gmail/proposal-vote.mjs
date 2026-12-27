// 对一项提案凑票：涨会费、改章程、摊派（2026-12-24；起因 r/HOA v3nv81 俄勒冈会费翻倍加过户费、997zis 佛州改章程、1n5voi1 纽约收撤委托书）。
// 和董事选举共用一套轮子（election-votes.mjs：邻居链接页、按户计数、会前自动催、改期接着数），mode='vote'；这里只放不一样的字。
// 主轴是开会那天：从它倒排哪天发出表格、哪天催、哪天委托票要到手。委托票由邻居自己勾赞成或反对，我们不替任何一边勾，也不评论提案。
// 不算通过要几票：各小区文件不同，叫发起人自己查，只提醒委托票同时算进开会人数。确定性模板，不调模型。
import { addDays, fineToday } from './fine-dispute.mjs';
import { electionMethod, electionRule, proposalProxyRule, proxiesDue } from './proxy-rules.mjs';
import { signPage, subjectFor } from './special-meeting.mjs';

const BLANK = '______________________________';
const mail = (ref, what, lines) => ({ subject: subjectFor(ref, what), body: [...lines.filter((l) => l !== null), '', 'FretGone'].join('\n') });
const holder = (p) => p.proxy_holder || p.organizer_name || p.name || 'the neighbor who invited you';
const question = (p) => p.items?.[0] || '';
export const revokeLink = (ref) => `${signPage(ref)}/revoke`;

/** 从开会那天倒排。已经过去的日子写“今天”。 */
export function countdown(p, today = fineToday()) {
  if (!p.meeting_on) return ['Tell us the meeting date as soon as you know it. Every step below is counted back from that day, and the form must name it.'];
  const ballot = electionMethod(p).by === 'ballot';
  const day = (d) => (d <= today ? 'Today' : `By ${d}`);
  const due = proxiesDue(p);
  return [
    'Counting back from the meeting:',
    `- ${day(addDays(p.meeting_on, -10))}: every home has the invite below, on paper for those not on email.`,
    ...(ballot
      ? [`- ${day(addDays(p.meeting_on, -10))}: we remind neighbors to send their ballots.`]
      : [`- ${day(addDays(due, -4))}: we remind neighbors who have not handed in a form. You knock on the doors that only promised.`, `- ${day(due)}: signed proxies are in your hands.`]),
    `- ${p.meeting_on}: the meeting. Bring the paper forms and a copy of each.`,
  ];
}

export function voteCounts(p, t) {
  const ballot = electionMethod(p).by === 'ballot';
  return [
    `${ballot ? 'Ballots mailed' : 'Signed proxies in hand'}: ${t.inHand.length}`,
    `Say they will come in person: ${t.coming.length}`,
    `Promised to ${ballot ? 'mail a ballot' : 'give a signed proxy'}, not done yet: ${t.promised.length}`,
    'This counts homes, not For or Against. Each neighbor marks that on their own form.',
  ];
}

export function voteInvitation(ref, p) {
  const ballot = electionMethod(p).by === 'ballot';
  return [
    `Neighbors at ${p.community || 'our community'},`,
    '',
    `There is a vote${p.meeting_on ? ` at the owners' meeting on ${p.meeting_on}${p.meeting_place ? `, ${p.meeting_place}` : ''}` : ' coming'}${question(p) ? ` on this: ${question(p)}` : ''}.`,
    '',
    ballot ? 'Send in your ballot, or come to the meeting. Tell us which (one minute):' : 'Cannot come? Sign a proxy and a neighbor carries your vote, For or Against as you mark it. Tell us your plan (one minute):',
    signPage(ref),
    '',
    'You decide how you vote. Your email stays private.',
  ].join('\n');
}

export function voteProxyForm(p) {
  if (electionMethod(p).by !== 'proxy') return null;
  const rule = electionRule(p.state, p.kind);
  const read = proposalProxyRule(p.state, p.kind);
  return {
    title: 'Proxy for a vote at the owners\' meeting',
    lines: [
      `Association: ${p.community || BLANK}`,
      `Meeting date: ${p.meeting_on || BLANK}`,
      `Time and place: ${p.meeting_place || `${BLANK}${BLANK}`}`,
      '',
      `I appoint ${p.proxy_holder || p.organizer_name || `${BLANK} (name of the person who will come for me)`} as my proxy to attend this meeting, and any lawful adjournment of it, to be counted as present, and to cast my vote as marked below.`,
      '',
      `The question: ${question(p) || `${BLANK}${BLANK}`}`,
      '',
      '    [  ] For',
      '    [  ] Against',
      '',
      'If I mark neither, this proxy only counts toward the number of owners needed for the meeting. It does not vote on the question.',
      'This proxy is only for this meeting. I can revoke it before it is used.',
      ...(rule.notice ? ['', rule.notice] : []),
      '',
      `Owner's name (print): ${BLANK}`,
      '',
      `Home (address or unit): ${BLANK}`,
      '',
      `Owner's signature: ${BLANK}`,
      '',
      `Date signed: ${BLANK}`,
      ...(rule.witness ? ['', `Witness signature: ${BLANK}`, '', `Witness full name and address: ${BLANK}`] : []),
      ...(read?.extra ? ['', read.extra] : []),
    ],
  };
}

/** 撤回以前签过的委托票。不说对方骗人，只撤。 */
export function revocationForm(p) {
  const read = proposalProxyRule(p.state, p.kind);
  return {
    title: 'Revocation of a proxy',
    lines: [
      `To the person presiding at the owners' meeting and the Board of Directors${p.community ? `, ${p.community}` : ''}`,
      '',
      `Meeting date: ${p.meeting_on || BLANK}`,
      '',
      'I revoke every proxy I signed before the date below for this meeting and any adjournment of it.',
      'Please do not count it. If I sign a new proxy after this date, only the new one is to be used.',
      'Please confirm in writing that you received this.',
      '',
      `The person I had named (if you remember): ${BLANK}`,
      '',
      `Owner's name (print): ${BLANK}`,
      '',
      `Home (address or unit): ${BLANK}`,
      '',
      `Owner's signature: ${BLANK}`,
      '',
      `Date signed: ${BLANK}`,
      '',
      'Send this to the board or the manager before the meeting, hand a copy to the person presiding when you arrive or have someone do it for you, keep proof of when you sent it, and tell the person you had named.',
      ...(read ? ['', read.revoke] : []),
    ],
  };
}

export function voteNeighborSteps(ref, p, plan) {
  const { by } = electionMethod(p);
  if (plan === 'come') return [p.meeting_on ? `Please come on ${p.meeting_on}${p.meeting_place ? `, ${p.meeting_place}` : ''}. We remind you the day before.` : 'We email you when the meeting date is set.', `Cannot make it after all? Reply ${by === 'ballot' ? 'BALLOT' : 'PROXY'}.`];
  if (by === 'ballot') return [
    'This email is not a vote. Only the ballot counts.',
    '',
    '1. Watch for the ballot from your association. Not there two weeks before the meeting? Ask the manager for one.',
    '2. Fill it out yourself and follow its instructions on envelopes and signatures.',
    `3. Send it in right away${p.meeting_on ? `. The meeting is on ${p.meeting_on}` : ''}.`,
    '4. Reply MAILED when it is sent.',
    '',
    'Never hand a blank ballot to anyone.',
  ];
  if (!p.meeting_on) return ['This email is not a proxy. The form must name the meeting date, so we email it to you as soon as the date is set.'];
  return [
    'This email is not a proxy. Only a signed form counts.',
    '',
    '1. Print this form. Your documents or the meeting notice may require their own form or an earlier deadline, so check them.',
    `${signPage(ref)}/proxy`,
    '2. Mark For or Against yourself, sign and date it.',
    `3. Give it to ${holder(p)} by ${proxiesDue(p)}.`,
    '',
    `Signed a proxy for someone else earlier and want to change it? Use this: ${revokeLink(ref)}`,
    '',
    `You can also reply with a photo or scan and we pass it to ${p.organizer_name || 'the organizer'}. Keep the paper.`,
  ];
}

export function voteOpening(ref, p, { invitation }) {
  const m = electionMethod(p);
  const read = proposalProxyRule(p.state, p.kind);
  const missing = [!p.community && 'Community name', !p.items.length && 'Proposal', !p.meeting_on && 'Meeting date', !p.meeting_place && p.meeting_on && 'Meeting time and place', !p.name && 'Your name', !p.home && 'Your home'].filter(Boolean);
  return mail(ref, `Your vote count: ${p.community || p.state}`, [
    ...countdown(p),
    '',
    ...(m.by === 'ballot'
      ? [m.ask ? 'Do your documents or the meeting notice allow proxies for this vote? Reply PROXIES YES or PROXIES NO. Until then we ask neighbors to come or use a ballot.' : 'We ask neighbors to come or send in their ballots.']
      : [`Neighbors who cannot come can sign a proxy${read ? ` (${read.cite})` : ''}. An email saying yes is not a proxy: only a signed form counts, so we count those separately.`, ...(read?.extra ? [read.extra] : []), 'If your documents forbid proxies, reply PROXIES NO.']),
    '',
    'Before you collect: find in your documents how many votes this needs to pass, and whether it is counted among those present or among all homes. A proxy also counts toward the number needed for the meeting to be held, whichever way it is marked.',
    ...(missing.length ? ['', 'Still needed. Reply with these lines filled in:', ...missing.map((x) => `${x}:`)] : []),
    ...(p.meetingText && !p.meeting_on ? ['', `We could not read "${p.meetingText.slice(0, 80)}" as a coming date. Just tell us the date, time and place.`] : []),
    '',
    'What to do:',
    '1. Forward the invite below to your neighbors.',
    m.by === 'ballot' ? '2. We tell each neighbor how to vote, remind them, and count the ballots they say they mailed.' : `2. Each neighbor gets the form and a reminder. When a signed proxy is in your hands, reply PROXY and the home, like PROXY Unit 4B. ${holder(p)} must bring them to the meeting.`,
    ...(m.by === 'ballot' ? [] : [`3. A neighbor who already gave a proxy to someone else and changes their mind signs this: ${revokeLink(ref)}`]),
    '',
    'Reply STATUS for the count and the list of homes. If the date changes, just tell us.',
    '',
    '---',
    invitation,
    '---',
    '',
    'General information, not legal advice.',
  ]);
}

export function voteOrganizerMail(ref, p, key, { counts, roster, meetingText }) {
  const ballot = electionMethod(p).by === 'ballot';
  const what = key.split(':')[0];
  if (what === 'count') return mail(ref, 'The vote is close: who has not handed in', [
    ballot ? `The meeting is on ${p.meeting_on}. Call or knock on the doors that have not mailed a ballot.` : `The meeting is on ${p.meeting_on}. Signed proxies should be in your hands by ${proxiesDue(p)}. Knock on the doors below that only promised.`,
    '', ...counts, ...roster,
  ]);
  if (what === 'tomorrow') return mail(ref, 'The vote is tomorrow', [
    `The meeting is tomorrow, ${meetingText}.`, '', ...counts, '', 'Bring:',
    ...(ballot ? ['- Your own ballot, if you have not sent it.'] : ['- Every signed proxy, on paper, and a copy of each. Hand them in at check-in before the meeting starts.']),
    '- The meeting notice and the wording of what is being voted on.', '', 'At the meeting:',
    '- Ask for the number of owners present and by proxy, and the number of votes needed, to be read out and written in the minutes.',
    '- Ask that an owner from each side watch the counting.',
    '- If you disagree with how something is handled, say so and ask for it to be written in the minutes.',
  ]);
  return mail(ref, 'How did the vote go?', [
    `The meeting was on ${p.meeting_on}.`, '', 'It is done: reply DONE.', 'It was moved or could not be held: tell us the new date. We tell every neighbor, and the count carries on.', 'Votes were counted: tell us how many for and against, and we draft the result for the neighbors.', '',
    'Ask the board in writing for the result, the number of votes cast, how many were needed, and the proxies and ballots.',
  ]);
}
