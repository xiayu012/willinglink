// 禁止令开庭：一直跟到办完（2026-12-22 jimmy：“最好还能有一种持续给他 handle 的生态位”）。目前只有加州。
// 业主把开庭日期发给 contact@（主题带 [FG-CD-xxxxxx]），我们按日子提醒：送达、没送到怎么办、带什么、结果怎样、快到期续期。
// 只存日期和进度。来信入库前先裁到只剩指令那一行（storedBody），受害经过不留在我们这里。提醒里也不写对方是谁、出了什么事。
// 依据（读过原文 2026-12-22）：加州 Code of Civil Procedure 527.6：(m) 送达至少在开庭前五天，尽力仍送不到法院可以改用别的办法；
// (i)(2) 2027-01-01 起可以远程出庭，法院不得收费；(p) 有正当理由可以改期，书面或当庭提出都行；(j) 命令最长五年，到期前三个月内可以申请续，不用证明又被骚扰，表上没写到期日就是三年。
// 表格 CH-115（改期）、CH-200（送达证明）、CH-700（续期）都在 courts.ca.gov。
import { addDays, fineToday } from './fine-dispute.mjs';
import { human } from './dates.mjs';

const TAG = /\[FG-CD-([a-z0-9]{6,12})\]/i;
export const courtDateReference = (subject) => String(subject || '').match(TAG)?.[1]?.toLowerCase() || null;
// 编号是 stop 加 8 位的（2026-12-23）：请法院暂停协会工程的那种开庭，日子近、要送的人多、有担保金，提醒的话和加州防骚扰表那套不一样。
export const isUrgentStop = (ref) => /^stop[a-z0-9]{8}$/.test(String(ref || ''));
/* 编号是 answ 加 8 位的（2026-12-23）：被协会起诉后交答辩状的最后一天，不是开庭日。同一张表、同一个钟，只是步子和话不同；FILED 就结案。 */
export const isAnswer = (ref) => /^answ[a-z0-9]{8}$/.test(String(ref || ''));
const tag = (ref) => `[FG-CD-${ref}]`;
const form = (n) => `https://www.courts.ca.gov/documents/${n}.pdf`;

/** 认日期：January 20, 2027 / 1/20/2027 / 2027-01-20。没写年份的不猜。 */
export function parseDate(text) {
  const s = String(text || '');
  let y, m, d;
  let x = s.match(/\b(20\d\d)-(\d{1,2})-(\d{1,2})\b/);
  if (x) [, y, m, d] = x;
  else if ((x = s.match(/\b(\d{1,2})\/(\d{1,2})\/(20\d\d)\b/))) [, m, d, y] = x;
  else if ((x = s.match(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(20\d\d)\b/i))) {
    [, m, d, y] = x;
    m = 'janfebmaraprmayjunjulaugsepoctnovdec'.indexOf(m.toLowerCase()) / 3 + 1;
  } else return null;
  const out = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  const back = new Date(`${out}T12:00:00Z`);
  return !Number.isNaN(back.getTime()) && back.toISOString().slice(0, 10) === out ? out : null;
}

/** 来信里的一句指令。只看自己写的第一行非空文字，引用的旧邮件不看。 */
export function command(body) {
  const line = String(body || '').replace(/\r\n?/g, '\n').split('\n').map((l) => l.trim()).find((l) => l && !l.startsWith('>')) || '';
  const kind = /^date\b/i.test(line) ? 'date' : /^(papers )?served\b/i.test(line) ? 'served' : /^filed\b/i.test(line) ? 'filed' : /^(no order|denied)\b/i.test(line) ? 'denied' : /^order\b/i.test(line) ? 'order' : /^(done|stop)\b/i.test(line) ? 'done' : 'other';
  return { kind, date: kind === 'date' || kind === 'order' ? parseDate(line) : null };
}

/** 入库的正文只留指令和日期，别的一个字不留。 */
export const storedBody = (body) => {
  const c = command(body);
  return c.kind === 'other' ? '(not kept)' : [c.kind.toUpperCase(), c.date].filter(Boolean).join(' ');
};

