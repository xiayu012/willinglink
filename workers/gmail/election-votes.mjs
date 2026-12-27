// 董事会选举凑票（2026-12-23，Reddit 1fs6vw1：佛州 HOA 七年同一批董事，通知卡着最短天数寄、开会选在周四上午，人数不够，得再开一次）。
// 接在联名那套轮子上（special-meeting.mjs：邻居链接页、按户去重计数、够数通知、会前提醒），同一张表，mode='election'：
// 目标从“联名比例”换成“开会最低人数”；记的不是签名，是每户打算怎么投：亲自来 / 签委托票 / 寄选票。
// 邮件里说“我愿意”不等于委托票。所以“答应了”和“签好的在手里”分开数，只有发起人回 PROXY 门牌号（拿到签字的纸）才算在手里。
// 选董事不许用委托票的州或公寓（proxy-rules.mjs），整套换成催大家寄选票，邻居寄出后回 MAILED。
// 只替发起人本人交参选报名书；别的候选人得自己交，我们不替没点头的人报名。双方都能用，不评论现任董事。
// 确定性模板，不调模型。邻居的邮箱不给发起人，也不给董事会。
import { readGoAhead } from './owner-survey-reply.mjs';
import { emailsIn, hold, held, used } from './owner-words.mjs';
import { addDays, fineToday, parseDate } from './fine-dispute.mjs';
import { electionMethod, electionRule, needsFreshProxies, proxiesDue, quorumLine, quorumOf, turnoutLine } from './proxy-rules.mjs';
import { voteCounts, voteInvitation, voteNeighborSteps, voteOpening, voteProxyForm, voteOrganizerMail } from './proposal-vote.mjs';
import { CONTACT, field, homeKey, isWithdraw, listAfter, norm, parseSignature, signPage, subjectFor } from './special-meeting.mjs';

const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
const DATE_WORDS = /\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+(\d{1,2})(?:st|nd|rd|th)?\b(?:,?\s+(20\d\d))?/i;

/** 会议日期：2027-01-15、1/15/2027、January 15, 2027、Thursday Jan 15 都认；没写年份就取下一个还没过去的。 */
export function readDate(raw, today) {
  const s = String(raw || '').trim();
  const m = s.match(DATE_WORDS);
  if (!m) {
    const d = parseDate(s.replace(/^[a-z]+,?\s+/i, ''), today);
    return d && d < today && !/\d{4}|\/\d{2}\b.*\//.test(s) ? parseDate(d.replace(/^\d{4}/, (y) => String(Number(y) + 1)), today) : d;
  }
  const month = String(MONTHS.findIndex((x) => x.startsWith(m[1].toLowerCase())) + 1).padStart(2, '0');
  const at = (y) => parseDate(`${y}-${month}-${m[2].padStart(2, '0')}`, today);
  if (m[3]) return at(m[3]);
  const d = at(today.slice(0, 4));
  return d && d < today ? at(Number(today.slice(0, 4)) + 1) : d;
}
/** 日期后面剩下的就是时间地点（"MEETING January 15, 2027, 11 AM, Clubhouse"）。 */
export const afterDate = (raw) => String(raw || '').replace(/^\s*(?:(?:mon|tues|wednes|thurs|fri|satur|sun)day|mon|tue|wed|thu|fri|sat|sun)\b[,.]?\s*/i, '')
  .replace(/^(?:\d{4}-\d{1,2}-\d{1,2}|\d{1,2}\/\d{1,2}(?:\/\d{2,4})?)/, '').replace(new RegExp(`^${DATE_WORDS.source}`, 'i'), '').replace(/^[\s,;.]*(?:at\s+)?/i, '').trim().slice(0, 200);
const yesNo = (s) => (/^\s*(yes|y|allowed)\b/i.test(s) ? true : /^\s*(no|n|not)\b/i.test(s) ? false : null);

export function parseElectionBody(body, today = fineToday()) {
  const lines = norm(body);
  const homes = Number(field(lines, 'Number of homes[^:]*').replace(/[, ]/g, '')) || null;
  const pct = Number(field(lines, 'Percentage your bylaws require[^:]*').match(/(\d{1,3}(?:\.\d+)?)/)?.[1]) || null;
  const meetingText = field(lines, 'Meeting date[^:]*');
  const deadlineText = field(lines, 'Last day to sign up[^:]*', 80);
  const meeting = readDate(meetingText, today);
  const deadline = readDate(deadlineText, today);
  return {
    community: field(lines, 'Community name'),
    homes: homes && homes < 1e6 && Number.isInteger(homes) ? homes : null,
    items: listAfter(lines, 'Candidates'),
    proposal: field(lines, 'Proposal[^:]*', 300),
    meetingText,
    meeting_on: meeting && meeting >= today ? meeting : null,
    meeting_place: field(lines, 'Meeting time and place[^:]*') || afterDate(meeting ? meetingText : ''),
    deadlineText,
    deadline: deadline && deadline >= today ? deadline : null,
    proxy_holder: field(lines, 'Who will carry[^:]*', 100),
    proxies_ok: yesNo(field(lines, 'Do your bylaws allow proxies[^:]*')),
    bylaws_pct: pct && pct <= 100 ? pct : null,
    name: field(lines, 'Your name', 100),
    home: field(lines, 'Your home[^:]*', 150),
  };
}

const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const bullets = (items) => items.map((i) => `- ${i}`).join('\n');
const holderOf = (p) => p.proxy_holder || p.organizer_name || p.name || 'the neighbor who invited you';
const meetingText = (p) => (p.meeting_on ? `${p.meeting_on}${p.meeting_place ? `, ${p.meeting_place}` : ''}` : '');
const mail = (ref, what, lines) => ({ subject: subjectFor(ref, what), body: [...lines.filter((l) => l !== null), '', 'FretGone'].join('\n') });
export const proxyLink = (ref) => `${signPage(ref)}/proxy`;
export const candidateLink = (ref) => `${signPage(ref)}/candidate`;

