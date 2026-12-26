/* 向政府部门依法调取公开记录（2026-12-23）。注释不用 // 开头：// 会收给网站 AI 读，这些没给 jimmy 看过。
起因：r/HOA 1p4epl4，弗州公寓，消防官收高额看火费并威胁查封，业主要在投票前看到命令、检查报告和收费记录；网站原来只能向协会要。
做法：信由本人从自己邮箱发，抄送我们；收件人是政府，信里不提 FretGone。标题带 [FG-PR-…]，看起来是普通编号。
法定期限按州算（public-records-rules.mjs），到期没答复给写好的催复信；再过 7 天给下一封：向外部机构申诉、向首长申诉，或起诉前的最后通知。
我们看得到抄送，看不到对方只回给他的信，所以每一封都先让他查邮箱；线上有别人回过信，也照实说。
网页表格提交的：他把提交日期发给我们，同样跟。法条、出处和 56 个辖区的结论在 public-records-rules.mjs 和 law-sweeps.mjs。 */
import { mailField } from './contest-lien.mjs';
import { parseDate } from './court-date.mjs';
import { human } from './dates.mjs';
import { addDays, fineToday } from './fine-dispute.mjs';
import { RECORDS_LAW } from './public-records-rules.mjs';
import { mailtoHref, parseSentLetter } from './sent-letter.mjs';

