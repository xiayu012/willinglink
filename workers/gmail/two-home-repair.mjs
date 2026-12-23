// 只有两三户的小协会，公共部分坏了，另一户就是不点头（2026-12-23，r/HOA u5wjg9：两户的公寓，车库通后院的门烂到关不上，漆里有铅，家里有幼儿，有人撬过；
// 章程写五百元以上要两户都同意；她拿到两千元的报价，连对方那一半都愿意出，对方只说“再等等”，然后不回信）。
// 这里没有董事会可以写：对方就是协会的另一半。寄“请董事会修理”的信，等于寄给他自己。
// 他不吭声多半是怕花钱、怕麻烦、怕被牵着走。所以一次把钱、谁来办、几时完都写好，他只要签一行；不同意也有三条路可选，不能只说“等”。
// 算完：一张两边签字的纸，门修好，收据进协会的档案。谈不拢，下一步是调解，不是先打官司。不引法条，也不说对方违法。
import { greeting, human } from './dates.mjs';
import { addDays, fineToday } from './fine-dispute.mjs';

export const REPLY_DAYS = 10;
export const PAY = {
  split: 'Split it the way our documents say',
  mine: 'I pay all of it now, so the cost is no reason to wait',
  advance: 'I pay now, and the other home pays its share later',
};
const t = (/** @type {unknown} */ x) => String(x ?? '').trim().replace(/\s+/g, ' ').replace(/[.\s]+$/, '');
const mid = (/** @type {unknown} */ x) => t(x).replace(/^(The|A|An|Our|My)\b/, (w) => w.toLowerCase());
const cap = (/** @type {string} */ x) => x.charAt(0).toUpperCase() + x.slice(1);

/** 两边签的那一张。 */
export function repairAgreement({ what = '', cost = '', contractor = '', pay = 'split', hoaName = '' }) {
  return [
    'AGREEMENT TO REPAIR A SHARED PART OF THE BUILDING',
    '',
    `For ${t(hoaName) || 'our association'}. The owners agree:`,
    `1. The work: ${mid(what) || 'the repair described above'}${contractor ? `, by ${t(contractor)}` : ', by a licensed contractor'}, as in the attached written price${cost ? ` of ${t(cost)}` : ''}. Anything beyond that price needs both of us to agree again.`,
    `2. Who pays: ${pay === 'mine' ? 'the owner who proposed the work pays all of it, as a contribution to this repair only. It does not change how later costs are shared.' : pay === 'advance' ? 'the owner who proposed the work pays now. The other home pays its share, as our documents divide it, by ____________.' : 'each home pays its share, as our documents divide it, before the work starts.'}`,
    '3. The new part looks like the old one as closely as is practical. Both homes get a key if it has a lock.',
    '4. The contract, the receipt, the warranty and photos go into the association\'s records.',
    '',
    'Owner (name, home, signature, date): ______________________________',
    'Owner (name, home, signature, date): ______________________________',
  ].join('\n');
}

/** 写给另一户。 */
export function twoHomeRepairLetter({ what = '', problem = '', cost = '', contractor = '', approval = '', asked = '', pay = 'split', interim = '', neighbor = '', hoaName = '', name = '', home = '', today = fineToday() }) {
  const due = human(addDays(today, REPLY_DAYS));
  const thing = mid(what) || 'the repair to our shared part of the building';
  return [
    neighbor ? greeting(t(neighbor)) : 'Hello,',
    '',
    `I am writing about ${thing}. It belongs to both of us, so I would like us to decide it together${asked ? `. We last talked about it ${/^(on|in|last|about|this|a|two|three|several)\b/i.test(t(asked)) ? t(asked) : `on ${t(asked)}`}` : ''}.`,
    ...(problem ? [`What is wrong with it: ${t(problem)}. I attach photos.`] : []),
    ...(cost ? [`The written price I have: ${t(cost)}${contractor ? ` from ${t(contractor)}` : ''}. I attach it.`] : []),
    ...(approval ? [`What our documents say, as I read them: ${t(approval)}.`] : []),
    '',
    pay === 'mine' ? 'I will pay for all of it, so it costs you nothing. I will also be there for the contractor, so you do not have to do anything.' : pay === 'advance' ? 'I can pay the contractor now, and we can agree on a later date for your share. I will be there for the contractor.' : 'I suggest that we share the cost the way our documents say. I will arrange the contractor and be there for the work.',
    '',
    `Please pick one and tell me by ${due}:`,
    '1. Yes. Sign the page below, and I will book the work.',
    '2. Yes, with a change. Tell me what: another contractor, a different product, or a date that suits you better.',
    '3. Not yet. Tell me what you are waiting for and the date by which you will decide.',
    '4. No. Tell me why, and how you suggest we keep it safe and closed until it is repaired.',
    '',
    `If we cannot agree, I suggest that we sit down with a neutral mediator. Many communities have a free or low-cost mediation center. I would much rather do that than have lawyers write to each other.${interim ? ` Until we decide, I would like to do this at my own cost: ${t(interim).replace(/^[A-Z](?=[a-z])/, (w) => w.toLowerCase())}. Tell me if you mind.` : ''}`,
    '',
    'If the shared policy or a buyer ever asks what we did about this, I would like us both to be able to show that we took care of it.',
    ...([name, home].filter(Boolean).length ? ['', ...[name, home].filter(Boolean)] : []),
    '', '---', '',
    repairAgreement({ what, cost, contractor, pay, hoaName }),
  ].join('\n');
}

/** 问协会自己的保险代理：不报损，只问坏着不修有没有影响。 */
export function repairInsurerNote({ what = '', problem = '', hoaName = '', name = '', home = '' }) {
  return [
    'Hello,', '',
    `I am one of the owners${hoaName ? ` in ${t(hoaName)}` : ' in a small association'}, and I have a question about the association's policy. This is not a claim.`,
    `${cap(mid(what) || 'A shared part of the building')} needs repair${problem ? `: ${t(problem)}` : ''}. The owners have not agreed on a date yet.`, '',
    'Please tell me in writing:',
    '1. Whether leaving it as it is could affect the coverage, for example after a break-in, water damage or an injury.',
    '2. What you want done meanwhile to keep it safe, and by when.',
    '3. Whether a break-in or damage that has already happened there should be reported, and who may report it.', '',
    'I will share your answer with the other owner.',
    ...([name, home].filter(Boolean).length ? ['', ...[name, home].filter(Boolean)] : []),
  ].join('\n');
}