/** 每户只算一次。inHand：签字委托票在手（或选票已寄）；coming：说会亲自来；promised：答应了还没交。 */
export function tally(p, people) {
  const by = new Map();
  for (const s of people) {
    const rank = s.proxy_on ? 3 : s.plan === 'come' ? 2 : 1;
    const old = by.get(s.home_key);
    if (!old || rank > old.rank) by.set(s.home_key, { ...s, rank });
  }
  const homes = [...by.values()];
  const inHand = homes.filter((h) => h.rank === 3);
  const coming = homes.filter((h) => h.rank === 2);
  const promised = homes.filter((h) => h.rank === 1);
  // 对提案投票不算“够不够”：过几票各小区文件不同，拿选董事的开会人数去比会误导。
  const need = p.mode === 'vote' ? null : quorumOf(p).homes;
  const sure = inHand.length + coming.length;
  return { inHand, coming, promised, sure, need, enough: Boolean(need && sure >= need) };
}

const planWord = (p) => (electionMethod(p).by === 'ballot' ? 'mail a ballot' : 'give a signed proxy');

export function countLines(p, people) {
  const t = tally(p, people);
  if (p.mode === 'vote') return voteCounts(p, t);
  const ballot = electionMethod(p).by === 'ballot';
  return [
    `${ballot ? 'Ballots mailed' : 'Signed proxies in hand'}: ${t.inHand.length}`,
    `Say they will come in person: ${t.coming.length}`,
    `Promised to ${planWord(p)}, not done yet: ${t.promised.length}`,
    t.need ? `Homes needed: ${t.need}. ${t.enough ? 'You have enough if everyone who promised to come shows up. Keep collecting: some will not.' : `${t.need - t.sure} to go.`}` : quorumLine(p),
    ...(t.need ? ['Other owners who come or vote also count.'] : []),
  ];
}

/** 逐户名单：谁交了、谁会来、谁只是答应了。没有邮箱。 */
export function rosterLines(p, people) {
  const t = tally(p, people);
  const ballot = electionMethod(p).by === 'ballot';
  const row = (s) => `- ${s.home}${s.name ? `, ${s.name}` : ''}`;
  return [
    ...(t.inHand.length ? ['', ballot ? 'Ballot mailed:' : 'Signed proxy in hand:', ...t.inHand.map(row)] : []),
    ...(t.promised.length ? ['', ballot ? 'Has not said the ballot is mailed:' : 'Promised, no signed proxy yet:', ...t.promised.map((s) => `${row(s)}${s.proxy_copy_at ? ' (sent a photo, check it)' : ''}`)] : []),
    ...(t.coming.length ? ['', 'Coming in person:', ...t.coming.map(row)] : []),
  ];
}

/** 转给邻居的那一段。 */
export function electionInvitation(ref, p) {
  if (p.mode === 'vote') return voteInvitation(ref, p);
  const { by } = electionMethod(p);
  return [
    `Neighbors at ${p.community || 'our community'},`,
    '',
    `${turnoutLine(p)}${p.meeting_on ? ` The meeting is on ${meetingText(p)}.` : ''}`,
    ...(p.items.length ? ['', 'Running for the board:', bullets(p.items)] : []),
    '',
    by === 'ballot' ? 'Mail your ballot, or come to the meeting. Tell us which (one minute):' : 'Cannot come? Sign a proxy and a neighbor carries your vote. Tell us your plan (one minute):',
    signPage(ref),
    '',
    'You can vote for anyone. Your email stays private.',
  ].join('\n');
}

/** 参选报名书。只写事实和要求，签字栏留在 PDF 上。 */
export function declarationLines(p, name = '', home = '') {
  const fl = p.state === 'Florida' && p.kind !== 'condo';
  return [
    `To the Board of Directors and the Secretary${p.community ? `, ${p.community}` : ''}`,
    '',
    `I${name ? `, ${name}${home ? `, of ${home}` : ''},` : ''} am an owner and I am a candidate for the board of directors${p.meeting_on ? ` in the election at the owners' meeting on ${p.meeting_on}` : ' in the next election'}.`,
    '',
    'Please:',
    '1. Put my name on the ballot and on the list of candidates sent to every owner.',
    '2. Confirm in writing that you received this.',
    '3. Send me the full list of candidates and the number of open seats.',
    '4. Tell me where and by when to send a short statement about myself.',
    `5. If nominations are taken at the meeting, treat this as my nomination.${fl ? ' Florida law lets a member nominate himself or herself at the meeting unless candidates can be nominated in advance (Fla. Stat. §720.306(9)(a)).' : ''}`,
  ];
}

export function proxyForm(p) {
  const rule = electionRule(p.state, p.kind);
  const { by } = electionMethod(p);
  if (p.mode === 'vote') return voteProxyForm(p);
  if (by !== 'proxy' || rule.boardForm) return null;
  const blank = '______________________________';
  return {
    title: 'Proxy for the election of directors',
    lines: [
      `Association: ${p.community || blank}`,
      `Meeting date: ${p.meeting_on || blank}`,
      `Time and place: ${p.meeting_place || `${blank}${blank}`}`,
      '',
      `I appoint ${rule.oneEach || !(p.proxy_holder || p.organizer_name) ? `${blank} (name of the person who will come for me)` : holderOf(p)} as my proxy to attend this meeting, and any lawful adjournment of it, to be counted as present, and to vote for me in the election of directors.`,
      '',
      'How to vote (mark your choice):',
      ...p.items.map((c) => `    [  ] ${c}`),
      `    [  ] Someone else: ${blank}`,
      ...(rule.mustDirect ? [] : ['    [  ] The person I named decides']),
      '',
      rule.mustDirect
        ? 'If I mark no candidate, this proxy only counts toward the number of owners needed for the meeting. It does not vote for directors.'
        : 'If I mark nothing, the person I named decides how my vote is cast.',
      `This proxy is only for this meeting${rule.days ? ` and ends no later than ${rule.days} days after ${rule.days === 180 ? 'I sign it' : 'the first date of the meeting'}` : ''}. I can revoke it at any time before it is used.`,
      ...(rule.notice ? ['', rule.notice] : []),
      ...(rule.perjury ? ['', 'I affirm, under the penalties for perjury, that I have the authority to grant this proxy to the person named above.'] : []),
      '',
      `Owner's name (print): ${blank}`,
      '',
      `Home (address or unit): ${blank}`,
      '',
      `Owner's signature: ${blank}`,
      '',
      `Date signed: ${blank}`,
      ...(rule.witness ? ['', `Witness signature: ${blank}`, '', `Witness full name and address: ${blank}`] : []),
    ],
  };
}