export const RECORDS_STATES = Object.keys(RECORDS_LAW);
const MAILBOX = 'contact@fretgone.com';
const bare = (x) => String(x ?? '').replace(/\s+/g, ' ').trim().replace(/[.,;\s]+$/, '');
/** 名字和地址照抄，只去掉多余空白：“Inc.” 的句点要留着。 */
const line = (x) => String(x ?? '').replace(/\s+/g, ' ').trim().replace(/[,;\s]+$/, '');
const prose = (x) => {
  const v = String(x ?? '').trim();
  return v && !/[.!?]["')]?$/.test(v) ? `${v}.` : v;
};

/* ---------------- 日子 ---------------- */

const iso = (d) => d.toISOString().slice(0, 10);
const nth = (y, m, weekday, n) => {
  if (n > 0) { const f = new Date(Date.UTC(y, m, 1)); return iso(new Date(Date.UTC(y, m, 1 + ((weekday - f.getUTCDay() + 7) % 7) + (n - 1) * 7))); }
  const l = new Date(Date.UTC(y, m + 1, 0));
  return iso(new Date(Date.UTC(y, m, l.getUTCDate() - ((l.getUTCDay() - weekday + 7) % 7))));
};
/** 联邦假日（落在周末的按惯例挪到周五或周一）。各州自己的假日没算，所以到期后再多等一个工作日才说“过期”。 */
export function federalHolidays(y) {
  const fixed = [[0, 1], [5, 19], [6, 4], [10, 11], [11, 25]].map(([m, d]) => {
    const x = new Date(Date.UTC(y, m, d));
    const w = x.getUTCDay();
    return iso(new Date(Date.UTC(y, m, d + (w === 6 ? -1 : w === 0 ? 1 : 0))));
  });
  return [...fixed, nth(y, 0, 1, 3), nth(y, 1, 1, 3), nth(y, 4, 1, -1), nth(y, 8, 1, 1), nth(y, 9, 1, 2), nth(y, 10, 4, 4)];
}
/* 下一年的元旦落在周六时，补假是今年 12 月 31 日，所以两年都要看。 */
const working = (ymd) => {
  const w = new Date(`${ymd}T12:00:00Z`).getUTCDay();
  const y = Number(ymd.slice(0, 4));
  return w !== 0 && w !== 6 && ![...federalHolidays(y), ...federalHolidays(y + 1)].includes(ymd);
};
export function addWorkingDays(ymd, n) {
  let d = ymd;
  for (let left = n; left > 0;) { d = addDays(d, 1); if (working(d)) left--; }
  return d;
}
const count = (from, n, unit) => (unit === 'b' ? addWorkingDays(from, n) : addDays(from, n));
/** 周末或假日发出的信，算下一个工作日收到：早算一天就会冤枉对方过期。 */
const received = (sent) => (working(sent) ? sent : addWorkingDays(sent, 1));
/** 答复的最后一天。没有数字的州返回 10 个工作日后的回头日，fixed 为 false。 */
export function answerBy(state, sent) {
  const r = RECORDS_LAW[state];
  return r?.days ? { due: count(received(sent), r.days, r.unit), fixed: true } : { due: addWorkingDays(received(sent), 10), fixed: false };
}
/** 申诉的最后一天：从被拒那天（没答复就从期满那天）算。 */
export const appealBy = (state, from) => {
  const w = RECORDS_LAW[state]?.next.within;
  return w ? count(from, w[0], w[1]) : null;
};

/* ---------------- 信 ---------------- */

export const RECORD_NEEDS = {
  orders: 'Orders and violations, including fire watch or closure',
  inspections: 'Inspection reports and photos',
  fees: 'Fees charged, and the law or schedule behind them',
  watch: 'Fire watch logs: who, when, how many hours',
  appeal: 'How to appeal an order or ask for more time',
  permits: 'Permits, plans and approvals',
  complaints: 'Complaints about the property',
  letters: 'Messages between the office and the association or its manager',
};
const NEED_TEXT = {
  orders: 'Every order, notice of violation, citation, and fire watch, evacuation or closure order for the property, with the code section each one relies on',
  inspections: 'Every inspection and reinspection report, checklist, photograph and test result for the property',
  fees: 'Every invoice, bill and payment record for charges connected to the property, showing who was billed, who was paid, the hours and the rate, and the ordinance, fee schedule or contract that authorizes each charge',
  watch: 'Fire watch logs and schedules for the property, showing the dates, hours and people assigned',
  appeal: 'The rules, forms and deadlines for appealing an order to this property or asking for more time to comply',
  permits: 'Every permit, application, plan review and certificate for the property',
  complaints: 'Every complaint or service request about the property and what was done about it',
  letters: 'Emails, letters and meeting notes between your office and the owners association, its board members or its management company about the property',
};
export const RECORDS_STAGES = {
  first: 'No, this is the first request',
  late: 'Yes, and they have not answered',
  denied: 'Yes, and they refused or sent only part',
  fee: 'Yes, and they want too much money',
};

const lawOf = (state) => RECORDS_LAW[state] ?? RECORDS_LAW['American Samoa'];
const named = (r) => (r.law ? `the ${r.law}${r.cite ? ` (${r.cite})` : ''}` : '');
const under = (p, r) => (r.law ? `Under ${named(r)}, ` : `As a member of the public in ${p.state || 'your area'}, `);

/** 要的记录，一条一行，编号。没选就要最常用的三样。 */
export function recordItems(p) {
  const need = (Array.isArray(p.need) ? p.need : []).filter((k) => NEED_TEXT[k]);
  const own = String(p.which ?? '').split(/\n+/).map((l) => prose(l.replace(/^\s*(?:\d{1,2}[.)]|[-*•])\s*/, ''))).filter(Boolean);
  const list = [...own, ...(need.length ? need : own.length ? [] : ['orders', 'inspections', 'fees']).map((k) => `${NEED_TEXT[k]}.`)];
  return list.map((t, i) => `${i + 1}. ${t}`);
}

const sign = (p) => ['Sincerely,', line(p.name) || '_'.repeat(28), ...(line(p.home) ? [line(p.home)] : []), ...(line(p.phone) ? [line(p.phone)] : [])];
const head = (p) => [`To: ${line(p.office) || 'Public records officer'}`, ...(line(p.property) ? [`Property: ${line(p.property)}`] : []), ''];
const whoLine = (p, r) => {
  if (!r.who || !p.resident) return [];
  return [`I am a ${r.who === 'citizen' ? 'citizen and resident' : 'resident'} of ${p.state}.`];
};
const about = (p) => (line(p.property) ? 'the property named above' : 'the property described here');

function firstLetter(p) {
  const r = lawOf(p.state);
  const vote = bare(p.voteDate);
  return [
    ...head(p),
    `This is a public records request. ${under(p, r)}I ask for copies of these records about ${about(p)}, ${bare(p.period) ? `for this period: ${bare(p.period)}` : 'from the last three years to today'}:`, '',
    ...recordItems(p), '',
    ...(vote ? [`I need them before ${vote}, when a decision that depends on them will be made. Please send whatever is ready first, starting with item 1, and the rest as you find it.`, ''] : []),
    [...whoLine(p, r), 'I am asking for my own use, not for a commercial purpose.', 'Please send the records by email, in the form you keep them.'].join(' '), '',
    [r.fee, 'If there will be any charge over $25, tell me the amount and how it was calculated before you start, so I can decide or come and look at the records in person.'].filter(Boolean).join(' '), '',
    'If you withhold any record or part of one, please name it, cite the law that allows it, and send the rest. If another office has some of these, please tell me which one.', '',
    r.time, '',
    ...sign(p),
  ].join('\n');
}

