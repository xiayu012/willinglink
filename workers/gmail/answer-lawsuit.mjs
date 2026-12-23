/* 被协会起诉后按期答辩（2026-12-23）。注释不用 // 开头：// 会收给网站 AI 读，这些没给 jimmy 看过。
起因：r/HOA 1l498w0，佛州，房款已付清，协会因罚款起诉要拍卖房子，父母不懂英语，收到了传票；网站原来只有一封罚款异议信。
分工照 jimmy 2026-12-23 定的（起诉状和法律理由交律师）：这里算日子、把本人说过的事实排成答辩状、列出要问律师的问题；法律上的抗辩一条不替他写。
规矩：
 1) 日子宁早勿晚：几种算法并存时取最早的；最后一天碰上周末或联邦假日，叫他提前到前一个工作日，不赌法院会顺延。传票和书记官的说法优先。
 2) 没有传票（只有催款、留置权或拍卖通知）就不出答辩状：法院里没有案子可答，但拍卖可能更急，给律师的那页照出。
 3) 承认、否认、不知道，按起诉状的段号由本人填；没填的段一律否认，并提醒他知道属实的要承认。
 4) 谁是被告谁自己签：孩子可以翻译、打字，不能替父母签字或出庭。 */
import { foreclosureConditions } from './account-dispute.mjs';
import { aidFor, FIND_AID } from './answer-aid.mjs';
import { ANSWER_LAW } from './answer-rules.mjs';
import { parseDate } from './court-date.mjs';
import { human } from './dates.mjs';
import { addDays, fineToday } from './fine-dispute.mjs';
import { fineRule } from './fine-dispute-states.mjs';
import { addWorkingDays } from './public-records.mjs';

