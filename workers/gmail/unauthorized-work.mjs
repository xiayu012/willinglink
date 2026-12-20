// 董事或董事会没经我同意，叫人动了我的房子或院子，或者擅自让承包商进来（2026-12-17，语义近邻约 2,200 个帖子）。
// 业主写给董事会和物业：先停下，请出示书面授权（董事会的决议和日期，或章程里的条款），说明是谁指示、哪家承包商，损坏谁负责修。
// 不引任何法条（没读过），不指控个人：只要求书面出示、停止、说明和负责。信不留 [方括号]，没填的整句省掉。
import { addDays, fineToday } from './fine-dispute.mjs';
import { human } from './dates.mjs';

export const UNAUTH_DAYS = 7;
const t = (x) => String(x || '').trim().replace(/[.\s]+$/, '');

export function unauthorizedWorkLetter({ what = '', where = '', when = '', who = '', contractor = '', damage = '', hoaName = '', name = '', home = '', today = fineToday() }) {
  const due = addDays(today, UNAUTH_DAYS);
  const intro = `I am writing about work done${where ? ` at ${t(where)}` : ' on my property'}${when ? ` on ${t(when)}` : ''}${what ? `: ${t(what)}` : ''}. I did not give permission for it.`;
  return [
    hoaName ? `To the Board of Directors and the manager, ${hoaName}` : 'To the Board of Directors and the manager',
    '',
    intro,
    ...(who ? [`I understand it was arranged by ${t(who)}.`] : []),
    ...(contractor ? [`The work was done by ${t(contractor)}.`] : []),
    ...(damage ? [`The result: ${t(damage)}.`] : []),
    '',
    `Please send me, by ${human(due)}:`,
    '1. Written confirmation that no further work will be done on or in my property until I have agreed to it in writing.',
    '2. The written authority for this work: the board decision and the date of the meeting at which it was made, or the provision of the governing documents that allows it.',
    '3. The name of the person who instructed the work and the name and contact details of the contractor.',
    ...(damage ? ['4. Who will pay to repair the damage, and by what date it will be repaired.'] : []),
    '',
    'I ask that this letter be added to the agenda and the records of the next board meeting.',
    '',
    `I will dispute in writing any charge for this work, and if I have to pay to put it right I may take that cost to small claims court. Without a written answer by ${human(due)}, I will send this to the other owners, since the same could happen to any home.`,
    '',
    'Please reply to this email.',
    ...([name, home].filter(Boolean).length ? ['', ...[name, home].filter(Boolean)] : []),
  ].join('\n');
}
