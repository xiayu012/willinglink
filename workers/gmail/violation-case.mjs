// 协会处理一位违规业主，从第一封通知走到底（2026-12-23，起因：r/HOA 一位会长要罚一个违规短租的新业主，还想换大门密码）。
// 我们在中间跑完整件事：董事点头 → 通知寄出并计时 → 业主在自己的链接上回应 → 邻居拍照作证 → 听证 → 书面决定 → 罚款账 → 催告 → 小额法庭。
// 规矩：
//  1) 给业主的每一封信都是草稿，董事点了“同意并发出”才走；唯一例外是他批准通知时一并批准的那次到期前提醒。
//  2) 罚款、和解条件、催告要过半数董事点头；罚款还必须先听证，由有权决定的人（有的州是委员会）过半数投票。
//  3) 不做自助惩罚：不换门禁、不断服务、不张贴姓名。停用权利不在这里。
//  4) 照片只说看得见什么，是不是违规由人决定。
//  5) 不替协会写起诉状：加州填法院自己的表格；别州给事实陈述和去处；要律师的给材料包。
// 这里只有纯函数和收信、时钟两段；网页那边在 lib/fretgone/violation。
import { bindCaseMail } from './binding.mjs';
import { isAutoReply } from './reply-steps.mjs';
import { ownerAnswered } from './violation-step.mjs';
import { boardViolationNoticeLetter, cureDaysFor } from './board-violation-notice.mjs';
import { human } from './dates.mjs';
import { addDays, stripForward } from './fine-dispute.mjs';
import { caseUrl, cameraUrl } from './violation-link.mjs';
import { hearingRule } from './violation-rules.mjs';

const TAG = /\[FG-VC-([a-z0-9]{10})\]/i;
export const violationReference = (subject) => String(subject || '').match(TAG)?.[1]?.toLowerCase() || null;
export const violationTag = (ref) => `[FG-VC-${ref}]`;

const t = (x) => String(x ?? '').trim();
const bare = (x) => t(x).replace(/[.\s]+$/, '');
const end = (x) => (/[.!?]$/.test(t(x)) ? t(x) : `${t(x)}.`);
export const usd = (n) => `$${Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: Number(n) % 1 ? 2 : 0, maximumFractionDigits: 2 })}`;
const days = (from, to) => Math.round((Date.parse(`${to}T12:00:00Z`) - Date.parse(`${from}T12:00:00Z`)) / 864e5);

export const majority = (n) => Math.floor(n / 2) + 1;
/** 这封信要几位董事点头：普通通知一位，钱和让步过半数。 */
export const approvalsNeeded = (kind, directors) => (['settlement', 'demand', 'waive'].includes(kind) ? majority(directors) : 1);

// ---- 罚款账 ----
/** 罚款到今天一共多少：一次性、按天、按周；到整改日、到上限、到最多天数就停。 */
export function fineTotal(d, today) {
  if (!d?.found || !d.amount) return { total: 0, units: 0, stopped: true };
  const amount = Number(d.amount);
  if (d.per !== 'day' && d.per !== 'week') return { total: amount, units: 1, stopped: true };
  const last = d.endOn && d.endOn < today ? d.endOn : today;
  if (last < d.startOn) return { total: 0, units: 0, stopped: Boolean(d.endOn) };
  let units = d.per === 'day' ? days(d.startOn, last) + 1 : 1 + Math.floor(days(d.startOn, last) / 7);
  if (d.per === 'day' && d.maxDays) units = Math.min(units, d.maxDays);
  let total = Math.round(units * amount * 100) / 100;
  let stopped = Boolean(d.endOn && d.endOn <= today) || Boolean(d.per === 'day' && d.maxDays && units >= d.maxDays);
  if (d.totalMax && total >= d.totalMax) { total = d.totalMax; stopped = true; }
  return { total, units, stopped };
}

/** 双方看到的同一本账。entries：{ on, kind: 'payment'|'credit', amount, note }。 */
export function ledger(d, entries, today) {
  const f = fineTotal(d, today);
  const rows = d?.found && d.amount
    ? [{ on: d.per === 'day' || d.per === 'week' ? d.startOn : d.on, text: d.per === 'day' ? `Fine, ${usd(d.amount)} a day for ${f.units} day${f.units === 1 ? '' : 's'}` : d.per === 'week' ? `Fine, ${usd(d.amount)} for each 7 days, ${f.units} time${f.units === 1 ? '' : 's'}` : 'Fine', amount: f.total }]
    : [];
  for (const e of entries) rows.push({ on: e.on, text: e.kind === 'payment' ? 'Payment received' : `Reduced by the board${e.note ? `: ${e.note}` : ''}`, amount: -Number(e.amount) });
  const balance = Math.max(0, Math.round(rows.reduce((s, r) => s + r.amount, 0) * 100) / 100);
  return { rows, balance, stopped: f.stopped };
}

