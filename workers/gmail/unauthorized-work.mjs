// 董事或董事会没经我同意，叫人动了我的房子或院子，或者擅自让承包商进来（2026-12-17，语义近邻约 2,200 个帖子）。
// 业主写给董事会和物业：先停下，请出示书面授权（董事会的决议和日期，或章程里的条款），说明是谁指示、哪家承包商，损坏谁负责修。
// 不指控个人：只要求书面出示、停止、说明和负责。信不留 [方括号]，没填的整句省掉。
// 公共区域（2026-12-22 加州砍树帖 1crd22n）：原来写成“动了我的房子”。shared 时改成“停工、出示授权、说明恢复办法”。
// 加州议程外表决：Civ. Code §4930(a)（非紧急会议上，通知所附议程没列的事项董事会不得讨论或表决，另有列明的例外）、§4955（业主一年内可起诉要求确认或禁令，胜诉得律师费，法院可处每项最高 500 美元），原文 2026-12-22 读过。
// 紧急时能不能不先调解直接申请临时禁令：还没查遍全美，信和提示里不引条文。
import { addDays, fineToday } from './fine-dispute.mjs';
import { human } from './dates.mjs';

export const UNAUTH_DAYS = 7;
const t = (x) => String(x || '').trim().replace(/[.\s]+$/, '');

export function unauthorizedWorkLetter({ what = '', where = '', when = '', who = '', contractor = '', damage = '', shared = false, state = '', unlisted = false, agenda = '', hoaName = '', name = '', home = '', today = fineToday() }) {
  const due = addDays(today, UNAUTH_DAYS);
  const intro = `I am writing about work done${where ? ` at ${t(where)}` : ' on my property'}${when ? ` on ${t(when)}` : ''}${what ? `: ${t(what)}` : ''}. I did not give permission for it.`;
  const meeting = state === 'California' && unlisted ? [
    '',
    `California Civil Code §4930(a) says a board may not discuss or take action on an item at a nonemergency meeting unless it was on the agenda in the meeting notice, apart from the exceptions the section lists.${agenda ? ` The agenda said only "${t(agenda)}".` : ''} Under §4955 a member may ask a court for declaratory or injunctive relief within one year, a member who prevails is entitled to reasonable attorney's fees and costs, and the court may impose a civil penalty of up to $500 for each violation.`,
  ] : [];
  if (shared) {
    return [
      hoaName ? `To the Board of Directors and the manager, ${hoaName}` : 'To the Board of Directors and the manager',
      '',
      `I am writing to ask you to stop work${where ? ` at ${t(where)}` : ' on the common property'}${what ? `: ${t(what)}` : ''}.`,
      ...(damage ? [`So far: ${t(damage)}.`] : []),
      ...meeting,
      '',
      `Please send me, by ${human(due)}:`,
      '1. Written confirmation that no further work of this kind will be done until the matter has been put on a noticed agenda and owners have been able to speak.',
      '2. The written authority for this work: the board decision, the date of the meeting, and the notice and agenda sent for it.',
      '3. The contractor, the contract and any expert report the board relied on.',
      '4. How the board will repair what has been done, and by what date.',
      '',
      'If work continues before I have your answer, I may ask a court for an order to stop it.',
      '',
      'Please reply to this email.',
      ...([name, home].filter(Boolean).length ? ['', ...[name, home].filter(Boolean)] : []),
    ].join('\n');
  }
  return [
    hoaName ? `To the Board of Directors and the manager, ${hoaName}` : 'To the Board of Directors and the manager',
    '',
    intro,
    ...(who ? [`I understand it was arranged by ${t(who)}.`] : []),
    ...(contractor ? [`The work was done by ${t(contractor)}.`] : []),
    ...(damage ? [`The result: ${t(damage)}.`] : []),
    ...meeting,
    '',
    `Please send me, by ${human(due)}:`,
    '1. Written confirmation that no further work will be done on or in my property until I have agreed to it in writing.',
    '2. The written authority for this work: the board decision and the date of the meeting at which it was made, or the provision of the governing documents that allows it.',
    '3. The name of the person who instructed the work and the name and contact details of the contractor.',
    ...(damage ? ['4. Who will pay to repair the damage, and by what date it will be repaired.'] : []),
    ...(damage ? [`5. The certificate of liability insurance of ${contractor ? t(contractor) : 'the contractor'}, and confirmation that all work orders, photos and records of this visit are being kept.`] : []),
    '',
    'I ask that this letter be added to the agenda and the records of the next board meeting.',
    '',
    `I will dispute in writing any charge for this work, and if I have to pay to put it right I may take that cost to small claims court. Without a written answer by ${human(due)}, I will send this to the other owners, since the same could happen to any home.`,
    '',
    'Please reply to this email.',
    ...([name, home].filter(Boolean).length ? ['', ...[name, home].filter(Boolean)] : []),
  ].join('\n');
}
