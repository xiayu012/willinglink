// 邻居漏水通知信（2026-12-16，从漏水堆 1779 个帖子里的 214 个"水从邻居家来"来：
// 业主对楼上邻居没有任何功能，既不是业主对 HOA，也不是业主对董事会，是业主对业主）。
//
// 帖子里反复出现的做法：先书面告诉邻居并留下记录；要对方的保险公司和案号（对方已报案的话，案号能让自己的保险去追）；
// 约定检修；不理就请董事会行使章程里的进入权。信是第一人称、业主自己发，中性、不指责，不留 [方括号]，没填的整句省掉。
// 进门查漏、修漏的法条按州在 unit-access.mjs（2026-12-23 查遍 56 个辖区；原来只有伊利诺伊一州）。
// 1lvmwoz（2026-12-23）：水管工已经查明是隔壁淋浴管漏，信却写“不知道水从哪来，一起找”。查明了就直说，并给对方两个选择：
// 自己修好报日期，或书面同意让我的水管工进去修这一处，钱以后再算。不劝人未经同意动邻居的管子。
// 托梁、隔墙这类可能是公用部分，协会说“邻居之间的事”不等于没它的事，所以给董事会的信单独问这一句。
import { greeting, human, humanDates } from './dates.mjs';
import { addDays, fineToday } from './fine-dispute.mjs';
import { boardAccessLine, commonRepairLine, neighborAccessLine } from './unit-access.mjs';

export const NEIGHBOR_DAYS = 7;
export const NEIGHBOR_URGENT_DAYS = 2;
const t = (x) => String(x || '').trim().replace(/[.\s]+$/, '');

// 漏点已经修好、剩下的是这边的损坏（2026-12-24 读帖 17q8xpp）：原来照样请对方“让水管工进来”“修好前关水”，事实不对。
// 只认他自己在“查到了什么”“看到什么”里写明修好了的；写了“没修好”“还没修”的不算。
export const sourceFixed = (/** @type {string} */ said) => /\b((?:has|have|had)(?: (?:now|since|already|finally))* been|was|were|is now|already|since|(?:they|he|she|neighbou?r)(?: (?:has|have|finally))*|got (?:(?:it|the|their|his|her)\s+)(?:[\w-]+\s+){0,3})\s*(?:been\s+)?(repaired|fixed|replaced|stopped)\b/i.test(said) && !/\b(not|never|n't|until)\b[^.]{0,30}\b(repaired|fixed|replaced|stopped)\b|n['’]t (?:been )?(repaired|fixed|replaced|stopped)/i.test(said);

/** 用户只说得出“隔壁”“楼上”时，不写成 “the owner of next door”。 */
const homeOf = (/** @type {string} */ unit) => {
  const u = t(unit);
  if (!u || /\d|\b(unit|apt|apartment|condo|suite)\s+[a-z]\b/i.test(u)) return u;
  return /next.?door|adjacent|beside|adjoining/i.test(u) ? 'the home next door' : /upstairs|above/i.test(u) ? 'the home above mine' : /downstairs|below/i.test(u) ? 'the home below mine' : u;
};

