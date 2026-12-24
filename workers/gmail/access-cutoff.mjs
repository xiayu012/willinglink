// 欠费（或有争议）后 HOA 停了我的门禁、车库遥控、停车位或设施使用权（2026-12-17，语义近邻聚类“恢复门禁”约 200 个帖子）。
// 不引法条（各州对停用共有设施使用权的条件、通知和听证要求不同，没读过）。信只要求协会书面出示：停用的条款依据、
// 事先通知和听证的安排、明细账（有争议的部分单列）、并先恢复进出自己住处所必需的通道（楼门、车库、信箱），
// 不替业主下“不用交”的结论。信不留 [方括号]，没填的整句省掉。
import { onWhen } from './dates.mjs';
import { addDays, fineToday } from './fine-dispute.mjs';
import { human } from './dates.mjs';

export const ACCESS_DAYS = 7;
export const ACCESS_WHAT = {
  door: 'The building or gate entry',
  garage: 'The garage or parking space',
  mail: 'The mailbox or package room',
  amenities: 'The pool, gym or other shared facilities',
  permit: 'A parking permit or sticker',
};
const t = (x) => String(x || '').trim().replace(/[.\s]+$/, '');

export function accessCutoffLetter({ what = /** @type {string[]} */ ([]), cutOn = '', reason = '', never = false, item = '', asked = '', fee = '', car = '', needBy = '', hoaName = '', name = '', home = '', today = fineToday() }) {
  const due = addDays(today, ACCESS_DAYS);
  const has = (k) => what.includes(k);
  const cut = [
    has('door') && 'the entry to my building or gate',
    has('garage') && 'my garage or parking space',
    has('mail') && 'my mailbox or package access',
    has('amenities') && 'the shared facilities',
    has('permit') && 'my parking permit',
  ].filter(Boolean);
  const essential = has('door') || has('garage') || has('mail');
  // 读帖 2026-12-19：从来没发给我（12zo4xz 门禁贴一直要不到；15s8kud 说好第一把泳池钥匙免费又要 75 美元；16qiwlm 没有门卡，人困在小区里出不去；
  // 157i70h 刚搬来，没有停车证会被拖，没人回；10oqisx 申请寄错部门拖了两个月，证没下来车先被拖，341 美元）。
  // 信里要东西、要一次说清缺什么、要收费的依据；停车证没下来之前请对方书面确认不拖车。不说收费不对，很多小区确实可以收。
  if (never) {
    const said = t(item);
    const thing = (said && !/^(a|an|the|my|our|one|two|three|\d+) /i.test(said) ? `my ${said}` : said) || (has('permit') ? 'my parking permit' : has('mail') ? 'my mailbox key' : has('amenities') && !has('door') && !has('garage') ? 'the key for the shared facilities' : 'what I need to get in and out of my home');
    const permit = has('permit') || /permit|sticker|decal|tag/i.test(thing);
    const asks = [
      `Send me ${thing}, or tell me when and where I can pick it up.${t(needBy) ? ` I need it by ${t(needBy).replace(/^by /i, '')}.` : ''}`,
      'If anything is missing from my request, list all of it in one reply so I can send everything at once.',
      ...(t(fee) ? [`I was told it costs ${t(fee)}. Tell me the rule that sets this fee, and whether the first one is included for each home.`] : []),
      ...(permit ? [`Until I have it, confirm in writing that my car${t(car) ? ` (${t(car)})` : ''} will not be ticketed or towed for not having it, and tell the towing company.`] : []),
      'Tell me who handles this and how to reach them.',
    ];
    return [
      hoaName ? `To the Board of Directors and the manager, ${hoaName}` : 'To the Board of Directors and the manager',
      '',
      `I live in the community and have not been given ${thing}.${t(asked) ? ` I asked before: ${t(asked)}.` : ''}`,
      '',
      // 他自己有急用的日子就以那天为准，不再写一个更晚的期限。
      t(needBy) ? 'Please:' : `Please, by ${human(due)}:`,
      ...asks.map((x, i) => `${i + 1}. ${x}`),
      '',
      'Please reply to this email.',
      ...([name, home].filter(Boolean).length ? ['', ...[name, home].filter(Boolean)] : []),
    ].join('\n');
  }
  return [
    hoaName ? `To the Board of Directors and the manager, ${hoaName}` : 'To the Board of Directors and the manager',
    '',
    `My access to ${cut.length ? cut.join(', ') : 'parts of the community'} has been shut off${onWhen(cutOn)}${reason ? `, which I understand is because ${t(reason)}` : ''}.`,
    '',
    // 进楼门被停就进不了家，一周的期限太长（2026-12-23 读帖 1y32fsf：周四停卡，周末还进不去）：楼门要求当天恢复。
    ...(essential ? [has('door') ? 'I cannot get into my home without this. Please restore that access today, while we sort out the rest.' : `I ask you to restore the access I need to get into my home, by ${human(due)} at the latest, while we sort out the rest.`, ''] : []),
    `Please send me, by ${human(due)}:`,
    '1. The rule or the section of the governing documents that allows the association to turn this access off.',
    '2. The notice I was given, the board decision that approved turning it off, and any hearing I was offered.',
    '3. An itemized statement of what the association says I owe, with any amount I dispute shown separately.',
    '4. The name of the person I should contact to restore access.',
    '',
    'Please reply to this email.',
    ...([name, home].filter(Boolean).length ? ['', ...[name, home].filter(Boolean)] : []),
  ].join('\n');
}
