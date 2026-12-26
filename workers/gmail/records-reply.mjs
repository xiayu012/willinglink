/* 董事会答复业主的查账请求（2026-12-23）。注释不用 // 开头：// 会收给网站 AI 读，这些没给 jimmy 看过。
起因：r/HOA 1no2kgr，宾州董事会收到前董事查账：十二个月的纪要、对账单、合同、水费发票，不肯说理由，说会来拍照。董事会问：给什么、能不能拍照、要不要请律师。网站原来只有业主那一侧的信。
做法：请求贴进来，代码认出要哪几样；董事会只说这些材料里有没有律师信、员工档案这类东西；能不能不给由州法定（records-reply-rules.mjs）。
立场：依法给、按时给。条文没点名可以不给的，信里不拒绝，说另行书面答复，并提醒董事会只就这一样问律师，其余先给。不替董事会找拖延的理由。
两封信：给请求人的答复（同时就是"给了什么、没给什么"的清单）；发给物业的备料单。
期限从收到那天算。工作日只跳周末、不跳假日：算早一天没坏处，算晚一天协会就违法。
[FG-BR-…]：答复抄送给我们后，到期前提醒董事会，看完再给一封写好的收尾信留底。我们只写给董事会，不写给请求人。 */
import { mailField } from './contest-lien.mjs';
import { parseDate } from './court-date.mjs';
import { human } from './dates.mjs';
import { addDays, fineToday } from './fine-dispute.mjs';
import { REPLY_LAW, replyRule } from './records-reply-rules.mjs';
import { mailtoHref, parseSentLetter } from './sent-letter.mjs';

export const REPLY_STATES = Object.keys(REPLY_LAW);
const MAILBOX = 'contact@fretgone.com';
const line = (x) => String(x ?? '').replace(/\s+/g, ' ').trim().replace(/[,;\s]+$/, '');
const bare = (x) => line(x).replace(/[.\s]+$/, '');
const and = (xs, word = 'and') => (xs.length < 3 ? xs.join(` ${word} `) : `${xs.slice(0, -1).join(', ')} ${word} ${xs.at(-1)}`);
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

/* ---------------- 日子 ---------------- */

export function addWeekdays(ymd, n) {
  let d = ymd;
  for (let left = n; left > 0;) { d = addDays(d, 1); if (![0, 6].includes(new Date(`${d}T12:00:00Z`).getUTCDay())) left--; }
  return d;
}
/** 法定的那一天；条文没写天数就没有。 */
export const legalDue = (rule, received) => (rule.n ? (rule.unit === 'b' ? addWeekdays(received, rule.n) : addDays(received, rule.n)) : null);
/** 建议的答复日：法定那天，最晚不过十个工作日（没写天数，或法定的更长时）。 */
export function replyBy(rule, received) {
  return [legalDue(rule, received), addWeekdays(received, 10)].filter(Boolean).sort()[0];
}

/* ---------------- 要什么、扣什么 ---------------- */