const STEPS = [['serve', -8], ['unserved', -4], ['ready', -2], ['after', 1]];
const URGENT_STEPS = [['serve', -5], ['ready', -2], ['after', 1]];
const ANSWER_STEPS = [['file10', -10], ['file3', -3], ['file1', -1], ['after', 1]];
/** 下一次提醒是哪一步、哪一天；已经过去的不补发，只有“结果怎样”总会问。 */
export function nextStep({ hearing, served = false, after = '', urgent = false, answer = false }, today) {
  const steps = answer ? ANSWER_STEPS : urgent ? URGENT_STEPS : STEPS;
  const from = after ? steps.findIndex(([s]) => s === after) + 1 : 0;
  for (const [step, offset] of steps.slice(from)) {
    if (served && (step === 'serve' || step === 'unserved')) continue;
    const on = addDays(hearing, offset);
    if (on > today) return { step, on };
    if (step === 'after') return { step, on: addDays(today, 1) };
  }
  return null;
}

const keep = 'Please do not write what happened to you or who it was. We only need the dates.';
const stop = 'Reply DONE at any time and we stop.';
const mail = (ref, subject, lines) => ({ subject: `${subject} ${tag(ref)}`, body: lines.filter((x) => x !== null).join('\n') });

const urgentPapers = [
  '1. Everyone the order names, or who works for them, needs a copy: the association, the manager, their lawyer and the contractor. People generally have to follow an order once they know about it, so do not wait.',
  '2. Ask your lawyer or the clerk who may hand over the papers, by what day, and what proof the court wants. In many courts it cannot be you.',
  '3. If the judge asked for a deposit, ask how and by when it must be paid. An order may not take effect until it is.',
];
function urgentAck(ref, hearing, served) {
  return mail(ref, `Your hearing, ${human(hearing)}`, [
    `We have your hearing: ${human(hearing)}. We will write to you before it.`,
    '',
    ...(served ? [] : ['Do these today:', ...urgentPapers, '', 'When the other side has the papers, reply SERVED.']),
    'If the court changes the date, reply DATE and the new date, such as DATE January 20, 2027.',
    stop,
    '',
    'We only need the dates here, so please do not write about the case.',
  ]);
}
function urgentStep(ref, step, hearing) {
  if (step === 'serve') return mail(ref, `Does the other side have the papers? Hearing ${human(hearing)}`, [`Your hearing is ${human(hearing)}, and you have not told us the other side has the papers.`, '', ...urgentPapers, '', 'Done? Reply SERVED. If it could not be done, tell your lawyer today and ask the court for more time before the first order runs out.', stop]);
  if (step === 'ready') return mail(ref, `Court on ${human(hearing)}: what to bring`, [
    `Your hearing is ${human(hearing)}. If nobody shows up for your side, the pause can end.`,
    '',
    '1. Everything that was filed, and the proof that the other side got it.',
    '2. Your evidence list with the photos printed, extra copies for the judge and the other side.',
    '3. The people who saw it, and any expert. Ask your lawyer whether the judge will hear them in person or only read their statements.',
    '4. Whether the work really stopped: the last date you checked, with a photo.',
    '5. Your answer to the reason the board gives. The judge will ask.',
    '',
    'The association will be heard too. If it now offers in writing to wait for a proper vote, talk to your lawyer about accepting.',
    stop,
  ]);
  if (step === 'after') return mail(ref, 'What did the court decide?', [
    `Your hearing was ${human(hearing)}. Reply with one line:`, '',
    'ORDER and the date it ends, such as ORDER January 20, 2027. If it lasts until the case is over, reply ORDER only.',
    'DATE and the new date, if the hearing was moved.',
    'NO ORDER, if the judge said no.',
    'DONE, if you settled or want us to stop.',
  ]);
  return mail(ref, `The pause ends on ${human(hearing)}`, [`The order ends on ${human(hearing)}. If the matter is not settled, ask your lawyer today about asking the court to extend it. That has to happen before it ends.`, '', 'If it was extended, reply ORDER and the new end date. Reply DONE and we stop.']);
}

