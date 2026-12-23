// 有人把整个小区（或剩下的地、开发商的权利）买了下来，前任多年没收会费，现在一半的户不交
// （读帖 2026-12-23，r/HOA 1ppavjm，俄亥俄，一千多户：从遗产里买来，八年没收过会费，过户时没有账户也没有文件；他自己垫钱付水、路、人工，
//  打算借钱给协会去告不交的人，再“狠抓”所有违规。同类：x2pmvz 换了开发商以后业主愿意多交，新老板不肯）。
// 站住户那边想：八年没人收，忽然来了个没见过的人要钱。人家会问：你凭什么收、钱花在哪、你自己的地交不交、以前那几年要不要补、什么时候轮到我们选人。
// 这几问不答，催得越凶，不交的越多，官司也越多。站他那边想：水和路天天要钱，他已经垫了两年，不能一直垫。
// 所以第一封写给每一户，先把这几问答了，再给日期和分期；第二封写给协会的律师，催收和借款之前先把依据核一遍。
//  - 以前那几年：信里不要钱，也不说不用还。放弃谁的钱、还能不能收，要律师看过文件和时效，再对每一户说同一个答复。
//  - 他借钱给自己控制的协会，两头都是他：条件写下来，由和他没有关系的董事或者业主来定。
//  - 不引法条：开发商的权利怎么转手、什么时候交权，各州不一样，信里请律师答，没有逐州读过的不写。
// 算完：每一户都见过登记的依据和账，欠的人付清、分期或者写明哪里不对，借款有纸，业主知道哪天选自己的董事。
import { human } from './dates.mjs';
import { addDays, fineToday } from './fine-dispute.mjs';

const GRACE = 30;
const t = (/** @type {unknown} */ x) => String(x ?? '').trim().replace(/\s+/g, ' ').replace(/[.\s]+$/, '');
const sentence = (/** @type {unknown} */ x) => { const s = t(x); return s ? `${s[0].toUpperCase()}${s.slice(1)}${/[!?]$/.test(s) ? '' : '.'}` : ''; };
const num = (/** @type {string[]} */ xs) => xs.map((x, i) => `${i + 1}. ${x}`);

/** @typedef {{ known?: string, bought?: string, services?: string, paid?: string, amount?: string, past?: string, loan?: string, meeting?: string, until?: string, contact?: string, hoaName?: string, name?: string, home?: string, role?: string, today?: string }} Dev */
const sign = (/** @type {Dev} */ a) => { const x = [a.name, a.role, a.hoaName].map(t).filter(Boolean); return x.length ? ['', ...x] : []; };
const last = (/** @type {Dev} */ a) => t(a.until) || human(addDays(a.today || fineToday(), GRACE));

/** 写给每一户。方括号是他要自己填的事实，我们不替他编。 @param {Dev} a */
export function newDeveloperNotice(a) {
  return [
    `To every owner${t(a.hoaName) ? `, ${t(a.hoaName)}` : ''}`, '',
    `I took over this development${t(a.bought) ? ` (${t(a.bought)})` : ''}. Many of you have never met me, and it is fair to ask why you should pay and where the money goes. This letter goes to every home and answers that first.`,
    '',
    'By what right the association collects dues: the declaration recorded with the county at [recording number], and the recorded document that passed the previous developer\'s rights to me at [recording number]. Ask me and I will send you both.',
    '',
    `What the dues pay for: ${t(a.services) || '[water, roads, staff, insurance, taxes]'}. The budget for this year and what has been spent so far are attached.`,
    `The amount: ${t(a.amount) || '[amount and how often]'} for each home. What I pay on the lots I own: [amount, or the section of the declaration that says otherwise].`,
    ...(sentence(a.paid) ? [`What I have paid myself: ${sentence(a.paid)} The figures are in the attached list.`] : []),
    '',
    `The years before I took over: ${t(a.past) ? `${sentence(a.past)} ` : ''}This letter does not ask you for anything from that time. The association's attorney is looking at it, and every home will get the same written answer.`,
    '',
    `If you are behind on dues since I took over, please do one of these by ${last(a)}:`,
    ...num([
      'Pay the balance. Write to us if you want to see what it is made of.',
      'Tell us what you can pay each month. We will put a payment plan in writing.',
      'Tell us which amount you think is wrong and why. You will get an answer in writing before we do anything more about it.',
    ]),
    '',
    'After that date every home with an open balance gets the same reminders on the same days. We will tell owners how many homes are behind and the total, and no names.',
    '',
    `Your say: at the next meeting${t(a.meeting) ? ` (${t(a.meeting)})` : ' on [date]'} I will go through the budget line by line and tell you when owners elect directors under our documents. Until then, I would like two or three owners to look over the accounts with me each month. Reply if you are willing.`,
    '',
    `Please write to us${t(a.contact) ? ` at ${t(a.contact)}` : ' by replying to this email'}.`,
    ...sign(a),
  ].join('\n');
}

/** 写给协会的律师：催收和借款之前先核实。 @param {Dev} a */
export function newDeveloperCounsel(a) {
  return [
    'To the association\'s attorney', '',
    `I took over this development${t(a.bought) ? ` (${t(a.bought)})` : ''} and run the association for now.${t(a.known) ? ` ${sentence(a.known)}` : ''}${t(a.past) ? ` ${sentence(a.past)}` : ''}`,
    'Before the association presses anyone for money, please answer these in writing:',
    ...num([
      'Did the previous developer\'s rights pass to me, by which recorded document, and is the association itself active with the state? If anything is missing, what do we sign and record to fix it?',
      'Were the current budget and dues adopted the way the declaration and our state require? If not, what has to be done again before we collect?',
      'Do the lots I own owe dues, or does the declaration exempt them or have me cover the shortfall instead?',
      'Can the association still claim dues from the years nobody was billed? Please look at the time limits and at what the long silence means under our documents, and tell me whether it makes sense to give them up for every home.',
      `${t(a.loan) ? `${sentence(a.loan)} ` : 'I may lend the association money. '}I would be on both sides of that loan. Who can approve it for the association, on what terms, and how do we tell the owners?`,
      'When must owners get seats on the board, and when does control pass to them? I would rather hold that election early than late.',
      'What notice must each home get before a late fee, a lien or a lawsuit? Please give me one set of steps for all homes, with a payment plan offered first.',
      'What should I ask the seller for now: the association\'s bank records, owner ledgers, contracts, insurance and minutes?',
    ]),
    '', 'Please tell me the cost before you start, and take the first three questions first.',
    ...sign(a),
  ].join('\n');
}

export const newDeveloperSteps = [
  { title: "Settle the paperwork first", text: "Send the second letter to the association's attorney. If your authority or the budget has a gap, every collection case can fail on it, and owners who do pay will hear about it." },
  { title: "Fill in the brackets and attach the money", text: "Add the recording numbers, this year's budget and a list of what you paid. Homes that never got a bill for years need to see this before they will trust a new one." },
  { title: "Write to every home on the same day", text: "Include the homes that pay. Get owners to look over the accounts with you: neighbors believe other owners sooner than they believe you." },
  { title: "Keep violations apart from dues", text: "Going after every violation while half the homes do not pay turns one dispute into hundreds. Deal with what is unsafe now. Announce the other rules again with a fair start date." },
  { title: "Then one account at a time", text: "After the date, use our page for unpaid dues for each home still behind: the reminder, the formal notice, and a payment plan to sign.", href: "/#board-dues-notice-preview" },
];