const restate = (p) => ['The records I asked for:', '', ...(p.items?.length ? p.items : recordItems(p)), ''];
const asked = (p) => (p.sent ? `On ${p.sent} I sent` : 'I sent');
const nextNeedsCourt = (r) => (r.next.kind === 'notice' ? (r.court ? `my next step is ${r.court}` : 'I may ask a court to order the release') : r.next.kind === 'head' ? `I will appeal to the head of your agency (${r.next.cite})` : `I will take this to the ${r.next.to} (${r.next.cite})`);

/** 催复信。没有法定天数的州不说“已过期”，只说还没回。 */
export function lateLetter(p) {
  const r = lawOf(p.state);
  return [
    ...head(p),
    `${asked(p)} your office a public records request about ${about(p)}${r.law ? ` under ${named(r)}` : ''}. I have not received an answer.${p.due && r.days ? ` By my count the time to answer ended on ${p.due}.` : ''}`, '',
    /* 没写期限也没读到条文的地方，不再说一遍“10 个工作日内”，下面已经给了五天。 */
    ...(r.cite ? [[r.time, r.silence].filter(Boolean).join(' '), ''] : []),
    'Please send the records now. If some need more time, send the ones that are ready, and tell me in writing the reason and the date for the rest.', '',
    `If I do not hear from you within five business days, ${nextNeedsCourt(r)}.`, '',
    ...restate(p),
    ...sign(p),
  ].join('\n');
}

/** 被拒、只给一部分，或催了还不答：按州写给外部机构、机关首长，或起诉前的最后一封。 */
export function appealLetter(p) {
  const r = lawOf(p.state);
  const n = r.next;
  const out = n.kind === 'out';
  const office = line(p.office) || 'the office';
  const what = bare(p.reason)
    ? `The answer I got: ${prose(p.reason)}`
    : p.silent ? `I have not received an answer.${p.due && r.days ? ` By my count the time to answer ended on ${p.due}.` : ''}${p.reminded ? ' I wrote again and still have none.' : ''}` : 'I have not been given all of the records.';
  const top = n.kind === 'notice'
    ? [...head(p), `${asked(p)} your office a public records request${r.law ? ` under ${named(r)}` : ''}.`]
    : [`To: ${out ? n.to : `The head of ${office}`}`, `Office that has the records: ${office}`, ...(line(p.property) ? [`Property: ${line(p.property)}`] : []), '', `${asked(p)} ${out ? office : 'your agency'} a public records request${r.law ? ` under ${named(r)}` : ''}.`];
  return [
    ...top, '', what, '',
    ...(p.silent && r.silence ? [r.silence, ''] : []),
    ...(n.ask ? [`${n.ask}${n.cite && !n.ask.includes(n.cite) ? ` I send this under ${n.cite}.` : ''}`, ''] : []),
    ...(n.kind === 'notice' ? [`Please release the records${n.waitB || n.wait ? ' before then' : ' within five business days'}. For anything you still withhold, name the record and cite the law that allows it. Otherwise ${r.court ? `my next step is ${r.court}` : 'I may ask a court to order the release'}.`, ''] : ['I ask for every record that is not exempt, and for the rest with only the exempt parts blacked out. The office should name each record it withholds and the law it relies on.', '']),
    ...restate(p),
    ...(n.kind === 'notice' ? [] : ['A copy of my request and of any answer goes with this letter.', '']),
    ...sign(p),
  ].join('\n');
}