/* tier：示范非营利法里要写明理由才能看的那几样（账目、董事会记录、名册）。 */
export const REPLY_ITEMS = {
  financial: { label: 'Budget and financial statements', text: 'The budget and the financial statements', ask: /budget|financial (?:statement|report|record)|balance sheet|income statement|\baudit/i, tier: true },
  bank: { label: 'Bank statements', text: 'Bank statements', ask: /bank(?:ing)? (?:account )?(?:statement|record|reconciliation)/i, tier: true },
  ledger: { label: 'Ledger or list of payments', text: 'The ledger and the list of payments', ask: /ledger|check register|disbursement|list of payments|expenditures/i, tier: true },
  invoices: { label: 'Invoices, receipts and work orders', text: 'Invoices, receipts and work orders', ask: /invoice|receipt|work orders?|\bbills?\b/i, tier: true },
  contracts: { label: 'Signed contracts', text: 'Contracts the association has signed', ask: /contract|\bagreements?\b/i, tier: true },
  minutes: { label: 'Meeting minutes', text: 'Minutes of the owner meetings and of the open board meetings', ask: /minutes/i, tier: true },
  notices: { label: 'Notices and messages sent to owners', text: 'Notices and messages the association sent to all owners', ask: /communications?|newsletters?|(?:notices?|emails?|letters?) (?:sent )?to (?:all |the )?(?:owners|members|residents|homeowners)|meeting notices/i },
  governing: { label: 'Declaration, bylaws and rules', text: 'The declaration, the bylaws and the rules, with their amendments', ask: /declaration|cc&?rs?\b|covenants|by-?laws|governing documents/i },
  insurance: { label: 'Insurance policies', text: 'The association\'s insurance policies', ask: /insurance|polic(?:y|ies) limits/i, tier: true },
  reserve: { label: 'Reserve study', text: 'The latest reserve study', ask: /reserve (?:study|fund|account)/i, tier: true },
  votes: { label: 'Election and vote results', text: 'The results of owner elections and votes', ask: /ballots?|election|vote (?:count|result|tally)/i, tier: true },
  owners: { label: 'List of owners', text: 'The list of owners', ask: /(?:list|roster|directory) of (?:the |all )?(?:owners|members|homeowners|residents)|(?:owner|member|membership|homeowner) (?:list|roster|directory)/i, tier: true, list: true },
};
/** 请求原文里点了哪几样。 */
export const itemsIn = (text) => Object.entries(REPLY_ITEMS).filter(([, i]) => i.ask.test(String(text || ''))).map(([k]) => k);

/* 问的是材料里有没有这种东西，不问该不该给：该不该给由州法定。 */
export const REPLY_HOLDS = {
  counsel: 'Letters or emails with the association\'s lawyer',
  lawsuit: 'Papers about a lawsuit that is pending or likely',
  deal: 'A contract or bid you are still negotiating',
  closed: 'Minutes of a closed board session',
  staff: 'An employee\'s personnel or medical file',
  others: 'Another owner\'s account, violation or file',
};
const HOLD_TEXT = {
  counsel: 'messages with the association\'s lawyer',
  lawsuit: 'papers about a pending or likely lawsuit',
  deal: 'contracts and bids still being negotiated',
  closed: 'minutes of closed board sessions',
  staff: 'the personnel and medical files of employees',
  others: 'the accounts and files of other owners',
};
/** 分两堆：条文点名的，和条文没点名、要另外答复的。 */
export function sortHolds(rule, holds) {
  const all = Object.keys(HOLD_TEXT).filter((k) => (holds || []).includes(k));
  return { held: all.filter((k) => rule.hold.includes(k)), unsure: all.filter((k) => !rule.hold.includes(k)) };
}

export const REPLY_TO = { requester: 'The person who asked', manager: 'Our management company: what to prepare' };
export const REPLY_HOW = { visit: 'They come and look', copies: 'We send copies', both: 'Both: they look, and we copy what they pick' };
export const REPLY_PURPOSE = { no: 'No, or they will not say', yes: 'Yes' };

/** 页面答案整理成写信要用的样子。 */
function plan(p) {
  const rule = replyRule(p.state, p.condo);
  const picked = [...new Set([...(p.need || []), ...itemsIn(p.request)])].filter((k) => REPLY_ITEMS[k]);
  const keys = Object.keys(REPLY_ITEMS).filter((k) => picked.includes(k));
  const got = parseDate(p.received);
  const { held, unsure } = sortHolds(rule, p.hold);
  const today = p.today || fineToday();
  const due = got ? replyBy(rule, got) : null;
  /* by：信里还能答应对方的日子；已经过了就不写。 */
  return { rule, keys, got, today, held, unsure, list: keys.includes('owners'), period: bare(p.period), due, by: due && due >= today ? due : null, legal: got ? legalDue(rule, got) : null };
}
const asked = (x, p) => (x.got ? `on ${human(x.got)}` : bare(p.received) ? `on ${bare(p.received)}` : '');