export function neighborLeakLetter({ neighbor = '', unit = '', firstNoticed = '', symptoms = '', found = '', damage = '', evidence = '', access = '', ownInsurer = false, copyBoard = false, noAnswer = false, firstWritten = '', state = '', hoaName = '', name = '', home = '', urgent = false, today = fineToday() }) {
  const due = addDays(today, urgent ? NEIGHBOR_URGENT_DAYS : NEIGHBOR_DAYS);
  const where = homeOf(unit);
  const to = neighbor ? greeting(t(neighbor)) : where ? `To the owner of ${where},` : 'To my neighbor,';
  const fixed = !urgent && sourceFixed(`${found}. ${symptoms}`);
  // 已经修好了就没有要进门的事，进门的法条也不带。
  const law = fixed ? '' : neighborAccessLine(state);
  // 2026-12-23 读帖（1pcf8kk，水从隔壁浴室的墙里来）：原来写死 “from the unit above”，隔壁的人收到就对不上。改成不分楼上隔壁都成立的说法。
  return humanDates([
    to,
    '',
    `I am writing about water coming into my home from the direction of your unit${where && neighbor ? ` (${where})` : ''}.${found ? ` What has been found so far: ${t(found)}.` : ' I do not know yet where it starts, and I would like us to find the source together.'}`,
    ...(noAnswer ? [`I tried to reach you about this ${firstWritten ? `on ${t(firstWritten)}` : 'before'} and have not had an answer. If you manage or rent this home, please pass this to the owner today.`] : []),
    ...(firstNoticed ? [`I first noticed it on ${t(firstNoticed)}.`] : []),
    ...(symptoms ? [`What I see: ${t(symptoms)}.`] : []),
    ...(damage ? [`Damage so far: ${t(damage)}.`] : []),
    ...(evidence ? [`I have kept: ${t(evidence)}.`] : []),
    '',
    'Could you please:',
    `1. Reply in writing by ${human(due)}.`,
    ...(fixed ? [`2. Tell me how you want to handle the damage on my side: through your insurance, or by paying for the repair. I can send you the estimate and photos.${access ? ` You can reach me ${t(access)}.` : ''}`] : [found
      ? `2. Tell me which you prefer: your own plumber makes the repair and you give me the date, or you give me written permission for my plumber to go in and make that one repair. Who pays can be settled afterwards; saying yes to the repair does not decide it.${access ? ` You can reach me ${t(access)}.` : ''}`
      : `2. Let a plumber look at your side${access ? `. You can reach me ${t(access)}` : ''}.`,
    urgent ? '3. If water is still flowing, shut off the water to your unit until it is checked.' : found ? '3. Until it is repaired, please keep the water off at the place that leaks.' : '3. Stop the source if you already know what it is.']),
    `${fixed ? 3 : 4}. Tell me the name of your insurance company, and the claim number if you have opened a claim. If you have not, please report it to your insurer now.`,
    '',
    ...(law ? [law] : []),
    ...(ownInsurer ? ['I have also told my own insurance company.'] : []),
    ...(copyBoard ? [`I am sending a copy to the board${hoaName ? ` of ${t(hoaName)}` : ''} so there is a record. I am not asking them to take sides.`] : []),
    'Thank you. I would much rather settle this between us.',
    ...[name, home].filter(Boolean).length ? ['', ...[name, home].filter(Boolean)] : [],
  ].join('\n'));
}

export function neighborBoardLetter({ state = '', unit = '', firstWritten = '', symptoms = '', found = '', shared = '', noAnswer = false, hoaName = '', name = '', home = '', urgent = false, today = fineToday() }) {
  const due = addDays(today, NEIGHBOR_DAYS);
  const entry = boardAccessLine(state);
  const common = commonRepairLine(state);
  // 同一句话给邻居写的是“你家”“我们之间”，给董事会要换成“他家”“两户之间”。
  const seen = (/** @type {string} */ x) => t(x).replace(/\byour\b/gi, 'their').replace(/\bbetween us\b/gi, 'between our two units');
  const fixed = !urgent && sourceFixed(`${found}. ${symptoms}`);
  const asks = [
    ...(fixed ? [] : ['Contact the owner and ask for access to find the source and have it repaired.',
    `Tell me in writing, by ${human(due)}, whether the association will use its right to enter a unit if the owner will not allow it.${entry ? ` ${entry}` : ''}`]),
    ...(shared ? [`Inspect the damage to ${seen(shared)}, and tell me whether the association treats that as common area. If it does, tell me when it will be repaired.${common ? ` ${common}` : ''} That part is not only between two owners.`] : []),
    'Tell me whether the association has reported this to its insurance company. If it has, send me the claim number.',
  ];
  // 水还在不在流，只在业主自己勾了“还在进水”时才写；旧的漏水写成“仍在进水”就是假话。
  return humanDates([
    hoaName ? `To the Board of Directors, ${hoaName}` : 'To the Board of Directors',
    '',
    `${firstWritten || !noAnswer ? 'I wrote to' : 'I have tried to reach'} the owner of ${homeOf(unit) || 'the unit the water seems to come from'}${firstWritten ? ` on ${t(firstWritten)}` : ''} about water coming into my home. I have not had an answer${urgent ? ', and the water is still entering my unit' : ''}.${symptoms ? ` What I see: ${t(symptoms)}.` : ''}${found ? ` What has been found so far: ${seen(found)}.` : ''}`,
    '',
    'Please:',
    ...asks.map((x, i) => `${i + 1}. ${x}`),
    '',
    'I am keeping this in writing so there is a record of when the board was told.',
    ...[name, home].filter(Boolean).length ? ['', ...[name, home].filter(Boolean)] : [],
  ].join('\n'));
}