/* ---------------- 答辩期限 ---------------- */

const answerHow = [
  '1. Call legal aid or a lawyer and say your deadline first. In most places you can dial 211 to find one.',
  '2. Read your draft against the complaint. Everyone named as a defendant signs for themselves.',
  '3. File it with the court clerk, keep a stamped copy, and send a copy to the association\'s lawyer the same day.',
];
const answerStop = 'Reply FILED when the court has it, or DONE to stop these emails.';
function answerAck(ref, day) {
  return mail(ref, `Your answer is due ${human(day)}`, [
    `We have your deadline: ${human(day)}. We will write to you before it.`,
    '',
    'Your summons and the court clerk control. If the clerk gives you another day, reply DATE and that day, such as DATE January 20, 2027.',
    '',
    ...answerHow,
    '',
    'Calling or paying the association does not stop the deadline.',
    answerStop,
    '',
    'We only need the date here, so please do not write about the case.',
  ]);
}
function answerStep(ref, step, day) {
  if (step === 'after') return mail(ref, 'Did you file your answer?', [
    `Your answer was due ${human(day)}. If the court has it, reply FILED.`,
    '',
    'If not, file it today anyway. Ask the clerk whether a default has been entered. If it has, call a lawyer or legal aid today and ask how to undo it. The sooner you ask, the better.',
    '',
    'If the court gave you more time, reply DATE and the new day.',
    answerStop,
  ]);
  /* 不写“还有几天”：钟停过几天再补发时，那句话就是错的。 */
  return mail(ref, `${step === 'file1' ? 'Last call' : step === 'file3' ? 'File it now' : 'Get your answer ready'}: due ${human(day)}`, [
    `The court must have your answer by ${human(day)}. If it does not, the association can ask to win without you being heard.`,
    '',
    ...answerHow,
    '',
    ...(step === 'file1' ? ['File online or in person now. If you mail it, it may arrive too late.'] : ['If you need more time, ask before the deadline. A lawyer or the clerk can tell you how. Do not count on it until you have it in writing.']),
    answerStop,
  ]);
}
const answerFiled = (ref) => mail(ref, 'Good. What comes next', [
  '1. Keep the stamped copy, and proof that you sent one to the association\'s lawyer.',
  '2. Open every letter from the court and from their lawyer. Written questions, requests and motions have their own deadlines.',
  '3. Go to every hearing, even if you think it is settled. If you need an interpreter, tell the clerk now.',
  '4. If you change your address, tell the court in writing.',
  '5. If you settle, get it in writing, signed, and make sure the case is dismissed.',
  '',
  'We have stopped the reminders.',
]);

export function dateAck(ref, hearing, served, today) {
  if (isAnswer(ref)) return answerAck(ref, hearing);
  if (isUrgentStop(ref)) return urgentAck(ref, hearing, served);
  const serveBy = addDays(hearing, -5);
  return mail(ref, `Your court date, ${human(hearing)}`, [
    `We have your court date: ${human(hearing)}. We will write to you before each thing that has a deadline.`,
    '',
    served ? null : serveBy >= today
      ? `First deadline: ${human(serveBy)}. By then someone must have handed the court papers to the other person, unless the court gave you a different time. It cannot be you or anyone the order protects. A sheriff can do it.`
      : 'The papers normally have to be handed over at least five days before the hearing, and that day has passed. If they were not, still go to court on your date and ask for a new one.',
    served ? null : '',
    served ? null : 'When the papers have been handed over, reply SERVED.',
    'If the court changes the date, reply DATE and the new date, such as DATE January 20, 2027.',
    stop,
    '',
    keep,
  ]);
}

