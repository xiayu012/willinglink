// 协会请来的人干活时弄坏了业主的东西（2026-12-23，r/HOA 1mipwka：佛州公寓，割草后几分钟露台玻璃碎了，找到一块小石头；
// 物业的人口头说会修，割草公司说是屋里弄碎的，又不肯给出它找来的窗户师傅的名字，两周后谁都不接电话，碎玻璃还在）。
// 原来只有“擅自施工”那封信可用：叫协会停止割草、出示授权。没人反对割草，争的是这一次谁弄坏的、谁修，所以单独写。
//
// 事情先分开：先弄安全（不等责任定下来），再定谁修。证据在三方手里：业主有石头和照片，协会有派工单和承包商的保险证明，承包商有它说的那份检查。
// 所以两封信：董事会（它请的人，合同和保险证明在它那里）；承包商（请它报给自己的责任险、把检查报告拿出来）。
// 对承包商公平：石头崩的只是很可能，不是已经证明。信里只写看到什么、听到什么，并请双方一起到现场看；不说谁故意、谁撒谎。
// 不引法条：谁赔看过失和合同，各州没有一条专管这件事的法。也不断言协会一定要付：玻璃可能归业主维修。
// 但“归谁维护”和“谁弄坏的谁赔”是两个问题，协会常用前一个答后一个，所以信里把两个分开问。
// 承包商是小区以外的人：信里不出现 FretGone，也不抄送我们。
import { human, onWhen } from './dates.mjs';
import { addDays, fineToday } from './fine-dispute.mjs';

export const CREW_DAYS = 10;
export const SAFE_DAYS = 2;
const t = (/** @type {unknown} */ x) => String(x ?? '').trim().replace(/\s+/g, ' ').replace(/[.\s]+$/, '');
// 放进句子中间的话，开头的冠词改小写；专有名字不动。
const mid = (/** @type {unknown} */ x) => t(x).replace(/^(Our|My|The|An?|Their|Some|Two|Three|Several|One)\b/, (w) => w.toLowerCase());
const cap = (/** @type {string} */ x) => x.charAt(0).toUpperCase() + x.slice(1);
const place = (/** @type {unknown} */ x) => { const p = mid(x).replace(/^(In|On|At|By|Near|Behind|Under|Next|Between|Outside|Inside|Along|Across|Beside)\b/, (w) => w.toLowerCase()); return !p ? '' : /^(in|on|at|by|near|behind|under|next to|between|outside|inside|along|across|beside)\b/.test(p) ? ` ${p}` : ` at ${p}`; };
const sign = (/** @type {string[]} */ ...xs) => { const s = xs.map(t).filter(Boolean); return s.length ? ['', ...s] : []; };
/** 几个词就接在句子里，一整句就自己成句。 */
const facts = ({ seen = '', kept = '' }) => [
  ...(t(seen) ? [`What was seen and heard: ${mid(seen)}.`] : []),
  ...(t(kept) ? [`Kept as evidence: ${mid(kept)}.`] : []),
];