// ---- 听证投票 ----
/** 过半数的决定者认定违规才算；罚款另计，也要过半数。 */
export function tally(votes, deciders) {
  const need = majority(deciders);
  const yes = votes.filter((v) => v.found === true).length;
  const no = votes.filter((v) => v.found === false).length;
  const fine = votes.filter((v) => v.found === true && v.fine === true).length;
  const found = yes >= need;
  const rejected = no >= need || (no * 2 >= deciders && deciders > 0);
  // 认定违规后罚款的票还没投完，就先不收：最后几票可能改变结果。
  const left = deciders - votes.length;
  const settled = rejected || (found && (fine >= need || fine + left < need));
  return { need, yes, no, fineYes: fine, found, rejected, fine: found && fine >= need, settled, voted: votes.length, deciders };
}

// ---- 信 ----
const signOff = (c) => {
  const d = c.data;
  return ['', [d.name, d.role].filter(Boolean).join(', ') || 'For the board', ...(c.hoa_name ? [`For the board of ${bare(c.hoa_name)}`] : [])];
};
const dear = (c) => (c.owner_name ? `Dear ${bare(c.owner_name)},` : c.data.unit ? `To the owner of ${bare(c.data.unit)},` : 'Dear owner,');
const subjectOf = (c, text) => `${text}${c.data.unit ? `, ${bare(c.data.unit)}` : ''} ${violationTag(c.ref)}`;
const page = (id, text) => `${text}\n${caseUrl(id)}`;

/** 业主说“协会不合法”：只摆董事会给的事实（登记在哪、哪天、编号、他买在之后），附一份请他自己核对的办法。没有事实就不写这一段。 */
export function authorityLines(d) {
  if (!d.recordedCounty || !d.recordedOn) return [];
  const doc = `The declaration for this community was recorded in ${bare(d.recordedCounty)} on ${bare(d.recordedOn)}${d.recordedNo ? ` as document ${bare(d.recordedNo)}` : ''}.`;
  return [
    '',
    `${d.challenged ? 'You have said the association has no authority here. ' : ''}${doc}${d.boughtOn ? ` You bought your home on ${bare(d.boughtOn)}, after it was recorded.` : ''} You can read it at the county recorder’s office, and the board will send you a copy if you ask.${d.challenged ? ' If you believe it does not apply to your home, please tell us in writing which part and why, and the board will answer you.' : ''}`,
  ];
}

/** 第一封通知：正文沿用 board-violation-notice.mjs 那封，插进协会权限和他自己的链接两段。 */
function notice(c, m, today) {
  const d = c.data;
  const rule = hearingRule(c.state, c.kind);
  const n = Math.max(cureDaysFor(null, d.cureDays), rule.minCure);
  const due = addDays(today, n);
  const text = boardViolationNoticeLetter({ ...d, cureDays: String(n), state: c.state, condo: c.kind === 'condo', owner: c.owner_name || '', hoaName: c.hoa_name || '', today });
  const add = [
    ...authorityLines(d),
    ...(m.photos ? ['', 'The board has put a photo of what was seen on your page.'] : []),
    '',
    page(m.ownerId, 'Your page for this matter. There you can send a photo when it is fixed, ask for a hearing, say you disagree, or ask for more time. No account is needed:'),
    '',
    'You can also reply to this email. The board will get it.',
  ].join('\n');
  const body = text.replace('\nThank you for your attention to this.', `${add}\n\nThank you for your attention to this.`).replace(/\ncc: Community manager$/, '');
  return { subject: subjectOf(c, 'Notice of a possible rule violation'), body, due };
}

