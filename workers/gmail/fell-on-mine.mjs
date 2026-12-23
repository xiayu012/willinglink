// 小区里的东西自己掉下来、砸坏了业主的车或别的东西（2026-12-23，r/HOA 1kci4fk：弗州四层叠拼，楼上阳台一块十二英尺长的外板只用小钉子钉着，
// 锈断了掉在车头上，修车约 6000 美元；会长半年不理；自己的车险肯赔，但要他先付自付额。修板子的师傅说别的几套已经掉过四五次，别的板子没人查过）。
// 和“协会请的人弄坏的”（crew-damage）分开：那里有一个承包商和一张派工单；这里没有人在干活，要问的是谁该维护它、协会事先知不知道。
//
// 先后分清：板子还会往下掉，下一次可能砸到人，所以先查同样的板子、先围起来，这一步不等责任定下来，也不只为这一位业主。
// 钱的事有一条省力的路：协会有责任险，业主有车险。车险赔了以后可以向协会那边追，追的时候可以把自付额一起要回来。董事会不必自己判断该不该赔，报给保险公司就行。
// 所以两封信：董事会（报案、查别的、说清谁维护、留住记录）；业主自己的保险公司（会不会去追、包不包括自付额、签和解前先告诉我）。
// 以前掉过几次最要紧：协会事先知不知道，常决定谁付。业主只是听人说的，信里照写“听说”，请协会拿记录，不当成已经证明。
// 不引法条：谁赔看过失和小区文件，没有一条专管这件事的法。不断言协会一定要付，外板也可能归楼上那一户维护，所以请它写明是哪一条。
import { human, onWhen } from './dates.mjs';
import { addDays, fineToday } from './fine-dispute.mjs';

export const PAY_DAYS = 14;
export const CHECK_DAYS = 3;
const t = (/** @type {unknown} */ x) => String(x ?? '').trim().replace(/\s+/g, ' ').replace(/[.\s]+$/, '');
const mid = (/** @type {unknown} */ x) => t(x).replace(/^(Our|My|The|An?|Their|Some|Two|Three|Four|Five|Several|One|It|They|He|She|We|No|Nobody)\b/, (w) => w.toLowerCase());
const cap = (/** @type {string} */ x) => x.charAt(0).toUpperCase() + x.slice(1);
const sign = (/** @type {string[]} */ ...xs) => { const s = xs.map(t).filter(Boolean); return s.length ? ['', ...s] : []; };
const what = (/** @type {{ fell?: string, from?: string, when?: string, hit?: string }} */ { fell, from, when, hit }) =>
  `${t(fell) ? cap(t(fell)) : 'Something'} came down${t(from) ? ` from ${mid(from).replace(/^from /i, '')}` : ' in our community'}${onWhen(when)} and damaged ${mid(hit) || 'my property'}.`;

/** @param {any} a */
export function fellToBoard({ fell = '', from = '', when = '', hit = '', cost = '', seen = '', before = '', asked = '', insurer = '', deductible = '', more = false, hoaName = '', name = '', home = '', today = fineToday() }) {
  const due = human(addDays(today, PAY_DAYS));
  const soon = human(addDays(today, CHECK_DAYS));
  const ded = t(deductible);
  let n = 0;
  const ask = (/** @type {string} */ x) => `${++n}. ${x}`;
  return [
    `To the Board of Directors and the manager${t(hoaName) ? `, ${t(hoaName)}` : ''}`, '',
    `${what({ fell, from, when, hit })}${t(cost) ? ` The repair estimate is ${mid(cost)}.` : ''}`,
    ...(t(seen) ? [`What was found: ${mid(seen)}.`] : []),
    ...(t(before) ? [`I have been told this has happened before: ${mid(before)}.`] : []),
    ...(t(asked) ? [`I have already asked: ${mid(asked)}.`] : []),
    '', 'First, so that nobody gets hurt:',
    ask(`By ${soon}, have every similar part of the buildings checked, starting where people walk and park. Until that is done, close off the area under any part that is loose, and tell the residents.${more ? ' Others look loose now, so this cannot wait for a meeting.' : ''}`),
    '', 'Then, for the damage:',
    ask(`Report this to the association's liability insurer now, and by ${due} send me the insurer's name, the claim number and a contact. You do not have to decide who is at fault to report it. If the board decides not to report it, tell me why in writing.`),
    ask('Tell me who maintains the part that fell and quote the section of the governing documents. If the board believes it belongs to one home, tell me which section says so and pass this letter to that owner.'),
    ask('Send me the reports, work orders and photos of earlier times that something like this came loose or fell, and what was done afterward to check the rest.'),
    ask('Keep the part that fell, what held it, and all photos and messages about it. If it has already been put back or thrown away, tell me when and who did the work.'),
    ask(t(insurer)
      ? `${cap(t(insurer))} is handling my claim${ded ? `, and I have to pay a deductible of ${ded}` : ''}. Tell me whether the association or its insurer will pay ${ded ? 'that deductible' : 'my deductible'} back.`
      : 'Tell me whether the association or its insurer will pay for the repair.'),
    '', 'If the buildings are only a few years old, please also ask whether the builder is still responsible for how this was put up. That could spare all owners the cost of fixing the rest.',
    '', `If I have no claim number by ${due}, ${t(insurer) ? 'I will ask my insurer to contact the association directly, and I will share this letter with the other owners' : 'I will share this letter with the other owners'}. A small claims court can decide who owes what is left.`,
    '', 'Please reply to this email.', ...sign(name, home),
  ].join('\n');
}

/** 第二封：业主自己的保险公司。没有报自己保险的就不出。 @param {any} a */
export function fellToOwnInsurer({ fell = '', from = '', when = '', hit = '', cost = '', seen = '', before = '', insurer = '', deductible = '', claim = '', hoaName = '', name = '', home = '' }) {
  if (!t(insurer)) return null;
  const hoa = t(hoaName) || 'the homeowners association';
  return [
    'Hello,', '',
    `This is about my claim${t(claim) ? ` ${t(claim)}` : ''}. ${what({ fell, from, when, hit })}${t(cost) ? ` The repair estimate is ${mid(cost)}.` : ''}`,
    ...(t(seen) ? [`What was found: ${mid(seen)}.`] : []),
    ...(t(before) ? [`I have been told this has happened before: ${mid(before)}. I have asked ${hoa} for its records.`] : []),
    '', `The property is run by ${hoa}. I have asked its board to report this to its liability insurer, and I will send you the claim number when I have it.`,
    '', 'Please tell me in writing:',
    '1. Whether you will ask the association or its insurer to pay this back, and whether you will include my deductible.',
    '2. If you will not, that I am free to ask for the deductible myself.',
    '3. Which coverage you put this under, and whether it can affect my premium.',
    '4. What you need from me now: photos, the estimate, or the part that fell.',
    '', 'Please do not close this or settle my part of it with the association without telling me first.',
    ...(t(deductible) ? ['', `My deductible is ${t(deductible)}.`] : []), ...sign(name, home),
  ].join('\n');
}

/** 掉过不止一次的，请邻居一起要的几条：只讲安全，不带这一家的索赔。 */
export function fellJointItems({ fell = '', before = '', more = false }) {
  if (!t(before) && !more) return [];
  return [
    `Have every similar part of the buildings checked now by a qualified contractor${t(fell) ? ` (${mid(fell)})` : ''}, starting where people walk and park`,
    'Close off the area under any loose part until it is fixed, and tell the residents',
    'Give all owners the result of the check, with the dates for the repairs',
    'Ask in writing whether the builder or its warranty has to pay for the repairs, before owners do',
  ];
}
