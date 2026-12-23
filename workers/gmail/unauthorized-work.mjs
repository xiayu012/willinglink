// 董事或董事会没经我同意，叫人动了我的房子或院子，或者擅自让承包商进来（2026-12-17，语义近邻约 2,200 个帖子）。
// 业主写给董事会和物业：先停下，请出示书面授权（董事会的决议和日期，或章程里的条款），说明是谁指示、哪家承包商，损坏谁负责修。
// 不指控个人：只要求书面出示、停止、说明和负责。信不留 [方括号]，没填的整句省掉。
// 公共区域（2026-12-22 加州砍树帖 1crd22n）：原来写成“动了我的房子”。shared 时改成“停工、出示授权、说明恢复办法”。
// 加州议程外表决：Civ. Code §4930(a)（非紧急会议上，通知所附议程没列的事项董事会不得讨论或表决，另有列明的例外）、§4955（业主一年内可起诉要求确认或禁令，胜诉得律师费，法院可处每项最高 500 美元），原文 2026-12-22 读过。
// 还在动工（ongoing，2026-12-23）：七天后才要答复等于看着它做完，所以改成明天，并且说清不停就请法院暂停（接 urgent-stop 那套材料）。急事能不能不先调解，各州见 urgent-stop-states.mjs，信里不引。
import { onWhen } from './dates.mjs';
import { addDays, fineToday } from './fine-dispute.mjs';
import { human } from './dates.mjs';
import { accessLine } from './unit-access-damage.mjs';

// 为修公共部位（屋顶、水管、外墙）进来弄坏的（entry，2026-12-23）：28 个辖区写明协会有责任的要及时修好，见 unit-access-damage.mjs。只在有损坏时写。
export const UNAUTH_DAYS = 7;
export const ONGOING_DAYS = 1;
const t = (x) => String(x || '').trim().replace(/[.\s]+$/, '');
// 放进句子中间的话，开头的 Our、An 改小写（2026-12-23 线上实测：“work done at Our front yard: An old tree…”）。专有名字不动。
const mid = (x) => t(x).replace(/^(Our|My|The|An?|All|Some|Two|Three|Several|One)\b/, (w) => w.toLowerCase());

export function unauthorizedWorkLetter({ what = '', where = '', when = '', who = '', contractor = '', damage = '', shared = false, ongoing = false, next = '', state = '', unlisted = false, agenda = '', entry = false, condo = false, hoaName = '', name = '', home = '', today = fineToday() }) {
  const due = addDays(today, ongoing ? ONGOING_DAYS : UNAUTH_DAYS);
  const nextLine = ongoing && next ? [`I understand more work is planned${/^(on|in|at|by|before|after|this|next|tomorrow|today|tonight|within|over|starting|from|every|later|soon)\b/i.test(t(next)) ? ' ' : ': '}${t(next)}.`] : [];
  const court = `Work like this cannot be undone afterwards. If I do not have written confirmation by the end of ${human(due)} that it has stopped, I intend to ask a court for a temporary order pausing it until both sides are heard. If you agree in writing to pause, that will not be needed.`;
  const intro = `I am writing about work done${where ? ` at ${mid(where)}` : ' on my property'}${onWhen(when)}${what ? `: ${mid(what)}` : ''}. I did not give permission for it.`;
  const meeting = state === 'California' && unlisted ? [
    '',
    `California Civil Code §4930(a) says a board may not discuss or take action on an item at a nonemergency meeting unless it was on the agenda in the meeting notice, apart from the exceptions the section lists.${agenda ? ` The agenda said only "${t(agenda)}".` : ''} Under §4955 a member may ask a court for declaratory or injunctive relief within one year, a member who prevails is entitled to reasonable attorney's fees and costs, and the court may impose a civil penalty of up to $500 for each violation.`,
  ] : [];
  if (shared) {
    return [
      hoaName ? `To the Board of Directors and the manager, ${hoaName}` : 'To the Board of Directors and the manager',
      '',
      `I am writing to ask you to stop work${where ? ` at ${mid(where)}` : ' on the common property'}${what ? `: ${mid(what)}` : ''}.`,
      ...(damage ? [`So far: ${t(damage)}.`] : []),
      ...nextLine,
      ...meeting,
      '',
      `Please send me, by ${human(due)}:`,
      '1. Written confirmation that no further work of this kind will be done until the matter has been put on a noticed agenda and owners have been able to speak.',
      '2. The written authority for this work: the board decision, the date of the meeting, and the notice and agenda sent for it.',
      '3. The contractor, the contract and any expert report the board relied on.',
      '4. How the board will repair what has been done, and by what date.',
      '',
      ongoing ? court : 'If work continues before I have your answer, I may ask a court for an order to stop it.',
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
    ...(damage && entry && accessLine(state, condo) ? [accessLine(state, condo)] : []),
    ...nextLine,
    ...meeting,
    '',
    `Please send me, by ${human(due)}:`,
    // 读帖 2026-12-23（1c5owgi，内华达）：同一个业主一边催外墙维修、一边发这封，原来写“没有我书面同意什么都别动”，两封信打架。
    '1. Written confirmation that, apart from repairs I have asked for, no further work will be done on or in my property until I have agreed to it in writing.',
    '2. The written authority for this work: the board decision and the date of the meeting at which it was made, or the provision of the governing documents that allows it.',
    '3. The name of the person who instructed the work and the name and contact details of the contractor.',
    ...(damage ? ['4. Who will pay to repair the damage, and by what date it will be repaired.'] : []),
    ...(damage ? [`5. The certificate of liability insurance of ${contractor ? t(contractor) : 'the contractor'}, and confirmation that all work orders, photos and records of this visit are being kept.`] : []),
    '',
    // 2026-12-22 jimmy：光提要求不够。索赔通知会到协会的保险公司那里。
    ...(damage ? ['Please treat this letter as notice of my claim for the loss, and report it to the association\'s insurer now. Tell me in writing the insurer\'s name and the date you reported it.', ''] : []),
    'I ask that this letter be added to the agenda and the records of the next board meeting.',
    '',
    ...(ongoing ? [court, ''] : []),
    `I will dispute in writing any charge for this work, and if I have to pay to put it right I may take that cost to small claims court. Without a written answer by ${human(due)}, I will send this to the other owners, since the same could happen to any home.`,
    '',
    'Please reply to this email.',
    ...([name, home].filter(Boolean).length ? ['', ...[name, home].filter(Boolean)] : []),
  ].join('\n');
}
