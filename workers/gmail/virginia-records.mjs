// 弗吉尼亚：书面要记录被无视之后，下一封信写什么（2026-12-21，网站上一位公寓业主：第一封信没人回，他不知道除了再发一封还能做什么）。
// 按业主现在的处境出三封里的一封：书面申请（点名每一份记录、写明他自己说的用途、先问复印费）、第二封通知，
// 以及按协会自己的投诉程序提的书面投诉——最后这封真正的目的，是把“没人回话”变成一份有日期、写明理由的书面决定，
// 因为州里的共管社区监察办公室要先看到那份最终决定才受理。哪一封由代码按处境挑，不让业主自己挑文件。
// 法条（2026-12-21 逐条读自 law.lis.virginia.gov）：公寓 §55.1-1945(B)、普通协会 §55.1-1815(B) 的查阅权和 5 / 10 个工作日的书面通知；
// §55.1-1915(A)、§55.1-1828(A) 可以起诉，胜的一方拿回律师费（业主输了也得付，所以写成“胜的一方”）；§54.1-2354.4 每个协会必须有投诉程序，最终决定后 30 天内可找州监察员。
// 信里不指控谁违法、不替业主承诺任何动作：逾期以后他打算怎么做，是他自己在页面上勾的，没勾就一句不写。
// 回信日期按条文的书面通知期来定：有管理公司在管的按 5 个工作日，自管或不清楚的按 10 个工作日。
// 州办公室和法院那两步该带什么、风险是什么（输的一方可能要付对方律师费，两头都适用），写在功能文件的步骤里给业主看，不进信里。
import { addBusinessDays } from './court-records.mjs';
import { fineToday } from './fine-dispute.mjs';

/** 业主现在的处境（决定出哪一封信）。 */
export const VA_STAGES = {
  none: 'I have not asked in writing yet',
  ignored: 'I asked in writing and had no answer',
  partial: 'They answered, but records were held back',
  again: 'I already sent a second letter and still have nothing',
};
/** 谁在管这个协会：只用来定这封信请对方回信的日期。 */
export const VA_RUNBY = {
  company: 'A management company or managing agent runs it',
  board: 'The board runs it itself',
  unsure: 'I do not know',
};
/** 逾期以后业主自己打算做什么：勾了才写进信里，没勾就不写任何后果。 */
export const VA_NEXT = {
  complaint: "File a written complaint under the association's own complaint procedure",
  office: 'Take it to the state office that reviews complaints about these communities',
  court: 'Ask the circuit court to order the records',
  lawyer: 'Take the file to a lawyer',
};
const NEXT_SENTENCE = {
  complaint: "file a written complaint under the association's complaint procedure",
  office: 'take this to the state office that reviews complaints about these communities',
  court: 'ask the circuit court to order the records',
  lawyer: 'take the file to a lawyer',
};
const DAYS = { company: 5, board: 10, unsure: 10 };

/** 查阅权的条文：知道是不是公寓就只引一条，不知道就两条都写“以适用的为准”。 */
const rightTo = (condo, runBy) => {
  const law = condo === true ? 'Virginia Code §55.1-1945(B)' : condo === false ? 'Virginia Code §55.1-1815(B)' : 'Virginia Code §55.1-1945(B) for condominiums or §55.1-1815(B) for other associations';
  const days = runBy === 'company' ? "five business days' written notice" : runBy === 'board' ? "ten business days' written notice" : "written notice of five business days if a common interest community manager runs the association, or ten if it runs itself";
  return `Under ${law}, the association's books and records are open to an owner in good standing for examination and copying on ${days} that names the purpose and the records.`;
};
const feesLaw = (condo) => `In a court action over a failure to comply, the side that prevails is entitled to recover its reasonable attorney fees and costs (Virginia Code ${condo === true ? '§55.1-1915(A)' : condo === false ? '§55.1-1828(A)' : '§55.1-1915(A) for condominiums, §55.1-1828(A) for other associations'}).`;
const complaintLaw = "Virginia Code §54.1-2354.4 requires each association to have a procedure for written complaints and to follow it. An owner may give the Common Interest Community Ombudsman notice of a final adverse decision within 30 days.";

const t = (x) => String(x ?? '').trim().replace(/\s+/g, ' ').replace(/[.\s]+$/, '');
const ymd = (d) => d.toISOString().slice(0, 10);
const numbered = (lines) => lines.map((line, i) => `${i + 1}. ${line}`);

/** 信里请对方回信的那一天。 */
export function vaReplyBy(runBy = '', today = fineToday()) {
  return ymd(addBusinessDays(new Date(`${today}T00:00:00Z`), DAYS[runBy] ?? DAYS.unsure));
}