export function stepMail(ref, step, hearing) {
  if (isAnswer(ref)) return answerStep(ref, step, hearing);
  if (isUrgentStop(ref)) return urgentStep(ref, step, hearing);
  if (step === 'serve') return mail(ref, `Have the papers been handed over? Deadline ${human(addDays(hearing, -5))}`, [
    `Your court date is ${human(hearing)}. The other person must get the papers by ${human(addDays(hearing, -5))}, unless the court gave you a different time.`,
    '',
    '1. Ask the sheriff in the county where that person lives or works, or any adult the order does not protect. You cannot do it yourself.',
    '2. Give them a copy of everything you filed, plus the hearing notice and the temporary order if the judge signed one. Leave out CLETS-001, which is confidential.',
    `3. Whoever hands them over fills in CH-200, and you file it with the court before the hearing: ${form('ch200')}`,
    '',
    'Done? Reply SERVED.',
    stop,
  ]);
  if (step === 'unserved') return mail(ref, 'If the papers could not be handed over', [
    `Your court date is ${human(hearing)} and you have not told us the papers were handed over. If they were, reply SERVED.`,
    '',
    'If they were not, do not skip court. You can ask for a new date:',
    `1. Fill in CH-115 and check that you need more time to have the other person served: ${form('ch115')}. You can file it before the hearing or ask the judge at the hearing.`,
    '2. Ask that the temporary order stay in effect until the new date.',
    '3. Bring a list of every attempt: the day, the time, the place and who tried. If the judge finds that you tried hard and the person is avoiding it or cannot be found, the judge can allow another way to deliver the papers.',
    '',
    'When you get a new date, reply DATE and the new date.',
    stop,
  ]);
  if (step === 'ready') return mail(ref, `Court on ${human(hearing)}: what to bring`, [
    `Your court date is ${human(hearing)}. You have to take part, or the order can end.`,
    '',
    '1. Your copy of everything you filed, and the filed CH-200.',
    '2. Your proof in date order: messages, photos, video, police or medical reports. Print what you can, with extra copies for the judge and the other side.',
    '3. Anyone who saw it. The judge may not let them speak, so also bring what they saw in writing, signed under oath (form MC-030).',
    '4. If you need an interpreter, call the clerk today.',
    ...(hearing >= '2027-01-01' ? ['5. If you do not want to be in the same room, you and your witnesses can appear remotely, and the court cannot charge you for it. The rules are on the court\'s website; check today how to set it up.'] : []),
    '',
    'Someone can sit with you, but only you or your lawyer can speak for you. If you are afraid to see the other person, tell the court officer when you arrive.',
    stop,
  ]);
  if (step === 'after') return mail(ref, 'What did the court decide?', [
    `Your court date was ${human(hearing)}. Reply with one line:`,
    '',
    'ORDER and the date it ends, such as ORDER January 20, 2030, if you got the order. If the order shows no end date, reply ORDER only.',
    'DATE and the new date, if the hearing was moved.',
    'NO ORDER, if the judge said no.',
    'DONE, if you want us to stop.',
    '',
    keep,
  ]);
  return mail(ref, `Your order ends on ${human(hearing)}`, [
    `Your order ends on ${human(hearing)}. If you still want it, you can ask the court to renew it now.`,
    '',
    `Fill in CH-700 and file it before that date: ${form('ch700')}. The law lets the court renew the order for up to five more years without proof of new harassment.`,
    '',
    'If you renewed it, reply ORDER and the new end date. Reply DONE and we stop.',
  ]);
}

