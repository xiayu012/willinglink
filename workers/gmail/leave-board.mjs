// 离开董事会时把手里的事交接清楚（2026-12-23，读帖 r/HOA 1d76g19：加州一位财务落选，手里有没做完的项目，章程没写怎么交接，
// 记账人的电脑和备份还被偷了。原来网站用“请董事会表决”的信顶上，倒过来问董事会“谁有银行权限、哪些账单没付”，这些正是财务自己该交代的）。
// board-manager 的 former 是新董事会向不肯交的旧董事要东西；这里是另一头：离开的人主动交，要的是三样：谁来接、把我从银行和账号上去掉、写回来。
// 保护的是离开的人：交接有清单、有日期，以后少了什么、谁签了什么说得清；也免得他没有职务还在批钱。
// 董事由业主选，财务这类职位一般由董事会任命，能不能由不是董事的人当，各家文件不同，也没有逐州读过法条，所以写“如果文件允许”，不引法条。
// 不评论选举，不猜谁投了他反对票，不说前任或记账人有问题。
import { human } from './dates.mjs';
import { addDays, fineToday } from './fine-dispute.mjs';

export const HANDOVER_DAYS = 10;
export const HOW_LEAVING = { ended: 'My term ended or I was not re-elected', resign: 'I am resigning' };
export const HOLDING = {
  bank: 'Access to the bank accounts, or authority to sign',
  cards: 'A payment card or checks',
  logins: 'Logins and passwords',
  records: 'Records, paper or digital',
  keys: 'Keys, gate codes or equipment',
};
export const STAY = { no: 'No, only the handover', role: 'I would keep doing the same job if the board appoints me', committee: 'I would help on a committee with a clear task' };

const HOLDING_LINE = {
  bank: 'Access to the association\'s bank accounts',
  cards: 'Payment card or checks',
  logins: 'Logins and passwords',
  records: 'Association records, paper and digital',
  keys: 'Keys, codes and equipment',
};
const clean = (x) => String(x ?? '').trim().replace(/\s+/g, ' ').replace(/[.;\s]+$/, '');
const list = (x) => String(x ?? '').split(/\s*[;\n]\s*/).map((l) => clean(l).replace(/^(?:[-•*]|\d+[.)])\s*/, '')).filter(Boolean);
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const signed = (p) => [clean(p.name), clean(p.home), clean(p.hoaName)].filter(Boolean);

/** @param {any} p */
export function leaveBoardLetter(p) {
  const { how = 'ended', role = '', lastDay = '', projects = '', decided = '', holding = [], missing = '', stay = 'no', today = fineToday() } = p;
  const job = clean(role);
  const day = human(clean(lastDay));
  const items = list(projects);
  const rules = list(decided);
  const held = (Array.isArray(holding) ? holding : []).filter((k) => HOLDING_LINE[k]).map((k) => HOLDING_LINE[k]);
  const bank = !Array.isArray(holding) || !holding.length || holding.includes('bank') || holding.includes('cards');
  const by = human(addDays(today, HANDOVER_DAYS));
  const asks = [
    `Name the person who receives everything from me. We will both sign a dated list of what changes hands.`,
    ...(bank ? ['Take my name off the bank accounts, cards and logins, and tell me the date it was done.'] : ['Take my name off any account or login that still carries it, and tell me the date it was done.']),
    ...(items.length ? ['Tell me who takes over each open item, so I can brief them once.'] : ['Tell me who takes over my open work, so I can brief them once.']),
  ];
  return [
    'To the Board of Directors',
    '',
    how === 'resign'
      ? `I resign${job ? ` as ${cap(job)}` : ' from my position on the board'}, effective ${day || human(today)}. This letter hands over my work so that nothing stops.`
      : `My time${job ? ` as ${cap(job)}` : ' on the board'} ${day ? `ended on ${day}` : 'has ended'}. This letter hands over my work so that nothing stops.`,
    ...(items.length ? ['', 'Open work:', ...items.map((x) => `- ${cap(x)}`)] : []),
    ...(rules.length ? ['', 'The board already voted for these. As far as I know they stay in effect until the board votes to change them:', ...rules.map((x) => `- ${cap(x)}`)] : []),
    ...(held.length ? ['', 'I still have the following and will hand it over:', ...held.map((x) => `- ${x}`)] : []),
    ...(clean(missing) ? ['', `So that nobody looks for them with me, this is what I do not have: ${clean(missing)}.`] : []),
    '',
    `Please do the following in writing by ${by}:`,
    ...asks.map((x, i) => `${i + 1}. ${x}`),
    '',
    `${how === 'resign' && day ? `After ${day}` : 'From now on'} I will not approve, sign or pay anything for the association. I will keep what I have safe and delete nothing until you tell me who receives it.`,
    ...(stay === 'role' ? ['', `If our documents allow${job ? ` a ${cap(job)}` : ' an officer'} who is not a director, I am willing to keep doing the job. That takes a vote of the board, recorded in the minutes.`] : []),
    ...(stay === 'committee' ? ['', 'I am willing to help finish this work on a committee, if the board sets one up and writes down its task, who it reports to and when it ends.'] : []),
    '',
    'Please put this handover on the agenda of the next board meeting and record it in the minutes.',
    ...(signed(p).length ? ['', ...signed(p)] : []),
  ].join('\n');
}

/** 给记账公司和还在干活的承包商：以后找谁，我不能再批。只说自己的变动，不替董事会下指示。 @param {any} p */
export function contactsNote(p) {
  const { how = 'ended', role = '', lastDay = '', contact = '', today = fineToday() } = p;
  const job = clean(role);
  const day = human(clean(lastDay));
  const who = clean(p.hoaName) || 'the association';
  return [
    'Hello,',
    '',
    how === 'resign'
      ? `My last day${job ? ` as ${cap(job)}` : ' on the board'} of ${who} is ${day || human(today)}.`
      : `I am no longer${job ? ` ${cap(job)}` : ' on the board'} of ${who}${day ? `, since ${day}` : ''}.`,
    '',
    `Please send invoices, contracts and questions to ${clean(contact) || 'the board'} from ${how === 'resign' && day ? 'that day' : 'now'} on. I can no longer approve work, prices or payments.`,
    '',
    'If you are waiting for something I promised you, reply this week with what it is, and I will pass it to the board.',
    ...(clean(p.name) ? ['', clean(p.name)] : []),
  ].join('\n');
}