/* “另外给什么”里把上面已有的又说了一遍（2026-12-23 线上实测：第三条是前两条的重复）：点到的都已在清单里，又没有多出别的实词，就不重复列。 */
const FILLER = /\b(?:the|a|an|and|or|of|for|all|any|our|to|from|in|on|with|period|requested|request|owner|association(?:'s)?|copies|copy|records?|documents?|large|major|repairs?|last|past|months?|years?|statements?|bank|financial|\d+)\b/gi;
function covered(l, keys) {
  const hit = itemsIn(l);
  if (!hit.length || !hit.every((k) => keys.includes(k))) return false;
  const rest = hit.reduce((t, k) => t.replace(new RegExp(REPLY_ITEMS[k].ask.source, 'gi'), ' '), l).replace(FILLER, ' ');
  return !/[a-z]{3,}/i.test(rest);
}

/** 逐条的清单。名册另行答复：各州对它的用途另有限制，没逐州读全。 */
function given(x, p) {
  const own = String(p.other ?? '').split(/\n+/).map((l) => bare(l.replace(/^\s*(?:\d{1,2}[.)]|[-*•])\s*/, ''))).filter(Boolean);
  const list = [...x.keys.filter((k) => !REPLY_ITEMS[k].list).map((k) => REPLY_ITEMS[k].text), ...own.filter((l) => !covered(l, x.keys)).map(cap)];
  return (list.length ? list : ['The financial records and minutes you asked for']).map((t, i) => `${i + 1}. ${t}.`);
}

/** 董事会报的每页价格高过法定上限时，信里只写上限。 */
export function pagePrice(rule, rate) {
  const s = String(rate ?? '').trim();
  const m = s.match(/(\d*\.?\d+)\s*(cents?|¢)?/i);
  if (!m) return null;
  const n = m[2] ? Number(m[1]) / 100 : Number(m[1]);
  if (!Number.isFinite(n)) return null;
  const over = rule.cap !== undefined && n > rule.cap + 1e-9;
  return { price: over ? rule.cap : n, over };
}
const money = (n) => (n === 0 ? 'nothing' : n < 1 ? `${+(n * 100).toFixed(1)} cents` : `$${n.toFixed(2)}`);

const sign = (p) => ['Sincerely,', line(p.name) || '_'.repeat(28), ...(line(p.role) ? [line(p.role)] : []), ...(line(p.hoaName) ? [`For the board of ${line(p.hoaName)}`] : ['For the board'])];

function when(x, p) {
  const visit = bare(p.visit);
  const how = p.how || 'both';
  const out = [];
  if (how !== 'copies') {
    out.push(visit ? `You can look at them here: ${visit}. If that does not suit you, send us two other times.` : `Please send us two times that suit you${x.by ? ` before ${human(x.by)}` : ''}, and we will confirm one and the place.`);
    out.push(`You may take photos or scans of the pages with your own phone, at no charge. ${bare(p.present) ? `${cap(bare(p.present))} will be in the room` : 'Someone from the board or the manager will be in the room'} to help you and to keep the records in order. You may bring someone to help you: tell us the name in writing first.`);
  }
  if (how !== 'visit') out.push(`${how === 'copies' ? 'We will send you copies' : 'If you prefer copies, tell us which ones and we will send them'} by email where we have them as files${how === 'copies' && x.by ? `, by ${human(x.by)}` : ''}.`);
  return out;
}

function feeLine(x, p) {
  const { rule } = x;
  const r = pagePrice(rule, p.rate);
  if (rule.cap === 0) return 'There is no charge for copies.';
  const first = 'We will tell you the total before we copy anything.';
  if (r) return r.price ? `Copies cost ${money(r.price)} a page. ${first} Looking is free.` : 'There is no charge for copies or for looking.';
  return `If you want paper copies, ${rule.fee ? 'we charge only what the law allows. ' : 'we charge only what it costs to make them. '}${first}`;
}

function replyLetter(p) {
  const x = plan(p);
  const { rule } = x;
  const law = rule.cite;
  const tier = x.keys.filter((k) => REPLY_ITEMS[k].tier);
  const needsPurpose = p.purpose !== 'yes' && (rule.purpose === 'state' || (rule.purpose === 'tier' && tier.length > 0));
  const unsure = [...x.unsure.map((k) => HOLD_TEXT[k]), ...(x.list ? ['the list of owners'] : [])];
  const missing = bare(p.missing);
  const when2 = asked(x, p);
  return [
    `To: ${line(p.requester) || 'The owner who asked for records'}`,
    ...(line(p.hoaName) ? [`From: The board of ${line(p.hoaName)}`] : []),
    '',
    `We received your request for records${when2 ? ` ${when2}` : ''}. ${law ? `We answer it under ${law}. ` : ''}Here is what you will get${x.held.length || unsure.length || missing ? ', and what you will not' : ''}.`, '',
    `What you can see${x.period ? `, for ${x.period}` : ''}:`, '',
    ...given(x, p), '',
    ...when(x, p).flatMap((t) => [t, '']),
    feeLine(x, p), '',
    'We black out only bank account numbers, Social Security numbers, and other people\'s phone numbers and email addresses. The rest of each page stays as it is.', '',
    ...(x.held.length ? [`What we hold back: ${and(x.held.map((k) => HOLD_TEXT[k]))}. ${law} ${rule.must && x.held.every((k) => rule.must.includes(k)) ? 'tells us to keep these private' : 'allows this'}. If one page has both, we black out that part and give you the rest.`, ''] : []),
    ...(unsure.length ? [`Not decided yet: ${and(unsure)}. We are checking the rule for this part, and will answer you in writing${x.by ? ` by ${human(x.by)}` : ''}. Everything else does not wait for it.`, ''] : []),
    ...(missing ? [`What we do not have: ${missing}. If you think it exists, tell us where you saw it and we will look again.`, ''] : []),
    ...(needsPurpose ? [`One thing from you: the law asks an owner to say in writing what the records are for${rule.purpose === 'tier' ? ' when they are financial or board records' : ''}. One sentence in reply is enough. We are getting the records ready in the meantime.`, ''] : []),
    ...(!x.held.length && !unsure.length && !missing ? ['We are not holding back any record you asked for.', ''] : []),
    'If something is missing, reply to this email and name it, and we will answer in writing.', '',
    ...sign(p),
  ].join('\n');
}

function managerLetter(p) {
  const x = plan(p);
  const { rule } = x;
  const ready = x.by ? [[addWeekdays(x.got, 3), addDays(x.today, 1)].sort()[1], x.by].sort()[0] : null;
  const aside = [...x.held, ...x.unsure].map((k) => HOLD_TEXT[k]);
  const when2 = asked(x, p);
  const visit = bare(p.visit);
  return [
    `To: ${line(p.manager) || 'Our community manager'}`,
    ...(line(p.hoaName) ? [`Association: ${line(p.hoaName)}`] : []),
    '',
    `The board received a request for association records${line(p.requester) ? ` from ${line(p.requester)}` : ''}${when2 ? ` ${when2}` : ''}, and the board has decided to answer it${rule.cite ? ` under ${rule.cite}` : ''}.${x.by ? ` ${x.legal === x.by && !rule.some ? 'The owner has to have our answer' : 'We want the owner to have our answer'} by ${human(x.by)}.` : ''}`, '',
    `Please get these ready${x.period ? `, for ${x.period}` : ''}:`, '',
    ...given(x, p), '',
    `Please ${ready ? `by ${human(ready)}` : 'this week'}:`, '',
    '- Send the board each record as a PDF. Signed contracts too: they are the association\'s records.',
    '- Tell us in writing which ones you do not have, and who has them.',
    ...(p.how === 'copies' ? [] : [`- ${visit ? `Have them ready for this visit: ${visit}` : 'Give us two times when a room is free'}. The owner may take photos of the pages.`]),
    '- Black out only bank account numbers, Social Security numbers, and other people\'s phone numbers and email addresses. Keep an unmarked copy.',
    ...(aside.length ? [`- Put these in a separate folder for the board and do not send them out: ${and(aside)}.`] : []),
    ...(x.list ? ['- Send the list of owners to the board only. We answer on that one ourselves.'] : []),
    ...(rule.cap !== undefined && rule.cap > 0 ? [`- Do not charge more than ${money(rule.cap)} a page for copies. That is the legal limit.`] : rule.cap === 0 ? ['- Do not charge the owner for copies. The law allows no charge.'] : ['- Tell us before you charge the owner anything.']), '',
    'Please do not turn the owner down or ask for reasons. If anything is unclear, ask the board.', '',
    ...sign(p),
  ].join('\n');
}

export const recordsReplyLetter = (p) => (p.reader === 'manager' ? managerLetter(p) : replyLetter(p));

/* ---------------- 页面上说给董事会听的 ---------------- */

const daysText = (r) => `${r.n} ${r.unit === 'b' ? 'business' : 'calendar'} days`;
export function timeText(state, rule) {
  if (rule.time) return rule.time;
  if (rule.n) return rule.kind === 'notice' ? `${state} lets the owner look ${daysText(rule)} after giving notice.` : `${state} gives you ${daysText(rule)} from the request.`;
  return rule.cite ? `${state}'s law sets no number of days. It says the records must be open at reasonable times, so do not let it sit.` : `We found no records law for this kind of community in ${state}. Look at your bylaws. This answer is what a careful board would send.`;
}
export function purposeText(rule) {
  return { never: 'You cannot make the owner give a reason.', state: 'The law asks the owner to say what the records are for. The letter asks for one sentence and does not hold the rest up.', tier: 'For financial and board records the law asks the owner to say what they are for. The letter asks for one sentence and does not hold the rest up.', proper: 'The law speaks of a proper purpose. Wanting to check how the association spends money is one.', affidavit: 'For financial records you may ask for a signed statement of good faith, not for the details.' }[rule.purpose] ?? (rule.cite ? 'The law we read does not ask the owner for a reason, so do not hold the records back over it.' : '');
}
export const photoText = (rule) => ({ law: 'Yes. The law says so, and you cannot charge for it.', copy: 'Yes. The law lets the owner copy, and that includes photos.' }[rule.photo] ?? 'We found nothing in this law against it, and it saves you the copying. The letter allows it.');

/** 倒计时和要董事会留意的几句。today 只在页面上用。 */
export function recordsReplyNote(p, today = fineToday()) {
  const x = plan({ ...p, today });
  const { rule } = x;
  const out = [];
  if (x.got && x.got > today) out.push('The date you received the request is still to come. Please check it.');
  else if (x.due) {
    const left = Math.round((new Date(`${x.due}T00:00:00Z`).getTime() - new Date(`${today}T00:00:00Z`).getTime()) / 864e5);
    out.push(left < 0 ? `${human(x.due)} has passed. Send this today, with the first records attached.` : `Answer by ${human(x.due)}: ${left === 0 ? 'that is today' : left === 1 ? 'one day left' : `${left} days left`}.${x.legal === x.due ? '' : ' That is our advice, not a legal date.'}`);
    const v = parseDate(p.visit);
    if (p.how !== 'copies' && v && x.legal && !rule.some && v > x.legal) out.push(`The visit on ${human(v)} is after the legal date, ${human(x.legal)}. Offer an earlier one.`);
  }
  if (rule.dates && p.how !== 'copies') out.push('Put two dates in the visit box: the law wants two.');
  const r = pagePrice(rule, p.rate);
  if (r?.over) out.push(`Your page price is over the legal limit, so the letter says ${rule.cap ? money(rule.cap) : 'no charge'}.`);
  const unsure = [...x.unsure.map((k) => HOLD_TEXT[k]), ...(x.list ? ['the list of owners'] : [])];
  if (unsure.length) out.push(`${rule.cite ? `The law we read does not name ${and(unsure, 'or')} as a reason to refuse.` : `We have no law to rely on for ${and(unsure, 'or')}.`} Ask a lawyer about that part only, and release the rest now.`);
  return out.join(' ') || null;
}

/* ---------------- 邮件跟进 [FG-BR-…] ---------------- */

const TAG = /\[FG-BR-([a-z0-9]{6,12})\]/i;
export const recordsReplyReference = (subject) => String(subject || '').match(TAG)?.[1]?.toLowerCase() || null;
const tagOf = (ref) => (ref ? ` [FG-BR-${ref}]` : '');
export const recordsReplySubject = (to, ref) => `${to === 'manager' ? 'Records to prepare for an owner request' : 'Answer to your records request'}${tagOf(ref)}`;
const mail = (ref, subject, lines) => ({ subject: `${subject}${tagOf(ref)}`, body: [...lines, '', 'FretGone'].join('\n') });
const CHOICES = ['DONE, when the owner has seen or received the records.', 'MOVED and the new date, if you agreed on another day.', 'STOP, to end these reminders.'];

const flat = (x) => String(x || '').replace(/^\s*>+ ?/gm, '').replace(/\s+/g, ' ');
/** 从发出的信里认出州、哪条法、哪天收到。引用文字每条不同，最长的先认。 */
export function factsOfReply(letter) {
  const t = flat(letter);
  const rules = Object.entries(REPLY_LAW).flatMap(([state, s]) => Object.entries(s).filter(([, r]) => r.cite).map(([kind, r]) => ({ state, condo: kind === 'condo' || r.only === 'condo', cite: r.cite })));
  const hit = rules.sort((a, b) => b.cite.length - a.cite.length).find((r) => t.includes(`under ${r.cite}.`));
  const got = t.match(/\breceived (?:your request for records|a request for association records\b.{0,120}?) on ([A-Z][a-z]+ \d{1,2}, \d{4})/)?.[1];
  const lines = String(letter || '').replace(/\r\n?/g, '\n').split('\n').map((l) => l.trim());
  const items = [];
  for (const l of lines) {
    if (l.startsWith(`${items.length + 1}. `)) items.push(l);
    else if (items.length && !l) break;
    else if (items.length) items[items.length - 1] += ` ${l}`;
  }
  const manager = /^To: .*\n(?:Association: .*\n)?\s*The board received a request/m.test(String(letter || '').replace(/\r\n?/g, '\n'));
  return { state: hit?.state ?? null, condo: !!hit?.condo, received: got ? parseDate(got) : null, items: items.slice(0, 20).map((i) => i.slice(0, 300)), requester: manager ? '' : line(mailField(letter, 'To')), manager };
}

/** 看完以后留底的信：给了什么、哪天给的。 */
export function closingLetter(c, day) {
  const f = c.facts || {};
  return [
    `To: ${line(f.requester) || 'The owner who asked for records'}`, '',
    `This is our record of your request${c.received ? `, received on ${human(c.received)}` : ''}. As of ${human(day)} you have seen or received:`, '',
    ...(f.items?.length ? f.items : ['1. The records listed in our answer.']), '',
    'Anything we held back, and why, is in our earlier answer. If you think a record is missing, reply and name it.', '',
    'Sincerely,', 'The board',
  ].join('\n');
}

export const replyAck = (c) => mail(c.reference, c.legal ? `Your legal date is ${human(c.due)}` : `We remind you before ${human(c.due)}`, [
  c.legal ? `You received this request on ${human(c.received)}, so the owner has to have the records or a date by ${human(c.due)}.` : `You received this request on ${human(c.received)}. The law sets no day for all of it. We use ${human(c.due)}.`, '',
  'We write to you two business days before, and the day after. When it is over, reply to this email with one line:', '', ...CHOICES, '',
  'Keep a copy of everything you hand over.',
]);
export const dueMail = (c) => mail(c.reference, `Records due ${human(c.due)}`, [
  `The owner's records are due on ${human(c.due)}. Three things to check today:`, '',
  '1. Is every record on your list ready? Send what is ready and give a date for the rest.',
  '2. Are account numbers, Social Security numbers and other people\'s contact details blacked out, and nothing more?',
  '3. Is anything held back? The owner needs to hear in writing what and why.', '',
  'Reply with one line:', '', ...CHOICES,
]);
export const afterMail = (c) => mail(c.reference, 'Did the owner get the records?', [
  `The date was ${human(c.due)}. If they have them, reply DONE and we send you a short closing letter for your files.`, '',
  ...(replyRule(c.state, c.condo).late ? [`If not, send what you have today. ${replyRule(c.state, c.condo).late}`, ''] : ['If not, send what you have today, with a date for the rest.', '']),
  'Reply with one line:', '', ...CHOICES, '', 'This is our last reminder unless you answer.',
]);
export const doneMail = (c, today) => {
  const letter = closingLetter(c, today);
  return mail(c.reference, 'A closing letter for your files', [
    'Send this to the owner and keep a copy. If someone later says you refused, this shows what they got.',
    ...(replyRule(c.state, c.condo).checklist ? ['Florida wants condominium associations to keep the list of what was given and what was not for 7 years.'] : []), '',
    `Open it ready to send: ${mailtoHref({ to: c.recipients || [], cc: '', subject: 'Your records request: what you received', body: letter }).replace('?cc=&', '?')}`, '', '---', letter, '---', '',
    'We have stopped the reminders.',
  ]);
};

export function replyCommand(body) {
  const l = String(body || '').replace(/\r\n?/g, '\n').split('\n').map((x) => x.trim()).find((x) => x && !x.startsWith('>')) || '';
  return { kind: /^done\b/i.test(l) ? 'done' : /^moved?\b/i.test(l) ? 'moved' : /^stop\b/i.test(l) ? 'stop' : 'other', date: parseDate(l) };
}
/** 下一次写给董事会：到期前两个工作日，然后到期后第二天。 */
export function replyNext(due, today) {
  let before = due;
  for (let n = 2; n > 0;) { before = addDays(before, -1); if (![0, 6].includes(new Date(`${before}T12:00:00Z`).getUTCDay())) n--; }
  if (before > today) return ['due', before];
  return ['after', [addDays(due, 1), addDays(today, 1)].sort()[1]];
}

/** 带标签的来信。返回 true 表示归我们处理。 */
export async function handleRecordsReplyMail({ db, send, subject, body, sender, recipients = /** @type {string[]} */ ([]), mailbox = MAILBOX, today = fineToday(), signed = false, relay = /** @type {((db: any, mail: any) => Promise<boolean>) | undefined} */ (undefined), step = /** @type {((due: { vid: string, id: number }) => unknown) | undefined} */ (undefined) }) {
  const reference = recordsReplyReference(subject);
  if (!reference || !sender || sender === mailbox) return false;
  if (/^(mailer-daemon|postmaster)@/i.test(sender)) return true;
  const [c] = await db`select reference, board_email, state, condo, recipients, facts, stage, next_step, to_char(received_on,'YYYY-MM-DD') as received, to_char(due_on,'YYYY-MM-DD') as due from fretgone.records_reply_case where reference=${reference}`;
  /* 请求人或物业回复全部时，信也会到我们这里：不插嘴，也不让外人改进度。 */
  if (c && c.board_email !== sender) {
    // 对方的话接回董事会那段对话（reply-back.mjs，只认他们信上的收信人本人）。
    if (c.stage !== 'closed') await relay?.(db, { reference, code: 'BR', owner: c.board_email, sender, body, signed, mailbox, step });
    return true;
  }
  const event = (step) => db`insert into fretgone.funnel_event (flow, step, ref) values ('records_reply', ${step}, ${reference})`.catch(() => {});
  const to = (m) => send(sender, m).catch((e) => console.error('Records reply mail failed:', reference, e.message));
  const set = (stage, step, on, due) => db`update fretgone.records_reply_case set stage=${stage}, next_step=${step}, next_on=${on}, due_on=${due ?? c.due}, updated_at=now() where reference=${reference}`;
  const sent = parseSentLetter({ subject, body, sender, recipients, mailbox });
  const facts = factsOfReply(sent.letter);
  const isLetter = facts.items.length > 0 && facts.received;

  if (!c) {
    if (!isLetter) {
      await to(mail(reference, 'We could not read the dates', ['To count the days we need your answer with the date you received the request in it. Please send it again from the page and keep the text of the letter.']));
      return true;
    }
    const rule = replyRule(facts.state, facts.condo);
    const due = replyBy(rule, facts.received);
    const [step, on] = replyNext(due, today);
    const people = facts.manager ? [] : sent.to;
    await db`insert into fretgone.records_reply_case (reference, board_email, state, condo, recipients, facts, received_on, due_on, next_step, next_on)
      values (${reference}, ${sender}, ${facts.state ?? ''}, ${facts.condo}, ${db.array(people)}::text[], ${db.json({ items: facts.items, requester: facts.requester })}, ${facts.received}, ${due}, ${step}, ${on})
      on conflict (reference) do nothing`;
    await to(replyAck({ reference, received: facts.received, due, legal: legalDue(rule, facts.received) === due && !rule.some }));
    await event(facts.manager ? 'manager_sent' : 'answer_sent');
    return true;
  }
  /* 同一页先发物业、后发请求人（或反过来）：补上请求人的地址和清单，不再确认一遍。 */
  if (isLetter && replyCommand(body).kind === 'other') {
    if (!facts.manager) await db`update fretgone.records_reply_case set recipients=${db.array(sent.to)}::text[], facts=${db.json({ items: facts.items, requester: facts.requester })}, updated_at=now() where reference=${reference}`;
    await event(facts.manager ? 'manager_sent' : 'answer_sent');
    return true;
  }
  /* 收件人里还有别人：是在跟对方说话，不是跟我们。 */
  if (recipients.some((r) => ![sender, mailbox].includes(String(r).toLowerCase()))) return true;
  const { kind, date } = replyCommand(body);
  if (kind === 'done') { await set('closed', null, null); await to(doneMail(c, today)); await event('done'); }
  else if (kind === 'stop') { await set('closed', null, null); await to(mail(reference, 'Stopped', ['We will not write to you about this again.'])); await event('stop'); }
  else if (kind === 'moved') {
    if (!date || date < today) await to(mail(reference, 'Which day is it now?', ['Reply with the new date, such as:', '', 'MOVED January 20, 2027']));
    else {
      const [step, on] = replyNext(date, today);
      await set('open', step, on, date);
      const legal = legalDue(replyRule(c.state, c.condo), c.received);
      await to(mail(reference, `Moved to ${human(date)}`, [...(legal && date > legal ? [`That is after ${human(legal)}, the date your state's law sets. Get the owner's agreement in writing, and send what is ready now.`, ''] : []), 'We remind you before that day.', '', ...CHOICES]));
      await event('moved');
    }
  } else if (c.stage !== 'closed') await to(mail(reference, 'Please answer with one line', ['Here we only read one-line answers:', '', ...CHOICES, '', `Write to ${MAILBOX} in a new email for anything else.`]));
  return true;
}

/** 到期的：先排好下一次再发，不重复发。 */
export async function recordsReplyClock({ db, send, today = fineToday() }) {
  const rows = await db`select reference, board_email, state, condo, recipients, facts, stage, next_step, to_char(received_on,'YYYY-MM-DD') as received, to_char(due_on,'YYYY-MM-DD') as due from fretgone.records_reply_case where next_on <= ${today} and stage <> 'closed'`;
  for (const c of rows) {
    const [step, on] = c.next_step === 'due' ? ['after', [addDays(c.due, 1), addDays(today, 1)].sort()[1]] : [null, null];
    const [mine] = await db`update fretgone.records_reply_case set next_step=${step}, next_on=${on}, updated_at=now() where reference=${c.reference} and next_step=${c.next_step} returning reference`;
    if (!mine) continue;
    await send(c.board_email, c.next_step === 'due' ? dueMail(c) : afterMail(c)).catch((e) => console.error('Records reply reminder failed:', c.reference, e.message));
    await db`insert into fretgone.funnel_event (flow, step, ref) values ('records_reply', ${`mail_${c.next_step}`}, ${c.reference})`.catch(() => {});
  }
  return rows.length;
}