export function feeLetter(p) {
  const r = lawOf(p.state);
  return [
    ...head(p),
    `${asked(p)} your office a public records request${r.law ? ` under ${named(r)}` : ''}. ${bare(p.amount) ? `Your office wants ${bare(p.amount)} for it.` : 'I cannot agree to the charge without more detail.'}`, '',
    'Before I decide, please send me:', '',
    '1. The number of pages and hours, the hourly rate and whose time it is.',
    '2. The law, ordinance or fee schedule that allows each part of the charge.',
    '3. What the charge would be for item 1 alone, and for electronic copies.',
    '4. A time when I can look at the records in person.', '',
    ...(r.fee ? [r.fee, ''] : []),
    'The records concern the safety and the cost of homes where people live, so I also ask you to waive or reduce the charge if the law lets you.', '',
    'This is not a withdrawal of my request. Please send anything that is free or already in electronic form now.', '',
    ...restate(p),
    ...sign(p),
  ].join('\n');
}

export function publicRecordsLetter(p) {
  if (p.stage === 'late') return lateLetter(p);
  if (p.stage === 'denied') return appealLetter(p);
  if (p.stage === 'fee') return feeLetter(p);
  return firstLetter(p);
}

const TAG = /\[FG-PR-([a-z0-9]{6,12})\]/i;
export const publicRecordsReference = (subject) => String(subject || '').match(TAG)?.[1]?.toLowerCase() || null;
export const publicRecordsTag = (ref) => (ref ? ` [FG-PR-${ref}]` : '');
const SUBJECTS = { first: 'Public records request', late: 'Second notice: public records request', fee: 'Question about the charge for public records' };
const denialSubject = (state) => ({ out: 'Public records denied: request for review', head: 'Appeal: public records request', notice: 'Final notice: public records request' }[lawOf(state).next.kind]);
export const publicRecordsSubject = (state, stage, ref) => `${stage === 'denied' ? denialSubject(state) : SUBJECTS[stage] ?? SUBJECTS.first}${publicRecordsTag(ref)}`;

/** 页面上告诉他：谁能要、该寄给谁、还有什么特别的。 */
export function publicRecordsNote(p) {
  const r = lawOf(p.state);
  const n = r.next;
  const lines = [];
  if (r.who && !p.resident) lines.push(r.soft ? `Say it if you live in ${p.state}: residents get the shorter time or the lower cost.` : `${p.state}'s law gives this right to ${r.who === 'citizen' ? 'citizens' : 'residents'} of the state. If that is not you, ask an owner who is to send it.`);
  if (p.stage === 'denied') {
    if (n.kind === 'out') lines.push(`This one goes to the ${n.to}. Find its address on its official website, and attach your request and their answer.`);
    if (n.kind === 'head') lines.push('This one goes to the head of the same agency.');
    if (n.within) lines.push(`You have ${n.within[0]} ${n.within[1] === 'b' ? 'business ' : ''}days from the denial.`);
    if (n.how) lines.push(n.how);
  } else if (r.formNote) lines.push(r.formNote);
  if (!r.cite) lines.push(`We could not read ${p.state}'s records law, so the letter does not quote one. Ask the office which rule applies.`);
  return lines.join(' ') || null;
}

/* ---------------- 邮件跟进 [FG-PR-…] ---------------- */

const mail = (ref, subject, lines) => ({ subject: `${subject}${publicRecordsTag(ref)}`, body: [...lines, '', 'FretGone'].join('\n') });
const STOP = 'Reply DONE at any time and we stop.';
const CHOICES = [
  'GOT THEM, if the records came.',
  'REFUSED and their reason, if they said no or sent only part.',
  'FEE and the amount, if they want money you do not agree with.',
  'EXTENDED and the date, if they gave you a new date.',
];

/** 用网页表格提交的：没有抄送可看，他把日期和信发给我们。 */
export const publicRecordsStartMail = (ref, state, dateText, letter) => ({
  subject: `Public records deadline${publicRecordsTag(ref)}`,
  body: [`DATE ${dateText}`, `State: ${state}`, '', letter].join('\n'),
});