const orderAck = (ref, ends, stated) => isUrgentStop(ref) ? mail(ref, 'You have your order: do these now', [
  ...urgentPapers,
  '4. Take a photo of the place today, with the date, so you can show whether the work stopped.',
  '5. If work starts again, do not step in yourself. Photograph it from where you are allowed to be and call your lawyer: the court enforces its own order.',
  '',
  stated ? `It ends on ${human(ends)}. We will write to you a few days before.` : 'You gave no end date, so we have stopped the reminders. If the order does show one, reply ORDER and that date.',
  stop,
]) : mail(ref, 'You have your order: do these now', [
  '1. Read it before you leave the court or as soon as you get it, and check the names and the end date.',
  '2. If the other person was not at the hearing, ask the clerk how the order must be delivered to them.',
  '3. Ask the clerk whether the court sends it to the police, or whether you must take a copy to them.',
  '4. Keep a copy with you, and a photo of it on your phone.',
  '5. If the person breaks it, call the police and show them the order. Breaking it on purpose is a crime. Write down the day, the time and what happened.',
  '',
  stated ? `It ends on ${human(ends)}. We will write to you when the time to renew it opens, about three months before.`
    : `You gave no end date. An order that shows none lasts three years from the day it was issued, so we will write to you about three months before ${human(ends)}. If yours shows another date, reply ORDER and that date.`,
  stop,
]);

/** 三个月内才能申请续：提前 89 天提醒，已经在三个月内就明天提醒。 */
const renewOn = (ends, today) => { const on = addDays(ends, -89); return on > today ? on : addDays(today, 1); };