/** @param {any} a */
export function crewDamageToBoard({ crew = '', doing = '', where = '', when = '', damage = '', seen = '', kept = '', told = '', denial = '', unsafe = false, owner = '', others = '', hoaName = '', name = '', home = '', today = fineToday() }) {
  const due = human(addDays(today, CREW_DAYS));
  const safe = human(addDays(today, SAFE_DAYS));
  const who = t(crew) || 'the contractor';
  let n = 0;
  const ask = (/** @type {string} */ x) => `${++n}. ${x}`;
  return [
    `To the Board of Directors and the manager${t(hoaName) ? `, ${t(hoaName)}` : ''}`,
    '',
    ...(t(owner) ? [`I am writing for ${mid(owner)}, whose home was damaged.`] : []),
    `${t(crew) ? `${cap(t(crew))}, working for the association,` : 'A crew working for the association'} was ${t(doing) ? mid(doing) : 'working'}${place(where)}${onWhen(when)}.${t(damage) ? ` The damage: ${mid(damage)}.` : ' Something at the home was damaged.'}`,
    ...facts({ seen, kept }),
    ...(t(told) ? [`What the association has said so far: ${mid(told)}.`] : []),
    ...(t(denial) ? [`What the contractor says: ${mid(denial)}.`] : []),
    '',
    'I am not saying anyone did this on purpose. I am asking for it to be made safe, looked at properly and repaired.',
    '',
    'Please:',
    ...(unsafe ? [ask(`By ${safe}, make it safe with a temporary cover or barrier, whoever turns out to be responsible. If the association will not, tell me by then, and I will have it done and keep the receipt as part of this claim.`)] : []),
    ask(`By ${due}, tell me in writing who will repair this, who will pay, and the date of the repair.${t(told) ? ' If what I was told above is not the association\'s position, tell me what is.' : ''}`),
    ask(`Report this to ${who} and ask for it to go to its liability insurer. Send me the company's full name and contact details and its certificate of insurance, which the association should have on file.`),
    ask(t(denial)
      ? 'Get the inspection or other evidence behind what the contractor says: the report, the photos, the date, and the name of the person who looked. If it still disagrees, set up one visit where the contractor, someone from the association and I look at it together.'
      : 'If anyone believes the damage has another cause, send me the evidence and set up one visit where we look at it together.'),
    ask('Keep the work order, the crew\'s schedule for that day, photos, messages and any camera recording, and send me the work order.'),
    ask('If the association believes this repair is the owner\'s, quote the exact provision. Please answer separately who maintains this part and who pays when a crew working for the association breaks it. Those are two different questions.'),
    '',
    ...(t(others) ? [`This has happened to others too: ${mid(others)}. Please put how damage by the association's crews is reported and paid for on the agenda of the next board meeting.`, ''] : []),
    `If I have no repair date by ${due}, the repair will be done and the bill sent to the association and ${who}. If neither pays, a small claims court can decide who owes it, with both of them there to explain.`,
    '',
    'Please reply to this email.',
    ...sign(name, home),
  ].join('\n');
}

/** @param {any} a */
export function crewDamageToContractor({ crew = '', doing = '', where = '', when = '', damage = '', seen = '', kept = '', denial = '', owner = '', hoaName = '', name = '', home = '', today = fineToday() }) {
  const due = human(addDays(today, CREW_DAYS));
  const hoa = t(hoaName) || 'the homeowners association';
  return [
    t(crew) ? `To ${t(crew)}` : 'Hello,',
    '',
    `Your crew was ${t(doing) ? mid(doing) : 'working'}${place(where)}${onWhen(when)}, for ${hoa}.${t(damage) ? ` The damage: ${mid(damage)}.` : ' Something at the home was damaged.'}${t(owner) ? ` I am writing for ${mid(owner)}, whose home it is.` : ''}`,
    ...facts({ seen, kept }),
    ...(t(denial) ? [`I understand your position is this: ${mid(denial)}.`] : []),
    '',
    'I am not saying anyone did this on purpose. If your records show something else, I want to see them.',
    '',
    `Please, by ${due}:`,
    '1. Report this to your liability insurer, and send me the insurer\'s name, the claim number and a contact.',
    `2. ${t(denial) ? 'Send me the inspection behind your position: the report, the photos, the date, and the name and company of the person who looked.' : 'If you believe the damage has another cause, send me what that is based on, with photos and the name of anyone who looked.'}`,
    '3. Tell me who was on the crew that day and what equipment they used, and keep the job records and photos.',
    '4. Tell me whether you will pay for the repair, or a time when you can come and look at it with me.',
    '',
    `I have asked ${hoa} for a written answer by the same date. If this is not settled, a small claims court can decide who owes the repair.`,
    '',
    'Please reply to this email.',
    ...sign(name, home),
  ].join('\n');
}

/** 不止一家被弄坏过时，请邻居一起签的几条；只写大家共有的，不带这一家的索赔。 */
export function crewDamageJointItems({ others = '' }) {
  if (!t(others)) return [];
  return [
    'Give owners one place to report damage by crews working for the association, and a date by which each report is answered',
    'Tell owners the name of the contractor and its liability insurer when something is damaged',
    'Look at the damage reported so far together with the contractor, and tell each owner who will repair it and when',
    'Put this on the agenda of the next board meeting and tell the owners the date',
  ];
}