function hearingNotice(c, m) {
  const rule = hearingRule(c.state, c.kind);
  const d = c.data;
  const amount = m.amount ? `${usd(m.amount)}${m.per === 'day' ? ' for each day it continues' : m.per === 'week' ? ' for each 7 days it continues' : ''}` : '';
  return {
    subject: subjectOf(c, 'Notice of hearing'),
    body: [
      dear(c), '',
      'The board has set a hearing about the matter below. Nothing has been decided. This is your chance to be heard first.', '',
      `When: ${m.when}`,
      m.meetUrl ? `Where: online, ${m.meetUrl}` : 'Where: online. The link is on your page.',
      ...(m.phone ? [`By phone: ${m.phone}`] : []),
      '',
      `The rule${d.section ? `, ${bare(d.section)}` : ''}: ${end(d.rule)}`,
      `What was observed${d.observedOn ? `, on ${bare(d.observedOn)}` : ''}: ${end(d.observed)}`,
      '',
      amount ? `What the ${rule.who === 'committee' ? 'committee' : 'board'} will consider: whether this happened, and a fine of ${amount} under the adopted schedule.` : 'What the board will consider: whether this happened, and what should be done about it. No fine is proposed.',
      ...(rule.curedStops && amount ? ['If it is fixed before the hearing, no fine will be imposed.'] : []),
      ...(rule.law ? ['', `If this community is governed by ${rule.law}, this hearing is held under it.`] : []),
      ...(rule.who === 'committee' ? ['The people deciding are owners who are not officers, directors or employees of the association.'] : []),
      '',
      'You may attend and speak, bring someone with you, including a lawyer, and show photos or papers. If you would rather not attend, you can write a statement on your page and it will be read at the hearing. If you cannot make this time, tell us now and we will look for another.',
      '',
      page(m.ownerId, sensed(c) ? 'Your page, with the photos and recorded times the board will rely on, the link to join and a place for your statement:' : 'Your page, with the photos the board will rely on, the link to join and a place for your statement:'),
      ...signOff(c),
    ].join('\n'),
  };
}

function decisionLetter(c, m) {
  const x = m.decision;
  const rule = hearingRule(c.state, c.kind);
  const who = rule.who === 'committee' ? 'committee' : 'board';
  const fine = !x.amount ? []
    : x.per === 'day' ? [`Fine: ${usd(x.amount)} for each day it continues, starting ${human(x.startOn)}.${x.maxDays ? ` It can run for at most ${x.maxDays} days.` : ''}${x.totalMax ? ` It stops at ${usd(x.totalMax)} in total.` : ''}`]
      : x.per === 'week' ? [`Fine: ${usd(x.amount)}, and the same again for each 7 days it continues after ${human(x.startOn)}.${x.totalMax ? ` It stops at ${usd(x.totalMax)} in total.` : ''}`]
        : [`Fine: ${usd(x.amount)}.`];
  return {
    subject: subjectOf(c, 'Decision after the hearing'),
    body: [
      dear(c), '',
      `The hearing was held on ${m.when}.${m.attended ? ' You took part.' : ''} This is the ${who}’s written decision.`, '',
      x.found ? `The ${who} found that the rule${c.data.section ? ` in ${bare(c.data.section)}` : ''} was not followed. Votes: ${m.yes} yes, ${m.no} no.` : `The ${who} did not find a violation. This matter is closed and nothing is owed.`,
      ...(x.found ? [
        `What the finding rests on: ${end(c.data.observed)}`,
        '',
        ...(fine.length ? [...fine, `Payment is due by ${human(x.payDue)}.`] : ['No fine is imposed.']),
        '',
        'What to do now: please fix it if it is not fixed yet, and send a photo from your page.' + (x.per === 'day' || x.per === 'week' ? ' The fine stops on the day it is fixed.' : ''),
        '',
        page(m.ownerId, 'Your page shows the account, day by day, exactly as the board sees it. If paying at once is hard, or you want to settle this another way, tell the board there:'),
        ...(rule.notes.some((n) => /appeal to the board/.test(n)) ? ['', 'If a panel made this decision, you may appeal it to the full board in writing within 15 days.'] : []),
      ] : []),
      ...signOff(c),
    ].join('\n'),
  };
}

function settlementLetter(c, m) {
  return {
    subject: subjectOf(c, 'An offer to settle this'),
    body: [
      dear(c), '',
      'The board would like to close this matter with you and offers these terms:', '',
      `- ${end(m.terms)}`,
      `- The amount owed becomes ${usd(m.amount)}${m.balance ? ` instead of ${usd(m.balance)}` : ''}${Number(m.amount) > 0 ? `, paid by ${human(m.due)}` : ''}.`,
      '- Once both are done, the board closes the matter in writing.',
      '',
      `If you agree, open your page and accept by ${human(m.due)}. If you do not, the matter stays where it is now.`,
      '',
      caseUrl(m.ownerId),
      ...signOff(c),
    ].join('\n'),
  };
}

