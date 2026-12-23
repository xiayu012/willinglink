// 四个小功能的信（2026-12-18，车轮先碾后做，露娜各碾 600 帖；括号里是“办成 / 其中原来没人管”）：
//   短租（28 / 17）、没选过的共用账单（25 / 16）、在家办公或做生意（20 / 14）、刚买房找不到 HOA（19 / 13）。
// 都是业主写给董事会和物业。不引任何法条，不替业主下结论；信不留 [方括号]，没填的整句省掉。
import { addDays, fineToday } from './fine-dispute.mjs';
import { human } from './dates.mjs';

export const LIVING_DAYS = 14;
const sentence = (s) => { const t = String(s ?? '').trim().replace(/\s+/g, ' '); return t ? (/[.!?]$/.test(t) ? t : `${t}.`) : ''; };
const t = (x) => String(x ?? '').trim().replace(/[.\s]+$/, '');
const head = (hoaName) => (hoaName ? `To the Board of Directors and the manager, ${hoaName}` : 'To the Board of Directors and the manager');
const sign = (name, home) => ([name, home].filter(Boolean).length ? ['', ...[name, home].filter(Boolean)] : []);

export const STR_SIDES = { host: 'I want to rent my home short-term', neighbor: 'A neighbor runs a short-term rental' };
export function shortTermRentalLetter({ side = '', details = '', acquired = '', hoaName = '', name = '', home = '', today = fineToday() }) {
  const due = addDays(today, LIVING_DAYS);
  const host = side !== 'neighbor';
  return [
    head(hoaName), '',
    host ? 'I am writing about renting my home for short stays.' : 'I am writing about a home in the community that is being rented for short stays.',
    ...(sentence(details) ? [sentence(details)] : []),
    ...(host && t(acquired) ? [`I acquired title on ${t(acquired)}.`] : []),
    '',
    `Please send me, by ${due}:`,
    '1. The exact rule on rentals and short stays: the document, the section, its wording, the minimum lease term, and the date it was adopted and recorded.',
    host ? '2. Whether the rule applies to owners who bought before it was adopted, and where that is written.' : '2. What the association has done about this home so far, and what it will do next.',
    host ? '3. What registration, fee or insurance the association requires for a rental, if it allows them.' : '3. Whom I should report each new stay to, and what evidence the association needs.',
    ...(host ? ['', 'Until I have this, please do not fine me.'] : []),
    '',
    `If I do not have the rule in writing by ${human(due)}, I will tell the other owners that the association could not show me the rule it relies on, and raise it at the next meeting.`,
    '',
    'Please reply to this email.',
    ...sign(name, home),
  ].join('\n');
}

export const BILL_KINDS = { cable: 'Bulk cable or internet', water: 'Shared water or sewer', trash: 'Trash or another service', purpose: 'A fee only some homes pay, for one thing (garages, dock, elevator)', other: 'Another shared charge' };
const BILL = { cable: 'the bulk cable or internet charge', water: 'the shared water or sewer charge', trash: 'the charge for trash or a similar service', other: 'a shared charge' };
export function sharedBillLetter({ kind = '', amount = '', issue = '', hoaName = '', name = '', home = '', today = fineToday() }) {
  const due = addDays(today, LIVING_DAYS);
  return [
    head(hoaName), '',
    `I am writing about ${BILL[/** @type {keyof typeof BILL} */ (kind)] ?? BILL.other} billed to my home${t(amount) ? `, ${t(amount)}` : ''}.`,
    ...(sentence(issue) ? [sentence(issue)] : []),
    '',
    `Please send me, by ${due}:`,
    '1. The contract or account behind this charge: the provider, the start date, the term, the total cost, and who signed it and when the board approved it.',
    '2. How the cost is divided among the homes, and the provision of the governing documents that allows the association to charge it this way.',
    '3. Whether a home can opt out or be billed for its own use, and how.',
    '4. When the contract can be ended or renegotiated, and whether owners will be asked before it is renewed.',
    '',
    `If I have no written answer by ${human(due)}, I will send this letter to the other owners who pay this charge and ask for it on the agenda of the next meeting.`,
    '',
    'Please reply to this email.',
    ...sign(name, home),
  ].join('\n');
}

