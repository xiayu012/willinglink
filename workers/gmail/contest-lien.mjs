// 协会在房子上登记了留置权，业主认为不对：发一份法定通知，逼协会在限期内起诉，否则留置权作废（2026-12-23）。
// 起因：r/HOA 1vkt4o2，佛州独栋，付清缴费系统上显示的欠款后，因为 40.33 美元催收费仍被登记留置权。业主只会问“值不值得请律师写封信”，没人告诉他有这份通知。
// 原文读过（2026-12-23，本地法条库里的官网整章）：
//   佛州 HOA §720.3085(1)(b)、公寓 §718.116(5)(c)：格式法定；登记后由法院书记官用挂号信寄给协会并在通知上注明，寄出即送达；90 天内不起诉，留置权作废；有人申请破产时期限顺延。
//   佛州 §720.3085(1)(c)、§718.116(6)(a)：协会起诉止赎或要钱，可以要回合理的律师费；付清全部欠款的人有权拿到解除证明。公寓 §718.116(6)(b)：业主登记了这份通知，就等于协会已经发过止赎前的 45 天警告。
//   公寓 §718.116(5)(b)：登记满一年没起诉，留置权自己失效（HOA 那条没有这句）。
//   印第安纳 HOA §32-28-14-9：书面通知协会起诉，收到后一年内不起诉就作废；挂号信寄到留置权上写的地址，之后登记一份送达宣誓书，留置权解除。§32-28-14-8：通常登记满 90 天才能起诉，收到这份通知就可以提前。
//   印第安纳公寓 §32-25-6-3(b)：公寓留置权按工匠留置权的法律止赎；工匠留置权 §32-28-3-10 的期限是 30 天。两条是连起来读的，没找到法院判例确认，页面和信里都说明白。
// 三件事必须在他动手之前说：不消灭欠款；协会可能真的起诉；输了可能付对方律师费。做不做由他本人定。
// 俄亥俄（§5311.18、§5312.12）和新泽西是业主自己去法院起诉撤销，不是这份通知，这里不做。其他辖区见 law-sweeps.mjs。
// 之后跟到底：他把送达日期发给 contact@（主题带 [FG-LN-xxxxxx]），到期前提醒一次，到期后问有没有起诉；没起诉就给他下一份文书（佛州：请协会登记解除；印第安纳：送达宣誓书）。
import { addDays, fineToday } from './fine-dispute.mjs';
import { parseDate } from './court-date.mjs';
import { human } from './dates.mjs';

export const CONTEST_STATES = ['Florida', 'Indiana'];
const bare = (x) => String(x ?? '').replace(/\s+/g, ' ').trim().replace(/[.,;\s]+$/, '');
const line = (x, n = 24) => bare(x) || '_'.repeat(n);
const countyName = (x) => bare(x).replace(/\s+county$/i, '');

/** 每种情况一条：依据、期限、从哪天算。 */
export function lienRule(state, condo = false) {
  if (state === 'Florida') return { cite: condo ? 'Fla. Stat. §718.116(5)(c)' : 'Fla. Stat. §720.3085(1)(b)', span: '90 days', days: 90, from: 'the day the clerk mailed it', early: 30 };
  if (state !== 'Indiana') return null;
  return condo
    ? { cite: 'Ind. Code §32-25-6-3(b) and §32-28-3-10', span: '30 days', days: 30, from: 'the day the association received it', early: 7 }
    : { cite: 'Ind. Code §32-28-14-9', span: 'one year', years: 1, from: 'the day the association received it', early: 30 };
}

/** 协会最后能起诉的那一天。2 月 29 日加一年算到 3 月 1 日，宁可晚一天。 */
export function lastDay(state, condo, served) {
  const r = lienRule(state, condo);
  if (!r) return null;
  if (r.days) return addDays(served, r.days);
  const [y, m, d] = served.split('-').map(Number);
  return new Date(Date.UTC(y + r.years, m - 1, d, 12)).toISOString().slice(0, 10);
}