export const ANSWER_STATES = Object.keys(ANSWER_LAW);
const LINE = '____________________';
const t = (x) => String(x ?? '').trim();
const bare = (x) => t(x).replace(/\s+/g, ' ').replace(/[.,;\s]+$/, '');
/** 名字照抄，“Inc.” 的句点留着。 */
const name = (x) => t(x).replace(/\s+/g, ' ').replace(/[,;\s]+$/, '');
const para = (x) => { const s = t(x); return !s || /[.!?]["'”)]?$/.test(s) ? s : `${s}.`; };
const list = (xs, from = 1) => xs.map((x, i) => `${i + from}. ${x}`);
const lines = (x) => t(x).split(/\n|;\s+/).map((s) => t(s.replace(/^\s*(?:[-*•]|\d+[.)])\s+/, ''))).filter(Boolean);

export const PAPERS = {
  summons: 'A summons and a complaint from a court',
  notice: 'Only a letter, lien, or sale notice. No summons',
  unsure: 'Not sure',
};
export const COURTS = {
  main: 'The regular trial court (Circuit, Superior, District, Common Pleas)',
  lower: 'Small claims, justice, magistrate, county or municipal court',
  unsure: 'Not sure',
};
export const HOW_SERVED = {
  hand: 'Handed to a person named in the papers',
  home: 'Left with someone else, or at the door',
  mail: 'By mail',
  paper: 'A notice in a newspaper, or some other way',
};
/* 只有本人勾了才写进答辩状；写成事实，不写“违法”。 */
export const FACTS = {
  nohearing: 'Nobody offered us a hearing before the fine',
  nonotice: 'We got no written notice before the fine',
  fixed: 'We fixed what they complained about',
  notours: 'It was not ours, or not on our property',
  paid: 'Our regular dues are paid',
  amount: 'The amount is wrong',
};
const FACT_TEXT = {
  nohearing: 'No one offered Defendants a hearing before the fines were imposed.',
  nonotice: 'Defendants received no written notice before the fines were imposed.',
  fixed: 'Defendants fixed the condition the association complained about.',
  notours: 'At least one of the things the association complained about does not belong to Defendants or is not on their property.',
  paid: 'Defendants have paid their regular assessments.',
  amount: 'The amount the association claims is wrong.',
};
export const ASKS = {
  dismiss: 'Dismiss the case against us',
  itemize: 'Make them list every charge, with its date and reason',
  mediate: 'Send both sides to mediation',
  interpreter: 'Provide an interpreter',
};
const ASK_TEXT = {
  dismiss: 'Dismiss the claims against Defendants.',
  itemize: 'Order Plaintiff to provide an itemized account of every amount it claims, with the date and the reason for each.',
  mediate: 'Refer the parties to mediation.',
};

/* ---------------- 日子 ---------------- */

const working = (d) => addWorkingDays(addDays(d, -1), 1) === d;
const backToWorkday = (d) => { let x = d; while (!working(x)) x = addDays(x, -1); return x; };
const nextMonday = (d) => { let x = addDays(d, 1); while (new Date(`${x}T12:00:00Z`).getUTCDay() !== 1) x = addDays(x, 1); return x; };
const daysOf = (x) => { const m = t(x).match(/^(\d{1,3})\b/); const n = m ? Number(m[1]) : 0; return n >= 1 && n <= 120 ? n : 0; };

/**
 * 最晚哪天要交。返回 due（最早的那个算法）、fileBy（due 或它之前的工作日）、safe（建议的日子）、basis（依据）。
 * 算不出来返回 { due: null, why }。
 */
export function answerDeadline({ state = '', papers = '', court = '', how = '', served = '', printedDays = '', printedDate = '', returnDate = '' }, today = fineToday()) {
  const law = ANSWER_LAW[state];
  const from = parseDate(served);
  const n = daysOf(printedDays);
  const on = parseDate(printedDate);
  const back = parseDate(returnDate);
  const main = court !== 'lower';
  /** @type {{ day: string, why: string, time?: string }[]} */
  const ways = [];
  if (papers === 'notice') return { due: null, why: 'There is no summons, so there is no answer deadline yet. A sale or lien notice has its own dates.' };
  if (on) ways.push({ day: on, why: `This is the date printed on your papers, ${human(on)}` });
  if (from && n) ways.push({ day: addDays(from, n), why: `These are the ${n} days printed on your summons, counted from ${human(from)}` });
  if (state === 'Connecticut') {
    if (back && main) ways.push({ day: addDays(back, 2), why: `Connecticut counts from the return date, ${human(back)}. Your appearance form is due by the second day after it (${law.law})` });
  } else if (law && main && from && how !== 'paper') {
    if (law.kind === 'texas') ways.push({ day: nextMonday(addDays(from, law.days)), time: '10:00 in the morning', why: `Texas: by 10:00 a.m. on the Monday after 20 days have passed since ${human(from)} (${law.law})` });
    else ways.push({ day: addDays(from, law.days), why: `This is the general ${state} rule, ${law.days} days counted from ${human(from)} (${law.law})` });
  } else if (state === 'Maryland' && court === 'lower' && from) ways.push({ day: addDays(from, 15), why: `This is the Maryland District Court rule, 15 days counted from ${human(from)} for the notice of intention to defend (Md. Rule 3-307)` });
  if (!ways.length) {
    const why = state === 'Connecticut' && main ? 'Connecticut counts from the return date printed on the summons. Add that date.'
      : how === 'paper' ? 'When notice is given in a newspaper or another unusual way, the notice itself gives the date. Add that date.'
        : court === 'lower' ? 'Small claims and other lower courts set their own dates, and they can be shorter. Some want you in court on a set day instead of a written answer. Add the date or days printed on your papers.'
          : 'Add the day the papers arrived and what the summons says.';
    return { due: null, why };
  }
  ways.sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : a.time ? -1 : b.time ? 1 : 0));
  const first = ways[0];
  const fileBy = backToWorkday(first.day);
  const early = backToWorkday(addDays(fileBy, -5));
  const fits = early > today;
  return {
    due: first.day,
    time: first.time && fileBy === first.day ? first.time : '',
    fileBy,
    safe: fits ? early : '',
    basis: first.why,
    later: ways.slice(1).filter((w) => w.day !== first.day).map((w) => human(w.day)),
    longer: law?.longer && first.why.startsWith('This is the general') ? law.longer : '',
    printed: Boolean(on || n),
    past: first.day < today,
    /* 康州按出庭日算的那一天交的是出庭表，答辩状在后面。 */
    what: first.why.startsWith('Connecticut') ? 'appearance form' : 'answer',
  };
}