/** 邻居现在该做什么：注册回信、日期变更、催交都用这一段。 */
export function neighborSteps(ref, p, plan) {
  if (p.mode === 'vote') return voteNeighborSteps(ref, p, plan);
  const rule = electionRule(p.state, p.kind);
  const { by } = electionMethod(p);
  if (plan === 'come') {
    return [
      p.meeting_on ? `Please come: ${meetingText(p)}. We remind you the day before.` : 'We email you when the meeting date is set.',
      `Cannot make it after all? Reply ${by === 'ballot' ? 'BALLOT' : 'PROXY'}.`,
    ];
  }
  if (by === 'ballot') {
    return [
      'This email is not a vote. Only the ballot counts.',
      '',
      '1. Watch for the ballot from your association. Not there two weeks before the election? Ask the manager for one.',
      '2. Fill it out yourself and follow its instructions on envelopes and signatures.',
      `3. Send it in right away${p.meeting_on ? `. The election is on ${p.meeting_on}` : ''}.`,
      '4. Reply MAILED when it is sent.',
      '',
      'Never hand a blank ballot to anyone.',
    ];
  }
  if (!p.meeting_on) return ['This email is not a proxy. The form must name the meeting date, so we email it to you as soon as the date is set.'];
  return [
    'This email is not a proxy. Only a signed form counts.',
    '',
    ...(rule.boardForm ? ['1. Use the numbered proxy form that came with the board\'s meeting notice. Other forms do not count.'] : ['1. Print this form (or use the one the board sent):', proxyLink(ref)]),
    `2. Mark your choice, sign and date it.${rule.witness ? ' Have a witness sign too.' : ''}`,
    rule.oneEach ? `3. Give it to someone who will come only for you, by ${proxiesDue(p)}, and tell ${p.organizer_name || 'the organizer'}.` : `3. Give it to ${holderOf(p)} by ${proxiesDue(p)}.`,
    '',
    `You can also reply with a photo or scan and we pass it to ${p.organizer_name || 'the organizer'}. Keep the paper: the board may ask for it.`,
  ];
}

export function neighborAck(ref, p, plan) {
  return mail(ref, plan === 'come' ? `See you at the ${p.mode === 'vote' ? 'vote' : 'board election'}` : 'Next step for your vote', [
    ...neighborSteps(ref, p, plan), '', 'We share only your name, home and plan with the organizer, and email you only about this vote. Reply WITHDRAW to stop.',
  ]);
}

export function neighborUpdate(ref, p, s) {
  const again = s.plan !== 'come' && p.first_meeting_on && p.first_meeting_on !== p.meeting_on && electionMethod(p).by === 'proxy' && !s.proxy_on;
  const what = p.mode === 'vote' ? 'vote' : 'board election';
  return mail(ref, p.meeting_on ? `${p.mode === 'vote' ? 'Vote' : 'Board election'} on ${p.meeting_on}` : `Update on the ${what}`, [
    p.meeting_on ? `The meeting of ${p.community || 'your association'} is on ${meetingText(p)}.` : `Here is what changed for the ${what} at ${p.community || 'your association'}.`,
    ...(again ? ['', 'If you signed a form for an earlier date, please sign a new one.'] : []),
    '',
    ...(s.proxy_on ? [electionMethod(p).by === 'ballot' ? 'Your ballot is already in. If the association sends a new one, fill it out too.' : 'Your signed proxy is in. Nothing more to do.'] : neighborSteps(ref, p, s.plan)),
    '',
    'Reply WITHDRAW to stop these emails.',
  ]);
}

export function openingEmail(ref, p) {
  if (p.mode === 'vote') return voteOpening(ref, p, { invitation: electionInvitation(ref, p), meetingText: meetingText(p) });
  const rule = electionRule(p.state, p.kind);
  const m = electionMethod(p);
  const missing = [
    !p.community && 'Community name', !p.homes && 'Number of homes', !p.items.length && 'Candidates', !p.meeting_on && 'Meeting date', !p.meeting_place && p.meeting_on && 'Meeting time and place',
    !p.name && 'Your name', !p.home && 'Your home',
  ].filter(Boolean);
  return mail(ref, `Your board election: ${p.community || p.state}`, [
    quorumLine(p),
    '',
    ...(m.by === 'ballot'
      ? [m.ask
        ? `In ${p.state}, owners may vote by proxy only if the bylaws or articles allow it (${rule.cite}). Do yours? Reply PROXIES YES or PROXIES NO. Until then we ask neighbors to come or use a ballot.`
        : m.law ? `${rule.ballotNote} (${rule.cite}) So we get neighbors to send in their ballots.` : 'Your bylaws do not allow proxies, so we get neighbors to come or send in their ballots.']
      : [
        `Neighbors who cannot come can sign a proxy${rule.cite ? ` (${rule.cite})` : ''}. An email saying yes is not a proxy: only a signed form counts, so we count those separately.`,
        ...(rule.tip ? [rule.tip] : []),
        'If your bylaws forbid proxies, reply PROXIES NO.',
      ]),
    ...(rule.failed ? ['', rule.failed] : []),
    ...(missing.length ? ['', 'Still needed. Reply with these lines filled in:', ...missing.map((x) => `${x}:`)] : []),
    ...(p.meetingText && !p.meeting_on ? ['', `We could not read "${p.meetingText.slice(0, 80)}" as a coming date. Just tell us the date, time and place.`] : []),
    ...(p.deadlineText && !p.deadline ? ['', `We could not read "${p.deadlineText}" as a coming date, so we will not remind you before the candidate deadline.`] : []),
    '',
    'What to do:',
    `1. Sign up to run${p.deadline ? ` before ${p.deadline}` : ' now, before the deadline in the notice'}. Print and sign this, one for each candidate: ${candidateLink(ref)}`,
    '   Or paste the board\'s email addresses in a reply; after your YES we deliver yours with you copied.',
    '2. Forward the invite below to your neighbors.',
    m.by === 'ballot'
      ? '3. We tell each neighbor how to vote, remind them, and count the ballots they say they mailed.'
      : `3. Each neighbor gets the form and a reminder. When a signed proxy is in your hands, reply PROXY and the home, like PROXY Unit 4B. ${rule.oneEach ? '' : `${holderOf(p)} must bring them to the meeting.`}`.trim(),
    '',
    'Reply STATUS for the count and the list of homes. If the date changes, just tell us.',
    '',
    '---',
    electionInvitation(ref, p),
    '---',
    '',
    'General information, not legal advice.',
  ]);
}