function demandLetter(c, m, today) {
  const due = addDays(today, 14);
  const x = c.data.decision;
  return {
    subject: subjectOf(c, 'Final request before the next step'),
    due,
    body: [
      dear(c), '',
      `On ${human(x?.on || today)} you were sent the written decision in this matter. ${m.balance > 0 ? `As of today ${usd(m.balance)} is unpaid.` : 'The violation has not been corrected.'}`, '',
      ...(m.balance > 0 ? ['How that amount is made up:', ...m.rows.map((r) => `- ${human(r.on)}: ${r.text}, ${r.amount < 0 ? '-' : ''}${usd(Math.abs(r.amount))}`), ''] : []),
      `Please ${[m.balance > 0 ? 'pay it' : '', c.data.fixedOn ? '' : 'correct the violation'].filter(Boolean).join(' and ')} by ${human(due)}. If that is not possible, write to the board before then and propose what you can do. The board would rather settle this than go to court.`,
      '',
      'If we do not hear from you by that date, the board may ask a court to decide it.',
      '',
      page(m.ownerId, 'Your page, with the full record and the account:'),
      ...signOff(c),
    ].join('\n'),
  };
}

const simple = (c, subject, lines) => ({ subject: subjectOf(c, subject), body: [dear(c), '', ...lines, ...signOff(c)].join('\n') });

/** 给业主的每一种信。m 是这封信自己的参数。返回 { subject, body, due? }。 */
export function ownerLetter(kind, c, m, today) {
  switch (kind) {
    case 'notice': return notice(c, m, today);
    case 'hearing': return hearingNotice(c, m);
    case 'decision': return decisionLetter(c, m);
    case 'settlement': return settlementLetter(c, m);
    case 'demand': return demandLetter(c, m, today);
    case 'more_time': return { ...simple(c, 'More time', [`The board agrees to give you until ${human(m.due)} to fix this. Nothing else happens before then.`, '', page(m.ownerId, 'When it is fixed, send a photo here:')]), due: m.due };
    case 'no_more_time': return simple(c, 'About your request for more time', [`The board has read your request. It is keeping the date of ${human(c.cure_due)}.${m.why ? ` ${end(m.why)}` : ''}`, '', page(m.ownerId, 'If something changes, tell us here:')]);
    case 'not_fixed': return simple(c, 'Thank you for the photo', ['The board looked at what you sent. It does not yet see that this is fixed.', ...(m.why ? ['', end(m.why)] : []), '', 'If the photo missed it, or once it is done, please take another here:', cameraUrl(m.ownerId)]);
    case 'reply': return simple(c, 'The board’s answer', [end(m.text), '', page(m.ownerId, 'Your page:')]);
    case 'closed': return simple(c, 'This matter is closed', [m.why ? end(m.why) : 'The board has confirmed that this is fixed. Thank you.', '', m.balance > 0 ? `The amount still owed is ${usd(m.balance)}. No further fine will be added.` : 'Nothing is owed and the board will take no further step on this notice.']);
    default: throw new Error(`unknown letter ${kind}`);
  }
}

// ---- 给董事、邻居、委员的信（是请人做一件事，不是给业主的正式通知，所以不用再点头）----
const lead = (c) => `${c.data.unit ? bare(c.data.unit) : 'One home'}${c.data.section ? `, ${bare(c.data.section)}` : ''}`;
export const boardMail = (c, id, subject, lines) => ({ subject: `${subject} ${violationTag(c.ref)}`, body: [...lines, '', caseUrl(id)].join('\n') });
export const startMail = (c, id) => boardMail(c, id, 'Read the notice, then send it', [
  'Your notice is ready. Nobody else has been contacted yet.', '', `About: ${lead(c)}`, '', 'Open this page, read the letter, change anything you like and tap Approve and send. That starts the clock and we follow it with you to the end.', '', 'If you did not ask for this, ignore this email and nothing happens. This link is yours alone, so please do not forward it.']);
export const directorMail = (c, id, starter) => boardMail(c, id, 'A violation matter your board is handling', [
  `${starter} opened this and the first notice has been sent.`, '', `About: ${lead(c)}`, '', 'This is your own page: the letters, the owner’s answers, the photos and what comes next. Letters about money need more than half of the directors.']);
