// 法院派的接管人还在管小区，新选出来的董事会接不回来（读帖 2026-12-23，r/HOA 1xrc96k：新泽西联排，八月选出董事会，到十月还没被承认；接管人不给看账，
// 自己的第二家公司给小区干活还多收钱，想卖一块地，又想在接管结束后签一年合同；新会长自己递了申请，开过庭，两个月没有裁定，董事之间也不说话了。
// 同类：1wol0g0 接管人一再推迟向法院交报告；1q148pq 八户的小楼被接管三年，每月从 100 涨到 500）。
// 什么时候算完：法院下令结束接管或定下交接日，接管人交了最后一份账，银行、合同、钥匙、名册都到了选出来的董事会手里，每一户都收到通知。
// 两边想：
//  - 接管人听法院的，不听董事，也不听业主；没有法院的话，他交权反而是错的。所以信里不命令他，只要文件，并请他和律师一起把交接计划报给法院。
//  - 法官不会把小区交给一个还散着的董事会。最有用的不是再说接管人坏话，是拿出一个接得住的董事会：开过会、有两个签字人、有保险、有管账的人、有预算。
//  - 董事之间不和，也都想看账。先一起要账。
// 法院案卷是公开的：报告、账目、接管令多半已经在里面，去法院书记官那里就能拿到，不用等接管人给。
// 催法官只能写给书记官、抄送每一方，只问进度，不讲道理；单独找法官说案情会坏事。
// 没引法条：接管人哪天交报告，看任命他的那份命令和本州法院规则。新泽西规则 4:53-7 写了交清册和每年两次交账的日子（网上读到的摘录），别的州没有逐个读，所以信里只说“命令和法院规则要求的”。
import { human } from './dates.mjs';
import { addDays, fineToday } from './fine-dispute.mjs';

export const RECEIVER_DAYS = 14;
const t = (/** @type {unknown} */ x) => String(x ?? '').trim().replace(/\s+/g, ' ').replace(/[.\s]+$/, '');
const cap = (/** @type {string} */ x) => x ? x[0].toUpperCase() + x.slice(1) : '';
/** @typedef {{ role?: string, elected?: string, since?: string, missing?: string, own?: string, step?: string, motion?: string, heard?: string, caseName?: string, hoaName?: string, name?: string, home?: string, today?: string }} Facts */
const me = (/** @type {Facts} */ a) => a.role === 'director';
const sign = (/** @type {Facts} */ a) => ['', ...[t(a.name), me(a) ? 'Elected director' : 'Owner', t(a.home)].filter(Boolean)];
const re = (/** @type {Facts} */ a) => t(a.caseName) ? [`Re: ${t(a.caseName)}`, ''] : [];
const hoa = (/** @type {Facts} */ a) => t(a.hoaName) || 'our association';

/** 给接管人，同一封给案子里每位律师。 @param {Facts} a */
export function receiverLetter(a) {
  const due = human(addDays(a.today || fineToday(), RECEIVER_DAYS));
  const asks = [
    `The order that appointed you, every later order, and each inventory, report and account you have filed or that is due under the order and the court's rules, with the date of the next one.`,
    `Bank statements for every account and the reserve account${t(a.since) ? ` since ${t(a.since)}` : ' since your appointment'}, a list of payments, and what went into the reserves each month.${t(a.missing) ? ` I also ask for: ${t(a.missing)}.` : ''}`,
    t(a.own)
      ? `For ${t(a.own)}: the contract, each invoice, the other bids, and the court's approval. If your own company was paid, please show that too.`
      : 'A list of any company connected to you that the association has paid, with each invoice and the court\'s approval.',
    me(a) || t(a.elected)
      ? `Whether the court has been told that owners elected a board${t(a.elected) ? ` in ${t(a.elected)}` : ''}, who was elected, and when that was filed. If it has not, please file it now.`
      : 'Whether an election of a new board has been held or is planned, and what the court has been told about it.',
    'A handover plan with dates for the bank accounts, contracts, insurance, owner list, keys and logins, and the final account. Please propose it to the court with the association\'s lawyer, and send me the draft.',
  ];
  return [
    `To the receiver of ${hoa(a)}, and to every lawyer in the case`, '',
    ...re(a),
    me(a)
      ? `Owners elected me to the board${t(a.elected) ? ` in ${t(a.elected)}` : ''}. I know that you answer to the court and that only the court can end the receivership. I am asking for the papers that the next board needs, and for a plan the court can approve.`
      : 'I own a home here. I know that you answer to the court and that only the court can end the receivership. I am asking for the papers that show how our money is spent, and for a plan the court can approve.',
    '',
    `Please send me, by ${due}:`,
    ...asks.map((x, i) => `${i + 1}. ${x}`), '',
    `${t(a.step) ? `I understand that this is being considered: ${t(a.step)}. Please` : 'Please'} do not sell land or sign a contract that lasts beyond the receivership unless the court has approved it after notice to the owners and the elected directors.`, '',
    'If something here cannot be given to me, please say which item and which order or rule prevents it, so that I can ask the court about that item only.',
    ...sign(a),
  ].join('\n');
}

/** 给书记官：只问进度，抄送每一方。没开过庭就没有这封。 @param {Facts} a */
export function clerkStatusLetter(a) {
  return [
    'To the clerk of the court, for the judge\'s chambers', '',
    ...re(a),
    `The court heard ${t(a.motion) ? `my ${t(a.motion)}` : 'my request'} on ${t(a.heard)}. I have not received a decision. I am writing only to ask about the status:`, '',
    '1. Has a decision or order been entered? If so, how can I get a copy?',
    '2. If not, does the court need anything more from me or from another party?',
    '3. Is there a date by which the parties can expect a decision, or a conference that I should put on my calendar?', '',
    'I am not adding any argument in this letter. I am sending the same copy to the receiver and to every lawyer in the case.',
    ...sign(a),
  ].join('\n');
}

/** 给每一户：只说现在谁在管、案卷在哪看、下一步是什么。 @param {Facts} a */
export function receiverOwnersNotice(a) {
  return [
    `To every owner in ${hoa(a)}`, '',
    `${me(a) ? 'I am one of the directors you elected. I am writing for myself, not for the receiver or for the whole board.' : 'I am a neighbor. I am writing for myself, not for the board or the receiver.'} Here is where things stand:`, '',
    `- A receiver appointed by the court runs the association${t(a.since) ? ` since ${t(a.since)}` : ''}. Keep paying your dues as before.`,
    ...(t(a.elected) ? [`- Owners elected a board in ${t(a.elected)}. It takes over when the court says so.`] : []),
    `- The court file is public${t(a.caseName) ? `: ${t(a.caseName)}` : ''}. The clerk's office can show you the receiver's reports and the orders.`,
    ...(t(a.heard) ? [`- The court held a hearing on ${t(a.heard)}. There is no decision yet that I know of.`] : []),
    '- I have asked the receiver for the accounts and for a handover plan with dates.', '',
    'What helps most now is a board that is ready. Please reply if you can do one of these: keep the books, take minutes, get insurance or bank papers, or serve on the board.', '',
    'If you have a question for the receiver or the court, send it to me and I will list them all in one letter. I will write again when there is a date.',
    ...sign(a),
  ].join('\n');
}