const flat = (x) => String(x || '').replace(/\s+/g, ' ');
/** 信里引的法律名认出是哪个州：名字最长的那个算（West Virginia 里含着 Virginia）。 */
export function stateOfLetter(body) {
  const field = mailField(body, 'State').toLowerCase();
  const said = RECORDS_STATES.find((s) => s.toLowerCase() === field);
  if (said) return said;
  const t = flat(body);
  const hits = RECORDS_STATES.filter((s) => (RECORDS_LAW[s].law ? t.includes(`the ${RECORDS_LAW[s].law}`) : t.includes(`member of the public in ${s}`)));
  return hits.sort((a, b) => RECORDS_LAW[b].law.length - RECORDS_LAW[a].law.length)[0] ?? null;
}
/** 从他发出的那封信里取回要用的几项。邮件程序会折行，编号行后面的续行接回去。 */
export function factsOfLetter(letter) {
  const lines = String(letter || '').replace(/\r\n?/g, '\n').split('\n').map((l) => l.trim());
  const items = [];
  for (const l of lines) {
    if (l.startsWith(`${items.length + 1}. `)) items.push(l);
    else if (items.length && !l) break;
    else if (items.length) items[items.length - 1] += ` ${l}`;
  }
  const at = lines.findLastIndex((l) => /^sincerely,?$/i.test(l));
  /* 落款只到第一个空行或签名档分隔线（--）为止：邮箱自动加的签名档不是地址电话（2026-12-23 真邮件测出来的）。 */
  const from = at >= 0 ? lines.findIndex((l, i) => i > at && l) : -1;
  const after = from >= 0 ? lines.slice(from) : [];
  const end = after.findIndex((l) => !l || /^--+$/.test(l));
  const [name = '', home = '', phone = ''] = (end < 0 ? after : after.slice(0, end)).filter((l) => !/^_+$/.test(l)).slice(0, 3);
  return { office: line(mailField(letter, 'To')), property: line(mailField(letter, 'Property')), items: items.slice(0, 12).map((x) => x.slice(0, 500)), name: name.slice(0, 120), home: home.slice(0, 200), phone: phone.slice(0, 40) };
}

const COMMANDS = [
  ['date', /^date\b/i],
  ['got', /^(got|received)\b/i],
  ['refused', /^(refused|denied|partial|part)\b/i],
  ['fee', /^(fee|cost|charge)s?\b/i],
  ['extended', /^(extended|extension)\b/i],
  ['noreply', /^no (reply|answer|response)\b/i],
  ['done', /^(done|stop)\b/i],
];
/** 只看他自己写的第一行；后面的字是原因或金额。 */
export function publicRecordsCommand(body) {
  const l = String(body || '').replace(/\r\n?/g, '\n').split('\n').map((x) => x.trim()).find((x) => x && !x.startsWith('>')) || '';
  const hit = COMMANDS.find(([, re]) => re.test(l));
  return { kind: hit?.[0] ?? 'other', date: parseDate(l), rest: hit ? l.replace(hit[1], '').replace(/^\s*them\b/i, '').replace(/^[\s:,.-]+/, '').slice(0, 400) : '' };
}

const officeOf = (c) => bare(c.facts?.office) || 'the office';
const factsFor = (c, more = {}) => ({ ...c.facts, state: c.state, sent: human(c.sent), due: human(c.due), ...more });

/** 一封写好的信连同一点就开的链接。寄给外部机构的不填收件人：地址要他从官网找，我们没核实过。 */
function ready(c, stage, letter) {
  const n = lawOf(c.state).next;
  const elsewhere = stage === 'denied' && n.kind !== 'notice';
  const href = mailtoHref({ to: elsewhere ? [] : c.recipients || [], subject: publicRecordsSubject(c.state, stage, c.reference), body: letter });
  return [
    ...(elsewhere && n.kind === 'out' ? [`It goes to the ${n.to}. Take the address from its official website, and attach your request and any answer.`, ''] : []),
    ...(elsewhere && n.kind === 'head' ? ['It goes to the head of the same agency. Attach your request and any answer.', ''] : []),
    ...(stage === 'denied' && n.how ? [n.how, ''] : []),
    `Open it ready to send: ${href}`, '', '---', letter, '---',
  ];
}

export function askedAck(c, fixed) {
  const r = lawOf(c.state);
  return mail(c.reference, fixed ? `They have until ${human(c.due)}` : `We check back on ${human(c.due)}`, [
    fixed
      ? `Your request to ${officeOf(c)} went out on ${human(c.sent)}. Counting without federal holidays, the time to answer ends on ${human(c.due)}. A state or city holiday can add a day.`
      : `Your request to ${officeOf(c)} went out on ${human(c.sent)}. ${r.law ? `${c.state}'s law says how fast in words, not in days` : 'We found no fixed number of days'}, so we check back with you after ${human(c.due)}.`, '',
    'If nothing comes by then, we send you the next letter, already written. You send it yourself.', '',
    'If they answer first, reply to this email with one line:', '', ...CHOICES, '',
    'An order to fix something or a citation has its own deadline, and asking for records does not pause it. If you have one, look for the date on it today.', '',
    ...(c.recipients?.length || c.portal ? [] : ['We could not see who you sent it to. Add their address when the next letter comes.', '']),
    STOP,
  ]);
}