// 拍不出来的事：烟味、噪音、叫声（2026-12-23，r/HOA 1dfclv1：上下两户都闻到大麻味，物业三周后才去看，什么也没有）。
// 照片证明不了，靠的是几户各自当场记下的时间，加上董事马上去公共走廊核实一次。核实“没有”也记，业主在听证前看得到同一张单子（不写是谁）。
const SENSED = /\b(smok(?:e(?![ -](?:detector|alarm))|es|ed|ing)|vap(?:e|es|ing)|marijuana|cannabis|cigarettes?|cigars?|smells?|odou?rs?|fumes|nois[ey]|noises|loud|music|bark(?:s|ing)?|shout(?:s|ing)?|scream(?:s|ing)?|yell(?:s|ing)?|bang(?:s|ing)?|stomp(?:s|ing)?|(?<!third[ -])part(?:y|ies))\b/i;
export const sensed = (c) => SENSED.test(`${c.data?.rule ?? ''} ${c.data?.observed ?? ''}`);
/** 记录单：谁也不点名；业主和委员看不到邻居写的话，那句话常会露出是哪一户。 */
/** @type {(events: { kind: string, at: Date, text: string }[], words: boolean) => { at: Date, by: string, text: string }[]} */
export const noticedLog = (events, words) => events.filter((e) => e.kind === 'noticed' || e.kind === 'checked').map((e) => ({ at: e.at, by: e.kind === 'noticed' ? 'A neighbor' : 'A director', text: e.kind === 'checked' || words ? e.text : 'Noticed it.' }));
export const checkNowMail = (c, id) => boardMail(c, id, 'A neighbor notices it right now', [
  `Someone nearby has just reported this: ${end(c.data.observed)}`, '',
  'If you or the manager can, go to the hallway or another shared area now and see whether you notice it too. Do not knock or go into anyone’s home. Then open this page and say what you found, also if you noticed nothing. A check made at the time counts for much more than one made weeks later.']);
// 气味和声音可能来自别处，所以这封不说是哪一户，免得邻居先入为主，也免得还没核实就在楼里点名。
export const neighborMail = (c, id) => (sensed(c) ? {
  subject: `When you notice it, tap once ${violationTag(c.ref)}`,
  body: [
    `The board of ${bare(c.hoa_name) || 'your association'} is looking into this near your home: ${end(c.data.observed)}`, '',
    'Keep this email. Each time you notice it, open this page and tap once. We record the time and ask a director to check right away:', caseUrl(id), '',
    'Only tap when you notice it yourself, at that moment. You do not need to speak to anyone or go near their home. If you never notice it, you do not need to do anything.', '',
    'Only the board sees your name. Before a hearing the owner may be shown the dates and times, without your name or your words.',
  ].join('\n'),
} : {
  subject: `If you saw this, take one photo ${violationTag(c.ref)}`,
  body: [
    `The board of ${bare(c.hoa_name) || 'your association'} is looking into something at ${bare(c.data.unit) || 'a home nearby'}: ${end(c.data.observed)}`, '',
    'If you have seen it yourself, this opens your camera. One tap sends the photo to the board:', cameraUrl(id), '',
    'Only take it from a place where you are normally allowed to be. Please leave out people, faces and the inside of anyone’s home. If you did not see anything, you do not need to do anything.', '',
    'Only the board sees your name. If the board relies on your photo at a hearing, the owner may be shown the photo, without your name.',
  ].join('\n'),
});
export const deciderMail = (c, id, when) => boardMail(c, id, 'You are asked to decide a hearing', [
  `The board of ${bare(c.hoa_name) || 'your association'} asks you to sit on the committee for a hearing.`, '', `When: ${when}`, `About: ${lead(c)}`, '',
  'You can serve only if you are not an officer, director or employee of the association, or a close relative of one. If that does not fit you, reply and say so.', '', 'The link to join, the photos and your vote are on this page. Voting opens ten minutes before the hearing.']);

/** 董事打开页面时，最上面那一句：现在该做什么。 */
export function nextStep(c, today) {
  const d = c.data;
  if (c.stage === 'closed') return 'This matter is closed.';
  if (c.stage === 'draft') return sensed(c) ? 'If you have no dated record yet, ask the neighbors to record the times first. Then read the notice and send it.' : 'Read the notice and send it.';
  if (d.fixedPhoto && !d.fixedOn) return 'The owner sent a photo of the repair. Look at it and decide.';
  if (d.askedTime) return 'The owner asked for more time. Answer them.';
  if (d.askedHearing && c.stage === 'noticed') return 'The owner asked for a hearing. Set the time.';
  if (c.stage === 'noticed') return c.cure_due && c.cure_due < today ? 'The date to fix it has passed. Set a hearing, give more time, or close it.' : `The owner has until ${human(c.cure_due)}. Nothing to do now.`;
  if (c.stage === 'hearing') return 'The hearing is set. Vote on this page during the hearing.';
  if (c.stage === 'heard') return 'The vote is in. Read the written decision and send it.';
  if (c.stage === 'decided') return d.decision?.payDue && d.decision.payDue < today ? 'The payment date has passed. Offer terms or send a final request.' : 'The decision is with the owner. Record payments here as they come in.';
  if (c.stage === 'settled') return `The owner accepted your offer. Due by ${human(d.settlement?.due)}.`;
  if (c.stage === 'demand') return c.data.demandDue < today ? 'The final date has passed. The court papers are below.' : `The owner has until ${human(c.data.demandDue)} to answer the final request.`;
  return '';
}