/** 带标签的来信：记日期、改进度、回一封。返回 true 表示归我们处理。 */
export async function handleCourtDateMail({ db, send, subject, body, sender, mailbox = 'contact@fretgone.com', today = fineToday() }) {
  const ref = courtDateReference(subject);
  if (!ref || !sender || sender === mailbox) return false;
  const [c] = await db`select reference, owner_email, stage, served, to_char(hearing_on,'YYYY-MM-DD') as hearing from fretgone.court_date_case where reference=${ref}`;
  if (c && c.owner_email !== sender) return true; // 只认本人
  const { kind, date } = command(body);
  const urgent = isUrgentStop(ref);
  const answer = isAnswer(ref);
  const reply = (m) => send(sender, m).catch((e) => console.error('Court date mail failed:', ref, e.message));
  if (!c || kind === 'date') {
    if (kind !== 'date' && kind !== 'other') return true;
    if (!date || date < today) {
      if (answer) await reply(mail(ref, 'Which day is your answer due?', ['We could not read a coming date with a year. Reply with one line, such as:', '', 'DATE January 20, 2027', '', 'If the day has passed, file your answer today anyway and call a lawyer or legal aid.']));
      else await reply(mail(ref, 'Which day is your court date?', ['We could not read a coming date with a year. Reply with one line, such as:', '', 'DATE January 20, 2027', '', keep]));
      return true;
    }
    const served = c?.stage === 'open' ? c.served : false;
    const n = nextStep({ hearing: date, served, urgent, answer }, today);
    await db`insert into fretgone.court_date_case (reference, owner_email, hearing_on, served, stage, next_step, next_on)
      values (${ref}, ${sender}, ${date}, ${served}, 'open', ${n.step}, ${n.on})
      on conflict (reference) do update set hearing_on=excluded.hearing_on, served=excluded.served, stage='open', next_step=excluded.next_step, next_on=excluded.next_on, updated_at=now()`;
    await reply(dateAck(ref, date, served, today));
    await db`insert into fretgone.funnel_event (flow, step, ref) values ('court_date', 'date_set', ${ref})`.catch(() => {});
    return true;
  }
  if (answer && kind !== 'done') {
    if (kind === 'filed') {
      await db`update fretgone.court_date_case set stage='closed', next_step=null, next_on=null, updated_at=now() where reference=${ref}`;
      await reply(answerFiled(ref));
    } else if (c.stage !== 'closed') await reply(mail(ref, 'Please answer with one line', ['We only read one-line answers here: FILED, DATE and the date, or DONE.', '', 'We do not keep anything else written here.', '', `Your answer is due ${human(c.hearing)}.`]));
    return true;
  }
  if (kind === 'served' && c.stage === 'open') {
    const n = nextStep({ hearing: c.hearing, served: true, urgent }, today);
    await db`update fretgone.court_date_case set served=true, next_step=${n.step}, next_on=${n.on}, updated_at=now() where reference=${ref}`;
    await reply(urgent ? mail(ref, 'Good. File the proof', [`Ask your lawyer or the clerk how to file the proof that they were served, and do it before ${human(c.hearing)}.`, '', n.step === 'ready' ? 'We will write to you two days before court with what to bring.' : 'Good luck in court.', stop]) : mail(ref, 'Good. File the proof', [`Now file CH-200, filled in by the person who handed over the papers, with the court before ${human(c.hearing)}: ${form('ch200')}`, '', n.step === 'ready' ? 'We will write to you two days before court with what to bring.' : 'Good luck in court.', stop]));
  } else if (kind === 'order') {
    const ends = date && date > today ? date : addDays(c.hearing, 3 * 365);
    if (urgent && ends !== date) {
      await db`update fretgone.court_date_case set stage='closed', next_step=null, next_on=null, updated_at=now() where reference=${ref}`;
      await reply(orderAck(ref, ends, false));
      return true;
    }
    const early = addDays(ends, -4);
    await db`update fretgone.court_date_case set stage='ordered', hearing_on=${ends}, next_step='renew', next_on=${urgent ? (early > today ? early : addDays(today, 1)) : renewOn(ends, today)}, updated_at=now() where reference=${ref}`;
    await reply(orderAck(ref, ends, ends === date));
  } else if (kind === 'denied') {
    await db`update fretgone.court_date_case set stage='closed', next_step=null, next_on=null, updated_at=now() where reference=${ref}`;
    await reply(urgent ? mail(ref, 'If the judge said no', ['The judge declined to pause the work now. That does not decide the main case.', '', 'Ask your lawyer today whether this can be challenged, because the time is short, and whether to go on with the case. Outside court, owners can still ask for a vote, inspect the records and choose the next board.', '', 'We have stopped the reminders.']) : mail(ref, 'If the judge said no', ['We are sorry. If something new happens, call the police if you are in danger, write it down with the date, and you can ask the court again based on what is new.', '', 'To ask whether this decision can be challenged, see a lawyer soon, because there are deadlines. The court\'s self-help center can point you to free help.', '', 'We have stopped the reminders.']));
  } else if (kind === 'done') {
    await db`update fretgone.court_date_case set stage='closed', next_step=null, next_on=null, updated_at=now() where reference=${ref}`;
    await reply(mail(ref, 'Stopped', ['We will not write to you about this again.']));
  } else if (kind === 'other' && c.stage !== 'closed') {
    await reply(mail(ref, 'Please answer with one line', ['We only read one-line answers here: SERVED, DATE and the date, ORDER and the end date, NO ORDER, or DONE.', '', ...(urgent ? ['We do not keep anything else written here.'] : ['If you are in danger, call 911.', '', keep])]));
  }
  return true;
}

/** 到期的提醒：先排好下一次再发，绝不重复发。 */
export async function courtDateClock({ db, send, today = fineToday() }) {
  const due = await db`select reference, owner_email, served, stage, next_step, to_char(hearing_on,'YYYY-MM-DD') as hearing from fretgone.court_date_case where next_on <= ${today} and stage <> 'closed'`;
  for (const c of due) {
    const n = c.stage === 'open' ? nextStep({ hearing: c.hearing, served: c.served, after: c.next_step, urgent: isUrgentStop(c.reference), answer: isAnswer(c.reference) }, today) : null;
    const [mine] = await db`update fretgone.court_date_case set next_step=${n?.step ?? null}, next_on=${n?.on ?? null}, updated_at=now()
      where reference=${c.reference} and next_step=${c.next_step} returning reference`;
    if (!mine) continue;
    await send(c.owner_email, stepMail(c.reference, c.next_step, c.hearing)).catch((e) => console.error('Court date reminder failed:', c.reference, e.message));
    await db`insert into fretgone.funnel_event (flow, step, ref) values ('court_date', ${c.next_step}, ${c.reference})`.catch(() => {});
  }
  return due.length;
}
