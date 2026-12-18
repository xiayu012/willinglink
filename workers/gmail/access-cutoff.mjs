// 欠费（或有争议）后 HOA 停了我的门禁、车库遥控、停车位或设施使用权（2026-12-17，语义近邻聚类“恢复门禁”约 200 个帖子）。
// 不引法条（各州对停用共有设施使用权的条件、通知和听证要求不同，没读过）。信只要求协会书面出示：停用的条款依据、
// 事先通知和听证的安排、明细账（有争议的部分单列）、并先恢复进出自己住处所必需的通道（楼门、车库、信箱），
// 不替业主下“不用交”的结论。信不留 [方括号]，没填的整句省掉。
import { addDays, fineToday } from './fine-dispute.mjs';
import { human } from './dates.mjs';

export const ACCESS_DAYS = 7;
export const ACCESS_WHAT = {
  door: 'The building or gate entry',
  garage: 'The garage or parking space',
  mail: 'The mailbox or package room',
  amenities: 'The pool, gym or other shared facilities',
};
const t = (x) => String(x || '').trim().replace(/[.\s]+$/, '');

export function accessCutoffLetter({ what = /** @type {string[]} */ ([]), cutOn = '', reason = '', hoaName = '', name = '', home = '', today = fineToday() }) {
  const due = addDays(today, ACCESS_DAYS);
  const has = (k) => what.includes(k);
  const cut = [
    has('door') && 'the entry to my building or gate',
    has('garage') && 'my garage or parking space',
    has('mail') && 'my mailbox or package access',
    has('amenities') && 'the shared facilities',
  ].filter(Boolean);
  const essential = has('door') || has('garage') || has('mail');
  return [
    hoaName ? `To the Board of Directors and the manager, ${hoaName}` : 'To the Board of Directors and the manager',
    '',
    `My access to ${cut.length ? cut.join(', ') : 'parts of the community'} has been shut off${cutOn ? ` on ${t(cutOn)}` : ''}${reason ? `, which I understand is because ${t(reason)}` : ''}.`,
    '',
    ...(essential ? [`I ask you to restore the access I need to get into my home, by ${human(due)} at the latest, while we sort out the rest.`, ''] : []),
    `Please send me, by ${human(due)}:`,
    '1. The rule or the section of the governing documents that allows the association to turn this access off.',
    '2. The notice I was given before it was turned off, and the date I was offered a hearing.',
    '3. An itemized statement of what the association says I owe, with any amount I dispute shown separately.',
    '4. The name of the person I should contact to restore access.',
    '',
    'Please reply to this email.',
    ...([name, home].filter(Boolean).length ? ['', ...[name, home].filter(Boolean)] : []),
  ].join('\n');
}