// ---- 去法院 ----
/** 加州 SC-100：协会当原告。只填我们确知的；电话、出庭人姓名、签名留空。 */
export function sc100Values(c, account) {
  const S = 'SC-100[0]';
  const d = c.data;
  const x = d.decision || {};
  const us = (ymd) => String(ymd || '').replace(/^(\d{4})-(\d\d)-(\d\d)$/, '$2/$3/$1');
  const n = account.balance;
  const v = {
    [`${S}.Page2[0].List3[0].PlaintiffClaimAmount1[0]`]: n.toLocaleString('en-US', { minimumFractionDigits: 2 }),
    [`${S}.Page2[0].List3[0].Lia[0].FillField2[0]`]: `Defendant owns ${bare(d.unit) || 'a home in the association'} and did not follow ${bare(d.section) || 'a rule of the association'}. After written notice and a hearing, a fine was imposed by written decision dated ${us(x.on)}. It has not been paid.`,
    [`${S}.Page3[0].List3[0].Lib[0].Date1[0]`]: us(x.on),
    [`${S}.Page3[0].List3[0].Lic[0].FillField1[0]`]: `${account.rows.map((r) => `${us(r.on)} ${r.text}: ${r.amount < 0 ? '-' : ''}${usd(Math.abs(r.amount))}`).join('; ')}. Balance ${usd(n)}.`,
    [`${S}.Page3[0].List4[0].Item4[0].Checkbox50[0]`]: true,
    [`${S}.Page3[0].List5[0].Lia[0].Checkbox5cb[0]`]: true,
    [`${S}.Page3[0].List7[0].item7[0].Checkbox60[1]`]: true,
    [`${S}.Page3[0].List8[0].item8[0].Checkbox61[1]`]: true,
    [`${S}.Page4[0].List10[0].li10[0].Checkbox63[${n > 2500 ? 0 : 1}]`]: true,
  };
  if (c.hoa_name) for (const f of ['Page2[0].List1[0].Item1[0].PlaintiffName1[0]', 'Page2[0].PxCaption[0].Plaintiff[0]', 'Page3[0].PxCaption[0].Plaintiff[0]', 'Page4[0].PxCaption[0].Plaintiff[0]']) v[`${S}.${f}`] = bare(c.hoa_name);
  if (c.owner_name) v[`${S}.Page2[0].List2[0].item2[0].DefendantName1[0]`] = bare(c.owner_name);
  if (c.owner_address) v[`${S}.Page2[0].List2[0].item2[0].DefendantAddress1[0]`] = bare(c.owner_address);
  return v;
}

/** 别的州：法院表格上“发生了什么”那一栏能照抄的事实。不是起诉状。 */
export function claimFacts(c, account) {
  const d = c.data;
  const x = d.decision || {};
  return [
    'Facts for the claim form', '',
    `Who is asking: ${bare(c.hoa_name) || '(the association’s full legal name)'}`,
    `Who it is about: ${bare(c.owner_name) || '(the owner’s full legal name)'}${d.unit ? `, ${bare(d.unit)}` : ''}`,
    `Amount: ${usd(account.balance)}`, '',
    `1. The rule${d.section ? ` (${bare(d.section)})` : ''}: ${end(d.rule)}`,
    `2. What was observed${d.observedOn ? ` on ${bare(d.observedOn)}` : ''}: ${end(d.observed)}`,
    `3. Written notice was sent on ${human(d.noticedOn)}, with until ${human(c.cure_due)} to fix it.`,
    ...(d.hearingWhen ? [`4. A hearing was held on ${d.hearingWhen}. The owner was told in writing beforehand.`] : []),
    ...(x.on ? [`5. The written decision is dated ${human(x.on)}.`] : []),
    ...(d.demandOn ? [`6. A final written request was sent on ${human(d.demandOn)}.`] : []), '',
    'How the amount is made up:', ...account.rows.map((r) => `- ${human(r.on)}: ${r.text}, ${r.amount < 0 ? '-' : ''}${usd(Math.abs(r.amount))}`), '',
    'Bring: the governing documents with the rule marked, the fine schedule, every letter with proof it was sent, the photos and the written decision.',
  ].join('\n');
}