/** 一行一份记录，业主怎么写就怎么留：不替他改名字、不替他添一份他没提的。 */
const wanted = (raw) => String(raw ?? '')
  .split('\n')
  .map((line) => t(line.replace(/^\s*[-*•\d.)]+\s*/, '')))
  .filter(Boolean)
  .slice(0, 25);

const ASKS = [
  'Send electronic copies to this email address, or give me a date, a time and a place where I can examine the records.',
  'If there is a charge for copies, send me the cost schedule the board uses and the amount, before anyone copies anything, so I can say what I want copied.',
  'If you hold part of a record back, send the rest, and tell me what was held back and why. Account numbers and other owners\' personal details can be blacked out.',
];

export function virginiaRecordsLetter({
  stage = '', records = '', purpose = '', runBy = '', asked = '', held = '',
  condo = undefined, current = false, noProcedure = false, nextStep = '',
  hoaName = '', name = '', home = '', today = fineToday(),
}) {
  const due = vaReplyBy(runBy, today);
  const head = hoaName ? `To the Board of Directors and the manager, ${t(hoaName)}` : 'To the Board of Directors and the manager';
  const sign = [t(name), t(home)].filter(Boolean);
  const list = wanted(records);
  const why = t(purpose) ? ['', `Why I am asking: ${t(purpose)}.`] : [];
  const standing = current ? ' I am current on what I owe the association.' : '';
  // 逾期以后要不要说“我打算怎么做”，只看业主自己勾了什么；已经在走投诉程序了就不再把“去投诉”写一遍。
  const intendIf = (lead) => (NEXT_SENTENCE[nextStep] ? ['', `${lead} ${NEXT_SENTENCE[nextStep]}.`] : []);
  const intend = intendIf('If I have nothing by then, I intend to');
  const end = ['', 'Please reply to this email.', ...(sign.length ? ['', ...sign] : [])];
  const asksFor = (lead) => (list.length ? ['', lead, ...list.map((r) => `- ${r}`)] : []);

  // 第三封：按协会自己的投诉程序提出的书面投诉。要的是一份有日期、写明理由、说清是不是“最终决定”的书面答复。
  if (stage === 'again') {
    return [
      head,
      '',
      `Please treat this letter as a written complaint under the association's complaint procedure.${standing}`,
      complaintLaw,
      '',
      'What it is about: I asked the association in writing to examine and copy records, and I still do not have them.',
      ...(t(asked) ? [`When I asked: ${t(asked)}.`] : []),
      ...(t(held) ? [`What I received did not include ${t(held)}.`] : []),
      ...why,
      ...asksFor('The records this complaint is about:'),
      '',
      `${rightTo(condo, runBy)} ${feesLaw(condo)}`,
      '',
      'I am asking the board to:',
      ...numbered([
        'Give me the records, or tell me in writing which ones it is holding back and why.',
        noProcedure
          ? "Send me the association's written complaint procedure, and its form if there is one. I have not been given either, and I want to follow them."
          : "Send me the association's written complaint procedure and its form, if there is one, so that I follow them.",
        'Tell me when the board will decide this complaint.',
        "Send me the decision in writing, dated, with the reasons for it, and say whether it is the association's final decision.",
      ]),
      ...(nextStep === 'complaint' ? [] : intendIf('If this complaint does not produce the records, I intend to')),
      ...end,
    ].join('\n');
  }

  // 第二封：先前问过、没有回音或只给了一部分。只说自己做了什么、收到了什么，不替业主指控对方。
  if (stage === 'ignored' || stage === 'partial') {
    return [
      head,
      '',
      `This is my second letter about records I asked the association for in writing.${standing}`,
      ...(t(asked) ? [`I asked ${t(asked)}.`] : []),
      stage === 'partial'
        ? `What I received did not include everything I asked for${t(held) ? `: ${t(held)} is still missing` : ''}.`
        : 'I have had no answer.',
      ...asksFor('The records I am still asking for:'),
      ...why,
      '',
      `${rightTo(condo, runBy)} ${feesLaw(condo)}`,
      '',
      'Please:',
      ...numbered(ASKS),
      '',
      `Please answer by ${due}. If an answer did go out and I have missed it, send it to this address again and I will treat this letter as answered.`,
      ...intend,
      ...end,
    ].join('\n');
  }

  // 第一封：书面申请。点名每一份记录、写明业主自己说的用途，复印费先说清楚。
  return [
    head,
    '',
    `I am an owner in the association, and this is my written request to examine and copy association records.${standing}`,
    ...asksFor('The records I am asking for:'),
    ...why,
    '',
    rightTo(condo, runBy),
    '',
    'Please:',
    ...numbered(ASKS),
    '',
    `Please answer by ${due}. If you need longer than that, write to me before that date and tell me how long you need and why.`,
    ...intend,
    ...end,
  ].join('\n');
}