export function lateMail(c, fixed) {
  const wrote = c.facts?.wrote;
  return mail(c.reference, fixed ? `Time is up for ${officeOf(c)}` : `Did ${officeOf(c)} answer?`, [
    fixed ? `The time to answer your records request ended on ${human(c.due)}.` : `It has been 10 business days since your records request.`,
    wrote ? `${wrote.from} wrote on this thread on ${human(wrote.on)}. Read that first: if it is a real answer, use one of the lines below instead of the letter.` : 'Check your inbox and spam first. If they did answer, use one of the lines below instead of the letter.', '',
    'If they did not, send this second notice.',
    ...ready(c, 'late', lateLetter(factsFor(c))), '',
    'Or reply with one line:', '', ...CHOICES, '', STOP,
  ]);
}

export function appealMail(c, today, more = {}) {
  const r = lawOf(c.state);
  const silent = !more.reason && !more.partial;
  const from = silent ? c.due : today;
  const last = appealBy(c.state, from);
  return mail(c.reference, { out: `Take it to the ${r.next.to}`, head: 'Appeal to the head of the agency', notice: 'The last letter before court' }[r.next.kind].slice(0, 120), [
    silent ? `If ${officeOf(c)} still has not answered, this is the next step.` : 'They cannot just say no: this is the next step.',
    ...(last ? [`Send it by ${human(last)}. ${silent ? 'We count from the day their time ran out.' : 'We count from today, so if their answer is older, you have less time.'}`] : []), '',
    ...ready(c, 'denied', appealLetter(factsFor(c, { silent, reminded: silent && c.stage === 'late', reason: more.reason }))), '',
    ...(r.court ? [`After that, the law points to ${r.court}. A lawyer or legal aid can tell you whether it is worth it.`, ''] : []),
    'When the records come, reply GOT THEM.', STOP,
  ]);
}

export const feeMail = (c, amount) => mail(c.reference, 'Make them explain the charge', [
  'Do not pay or drop the request yet. Send this first.',
  ...(c.state === 'Texas' ? ['Texas treats your request as withdrawn if you do not answer a written estimate within 10 business days, so send it today.'] : []), '',
  ...ready(c, 'fee', feeLetter(factsFor(c, { amount }))), '',
  'We check back with you in 10 days.', STOP,
]);

export const gotMail = (c) => mail(c.reference, 'Read these four things first', [
  '1. The order: which code section it cites, and the last day to appeal or fix it. That day may be close.',
  '2. The charge: the ordinance or fee schedule it rests on, the hours, the rate and who was paid. If nothing in the records supports it, ask the office in writing to cancel or refund it.',
  '3. The inspection: what has to be fixed, and what is only recommended.',
  '4. The dates: what the board or manager knew, and when.', '',
  'Send the pages to the board and the other owners before anyone votes, with the dates marked.',
  'We have stopped the reminders. If something is missing, reply REFUSED and what is missing, and we write the next letter.',
]);