export function electionStatus(ref, p, people, lead = []) {
  const t = tally(p, people);
  return mail(ref, `${p.mode === 'vote' ? 'Vote' : 'Election'} count: ${t.sure}${t.need ? ` of ${t.need}` : ''} homes`, [
    ...lead, ...(lead.length ? [''] : []), ...countLines(p, people), ...rosterLines(p, people),
    ...(electionMethod(p).by === 'proxy' ? ['', 'Got a signed proxy? Reply PROXY and the home, one per line. Marked one by mistake? Reply UNDO and the home.'] : []),
  ]);
}

const failedText = (p) => electionRule(p.state, p.kind).failed || 'Your bylaws say when the next meeting can be held and how many homes it needs.';

/** 会期前后发给发起人的几封。key 记在 sent_marks 里，每个日期每封只发一次。 */
export function organizerDue(p, today) {
  const out = [];
  if (p.deadline && p.deadline >= today && p.deadline <= addDays(today, 2) && !p.board_sent_on) out.push(`candidate:${p.deadline}`);
  if (p.board_due && p.board_due <= today) out.push(`confirm:${p.board_due}`);
  if (p.meeting_on) {
    const due = proxiesDue(p);
    if (today >= addDays(due, -3) && today < p.meeting_on) out.push(`count:${p.meeting_on}`);
    if (today === addDays(p.meeting_on, -1)) out.push(`tomorrow:${p.meeting_on}`);
    if (today > p.meeting_on) out.push(`after:${p.meeting_on}`);
  }
  return out;
}

export function organizerMail(ref, p, key, people) {
  if (p.mode === 'vote') return voteOrganizerMail(ref, p, key, { counts: countLines(p, people), roster: rosterLines(p, people), meetingText: meetingText(p) });
  const rule = electionRule(p.state, p.kind);
  const ballot = electionMethod(p).by === 'ballot';
  const what = key.split(':')[0];
  if (what === 'candidate') return mail(ref, `Candidate deadline: ${p.deadline}`, [
    `The last day to sign up as a candidate is ${p.deadline}. If you have not, print and sign this today: ${candidateLink(ref)}`, '', 'Or paste the board\'s email addresses in a reply; after your YES we deliver it with you copied.',
  ]);
  if (what === 'confirm') return mail(ref, 'Are you on the ballot?', [
    `You told the board on ${p.board_sent_on} that you are running. If it has not confirmed in writing, send this today:`, '', '---',
    `To the Board of Directors${p.community ? `, ${p.community}` : ''}`, '', `On ${p.board_sent_on} I told you in writing that I am a candidate for the board. Please confirm in writing within 3 days that my name is on the ballot and the candidate list, and send me the full list.`,
    ...(p.organizer_name ? ['', p.organizer_name] : []), '---',
  ]);
  if (what === 'count') return electionStatus(ref, p, people, [
    ballot ? `The election is on ${p.meeting_on}. Call or knock on the doors that have not mailed a ballot.` : `The meeting is on ${p.meeting_on}. Signed proxies should be in your hands by ${proxiesDue(p)}. Knock on the doors below that only promised.`,
    ...(rule.dueDays && rule.tip ? [rule.tip] : []),
  ]);
  if (what === 'tomorrow') return mail(ref, 'The board election is tomorrow', [
    `The meeting is tomorrow, ${meetingText(p)}.`, '', ...countLines(p, people), '', 'Bring:',
    ...(ballot ? ['- Your own ballot, if you have not sent it.'] : ['- Every signed proxy, on paper, and a copy of each. Hand them in at check-in before the meeting starts.']),
    '- Your candidate form, and proof of when you sent it.', '- The meeting notice.', '', 'At the meeting:',
    '- Ask for the number of owners present and by proxy to be read out and written in the minutes.',
    '- If it is declared short, ask for the count, and for a new date before everyone leaves.',
    '- Ask that at least one owner from outside the board watch the counting.',
    ...(rule.failed ? ['', rule.failed] : []),
  ]);
  return mail(ref, 'How did the election go?', [
    `The meeting was on ${p.meeting_on}.`, '', 'It is done: reply DONE.', 'Too few owners came: tell us the new date. We tell every neighbor, and the count carries on.', '', failedText(p), '',
    ...(p.state === 'Florida' && p.kind !== 'condo' ? ['If something was wrong with the election, a challenge must start within 60 days after the results are announced (Fla. Stat. §720.306(9)(a)).', ''] : []),
    'If the board will not say what happened, ask in writing for the minutes, the proxies and the count.',
  ]);
}

export const electionSignSubject = (ref, mode) => `Vote: ${mode === 'vote' ? 'owners\' meeting' : 'board election'} [FG-SM-${ref}]`;
export const PLANS = { proxy: 'I will sign a proxy', ballot: 'I will mail my ballot', come: 'I will come to the meeting' };
export const planOf = (text) => (/\bprox(y|ies)\b/i.test(text) ? 'proxy' : /\bballot\b/i.test(text) ? 'ballot' : /\b(come|attend|in person|be there)\b/i.test(text) ? 'come' : null);
export const electionSignBody = (plan) => ['Name: ', 'Home (address or unit): ', `My plan: ${PLANS[plan]}`, '', plan === 'come' ? '' : `This email is not a ${plan === 'proxy' ? 'proxy' : 'vote'}. FretGone will send me the next step.`].join('\n').trimEnd();
export const electionSignLink = (ref, plan) => `mailto:${CONTACT}?subject=${encodeURIComponent(electionSignSubject(ref))}&body=${encodeURIComponent(electionSignBody(plan))}`;

const people = (db, ref) => db`select email, name, home, home_key, plan, to_char(proxy_on,'YYYY-MM-DD') as proxy_on, proxy_copy_at from fretgone.special_meeting_signature where reference=${ref} order by signed_at`;
const paper = (key) => `paper:${key}`;