/** 页面和材料开头的几行：哪天、凭什么、以谁为准。 */
export function deadlineLines(p, today = fineToday()) {
  const d = answerDeadline(p, today);
  if (!d.due) return [d.why, ...(p.papers === 'notice' ? [] : ['Call the court clerk today with your case number and ask: "What is the last day to file an answer?"'])];
  const out = [];
  if (d.past) out.push(`By our count the last day was ${human(d.due)}. File today anyway. Ask the clerk whether a default has been entered, and ask a lawyer today how to undo one.${p.state === 'Georgia' ? ' Georgia lets you undo a default within 15 days of it, if you file and pay the court costs (O.C.G.A. 9-11-55(a)).' : ''}`);
  else if (d.fileBy < today) out.push(`The count ends on ${human(d.due)}, and the court is likely closed until then. Ask the clerk's website about filing online today. If you cannot, file the minute the court opens.`);
  else {
    out.push(`File your ${d.what} by ${human(d.fileBy)}${d.time ? `, before ${d.time}` : ''}.${d.safe ? ` Aim for ${human(d.safe)}, so there is time to fix a problem.` : ' Do it today if you can.'}`);
    if (d.fileBy !== d.due) out.push(`The count ends on ${human(d.due)}, when the court is likely closed. Do not rely on extra days.`);
  }
  out.push(`${d.basis}.`);
  if (d.later.length) out.push(`Another count gives a later day, ${d.later.join(' and ')}. We used the earliest.`);
  if (d.longer) out.push(`It can be longer: ${d.longer}. Use the shorter one unless the clerk confirms.`);
  if (ANSWER_LAW[p.state]?.kind === 'illinois' && !d.printed) out.push('Some Illinois summonses give a day to appear instead. If yours does, go by that day.');
  if (ANSWER_LAW[p.state]?.kind === 'puertorico') out.push('Puerto Rico has a faster process with an early hearing for small debt cases. If your papers give a hearing date, go by that.');
  if (p.state === 'Connecticut' && !d.past) out.push('The answer itself comes after the appearance form: within 30 days of the return date, or 15 days in a foreclosure of a mortgage. Ask the clerk which applies to a lien.');
  if (p.court !== 'main' && !d.printed) out.push('If this is a small claims or other lower court, the time can be shorter. Check the summons.');
  out.push('Your summons and the court clerk control. Call the clerk today and confirm the day.');
  return out;
}

/* ---------------- 答辩状 ---------------- */

/** 被告名字：一行一个，也认 “A and B”。 */
export const defendantsOf = (x) => t(x).split(/\n|;|,(?!\s*(?:Jr|Sr|I{2,3}|IV|LLC|Inc|Trustee)\b)|\s+(?:and|&)\s+/i).map(name).filter(Boolean);
const some = (x) => bare(x);