/** 带标签的来信。返回 true 表示归我们处理。 */
export async function handlePublicRecordsMail({ db, send, subject, body, sender, recipients = /** @type {string[]} */ ([]), mailbox = MAILBOX, today = fineToday(), signed = false, relay = /** @type {((db: any, mail: any) => Promise<boolean>) | undefined} */ (undefined), step = /** @type {((due: { vid: string, id: number }) => unknown) | undefined} */ (undefined) }) {
  const reference = publicRecordsReference(subject);
  if (!reference || !sender || sender === mailbox) return false;
  const [c] = await db`select reference, owner_email, state, recipients, facts, stage, next_step, to_char(sent_on,'YYYY-MM-DD') as sent, to_char(due_on,'YYYY-MM-DD') as due from fretgone.public_records_case where reference=${reference}`;
  const event = (step) => db`insert into fretgone.funnel_event (flow, step, ref) values ('public_records', ${step}, ${reference})`.catch(() => {});
  const to = (who, m) => send(who, m).catch((e) => console.error('Public records mail failed:', reference, e.message));
  if (/^(mailer-daemon|postmaster)@/i.test(sender)) return true;
  if (c && c.owner_email !== sender) {
    /* 部门回复全部：只记下谁哪天写过，不替他判断算不算答复，也不让外人改进度。 */
    if (c.stage !== 'closed') {
      await db`update fretgone.public_records_case set facts=${db.json({ ...c.facts, wrote: { from: sender, on: today } })}, updated_at=now() where reference=${reference}`;
      await relay?.(db, { reference, code: 'PR', owner: c.owner_email, sender, body, signed, mailbox, step });
    }
    return true;
  }
  const { kind, date, rest } = publicRecordsCommand(body);
  const set = (stage, step, on, due) => db`update fretgone.public_records_case set stage=${stage}, next_step=${step}, next_on=${on}, due_on=${due ?? c.due}, updated_at=now() where reference=${reference}`;

  if (!c || kind === 'date') {
    if (kind === 'date' && (!date || date > today)) {
      await to(sender, mail(reference, 'Which day was it?', ['We need the day you sent the request, not a day still to come. Reply with one line, such as:', '', 'DATE January 20, 2027', ...(c ? [] : ['', 'Please leave the rest of your first email under it.'])]));
      return true;
    }
    const portal = kind === 'date' && !c;
    const sent = parseSentLetter({ subject, body, sender, recipients, mailbox });
    const letter = portal ? String(body).replace(/^[\s\S]*?\n\s*State:.*\n/i, '') : sent.letter;
    const state = c?.state ?? stateOfLetter(portal ? body : letter);
    if (!c && (!state || letter.trim().length < 40)) {
      await to(sender, mail(reference, 'We could not read your request', ['Please send it again from the page and keep the text of the letter in the email, so we can count the days for your state.']));
      return true;
    }
    const on = date ?? today;
    const { due, fixed } = answerBy(state, on);
    const facts = c?.facts ?? factsOfLetter(letter);
    const to2 = c?.recipients ?? sent.to;
    /* 从页面直接发催复信、申诉信或问收费的人，进度从那一步接着走。 */
    const stage = c ? 'asked' : /^\W*second notice/i.test(subject.replace(/^(re|fwd?):\s*/i, '')) ? 'late' : /^\W*(final notice|appeal|public records denied)/i.test(subject.replace(/^(re|fwd?):\s*/i, '')) ? 'appealed' : /^\W*question about the charge/i.test(subject) ? 'fee' : 'asked';
    const [step, when] = nextAfter(stage, today, due);
    await db`insert into fretgone.public_records_case (reference, owner_email, state, recipients, facts, sent_on, due_on, stage, next_step, next_on)
      values (${reference}, ${sender}, ${state}, ${db.array(to2)}::text[], ${db.json(facts)}, ${on}, ${due}, ${stage}, ${step}, ${when})
      on conflict (reference) do update set sent_on=excluded.sent_on, due_on=excluded.due_on, stage=excluded.stage, next_step=excluded.next_step, next_on=excluded.next_on, updated_at=now()`;
    const now = { reference, state, recipients: to2, facts, sent: on, due, stage, portal };
    await to(sender, stage === 'asked' ? askedAck(now, fixed) : mail(reference, 'We are watching this one', [`We saw your letter. We check back with you on ${human(when)}.`, '', 'If they answer first, reply with one line:', '', ...CHOICES, '', STOP]));
    await event(portal ? 'date_set' : `letter_${stage}`);
    return true;
  }

  /* 我们写好、他照着发出去又抄送回来的催复信或申诉信：按标题认，进度往前走，不把它当命令。 */
  const sentStage = /second notice/i.test(subject) ? 'late' : /(final notice|request for review|appeal:)/i.test(subject) ? 'appealed' : /question about the charge/i.test(subject) ? 'fee' : null;
  if (sentStage && /^\s*sincerely,?\s*$/im.test(body) && kind === 'other') {
    const [step, when] = nextAfter(sentStage, today, c.due);
    await set(sentStage, step, when);
    await event(`letter_${sentStage}`);
    return true;
  }
  /* 他在线上跟部门说话（收件人里还有别人）：不是跟我们说的，不插嘴。 */
  if (recipients.some((x) => ![sender, mailbox].includes(String(x).toLowerCase()))) return true;
  if (kind === 'done') { await set('closed', null, null); await to(sender, mail(reference, 'Stopped', ['We will not write to you about this again.'])); await event('done'); }
  else if (kind === 'got') { await set('closed', null, null); await to(sender, gotMail(c)); await event('got'); }
  else if (kind === 'refused') {
    const [step, when] = nextAfter('appealed', today, c.due);
    await set('appealed', step, when);
    await to(sender, appealMail(c, today, { reason: rest, partial: true }));
    await event('refused');
  } else if (kind === 'fee') {
    const [step, when] = nextAfter('fee', today, c.due);
    await set('fee', step, when);
    await to(sender, feeMail(c, rest));
    await event('fee');
  } else if (kind === 'extended') {
    if (!date || date <= today) await to(sender, mail(reference, 'Until which day?', ['Reply with the new date they gave you, such as:', '', 'EXTENDED January 20, 2027']));
    else {
      await set('asked', 'late', addWorkingDays(date, 1), date);
      await to(sender, mail(reference, `We check back after ${human(date)}`, ['Ask them to send what is ready now instead of holding everything until then.', '', STOP]));
      await event('extended');
    }
  } else if (kind === 'noreply') {
    if (c.stage === 'closed') return true;
    if (today <= c.due) await to(sender, mail(reference, 'Not yet', [`They still have until ${human(c.due)}. We write to you after that day.`, STOP]));
    else if (c.stage === 'asked') { const [step, when] = nextAfter('late', today, c.due); await set('late', step, when); await to(sender, lateMail(c, !!lawOf(c.state).days)); await event('noreply'); }
    else { const [step, when] = nextAfter('appealed', today, c.due); await set('appealed', step, when); await to(sender, appealMail(c, today)); await event('noreply'); }
  } else if (c.stage !== 'closed') {
    await to(sender, mail(reference, 'Please answer with one line', ['Here we only read one-line answers:', '', ...CHOICES, 'NO REPLY, if nothing came.', 'DONE, to stop.', '', `Write to ${MAILBOX} in a new email for anything else.`]));
  }
  return true;
}

