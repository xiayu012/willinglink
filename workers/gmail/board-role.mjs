// 不想当董事：被硬塞的，说清没答应；已经在当的，体面地退下来（读帖 2026-12-23，er04qa：刚买房两个月的单亲妈妈在垃圾桶边被告知“轮到你管协会了，不能说不”）。
// 同类：lylygb、wd6cdc、1ppeiyz、1owhgte、1yhsqfe、1ag1dfm、1ijfn07。以前只能用“请协会书面答复”，信里连“我没答应”都没写。
// 换到对方那边看：小区总得有人管，把活推给她的人多半自己也撑不住。所以两种信都不止说“不干”，还给全体业主几条能走的路：开会选人、把活拆小、请管理公司报价摊到每户。
// 不引任何法条，也不断言“章程没有轮流这一条”：有没有要看章程，信里请对方把那一条拿出来。能不能随时辞、怎么辞，也以章程为准。
// 她最怕的是市里、银行、维修商把她当负责人：信里写明没答应就别报她的名字，报过的请更正并告诉她报给了谁。
/* 2026-12-23（1wu0ry6）：他说任期满就走，信却写成“收到即生效”，等于替他当场辞职。任期满另写一种；没说哪天走就先问，不替他定。
 * 而且任期满并不自动离任：多数州写着董事做到有人接替为止（board-seats-law.mjs），所以信里写明以那天为准辞职，没人接也算。 */
// 辞职那封要把人从银行、州登记、供应商名单上换下来：挂着名字的人会一直收到账单。最后一位董事先别急着走，步骤里提醒。
import { human } from './dates.mjs';
import { addDays, fineToday } from './fine-dispute.mjs';
import { holdLaw } from './board-seats-law.mjs';

export const ROLE_DAYS = 14;
const line = (s) => { const t = String(s ?? '').trim().replace(/\s+/g, ' '); return t ? (/[.!?]$/.test(t) ? t : `${t}.`) : ''; };
const bare = (s) => String(s ?? '').trim().replace(/^on /i, '').replace(/[.\s]+$/, '');
const NOW = /^(?:now|today|immediately|right (?:now|away)|at once|as soon as possible|asap|effective immediately)$/i;
const termDay = (x) => { const d = bare(x); const date = (d.match(/\b(?:[A-Z][a-z]+ )?(?:\d{1,2}, )?\d{4}\b/) || [''])[0]; return /\bterm\b/i.test(d) || !/\d{1,2}\b(?!\d)/.test(d.replace(/\b\d{4}\b/g, '')) ? `the day my term ends${date ? `, ${date}` : ''}` : `${d}, when my term ends`; };
const WAYS = [
  'A meeting of all owners to choose who serves, with the vote written down.',
  'Smaller jobs, one per person: bills, insurance, repairs, notices.',
  'Prices from two management companies, shown as the cost per home each month, so owners can compare.',
];

/** @param {{ mode?: string, told?: string, when?: string, why?: string, role?: string, last?: string, term?: boolean, handover?: string, next?: string, hoaName?: string, name?: string, home?: string, today?: string }} p */
export function boardRoleLetter({ mode = '', told = '', when = '', why = '', role = '', last = '', term = false, handover = '', next = '', hoaName = '', name = '', home = '', today = fineToday() }) {
  const due = human(addDays(today, ROLE_DAYS));
  const sign = [name, home].filter(Boolean);
  const head = [hoaName ? `To the board and all owners, ${hoaName}` : 'To the board and all owners', ''];
  if (mode === 'leave') {
    const job = bare(role).replace(/^(the|a|an|our) /i, '');
    return [
      ...head,
      `I am stepping down from the board${job && !/^(board )?(member|director)$/i.test(job) ? ` and as ${job}` : ''}. ${term ? `I will not serve another term. My last day is ${termDay(last)}, and this letter is my resignation as of that day, even if no one has been chosen to follow me by then.` : bare(last) && !NOW.test(bare(last)) ? `My last day is ${bare(last)}.` : 'This takes effect when the board receives this letter, unless our documents set a later day.'}`,
      ...(line(why) ? ['', line(why)] : []),
      '',
      'Please:',
      '1. Confirm in writing that you have this letter, and record it in the minutes.',
      '2. Take my name off the bank account, the state filing, the insurance and any vendor or city contact list, and tell me when each is done.',
      `3. Tell me who takes over, so that I can hand over ${bare(handover) || 'the records, passwords and keys I have'}${bare(next) ? `. I suggest ${bare(next)}` : ''}.`,
      '',
      'If no one has offered to take the seat, these are ways to fill the gap:',
      ...WAYS.map((w) => `- ${w}`),
      ...(sign.length ? ['', ...sign] : []),
    ].join('\n');
  }
  return [
    ...head,
    `${bare(when) ? `On ${bare(when)} I was told` : 'I was told'} that I have to take over running the association. I have not agreed to it, and my answer is no.`,
    ...(line(told) ? ['', `What I was told: ${line(told)}`] : []),
    ...(line(why) ? ['', line(why)] : []),
    '',
    'So that no one is confused, please:',
    '1. Do not list me as a director, officer, manager or contact with the city, the state, the bank, the insurer or any vendor. If that has already happened, correct it and tell me who was given my name.',
    `2. If you believe an owner has to serve, send me the document, the section number and its wording by ${due}.`,
    '3. Tell all owners who is running the association now, and how to reach them.',
    '',
    'I know the work has to be done by someone, and I am grateful to those who have been doing it. These are ways to do it that do not depend on one person:',
    ...WAYS.map((w) => `- ${w}`),
    '',
    'I will take part in choosing between them as an owner.',
    ...(sign.length ? ['', ...sign] : []),
  ].join('\n');
}

/** 请别的业主一起签：谁都不想下一个被点到。 */
export const boardRoleJointItems = () => [
  'Hold a meeting of all owners to choose who serves on the board, and write down the vote',
  'List no owner as a director, officer or contact without that owner\'s written agreement',
  'Get prices from two management companies and show owners the cost per home each month',
];

/** 收件人上面那一行：任期满不等于离任，所以信里写了日子。西弗吉尼亚的以后生效要董事会同意（原文如此）。 @param {{ term?: boolean, state?: string }} p */
export const roleNote = ({ term = false, state = '' }) => (term ? [holdLaw(state), state === 'West Virginia' ? 'In West Virginia a later last day needs the board\'s agreement, so ask for it in the reply.' : ''].filter(Boolean).join(' ') || null : null);