/** 聊天里交来的常是一整段话：第一句是短语就接在 objection to 后面，是整句就另起，不印出“objection to My kayak…”（2026-12-23 亚利桑那帖）。 */
function homeWork(/** @type {string} */ activity) {
  const x = t(activity).replace(/\s+/g, ' ');
  if (!x) return ["I am writing about the association's objection to work I do from my home."];
  const [first, ...rest] = x.split(/(?<=[.!?])\s+(?=[A-Z])/);
  if (/^(I|I'm|We|We're|He|She|They)\b/.test(first)) return ["I am writing about the association's objection to work I do from my home.", sentence(x)];
  const noun = first.replace(/^(My|Our|A|An|The|Running|Working|Selling|Teaching)\b/, (w) => w.toLowerCase()).replace(/[.!?]+$/, '');
  return [`I am writing about the association's objection to ${noun}.`, ...(rest.length ? [sentence(rest.join(' '))] : [])];
}

export function homeBusinessLetter({ activity = '', told = '', offer = '', hoaName = '', name = '', home = '', today = fineToday() }) {
  const due = addDays(today, LIVING_DAYS);
  return [
    head(hoaName), '',
    ...homeWork(activity),
    ...(sentence(told) ? [`What I was told: ${sentence(told)}`] : []),
    '',
    `Please send me, by ${due}:`,
    '1. The exact provision the association relies on: the document, the section and its wording.',
    '2. What it is about my activity that the association says the provision prohibits: visitors, deliveries, vehicles, signs, noise, employees or something else.',
    '3. The complaint, if there was one: what was reported and on what dates.',
    '4. How the provision has been applied to other owners who work from home.',
    ...(sentence(offer) ? ['', `What I propose: ${sentence(offer)}`] : []),
    '',
    'Until I have this, please do not fine me. Please reply to this email.',
    ...sign(name, home),
  ].join('\n');
}

/** 新业主一起签：一页欢迎单、邮件提醒、转催收前先联系（2026-12-23，n4d9x4：很多户刚入住，只寄一封信，丢了就进催收）。 */
export const newOwnerJointItems = () => [
  'Give every new owner a one-page welcome sheet with the name of each association, what it covers, the amount, the due dates and how to pay',
  'Send bills and reminders by email as well as by mail to every owner who gives an email address',
  'Email or call an owner before sending an unpaid amount to a collection agency',
];
export function newOwnerLetter({ two = false, closing = '', needs = '', hoaName = '', name = '', home = '', today = fineToday() }) {
  const due = addDays(today, LIVING_DAYS);
  return [
    head(hoaName), '',
    `I am the new owner${t(home) ? ` of ${t(home)}` : ''}${t(closing) ? `. I closed on ${t(closing)}` : ''}. Please update the association's ownership records and send future notices to this email address.`,
    '',
    `Please send me, by ${due}:`,
    '1. My account number, the current assessment and its due date, any balance carried over from the previous owner, and how to pay.',
    '2. The governing documents and the current rules, and the name, phone and email of the manager or the board contact.',
    '3. Keys, fobs, gate codes, parking passes and anything else assigned to my home, and how to get them.',
    '4. The date of the next owners\' meeting and the next board meeting.',
    // 主协会和子协会各管一摊：账、规定、外观审批归谁，刚来的人分不清。同一封信两边各寄一份。
    ...(two ? ['5. Which of our two associations this is, what it covers, and the recorded document that makes my lot part of it.', '6. If the two sets of rules differ, the page that says which one I follow, and which association approves changes outside my home.'] : []),
    ...(sentence(needs) ? ['', `I also need: ${sentence(needs)}`] : []),
    '',
    'Please do not add late fees while my account is being set up. Please reply to this email.',
    ...sign(name, home),
  ].join('\n');
}