export function resultLetter(ref, p, forN, against) {
  return mail(ref, 'Result of the owners\' vote', [
    `Neighbors at ${p.community || 'our community'},`,
    '',
    `At the owners' meeting${p.meeting_on ? ` on ${p.meeting_on}` : ''} the vote on this was counted:`,
    p.items[0] || '',
    '',
    `For: ${forN}`,
    `Against: ${against}`,
    '',
    `Reported by ${p.organizer_name || 'the organizer'}. The minutes are the official record, and our documents say how many votes it needs.`,
  ]);
}

/** "PROXY Unit 4B" 一行一户；只写一行时也认逗号和 and 隔开的几户。 */
export function homesIn(text, word) {
  const lines = String(text).split('\n').map((l) => l.trim());
  const first = lines.findIndex(Boolean);
  const rest = [lines[first].replace(new RegExp(`^${word}s?\\b[\\s:,-]*`, 'i'), ''), ...lines.slice(first + 1)];
  const end = rest.findIndex((l, i) => i > 0 && (!l || /^(thanks|thank you|best|regards|sent from)\b/i.test(l)));
  const kept = (end < 0 ? rest : rest.slice(0, end)).map((l) => l.replace(/^[-*•]\s*/, '')).filter(Boolean);
  const out = kept.length === 1 ? kept[0].split(/\s*(?:[,;]|\band\b)\s*/i) : kept;
  return out.map((h) => h.replace(/[.\s]+$/, '')).filter((h) => homeKey(h) && h.length <= 150).slice(0, 100);
}

export async function openElection({ ref, opening, body, sender }, { db, send, event }) {
  const p = { ...opening, ...parseElectionBody(body) };
  if (p.mode === 'vote') p.items = p.proposal ? [p.proposal] : [];
  p.organizer_name = p.name || null;
  const created = await db`insert into fretgone.special_meeting_petition (reference, organizer_email, organizer_name, state, kind, community, homes, items, bylaws_pct, mode, deadline, meeting_on, meeting_place, proxy_holder, proxies_ok)
    values (${ref}, ${sender}, ${p.organizer_name}, ${p.state}, ${p.kind}, ${p.community || null}, ${p.homes}, ${db.array(p.items)}::text[], ${p.bylaws_pct}, ${p.mode}, ${p.deadline}, ${p.meeting_on}, ${p.meeting_place || null}, ${p.proxy_holder || null}, ${p.proxies_ok})
    on conflict do nothing returning reference`;
  if (!created.length) return;
  if (p.name && homeKey(p.home)) await savePerson(db, ref, { email: sender, name: p.name, home: p.home, plan: 'come' });
  await send(sender, openingEmail(ref, p));
  await event('invitation_emailed', `${p.state} ${p.kind} ${p.mode}`);
}

// 同一个人改主意（先说来、后说签委托票）只改计划；已经在手里的委托票不因此丢掉。
const savePerson = (db, ref, s) => db`insert into fretgone.special_meeting_signature (reference, email, name, home, home_key, plan, told_at)
  values (${ref}, ${s.email}, ${s.name}, ${s.home}, ${homeKey(s.home)}, ${s.plan}, now())
  on conflict (reference, email) do update set name=excluded.name, home=excluded.home, home_key=excluded.home_key, plan=excluded.plan, told_at=now()`;
// 让每位邻居收到一封“变了什么、现在做什么”。由时钟分批发，不在收信事务里一口气发几百封。
const tellEveryone = (db, ref) => db`update fretgone.special_meeting_signature set told_at=null where reference=${ref} and email not like 'paper:%'`;

/** 够数了只通知一次；改期或改规则后重新算。 */
async function tellIfEnough(ref, p, { db, send, event }) {
  const list = await people(db, ref);
  if (!tally(p, list).enough || p.notified_at) return;
  const claimed = await db`update fretgone.special_meeting_petition set notified_at=now() where reference=${ref} and notified_at is null returning reference`;
  if (!claimed.length) return;
  await send(p.organizer_email, electionStatus(ref, p, list, ['You have reached the number of homes needed.']));
  await event('threshold_reached', String(tally(p, list).sure));
}

export async function handleElectionMail({ ref, p, text, sender }, deps) {
  if (sender === p.organizer_email) return organizerReply({ ref, p, text, sender }, deps);
  return neighborReply({ ref, p, text, sender }, deps);
}