/** 走到这一步之后，下一次做什么、哪天做。 */
export function nextAfter(stage, today, due) {
  const later = (d) => (d > today ? d : addDays(today, 1));
  if (stage === 'asked') return ['late', later(addWorkingDays(due, 1))];
  if (stage === 'late') return ['appeal', later(addDays(today, 7))];
  if (stage === 'fee') return ['check', addDays(today, 10)];
  return ['check', addDays(today, 21)];
}

export const checkMail = (c) => mail(c.reference, 'What happened with your records?', [
  `We last wrote about your request to ${officeOf(c)}. Reply with one line:`, '', ...CHOICES, 'NO REPLY, if nothing came. We send you the next letter.', '',
  ...(lawOf(c.state).court ? [`If you already sent the last letter, the law points to ${lawOf(c.state).court}. A lawyer or legal aid can tell you whether it is worth it.`, ''] : []),
  'This is our last reminder unless you answer.',
]);

/** 到期的：先排好下一次再发，不重复发。 */
export async function publicRecordsClock({ db, send, today = fineToday() }) {
  const rows = await db`select reference, owner_email, state, recipients, facts, stage, next_step, to_char(sent_on,'YYYY-MM-DD') as sent, to_char(due_on,'YYYY-MM-DD') as due from fretgone.public_records_case where next_on <= ${today} and stage <> 'closed'`;
  for (const c of rows) {
    const stage = c.next_step === 'late' ? 'late' : c.next_step === 'appeal' ? 'appealed' : c.stage;
    const [step, on] = c.next_step === 'check' ? [null, null] : nextAfter(stage, today, c.due);
    const [mine] = await db`update fretgone.public_records_case set stage=${stage}, next_step=${step}, next_on=${on}, updated_at=now() where reference=${c.reference} and next_step=${c.next_step} returning reference`;
    if (!mine) continue;
    const m = c.next_step === 'late' ? lateMail(c, !!lawOf(c.state).days) : c.next_step === 'appeal' ? appealMail(c, today) : checkMail(c);
    await send(c.owner_email, m).catch((e) => console.error('Public records reminder failed:', c.reference, e.message));
    await db`insert into fretgone.funnel_event (flow, step, ref) values ('public_records', ${`mail_${c.next_step}`}, ${c.reference})`.catch(() => {});
  }
  return rows.length;
}