// ---- 收信：回复任何一封带标签的信 ----
const reply = (body) => {
  const lines = String(body || '').replace(/\r\n?/g, '\n').split('\n');
  const cut = lines.findIndex((l, i) => i > 0 && /^\s*>|^On .+ wrote:\s*$|^-{2,}\s*(Forwarded|Original) message|^From:\s.+@/i.test(l));
  return (cut > 0 ? lines.slice(0, cut) : lines).join('\n').trim().slice(0, 5000);
};

/** 业主、董事、邻居直接回信：记进案子，告诉董事。认不出的发件人不记进案子，只转给董事看一眼。 */
export async function handleViolationMail({ db, send, subject, body, sender, mailbox, signed = false, step = /** @type {((due: { vid: string, id: number }) => unknown) | undefined} */ (undefined) }) {
  const ref = violationReference(subject);
  const from = t(sender).toLowerCase();
  if (!ref || !from || from === String(mailbox).toLowerCase()) return null;
  const [c] = await db`select * from fretgone.violation_case where ref=${ref}`;
  if (!c) return null;
  const people = await db`select id, role, name, email from fretgone.violation_person where ref=${ref} and active`;
  const who = people.find((p) => p.email?.toLowerCase() === from);
  // 通知还没发出时，只有已经请来作证的邻居会回信。
  if (c.stage === 'draft' && who?.role !== 'neighbor') return null;
  const text = reply(body);
  if (!text) return null;
  if (who) await db`insert into fretgone.violation_event (ref, person_id, kind, text, shared) values (${ref}, ${who.id}, 'email', ${text}, ${who.role === 'owner'})`;
  // 请法院叫停工程的案子：邻居的回信只转给要去法院的那位业主。
  const asker = c.data?.evidence && people.find((p) => p.role === 'owner');
  if (asker) {
    if (asker.email && asker.email.toLowerCase() !== from) await send(asker.email, boardMail(c, asker.id, 'A reply came in', [`${who ? who.name || from : `Someone at ${from}, whom you did not ask,`} wrote:`, '', text])).catch(() => {});
    return who ? who.role : 'stranger';
  }
  // 业主本人、发信域名核验过的回信：接回发起的董事的对话。接手了且寄得到他邮箱的，不再另发这封给他。
  let taken = null;
  if (signed && who?.role === 'owner' && c.stage !== 'closed' && !isAutoReply(body)) taken = await ownerAnswered(db, ref, from, text, step);
  // 那位董事自己从邮箱回的信带着案号：浏览器和邮箱记成同一个人。
  if (signed && who?.role === 'board') {
    const [tap] = await db`select detail from fretgone.funnel_event where flow = 'letter_ref' and ref = ${ref} and vid is not null order by id limit 1`;
    if (tap?.detail === who.id) await bindCaseMail(db, ref, from);
  }
  const label = !who ? `Someone at ${from}, who is not part of this matter,` : who.role === 'owner' ? 'The owner' : who.role === 'neighbor' ? `A neighbor (${who.name || from})` : who.name || from;
  for (const p of people.filter((x) => x.role === 'board' && x.email && x.email.toLowerCase() !== from && x.id !== taken)) {
    await send(p.email, boardMail(c, p.id, `${who?.role === 'owner' ? 'The owner wrote back' : 'A reply came in'}: ${stripForward(lead(c))}`, [`${label} wrote:`, '', text])).catch(() => {});
  }
  return who ? who.role : 'stranger';
}