async function organizerReply({ ref, p, text, sender }, { db, send, event, read = async () => null }) {
  const today = fineToday();
  const first = text.split('\n').map((l) => l.trim()).find(Boolean) || '';
  const status = async (q, lead) => send(sender, electionStatus(ref, q, await people(db, ref), lead));
  const say = (what, ...lines) => send(sender, mail(ref, what, lines));

  if (/^(done|closed?|cancel|cancell?ed)\b/i.test(first)) {
    await db`update fretgone.special_meeting_petition set stage='closed', updated_at=now() where reference=${ref}`;
    await say(`Closed: ${p.mode === 'vote' ? 'owner vote' : 'board election'}`, 'Closed. We will not email you or your neighbors about this vote again.');
    return event('reply_done');
  }
  const allow = first.match(/^prox(?:y|ies)\b[\s:,-]*(yes|no|allowed|not allowed)\b[.!]?\s*$/i);
  if (allow) {
    const ok = !/^no/i.test(allow[1]);
    const rule = electionRule(p.state, p.kind);
    if (ok && rule.vote === 'ballot') return say('Proxies cannot be used here', p.mode === 'vote' ? `We cannot collect proxies for a vote in ${p.state}. We keep asking neighbors for their ballots.` : `${rule.ballotNote} (${rule.cite}) We keep asking neighbors for their ballots.`);
    const before = electionMethod(p).by;
    const next = { ...p, proxies_ok: ok, notified_at: null };
    const by = electionMethod(next).by;
    await db`update fretgone.special_meeting_petition set proxies_ok=${ok}, notified_at=null, updated_at=now() where reference=${ref}`;
    if (before !== by) {
      await db`update fretgone.special_meeting_signature set plan=${by}, proxy_on=null, proxy_copy_at=null where reference=${ref} and plan=${before}`;
      await tellEveryone(db, ref);
    }
    await status(next, [ok ? `Noted: your bylaws allow proxies.${rule.boardForm ? '' : ` The form: ${proxyLink(ref)}`}` : 'Noted: no proxies. Neighbors who planned one are now asked to send in a ballot or come.']);
    return event('reply_proxies', ok ? 'yes' : 'no');
  }
  const command = /^(done|closed?|cancel|cancell?ed|prox|undo|mailed|status|send|meeting|yes|no)\b/i.test(first);
  // 说的是票数：认出来，给他看结果信。
  const words = !command && !emailsIn(text).length && /\d|\b(vote|meeting|moved)/i.test(text) ? await read(db, { text, today }) : null;
  if (p.mode === 'vote' && (words?.kind === 'vote_result' || /^result\b/i.test(first))) {
    const forN = words?.votes_for ?? first.match(/\bfor\D{0,3}(\d+)/i)?.[1];
    const against = words?.votes_against ?? first.match(/\bagainst\D{0,3}(\d+)/i)?.[1];
    if (forN === undefined || against === undefined) return say('How many for and against?', 'Tell us the count read out at the meeting, for example: 30 voted for it and 12 against.');
    await db`insert into fretgone.funnel_event (flow, step, ref, detail) values ('special_meeting', 'result_draft', ${ref}, ${JSON.stringify([Number(forN), Number(against)])})`;
    const draft = resultLetter(ref, p, Number(forN), Number(against));
    const known = (await people(db, ref)).filter((s) => !s.email.startsWith('paper:') && s.email !== sender);
    return say('Check the result before it goes out', `Reply YES and we email this to the neighbors who signed up here (${known.length}). Print it for everyone else. Nothing goes out until you say YES.`, '', '---', draft.body, '---');
  }
  if (p.mode === 'vote' && /^yes\b/i.test(first)) {
    const [d] = await db`select detail from fretgone.funnel_event where flow='special_meeting' and step='result_draft' and ref=${ref} order by created_at desc limit 1`;
    if (!d) return;
    const [sent] = await db`select 1 as done from fretgone.funnel_event where flow='special_meeting' and step='result_sent' and ref=${ref} and detail=${d.detail}`;
    if (sent) return say('Already sent', 'That result already went out.');
    await db`insert into fretgone.funnel_event (flow, step, ref, detail) values ('special_meeting', 'result_sent', ${ref}, ${d.detail})`;
    const letter = resultLetter(ref, p, ...JSON.parse(d.detail));
    const to = [...new Set((await people(db, ref)).filter((s) => !s.email.startsWith('paper:') && s.email !== sender).map((s) => s.email))];
    for (const email of to) await send(email, letter);
    return say('Result sent', `We emailed the result to the neighbors who signed up (${to.length}). Keep the signed proxies, the notice and your proof of sending it.`, '', 'Reply DONE when you are finished.');
  }
  const mark = first.match(/^(prox(?:y|ies)|undo)\b/i);
  if (mark) {
    const undo = /^undo/i.test(mark[1]);
    if (!undo && electionMethod(p).by === 'ballot') return say('Proxies are not counted here', 'We are not collecting proxies for this vote yet. If your documents allow them, reply PROXIES YES.');
    const homes = homesIn(text, undo ? 'undo' : 'prox(?:y|ie)');
    if (!homes.length) return say('Which home?', 'Reply PROXY and the home, one per line, like:', '', 'PROXY Unit 4B', 'Unit 5');
    const known = await people(db, ref);
    const missed = [];
    for (const home of homes) {
      const key = homeKey(home);
      // 门牌写法不同（“4B”和“12 Oak Lane 4B”）只在唯一对得上时才算同一户，否则当成没在网上登记过的一户纸质委托票。
      const near = [...new Set(known.map((s) => s.home_key))].filter((k) => k === key || (key.length >= 2 && (k.startsWith(key) || k.endsWith(key))));
      const hit = near.includes(key) ? key : near.length === 1 ? near[0] : null;
      if (undo) {
        if (!hit) { missed.push(home); continue; }
        await db`delete from fretgone.special_meeting_signature where reference=${ref} and email=${paper(hit)}`;
        await db`update fretgone.special_meeting_signature set proxy_on=null where reference=${ref} and home_key=${hit}`;
      } else if (hit) await db`update fretgone.special_meeting_signature set proxy_on=${today} where reference=${ref} and home_key=${hit}`;
      else await db`insert into fretgone.special_meeting_signature (reference, email, name, home, home_key, plan, proxy_on, told_at) values (${ref}, ${paper(key)}, '', ${home}, ${key}, 'proxy', ${today}, now()) on conflict (reference, email) do update set proxy_on=excluded.proxy_on`;
    }
    const done = homes.filter((h) => !missed.includes(h));
    await status(p, [
      ...(done.length ? [`${undo ? 'Unmarked' : 'Marked as signed and in hand'}: ${done.join(', ')}.`] : []),
      ...(missed.length ? [`We could not find: ${missed.join(', ')}.`] : []),
    ]);
    if (!undo) await tellIfEnough(ref, p, { db, send, event });
    return event(undo ? 'reply_undo' : 'reply_proxy', String(done.length));
  }
  if (/^mailed\b/i.test(first) && electionMethod(p).by === 'ballot') {
    await db`update fretgone.special_meeting_signature set proxy_on=${today}, plan='ballot' where reference=${ref} and email=${sender}`;
    await status(p, ['Noted: your ballot is mailed.']);
    return event('ballot_mailed');
  }
  if (/^status\b/i.test(first)) { await status(p); return event('reply_status'); }
  const yes = readGoAhead(text) === 'send';
  const waiting = p.mode === 'election' && yes ? await held(db, ref) : null;
  const pasted = emailsIn(text).filter((e) => e !== sender).slice(0, 15);
  if (p.mode === 'election' && (waiting?.what === 'candidate' || pasted.length || /^send\b/i.test(first))) {
    const emails = waiting?.to || pasted;
    if (!emails.length) return say('Which addresses?', 'Paste the email address of every director and the manager in a reply.');
    const same = (a, b) => a.toLowerCase().replace(/[^a-z]/g, '').includes(b.toLowerCase().replace(/[^a-z]/g, ''));
    if (!p.organizer_name) return say('Your name, please', 'Reply with these two lines, then paste the addresses again:', '', 'Your name:', 'Your home:');
    if (p.items.length && !p.items.some((c) => same(c, p.organizer_name))) return say('Each candidate signs up in person', `You are not on your list of candidates, and only a candidate can sign up. Send them this form: ${candidateLink(ref)}`, '', 'Running yourself? Reply with "Candidates:" and every name, one per line, then SEND again.');
    const [me] = (await people(db, ref)).filter((s) => s.email === sender);
    const letter = {
      subject: subjectFor(ref, `Candidate for the board: ${p.organizer_name}`),
      body: [`${p.organizer_name} asked FretGone to deliver this. Please reply to ${p.organizer_name} at ${sender}.`, '', '---', ...declarationLines(p, p.organizer_name, me?.home), '', p.organizer_name, ...(me?.home ? [me.home] : []), '---', '', 'FretGone records the time of this delivery.'].join('\n'),
    };
    if (!waiting) {
      await hold(db, ref, { what: 'candidate', to: emails });
      return say('Check before we deliver it', `Reply YES and we deliver the message below to: ${emails.join(', ')}. You are copied. Nothing goes out until you do.`, '', '---', letter.body, '---');
    }
    await used(db, ref);
    for (const to of emails) await send(to, letter);
    await send(sender, { subject: `Copy: ${letter.subject}`, body: letter.body });
    await db`update fretgone.special_meeting_petition set board_sent_on=${today}, board_due=${addDays(today, 5)}, updated_at=now() where reference=${ref}`;
    await say('Delivered to your board', `We delivered your candidate form on ${today} to: ${emails.join(', ')}. You were copied.`, '', `Some boards want a signed form too. Print and sign it: ${candidateLink(ref)}`, '', 'We check back in 5 days that you are on the ballot.');
    return event('reply_send');
  }
  const said = !/^meeting\b/i.test(first) && ['plan_meeting', 'board_set_date'].includes(words?.kind) && words.date ? `${words.date}, ${[words.time, words.place].filter(Boolean).join(', ')}` : null;
  const moved = said ? [said, said] : first.match(/^meeting\b(?!\s+(?:date|time)[^:]*:)[\s:,-]*(.*)$/i);
  const fix = parseElectionBody(text, today);
  if (p.mode === 'vote') fix.items = fix.proposal ? [fix.proposal] : [];
  const date = said ? words.date : moved ? readDate(moved[1], today) : fix.meeting_on;
  if (moved && !(date && date >= today)) return say('Which date?', 'We could not read that as a coming date. Tell us like: January 15, 2027 at 7 PM, Clubhouse');
  const place = said ? [words.time, words.place].filter(Boolean).join(', ') : moved ? afterDate(moved[1]) : fix.meeting_place;
  if (!moved && !(fix.community || fix.homes || fix.items.length || fix.meeting_on || fix.meeting_place || fix.deadline || fix.proxy_holder || fix.bylaws_pct || (fix.name && fix.home) || fix.proxies_ok !== null)) return;

  const changedDate = date && date !== p.meeting_on;
  const fresh = Boolean(changedDate && p.meeting_on && needsFreshProxies(p, date));
  const next = {
    ...p, community: fix.community || p.community, homes: fix.homes || p.homes, items: fix.items.length ? fix.items : p.items, bylaws_pct: fix.bylaws_pct || p.bylaws_pct,
    deadline: fix.deadline || p.deadline, proxy_holder: fix.proxy_holder || p.proxy_holder, organizer_name: fix.name || p.organizer_name, proxies_ok: fix.proxies_ok ?? p.proxies_ok,
    meeting_on: date || p.meeting_on, meeting_place: place || (changedDate && p.meeting_on ? null : p.meeting_place), first_meeting_on: p.first_meeting_on || (changedDate ? p.meeting_on : null), notified_at: null,
  };
  await db`update fretgone.special_meeting_petition set community=${next.community}, homes=${next.homes}, items=${db.array(next.items)}::text[], bylaws_pct=${next.bylaws_pct}, deadline=${next.deadline}, proxy_holder=${next.proxy_holder},
    organizer_name=${next.organizer_name}, proxies_ok=${next.proxies_ok}, meeting_on=${next.meeting_on}, meeting_place=${next.meeting_place}, first_meeting_on=${next.first_meeting_on}, notified_at=null, updated_at=now() where reference=${ref}`;
  if (fix.name && homeKey(fix.home)) await savePerson(db, ref, { email: sender, name: fix.name, home: fix.home, plan: 'come' });
  const before = electionMethod(p).by;
  const by = electionMethod(next).by;
  if (before !== by) await db`update fretgone.special_meeting_signature set plan=${by}, proxy_on=null, proxy_copy_at=null where reference=${ref} and plan=${before}`;
  // 选票是给某一次选举的；委托票看州法是不是只管第一次会议。重来的话旧的都不算数，重新收。
  if (fresh || (changedDate && p.meeting_on && by === 'ballot')) await db`update fretgone.special_meeting_signature set proxy_on=null, proxy_copy_at=null where reference=${ref}`;
  if (changedDate || before !== by || (place && place !== p.meeting_place)) await tellEveryone(db, ref);
  await status(next, [
    ...(changedDate ? [`Noted: the meeting is on ${meetingText(next)}. We are emailing every neighbor who signed up.`] : ['Updated.']),
    ...(changedDate && !next.meeting_place ? ['What time and place? The proxy form needs them.'] : []),
    ...(fresh ? ['Proxies signed for the earlier date no longer count, so we ask for new ones.']
      : changedDate && p.meeting_on && by === 'proxy' ? ['Proxies already signed stay in your count because the form covers an adjourned meeting. If the board calls this a new meeting instead, collect new ones: reply UNDO and the homes.'] : []),
  ]);
  return event(changedDate ? 'reply_meeting' : 'reply_update');
}

