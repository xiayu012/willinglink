// 邻居漏水通知信（2026-12-16，从漏水堆 1779 个帖子里的 214 个"水从邻居家来"来：
// 业主对楼上邻居没有任何功能，既不是业主对 HOA，也不是业主对董事会，是业主对业主）。
//
// 帖子里反复出现的做法：先书面告诉邻居并留下记录；要对方的保险公司和案号（对方已报案的话，案号能让自己的保险去追）；
// 约定检修；不理就请董事会行使章程里的进入权。信是第一人称、业主自己发，中性、不指责，不留 [方括号]，没填的整句省掉。
// 伊利诺伊公寓法 765 ILCS 605/18.4(j)（2026-12-16 读过 ilga.gov 原文）：董事会可进入各单元，为维修公共部分
// 或为防止损坏公共部分或其他单元所必需的紧急维修。别的州没读过原文，不写进信里。
import { greeting, human, humanDates } from './dates.mjs';
import { addDays, fineToday } from './fine-dispute.mjs';

export const NEIGHBOR_DAYS = 7;
export const NEIGHBOR_URGENT_DAYS = 2;
const t = (x) => String(x || '').trim().replace(/[.\s]+$/, '');

export function neighborLeakLetter({ neighbor = '', unit = '', firstNoticed = '', symptoms = '', damage = '', evidence = '', access = '', ownInsurer = false, copyBoard = false, hoaName = '', name = '', home = '', urgent = false, today = fineToday() }) {
  const due = addDays(today, urgent ? NEIGHBOR_URGENT_DAYS : NEIGHBOR_DAYS);
  const to = neighbor ? greeting(t(neighbor)) : unit ? `To the owner of ${t(unit)},` : 'To my neighbor,';
  // 2026-12-23 读帖（1pcf8kk，水从隔壁浴室的墙里来）：原来写死 “from the unit above”，隔壁的人收到就对不上。改成不分楼上隔壁都成立的说法。
  return humanDates([
    to,
    '',
    `I am writing about water coming into my home from the direction of your unit${unit && neighbor ? ` (${t(unit)})` : ''}. I do not know yet where it starts, and I would like us to find the source together.`,
    ...(firstNoticed ? [`I first noticed it on ${t(firstNoticed)}.`] : []),
    ...(symptoms ? [`What I see: ${t(symptoms)}.`] : []),
    ...(damage ? [`Damage so far: ${t(damage)}.`] : []),
    ...(evidence ? [`I have kept: ${t(evidence)}.`] : []),
    '',
    'Could you please:',
    `1. Reply in writing by ${human(due)}.`,
    `2. Let a plumber look at your side${access ? `. You can reach me ${t(access)}` : ''}.`,
    urgent ? '3. If water is still flowing, shut off the water to your unit until it is checked.' : '3. Stop the source if you already know what it is.',
    '4. Tell me the name of your insurance company, and the claim number if you have opened a claim. If you have not, please report it to your insurer now.',
    '',
    ...(ownInsurer ? ['I have also told my own insurance company.'] : []),
    ...(copyBoard ? [`I am sending a copy to the board${hoaName ? ` of ${t(hoaName)}` : ''} so there is a record. I am not asking them to take sides.`] : []),
    'Thank you. I would much rather settle this between us.',
    ...[name, home].filter(Boolean).length ? ['', ...[name, home].filter(Boolean)] : [],
  ].join('\n'));
}

export function neighborBoardLetter({ state = '', condo = false, unit = '', firstWritten = '', symptoms = '', hoaName = '', name = '', home = '', urgent = false, today = fineToday() }) {
  const due = addDays(today, NEIGHBOR_DAYS);
  const il = state === 'Illinois' && condo;
  // 水还在不在流，只在业主自己勾了“还在进水”时才写；旧的漏水写成“仍在进水”就是假话。
  return humanDates([
    hoaName ? `To the Board of Directors, ${hoaName}` : 'To the Board of Directors',
    '',
    `On ${firstWritten ? t(firstWritten) : 'an earlier date'} I wrote to the owner of ${unit ? t(unit) : 'the unit the water seems to come from'} about water coming into my home. I have not had an answer${urgent ? ', and the water is still entering my unit' : ''}.${symptoms ? ` What I see: ${t(symptoms)}.` : ''}`,
    '',
    'Please:',
    '1. Contact the owner and ask for access to find the source.',
    `2. Tell me in writing, by ${human(due)}, whether the association will use its right to enter a unit if the owner will not allow it.${il ? ' Under the Illinois Condominium Property Act, 765 ILCS 605/18.4(j), the board may enter a unit as needed to maintain, repair or replace common elements, or to make emergency repairs necessary to prevent damage to the common elements or to other units.' : ''}`,
    '3. Tell me whether the association has reported this to its insurance company. If it has, send me the claim number.',
    '',
    'I am keeping this in writing so there is a record of when the board was told.',
    ...[name, home].filter(Boolean).length ? ['', ...[name, home].filter(Boolean)] : [],
  ].join('\n'));
}