// ---- 时钟：每 10 分钟看一次；每件事先打记号再发，所以只发一次 ----
export async function violationClock({ db, send, today, now = new Date() }) {
  const cases = await db`select * from fretgone.violation_case where stage not in ('closed','draft','evidence') and updated_at > now() - interval '400 days'`;
  for (const c of cases) {
    try { await tick(c); } catch (e) { console.error('Violation clock failed:', c.ref, e.message); }
  }
  async function tick(c) {
    const people = await db`select id, role, name, email from fretgone.violation_person where ref=${c.ref} and active`;
    const board = people.filter((p) => p.role === 'board' && p.email);
    const owner = people.find((p) => p.role === 'owner');
    const once = async (mark) => (await db`update fretgone.violation_case set marks=array_append(marks, ${mark}) where ref=${c.ref} and not (${mark} = any(marks)) returning ref`).length > 0;
    const tellBoard = async (mark, subject, lines) => {
      if (await once(mark)) for (const p of board) await send(p.email, boardMail(c, p.id, subject, lines)).catch(() => {});
    };
    const d = c.data;
    const [h] = await db`select * from fretgone.violation_hearing where ref=${c.ref} and status='set' order by at desc limit 1`;

    const stale = await db`select id, kind from fretgone.violation_outbox where ref=${c.ref} and status='draft' and created_at < now() - interval '2 days'`;
    for (const o of stale) await tellBoard(`draft:${o.id}`, 'A letter is waiting for you', ['A letter to the owner was written but nobody has sent it yet.', '', `About: ${lead(c)}`]);

    if (c.stage === 'noticed' && c.cure_due) {
      const quiet = !d.fixedPhoto && !d.askedTime && !d.askedHearing;
      if (quiet && owner?.email && today >= addDays(c.cure_due, -3) && today < c.cure_due && days(d.noticedOn, c.cure_due) >= 7 && await once(`remind:${c.cure_due}`)) {
        await send(owner.email, simple(c, 'A reminder', [`This is the reminder we promised: the date to fix this is ${human(c.cure_due)}.`, '', 'If it is done, one photo here closes it:', cameraUrl(owner.id), '', page(owner.id, 'If you disagree or need more time:')])).catch(() => {});
        await db`insert into fretgone.violation_event (ref, kind, text, shared) values (${c.ref}, 'sent', 'Reminder sent to the owner', true)`;
      }
      if (today > c.cure_due) await tellBoard(`due:${c.cure_due}`, 'The date to fix it has passed', [`The owner had until ${human(c.cure_due)}. ${quiet ? 'We have not heard from them.' : 'They have written, and their request is on your page.'}`, '', `About: ${lead(c)}`, '', 'Next you can set a hearing, give more time, or close it. We write the letter; you decide.']);
    }
    if (d.fixedPhoto && !d.fixedOn && d.fixedPhotoOn && today >= addDays(d.fixedPhotoOn, 3)) await tellBoard(`fix:${d.fixedPhoto}`, 'The owner’s repair photo is still waiting', ['The owner sent a photo of the repair three days ago and has had no answer.']);

    if (h) {
      const mins = (new Date(h.at).getTime() - now.getTime()) / 6e4;
      const all = people.filter((p) => p.email && ['board', 'owner', 'decider'].includes(p.role));
      const join = (p, soon) => (p.role === 'owner'
        ? simple(c, soon ? 'The hearing starts soon' : 'The hearing is tomorrow', [`When: ${h.when_text}`, `Join: ${h.meet_url}`, ...(h.phone ? [`By phone: ${h.phone}`] : []), '', page(p.id, 'Your page, with the photos and a place for your statement:')])
        : boardMail(c, p.id, soon ? 'The hearing starts soon' : 'The hearing is tomorrow', [`When: ${h.when_text}`, `Join: ${h.meet_url}`, ...(h.phone ? [`By phone: ${h.phone}`] : []), '', 'Let the owner speak first, then ask questions, then vote on your page.']));
      if (mins > 60 && mins <= 26 * 60 && await once(`h1:${h.id}`)) for (const p of all) await send(p.email, join(p, false)).catch(() => {});
      if (mins > -10 && mins <= 20 && await once(`h0:${h.id}`)) for (const p of all) await send(p.email, join(p, true)).catch(() => {});
      if (mins < -180 && c.stage === 'hearing') await tellBoard(`h2:${h.id}`, 'The hearing ended without a decision', ['Fewer than half of the people deciding voted the same way, so nothing was decided. You can set another hearing or close the matter.']);
    }

    const entries = await db`select on_date as on, kind, amount::float as amount, note from fretgone.violation_money where ref=${c.ref}`;
    const owed = ledger(d.decision, entries, today).balance;
    if (c.stage === 'decided' && d.decision?.payDue && today > d.decision.payDue && owed > 0) await tellBoard(`pay:${d.decision.payDue}`, 'The payment date has passed', [`${usd(owed)} is unpaid as of today.`, '', 'Next you can offer terms or send a final request. Either needs more than half of the directors.']);
    if (c.stage === 'settled' && d.settlement?.due && today > d.settlement.due) await tellBoard(`settle:${d.settlement.due}`, 'The settlement date has passed', [owed > 0 ? `${usd(owed)} is still unpaid.` : 'The amount is paid. If the rest is done too, close the matter.']);
    if (c.stage === 'demand' && d.demandDue && today > d.demandDue) await tellBoard(`demand:${d.demandDue}`, 'The final date has passed', ['The owner has not answered the final request. The papers for the next step are ready on your page.']);
  }
}