async function neighborReply({ ref, p, text, sender }, { db, send, event, signedFiles }) {
  const first = text.split('\n').map((l) => l.trim()).find(Boolean) || '';
  if (isWithdraw(text) || /^stop\b/i.test(first)) {
    const gone = await db`delete from fretgone.special_meeting_signature where reference=${ref} and email=${sender} returning email`;
    if (gone.length) { await send(sender, mail(ref, 'You are off the list', ['Done. We will not email you about this vote again.', '', 'If you already gave someone a signed proxy and want it back, tell that person and the board in writing before the meeting.'])); await event('signature_withdrawn'); }
    return;
  }
  const { by } = electionMethod(p);
  const [known] = await db`select email, name, home, home_key, plan, to_char(proxy_on,'YYYY-MM-DD') as proxy_on, proxy_copy_at from fretgone.special_meeting_signature where reference=${ref} and email=${sender}`;
  const s = parseSignature(text);
  const said = planOf(field(norm(text), 'My plan', 150)) || (known && /^(proxy|ballot|come|coming)\b/i.test(first) ? planOf(first.replace(/^coming/i, 'come')) : null);
  const details = s.name && homeKey(s.home);
  // 签好的委托票照片：转给发起人看，由发起人核对后回 PROXY 才计数（附件可能只是签名档图片）。
  const files = (known || details) && by === 'proxy' && signedFiles ? await signedFiles().catch(() => []) : [];
  if (!known && !details) return send(sender, mail(ref, 'Please add your name and home', ['Reply with three lines:', '', 'Name: your full name', 'Home (address or unit): your address or unit', `My plan: ${PLANS[by]} (or: ${PLANS.come})`]));
  const me = { email: sender, name: s.name || known?.name, home: details ? s.home : known?.home, plan: said === 'come' ? 'come' : said ? by : known?.plan || by };
  if (details || (said && me.plan !== known?.plan)) await savePerson(db, ref, me);
  if (files.length) {
    await db`update fretgone.special_meeting_signature set proxy_copy_at=now(), plan='proxy' where reference=${ref} and email=${sender}`;
    await send(p.organizer_email, { ...mail(ref, `Check this proxy: ${me.home}`, [`${me.name} (${me.home}) sent the attached file as a signed proxy.`, '', 'Check that it is signed, dated and names the right meeting. If so, print it and reply:', '', `PROXY ${me.home}`, '', 'It counts once you reply. Ask for the paper too: the board may want it.']), attachments: files });
    await send(sender, mail(ref, 'We passed on your proxy', [`We sent it to ${p.organizer_name || 'the organizer'} to check. Please also give ${holderOf(p)} the signed paper.`]));
    return event('proxy_copy');
  }
  if (known && /^mailed\b/i.test(first) && by === 'ballot') {
    await db`update fretgone.special_meeting_signature set proxy_on=${fineToday()}, plan='ballot' where reference=${ref} and email=${sender}`;
    await send(sender, mail(ref, 'Thank you for voting', ['Noted: your ballot is mailed. Nothing more to do.']));
    await event('ballot_mailed');
    return tellIfEnough(ref, p, { db, send, event });
  }
  if (!details && !said) return;
  await send(sender, neighborAck(ref, p, me.plan));
  await event('signed', me.plan);
  await tellIfEnough(ref, p, { db, send, event });
}