/** 留置权登记在哪：有册页写册页，只有文书编号的县写编号。 */
function recordedAt({ book = '', page = '', instrument = '' }, blanks = true) {
  const no = bare(instrument).replace(/^(instrument|document)?\s*(no\.?|number|#)\s*/i, '');
  if (bare(book) || bare(page)) return `Official Records Book ${line(book, 8)} at Page ${line(page, 8)}${no ? ` (Instrument No. ${no})` : ''}`;
  if (no) return `Instrument No. ${no}`;
  return blanks ? 'Official Records Book ________ at Page ________' : '';
}

/** 通知上还空着的几项（页面提醒他照登记的留置权抄）。 */
export function lienBlanks(p) {
  return [
    [p.hoaName, "the association's name"],
    [p.hoaAddress, "the association's address"],
    [p.filedOn, 'the date the lien was recorded'],
    [p.county, 'the county'],
    [bare(p.instrument) || (bare(p.book) && bare(p.page)), 'the book and page, or the instrument number'],
    [p.name, 'your name'],
    [p.home, 'your address'],
  ].filter(([v]) => !bare(v)).map(([, label]) => label);
}

export function lienNotice(p) {
  if (p.state === 'Florida') return floridaNotice(p);
  return p.state === 'Indiana' ? indianaNotice(p) : '';
}

// 中间那句照抄法条里的格式。HOA 写 “90 days following”，公寓写 “90 days from”，原文就不一样。
function floridaNotice(p) {
  return [
    'Prepared by and return to:',
    line(p.name),
    line(p.home, 36),
    '',
    'NOTICE OF CONTEST OF LIEN',
    '',
    `TO: ${line(p.hoaName, 36)}`,
    line(p.hoaAddress, 36),
    '',
    `You are notified that the undersigned contests the claim of lien filed by you on ${line(p.filedOn)}, and recorded in ${recordedAt(p)}, of the public records of ${line(countyName(p.county), 16)} County, Florida, and that the time within which you may file suit to enforce your lien is limited to 90 days ${p.condo ? 'from' : 'following'} the date of service of this notice.`,
    '',
    'Executed this ______ day of ____________________, 20____.',
    '',
    'Signed: ________________________________ (Owner)',
    `Printed name: ${line(p.name)}`,
    `Property: ${line(p.home, 36)}`,
  ].join('\n');
}

function indianaNotice(p) {
  const county = line(countyName(p.county), 16);
  return [
    'By certified mail, return receipt requested',
    '',
    `To: ${line(p.hoaName, 36)}`,
    line(p.hoaAddress, 36),
    '',
    'NOTICE TO FILE AN ACTION TO FORECLOSE LIEN',
    '',
    `I own ${line(p.home, 36)}. You recorded a lien against it on ${line(p.filedOn)} in the office of the recorder of ${county} County, Indiana, as ${recordedAt(p)}.`,
    '',
    p.condo
      ? `Under Ind. Code §32-25-6-3(b), a condominium association forecloses its lien under the Indiana laws governing mechanics' liens. Under Ind. Code §32-28-3-10, I give you written notice to file an action to foreclose this lien in ${county} County. If no action is filed there within thirty (30) days after you receive this notice, the lien is void.`
      : `Under Ind. Code §32-28-14-9, I give you written notice to file an action to foreclose this lien in ${county} County. If no action is filed there within one (1) year after you receive this notice, the lien is void.`,
    '',
    'I dispute the amount. If you would rather settle this without a court, send me an itemized statement of every charge and payment, and the amount you would accept to release the lien.',
    '',
    'Signed: ________________________________',
    line(p.name),
    'Date: ____________________',
  ].join('\n');
}

// ---------------- 到期之后的下一份文书 ----------------

/** 佛州：没起诉，请协会把解除登记出来。法条说留置权作废，没说协会必须登记解除，所以这里是请求，不写成义务。 */
export function releaseRequest(c) {
  const f = c.facts || {};
  return [
    `To the Board of Directors, ${bare(f.hoa) || 'our association'}`,
    '',
    `On ${human(c.served)} the clerk served my recorded notice of contest of your lien${f.home ? ` on ${f.home}` : ''}${f.lien ? `, recorded in ${f.lien}` : ''}. The 90 days ended on ${human(c.due)}. I searched the court records and found no action to enforce it.`,
    '',
    `Under ${lienRule('Florida', c.condo).cite}, the lien is void if no action is filed in that time. Please record a release of the lien within 14 days and send me a copy, so that it does not hold up a sale or a loan for the next buyer or lender who looks.`,
    '',
    'If you did file an action, or a bankruptcy extended the time, send me the case number instead.',
    '',
    'This is about the lien only. If you believe I still owe a balance, send me an itemized statement and I will answer it.',
    ...(f.name ? ['', f.name] : []),
  ].join('\n');
}

/** 印第安纳：法条点名要写的四件事，一件不多。宣誓书，只有他自己能签。 */
export function serviceAffidavit(c) {
  const f = c.facts || {};
  return [
    'Prepared by and return to:',
    line(f.name),
    line(f.home, 36),
    '',
    'AFFIDAVIT OF SERVICE OF NOTICE TO FILE AN ACTION TO FORECLOSE LIEN',
    `(Ind. Code ${c.condo ? '§32-28-3-10(b)' : '§32-28-14-9(b)'})`,
    '',
    `Cross reference: lien of ${line(f.hoa, 36)}, recorded ${line(f.filed)} in ${line(countyName(f.county), 16)} County, Indiana, as ${line(f.lien, 30)}.`,
    '',
    `I, ${line(f.name)}, state under oath:`,
    '',
    `1. I own the real estate at ${line(f.home, 36)}, which is subject to the lien. I gave the association written notice to file an action to foreclose the lien, by certified mail to the address given in the recorded lien. The association received it on ${human(c.served)}. A copy of the notice and the return receipt are attached.`,
    `2. More than ${c.condo ? 'thirty (30) days have' : 'one (1) year has'} passed since the association received the notice.`,
    '3. No action for foreclosure of the lien is pending.',
    '4. No unsatisfied judgment has been rendered on the lien.',
    '',
    'Signed: ________________________________',
    'Date: ____________________',
    '',
    'State of Indiana, County of ____________________',
    'Sworn to and signed before me on ____________________.',
    'Notary public: ________________________________',
    'My commission expires: ____________________',
  ].join('\n').trim();
}

// ---------------- 邮件跟进 [FG-LN-…] ----------------

const TAG = /\[FG-LN-([a-z0-9]{6,12})\]/i;
export const lienReference = (subject) => String(subject || '').match(TAG)?.[1]?.toLowerCase() || null;
const mail = (ref, subject, lines) => ({ subject: `${subject} [FG-LN-${ref}]`, body: [...lines, '', 'FretGone'].join('\n') });
const STOP = 'Reply DONE at any time and we stop.';

/** 页面拼好的第一封：第一行是日期，后面是写下一份文书要用的登记信息（都是公开登记过的）。 */
export function lienStartMail(ref, p, servedText) {
  const row = (k, v) => (bare(v) ? [`${k}: ${bare(v)}`] : []);
  return {
    subject: `Lien deadline [FG-LN-${ref}]`,
    body: [
      `SERVED ${servedText}`,
      `State: ${p.state}`,
      `Home type: ${p.condo ? 'condominium' : 'house'}`,
      ...row('Association', p.hoaName),
      ...row('Owner', p.name),
      ...row('Home', p.home),
      ...row('County', countyName(p.county)),
      ...row('Lien date', p.filedOn),
      ...row('Lien record', recordedAt(p, false)),
    ].join('\n'),
  };
}

/** 从第一封邮件里读“标签: 值”。Gmail 的纯文本约 76 字符折行：值可能续到下一行。 */
export function mailField(body, label) {
  const lines = String(body || '').replace(/\r\n?/g, '\n').split('\n');
  const i = lines.findIndex((l) => new RegExp(`^\\s*${label}:`, 'i').test(l));
  if (i < 0) return '';
  let v = lines[i].replace(new RegExp(`^\\s*${label}:\\s*`, 'i'), '');
  for (const next of lines.slice(i + 1)) {
    if (!next.trim() || /^\s*[A-Z][A-Za-z ]{1,20}:/.test(next) || /^\s*(>|--)/.test(next)) break;
    v += ` ${next}`;
  }
  return bare(v).slice(0, 160);
}

export function parseLienStart(body) {
  const field = (label) => mailField(body, label);
  const state = CONTEST_STATES.find((s) => s.toLowerCase() === field('State').toLowerCase());
  return state ? {
    state,
    condo: /^condo/i.test(field('Home type')),
    facts: { hoa: field('Association'), name: field('Owner'), home: field('Home'), county: field('County'), filed: field('Lien date'), lien: field('Lien record') },
  } : null;
}

/** 只看他自己写的第一行。 */
export function lienCommand(body) {
  const l = String(body || '').replace(/\r\n?/g, '\n').split('\n').map((x) => x.trim()).find((x) => x && !x.startsWith('>')) || '';
  const kind = /^served\b/i.test(l) ? 'served' : /^(no|not) (suit|sued|lawsuit|case)\b/i.test(l) ? 'nosuit' : /^(sued|suit|lawsuit)\b/i.test(l) ? 'sued' : /^(done|stop|released?|paid|settled)\b/i.test(l) ? 'done' : 'other';
  return { kind, date: kind === 'served' ? parseDate(l) : null };
}

/** 到期后多等几天再问：起诉当天递交的案子，网上要过几天才查得到。 */
const LAG = 5;
export function lienNext({ state, condo, due }, after, today) {
  const early = addDays(due, -lienRule(state, condo).early);
  if (!after && early > today) return { step: 'near', on: early };
  if (after === 'after') return null;
  const on = addDays(due, LAG);
  return { step: 'after', on: on > today ? on : addDays(today, 1) };
}

const COURT_PAPERS = 'If court papers arrive, do not wait for us: the summons gives your deadline to answer, and missing it can lose the case by default. Take the papers to a lawyer or legal aid that day.';
const bankrupt = (c) => (c.state === 'Florida' ? ['If you or anyone else with an interest in the home filed for bankruptcy, the date can be later.'] : []);
const untested = (c) => (c.state === 'Indiana' && c.condo ? ['The 30 days for condominiums comes from reading two Indiana laws together, and we found no court decision that confirms it. Ask a lawyer or legal aid before you rely on it.'] : []);

export const lienAck = (c) => mail(c.reference, `The association has until ${human(c.due)}`, [
  `Counting from ${human(c.served)}, the last day for the association to sue on this lien is ${human(c.due)}.`,
  ...bankrupt(c), ...untested(c), '',
  'We write to you before that day and again right after it, with the next paper ready if they did not sue.', '',
  COURT_PAPERS, '',
  'If they sue, reply SUED. If the date is wrong, reply SERVED and the right one, such as SERVED January 20, 2027.', STOP,
]);

export function lienStepMail(c, step) {
  if (step === 'near') return mail(c.reference, `${human(c.due)} is the last day to sue on your lien`, [
    `The association has until ${human(c.due)} to sue on the lien. Associations often act near the end, so open your mail and answer the door.`, '',
    COURT_PAPERS, '',
    'If they offer to settle, get it in writing: the amount, that it closes the account, and the day they record the release of the lien.', '',
    'Reply SUED if they sued, or DONE if it is settled.',
  ]);
  return mail(c.reference, 'Did the association sue?', [
    `The last day was ${human(c.due)}. Search the court records of ${c.facts?.county ? `${c.facts.county} County` : 'your county'} for your name and the association's name, or call the clerk of the court. A case can be filed before anyone hands you the papers, so do check.`,
    ...bankrupt(c), '',
    'Then reply with one line:', '',
    `NO SUIT, if there is no case. We send you the next paper: ${c.state === 'Florida' ? 'a letter that asks the association to record a release' : 'the affidavit you record to release the lien'}.`,
    'SUED, if there is one.',
    'DONE, if it is settled or you want us to stop.',
  ]);
}

export const noSuitMail = (c) => (c.state === 'Florida' ? mail(c.reference, 'No suit: ask for the release', [
  'Send this from your own email to the board and the manager:', '', '---', releaseRequest(c), '---', '',
  'Keep the recorded notice with the clerk\'s note of the mailing date. It is what a buyer, a lender or a title company will ask to see.', '',
  'If they do not record a release and you need a clear title, take the recorded notice to a title company or a lawyer.',
  'The debt itself is a separate question: the association can still ask a court for money it says you owe.',
]) : mail(c.reference, 'No suit: record this affidavit', [
  ...untested(c),
  'You sign this under oath in front of a notary, so sign only if every line is true. Attach the notice and the return receipt, and record it with the county recorder.', '',
  '---', serviceAffidavit(c), '---', '',
  'Ask the recorder about the fee and the page format before you go. Once it is recorded, the home is released from the lien.',
  'The debt itself is a separate question: the association can still collect money you owe in other ways.',
]));

export const suedMail = (c) => mail(c.reference, 'They sued: do this first', [
  '1. Find the deadline on the summons. File an answer with the court before it, even without a lawyer. Letters and payments do not stop it.',
  '2. Call a lawyer or legal aid today, with the court papers, the recorded lien, your payment receipts and the itemized statement if you have one.',
  `3. Ask what it would cost to settle now. ${c.state === 'Florida' ? 'If the association wins it can recover its reasonable attorney\'s fees, so the bill grows with time.' : 'Check whether your documents make you pay the association\'s attorney\'s fees, because then the bill grows with time.'}`,
  '4. Tell your mortgage company about the case.', '',
  'We have stopped the reminders about the lien.',
]);

/** 带标签的来信。返回 true 表示归我们处理。 */
export async function handleLienMail({ db, send, subject, body, sender, mailbox = 'contact@fretgone.com', today = fineToday() }) {
  const reference = lienReference(subject);
  if (!reference || !sender || sender === mailbox) return false;
  const [c] = await db`select reference, owner_email, state, condo, facts, stage, next_step, to_char(served_on,'YYYY-MM-DD') as served, to_char(due_on,'YYYY-MM-DD') as due from fretgone.lien_contest_case where reference=${reference}`;
  if (c && c.owner_email !== sender) return true; // 只认本人
  const reply = (m) => send(sender, m).catch((e) => console.error('Lien mail failed:', reference, e.message));
  const event = (step) => db`insert into fretgone.funnel_event (flow, step, ref) values ('contest_lien', ${step}, ${reference})`.catch(() => {});
  const { kind, date } = lienCommand(body);
  if (!c || kind === 'served') {
    const p = c || parseLienStart(body);
    if (!p) {
      if (kind === 'served') await reply(mail(reference, 'Something is missing', ['We could not read which state this is about. Please send it again from the page, where the email is filled in for you.']));
      return true;
    }
    if (!date || date > today) {
      await reply(mail(reference, 'Which day was it?', [`We need ${lienRule(p.state, p.condo).from}, not a day still to come. Reply to this email with one line, such as:`, '', 'SERVED January 20, 2027', ...(c ? [] : ['', 'Please leave the other lines of your first email under it.'])]));
      return true;
    }
    const due = lastDay(p.state, p.condo, date);
    const n = lienNext({ state: p.state, condo: p.condo, due }, '', today);
    await db`insert into fretgone.lien_contest_case (reference, owner_email, state, condo, facts, served_on, due_on, stage, next_step, next_on)
      values (${reference}, ${sender}, ${p.state}, ${p.condo}, ${db.json(p.facts)}, ${date}, ${due}, 'open', ${n.step}, ${n.on})
      on conflict (reference) do update set served_on=excluded.served_on, due_on=excluded.due_on, stage='open', next_step=excluded.next_step, next_on=excluded.next_on, updated_at=now()`;
    await reply(lienAck({ ...p, reference, served: date, due }));
    await event('date_set');
    return true;
  }
  const close = () => db`update fretgone.lien_contest_case set stage='closed', next_step=null, next_on=null, updated_at=now() where reference=${reference}`;
  if (kind === 'nosuit') {
    // 期限没过就说没起诉，不能给他“已经作废”的文书。
    if (today <= c.due) await reply(mail(reference, 'Not yet', [`The association still has until ${human(c.due)}. We write to you right after that day.`, STOP]));
    else { await close(); await reply(noSuitMail(c)); await event('no_suit'); }
  } else if (kind === 'sued') { await close(); await reply(suedMail(c)); await event('sued'); }
  else if (kind === 'done') { await close(); await reply(mail(reference, 'Stopped', ['We will not write to you about this lien again. If it was settled, make sure the release of the lien was recorded.'])); await event('done'); }
  else if (c.stage === 'open') await reply(mail(reference, 'Please answer with one line', ['Here we only read one-line answers: SUED, NO SUIT, DONE, or SERVED and a date. Write to contact@fretgone.com in a new email for anything else.']));
  return true;
}

/** 到期的提醒：先排好下一次再发，不重复发。 */
export async function lienClock({ db, send, today = fineToday() }) {
  const rows = await db`select reference, owner_email, state, condo, facts, next_step, to_char(served_on,'YYYY-MM-DD') as served, to_char(due_on,'YYYY-MM-DD') as due from fretgone.lien_contest_case where next_on <= ${today} and stage = 'open'`;
  for (const c of rows) {
    const n = lienNext(c, c.next_step, today);
    const [mine] = await db`update fretgone.lien_contest_case set next_step=${n?.step ?? null}, next_on=${n?.on ?? null}, updated_at=now() where reference=${c.reference} and next_step=${c.next_step} returning reference`;
    if (!mine) continue;
    await send(c.owner_email, lienStepMail(c, c.next_step)).catch((e) => console.error('Lien reminder failed:', c.reference, e.message));
    await db`insert into fretgone.funnel_event (flow, step, ref) values ('contest_lien', ${c.next_step}, ${c.reference})`.catch(() => {});
  }
  return rows.length;
}