/** 可以单独打印、签字、递交的那几页。没说过的事整句省掉，要本人填的留横线。 */
export function answerPaper(p) {
  const who = defendantsOf(p.defendants);
  const facts = [
    ...(p.facts || []).filter((k) => FACT_TEXT[k]).map((k) => FACT_TEXT[k]),
    ...lines(p.story).map(para),
  ];
  const asks = (p.asks?.length ? p.asks : ['dismiss']).filter((k) => ASK_TEXT[k]).map((k) => ASK_TEXT[k]);
  if ((p.asks || []).includes('interpreter')) asks.push(`Provide a ${bare(p.language) ? `${bare(p.language)} ` : ''}interpreter at every hearing.`);
  asks.push('Grant any other relief the court finds fair.');
  let n = 0;
  const num = (s) => `${++n}. ${s}`;
  const body = [
    bare(p.courtName).toUpperCase() || `COURT: ${LINE}`,
    [bare(p.county) && `${bare(p.county).replace(/ county$/i, '')} County`, p.state].filter(Boolean).join(', '),
    '',
    `Plaintiff: ${name(p.plaintiff) || LINE}`,
    'v.',
    `Defendants: ${who.join('; ') || LINE}`,
    '',
    `Case number: ${bare(p.caseNo) || LINE}`,
    '',
    "DEFENDANTS' ANSWER TO THE COMPLAINT",
    '',
    'Defendants answer the complaint as follows. The paragraph numbers are the ones in the complaint.',
    '',
    'ANSWER TO EACH PARAGRAPH',
    num(`Defendants admit paragraphs: ${some(p.admit) || LINE}`),
    num(`Defendants deny paragraphs: ${some(p.deny) || LINE}`),
    num(`Defendants do not have enough knowledge or information to form a belief about the truth of paragraphs: ${some(p.unknown) || LINE}. They therefore deny them.`),
    ...lines(p.partly).map((x) => num(`In part: ${para(x)}`)),
    num('Defendants deny every statement in the complaint that this answer does not admit.'),
    '',
    'FACTS',
    ...(lines(p.story).length ? ['In these facts, "we" means Defendants.'] : []),
    ...(facts.length ? facts.map(num) : [num(LINE), num(LINE)]),
    '',
    'WHAT DEFENDANTS ASK THE COURT TO DO',
    ...asks.map(num),
    '',
    'SIGNATURES',
    ...(who.length ? who : ['']).flatMap((one) => [
      `Signature: ${LINE}   Date: ${LINE}`,
      `Name: ${one || LINE}, Defendant`,
      `Address: ${bare(p.home) || LINE}`,
      `Phone: ${bare(p.phone) || LINE}   Email: ${LINE}`,
      '',
    ]),
    'CERTIFICATE OF SERVICE',
    `On ${LINE} (date) I sent a copy of this answer to ${name(p.lawyer) || `Plaintiff's lawyer, ${LINE}`} by ${LINE} (mail, email or the court's e-filing system).`,
    `Signature: ${LINE}`,
  ];
  return body.join('\n').replace(/\n{3,}/g, '\n\n').trimEnd();
}

/* ---------------- 法院自己的表 ---------------- */

/* 2026-12-23 逐张读过；只收普通民事案能用的，地方版写明是哪里的。没列出的州：叫他问书记官。items：表上的题 → 从哪里抄。 */
const COPY = {
  admit: (p) => some(p.admit) || LINE,
  deny: (p) => some(p.deny) || LINE,
  unknown: (p) => some(p.unknown) || LINE,
  partly: (p) => lines(p.partly).map(para).join(' ') || 'nothing, or the parts of a paragraph that are true',
  facts: () => 'copy the FACTS section of Part 2',
  asks: () => 'copy the last list in Part 2',
  lawyer: () => 'legal defenses. Ask the lawyer before you leave this blank',
};
export const ANSWER_FORMS = {
  California: { name: 'General Denial, PLD-050', url: 'https://www4.courts.ca.gov/documents/pld050.pdf', note: 'Short form that denies everything. If the complaint is verified (sworn), it works only in a limited civil case of up to $35,000. Otherwise use Part 2.', items: [['Item 1', 'deny'], ['Item 2, facts for your defenses', 'facts']], fixed: { 'Item 1': 'the printed words deny every statement, so use it only if you admit nothing' } },
  Michigan: { name: 'Answer, Civil, MC 03', url: 'https://www.courts.michigan.gov/siteassets/forms/scao-approved/mc03.pdf', items: [['Paragraphs you agree with', 'admit'], ['Paragraphs you disagree with, and why', 'deny'], ['Paragraphs you do not know about', 'unknown'], ['Affirmative defenses', 'lawyer']] },
  Utah: { name: 'Answer, 1011GE', url: 'https://legacy.utcourts.gov/howto/answer/docs/1011GE_Answer.pdf', note: 'Signed under criminal penalty, so correct anything that is not exactly right.', items: [['Item 1, agree', 'admit'], ['Item 2, disagree', 'deny'], ['Item 3, not enough information', 'unknown'], ['Item 4, explanation', 'facts'], ['Item 6, affirmative defenses', 'lawyer'], ['Item 7, request', 'asks']] },
  Idaho: { name: 'Answer, CAO CvPi 3-2', url: 'https://courtselfhelp.idaho.gov/docs/forms/CAO_CvPi_3-2.pdf', note: 'Signed under penalty of perjury.', items: [['Item 1, admit', 'admit'], ['Items 2 and 3, true in part', 'partly'], ['Item 4, not enough information', 'unknown'], ['Item 5', 'deny'], ['Item 6', 'asks']], fixed: { 'Item 5': 'the printed words deny everything else', 'Item 6': 'the printed words ask the court to dismiss' } },
  'North Dakota': { name: 'Answer, Civil Action', url: 'https://www.ndcourts.gov/Media/Default/Legal%20Resources/Legal%20Self%20Help/Civil%20Action/Answer%20Civil%20Action%20Fillable.pdf', items: [['Item 1', 'deny'], ['Item 2, admit', 'admit'], ['Items 3 to 5, true in part', 'partly'], ['Item 6, not enough knowledge', 'unknown'], ['Items 7 to 9, defenses', 'lawyer'], ['Items 10 to 14, what you ask for', 'asks']], fixed: { 'Item 1': 'the printed words deny everything you do not admit' } },
  'District of Columbia': { name: 'Answer of Defendant, CV(6)-451', url: 'https://www.dccourts.gov/sites/default/files/2020-08/Pro-Se-Answer-Form-Civil-08-03-2020_1.pdf', items: [['The blank lines', 'facts']], fixed: { 'The blank lines': 'the form has five. Write "see attached" and attach Part 2' } },
  Arizona: { name: 'Answer, CVC31f (Maricopa County)', url: 'https://superiorcourt.maricopa.gov/media/2077/cvc31fz.pdf', note: 'This is the Maricopa County version. In another county, ask the clerk for theirs.', items: [] },
  Oregon: { name: 'Answer (Columbia County)', url: 'https://www.courts.oregon.gov/forms/Documents/COL_CivilAnswer.pdf', note: 'This is the Columbia County version. In another county, ask the clerk for theirs.', items: [] },
};
/** 有官方表的州：按表上的题排好，照着抄。 */
function formLines(p) {
  const f = ANSWER_FORMS[p.state];
  if (!f) return ['We did not find a statewide form that fits this case. Ask the clerk: "Do you have your own answer form for a civil case?" If yes, copy Part 2 onto it. If no, file Part 2.'];
  return [
    `${f.name}: ${f.url}`,
    ...(f.note ? [f.note] : []),
    ...f.items.map(([item, k]) => `${item}: ${f.fixed?.[item] ?? COPY[k](p)}`),
    ...(f.items.length ? [] : ['Copy the paragraph numbers, the facts and the requests from Part 2.']),
    'Ask the clerk whether they want this form or accept Part 2.',
  ];
}

/* ---------------- 给律师的一页 ---------------- */

function lawyerQuestions(p) {
  const kind = p.condo ? 'condo' : 'hoa';
  const fine = fineRule(p.state, kind);
  const fines = p.about !== 'dues';
  const out = [];
  if (p.papers !== 'summons') out.push('Is there a court case yet? If this can end in a sale without a court, what is the sale date and how can it be stopped?');
  if (p.papers !== 'notice') out.push('Can you check my answer today, before I file? Which defenses must be in the first paper, because they can be lost if I leave them out?');
  if (p.papers === 'notice') out.push('Was I given every notice the law requires before a lien or a sale, and in the right way?');
  else if (p.how && p.how !== 'hand') out.push(`Were the papers served the right way? (${HOW_SERVED[p.how]}.) Can I lose that objection by filing an answer first?`);
  else out.push('Were the papers served the right way? Can I lose that objection by filing an answer first?');
  if (fines) {
    out.push('Do the amounts claimed include fines? Can fines become a lien on this home, or be the reason to sell it?');
    /* 有几个州的 basis 是信里第一人称的话（“I request a hearing”），那种只给法条号。 */
    if (fine && !fine.none && fine.basis) out.push(/\b(?:I|my|Please)\b/.test(fine.basis) ? `Were the steps for a fine followed? The rule is ${fine.law}.` : `Were the steps for a fine followed? ${para(fine.basis)}`);
  }
  if (p.state === 'Florida') {
    out.push(p.condo
      ? 'Under Fla. Stat. §718.303(3) a condominium fine may not become a lien. Does the lien in this case contain any?'
      : 'Under Fla. Stat. §720.305(2) a fine of less than $1,000 may not become a lien. Does the lien in this case contain any?');
    if (!p.condo) out.push(
      'Fla. Stat. §720.3085 also says a foreclosure case may not be brought until 45 days after a written notice of intent. Was that notice sent, and when?',
      'If I do owe something, does the "qualifying offer" in Fla. Stat. §720.3085 fit? It is a signed, notarized written offer to pay everything the lien covers. It can pause the foreclosure for up to 60 days, and it can be used only once.');
  }
  if (p.state === 'Hawaii' && p.condo) out.push('We read a summary, not the text, saying a Hawaii condominium owner has 30 days after service to offer a payment plan and pause the foreclosure (HRS chapter 514B). Does that apply here?');
  const cond = foreclosureConditions(p.state, kind);
  if (cond) out.push(cond.replace(/^If the association is seeking to foreclose on its lien: /, 'If they want to foreclose: ').replace(/ Please confirm in writing that it has met that condition\.$/, ' Was that met?'));
  if (p.papers !== 'notice') out.push(
    'If the complaint is sworn, does my answer have to be sworn or notarized?',
    'Do I have claims of my own that must be filed with the answer? Should I ask for a jury now?');
  out.push(
    "If I lose, do I pay their lawyer's fees? If I win, do they pay mine?",
    'Is there a mediation or payment plan I can ask for now, before the fees grow?',
  );
  return out;
}

const numbers = (x) => t(x).match(/\d+/g) || [];
/** 同一段既承认又否认：递上去之前要改。 */
const bothWays = (p) => { const all = [p.admit, p.deny, p.unknown].flatMap((x) => [...new Set(numbers(x))]); return [...new Set(all.filter((n, i) => all.indexOf(n) !== i))]; };
const missingOf = (p) => [
  p.papers !== 'notice' && !t(p.admit) && !t(p.deny) && !t(p.unknown) && 'Which numbered paragraphs of the complaint are true, not true, or unknown to you',
  bothWays(p).length > 0 && `Listed twice: ${bothWays(p).join(', ')}. A paragraph can be only true, not true, or unknown`,
  !t(p.caseNo) && p.papers !== 'notice' && 'The case number',
  !defendantsOf(p.defendants).length && 'Every person named as a defendant',
  !t(p.lawyer) && "The name and address of the association's lawyer",
  !t(p.story) && 'What happened, in order, with dates',
].filter(Boolean);

/** 整套材料：一份能改的文字。页面按 PART 标题切开分别打印。 */
export function answerPacket(p, today = fineToday()) {
  const noCase = p.papers === 'notice';
  const aid = aidFor(p.state);
  const missing = missingOf(p);
  const who = defendantsOf(p.defendants);
  const out = [
    noCase ? 'Court or sale papers from my association: I need legal help now' : `I am being sued by ${name(p.plaintiff) || 'my association'} and need to answer in time`,
    '',
    'PART 1. THE DEADLINE',
    ...deadlineLines(p, today),
    'Letters, calls and payments to the association do not stop a court deadline.',
    '',
  ];
  if (!noCase) {
    out.push(
      'Before you file:',
      ...list([
        'Call legal aid or a lawyer first (Part 4). Send them this whole page and photos of every page you received.',
        'Read Part 2 against the complaint, paragraph by paragraph. Admit what you know is true. Change anything that is not exactly right.',
        'Everyone named as a defendant signs for themselves. Family can translate and type, but only the person sued or a lawyer can sign or speak in court.',
        'File it with the court and keep a stamped copy. Ask the clerk about the filing fee, and for a fee waiver if you cannot pay.',
        "Send a copy to the association's lawyer the same day and fill in the certificate.",
        'After that, open every letter from the court and go to every hearing.',
      ]),
      '',
      'PART 2. ANSWER TO FILE',
      answerPaper(p),
      '',
    );
  } else {
    out.push(
      'PART 2. NO ANSWER YET',
      'We did not write a court answer, because you have not been given a summons. In some states an association can sell a home without a court case, so do not wait for one.',
      ...list(['Look for a sale date on every page and call a lawyer or legal aid today (Part 4).', "Call the clerk of the court in the home's county and ask whether a case has been filed against you.", 'If a summons arrives, come back the same day.']),
      '',
    );
  }
  out.push(
    'PART 3. FOR THE LAWYER',
    [bare(p.courtName), bare(p.county), p.state].filter(Boolean).join(', ') + (bare(p.caseNo) ? `. Case ${bare(p.caseNo)}` : ''),
    ...(who.length ? [`Sued: ${who.join('; ')}`] : []),
    ...(parseDate(p.served) ? [`Papers arrived: ${human(parseDate(p.served))}${HOW_SERVED[p.how] ? `. ${HOW_SERVED[p.how]}` : ''}`] : []),
    ...(p.mortgage ? ['There is no mortgage on the home.'] : []),
    ...(t(p.story) ? ['', 'What happened:', ...lines(p.story).map(para)] : []),
    '',
    'Please tell me:',
    ...list(lawyerQuestions(p)),
    ...(ANSWER_LAW[p.state] && !noCase ? ['', `Rule we counted from: ${ANSWER_LAW[p.state].law} (${ANSWER_LAW[p.state].url}). Please check it against the current official text.`] : []),
    ...(missing.length ? ['', 'Still to add or fix:', ...list(missing)] : []),
    '',
    'PART 4. FREE LEGAL HELP',
    ...aid.map((a) => `${a.name}${a.phone ? `: ${a.phone}` : ''}${a.note ? ` (${a.note})` : ''}. ${a.url}`),
    `${FIND_AID.name}: ${FIND_AID.url}`,
    'You can also dial 211 and ask for free legal help with a foreclosure or a lawsuit. Say your deadline first. Ask for an interpreter if you need one.',
  );
  if (!noCase) out.push('', "PART 5. THE COURT'S OWN FORM", ...formLines(p));
  return out.join('\n').replace(/\n{3,}/g, '\n\n').trimEnd();
}

/** 从（用户可能改过的）整套文字里切出要递交法院的那几页。没有就返回空串。 */
export function filePart(text) {
  const m = String(text || '').match(/^PART 2\. ANSWER TO FILE\n([\s\S]*?)(?=^PART 3\.)/m);
  return m ? m[1].trim() : '';
}

export const answerNote = (p, today = fineToday()) => deadlineLines(p, today).join(' ');

/** 发给我们的提醒邮件：只有日期。编号 answ 加 8 位，由 court-date.mjs 跟。 */
export const answerStartMail = (ref, day) => ({
  subject: `Answer deadline [FG-CD-answ${ref}]`,
  body: `DATE ${human(day)}\n\nPlease remind me before this day to file my answer with the court.`,
});