/** 这位邻居今天该不该催一次：来的人前一天，委托票在截止前 4 天，选票在选举前 10 天。已经交了的不催。 */
export function neighborDue(p, s, today) {
  if (!p.meeting_on || today >= p.meeting_on || s.reminded_for === p.meeting_on) return false;
  if (s.plan === 'come') return !s.proxy_on && today === addDays(p.meeting_on, -1);
  if (s.proxy_on) return false;
  if (electionMethod(p).by === 'ballot') return today >= addDays(p.meeting_on, -10);
  const due = proxiesDue(p);
  return !s.proxy_copy_at && today >= addDays(due, -4) && today <= due;
}

const BATCH = 20;
export async function electionClock({ sql, sendPlain }) {
  const today = fineToday();
  const list = await sql`select reference, organizer_email, organizer_name, state, kind, community, homes, items, bylaws_pct, mode, meeting_place, proxy_holder, proxies_ok, sent_marks,
    to_char(deadline,'YYYY-MM-DD') as deadline, to_char(board_sent_on,'YYYY-MM-DD') as board_sent_on, to_char(board_due,'YYYY-MM-DD') as board_due,
    to_char(meeting_on,'YYYY-MM-DD') as meeting_on, to_char(first_meeting_on,'YYYY-MM-DD') as first_meeting_on
    from fretgone.special_meeting_petition where mode in ('election','vote') and stage <> 'closed' and (meeting_on is null or meeting_on >= ${addDays(today, -30)})`;
  const post = (to, m, ref) => sendPlain(to, m).catch((e) => console.error('Election email failed:', ref, e.message));
  const log = (step, ref) => sql`insert into fretgone.funnel_event (flow, step, ref) values ('special_meeting', ${step}, ${ref})`.catch(() => {});
  let left = BATCH;
  for (const p of list) {
    const ref = p.reference;
    const due = organizerDue(p, today).filter((k) => !(p.sent_marks || []).includes(k));
    for (const key of due) {
      // 先占位再发，绝不重复发。
      const claimed = await sql`update fretgone.special_meeting_petition set sent_marks=array_append(sent_marks, ${key}), updated_at=now() where reference=${ref} and not (${key} = any(sent_marks)) returning reference`;
      // 会前一天的清单已经带了计数，同一天不再发“还差几户”。
      if (!claimed.length || (key.startsWith('count:') && due.some((k) => k.startsWith('tomorrow:')))) continue;
      await post(p.organizer_email, organizerMail(ref, p, key, await people(sql, ref)), ref);
      await log(`election_${key.split(':')[0]}`, ref);
    }
    const rows = await sql`select email, name, home, home_key, plan, told_at, to_char(proxy_on,'YYYY-MM-DD') as proxy_on, proxy_copy_at, to_char(reminded_for,'YYYY-MM-DD') as reminded_for
      from fretgone.special_meeting_signature where reference=${ref} and email not like 'paper:%' and email <> ${p.organizer_email} order by signed_at`;
    for (const s of rows) {
      if (left <= 0) return;
      const update = !s.told_at && !(p.meeting_on && today > p.meeting_on);
      const remind = neighborDue(p, s, today);
      if (!update && !remind) continue;
      left -= 1;
      await sql`update fretgone.special_meeting_signature set told_at=now(), reminded_for=${remind ? p.meeting_on : s.reminded_for} where reference=${ref} and email=${s.email}`;
      await post(s.email, neighborUpdate(ref, p, s), ref);
      await log(remind ? 'neighbor_reminded' : 'neighbor_updated', ref);
    }
  }
}
