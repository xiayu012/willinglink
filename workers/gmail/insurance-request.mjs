// 业主想看清协会的总保险单：保了什么、自负额怎么摊、单元里面保不保、续保和取消的通知（2026-12-18，覆盖地图：保险相关帖子约一千个，
// 其中“总保单”“自负额”“损失摊派”“保费一年涨很多”几类各有几十到一百多个）。不引法条（各州对协会必须买什么保险、业主能看什么的规定没读过）。
// 信只要求董事会书面给出保险单的实物文件和几个具体数字，并说明理由，不替业主下“保得够不够”的结论。信不留 [方括号]，没填的整句省掉。
import { addDays, fineToday } from './fine-dispute.mjs';
import { human } from './dates.mjs';

export const INSURANCE_DAYS = 14;
export const INSURANCE_WORRIES = {
  premium: 'The insurance part of my assessment has gone up a lot',
  deductible: 'I do not know how the deductible is divided among owners',
  inside: 'I cannot tell whether the policy covers the inside of my unit',
  claim: 'A claim was denied or blamed on my unit',
  lapse: 'I heard the policy may lapse, be cancelled or not be renewed',
};
const t = (x) => String(x || '').trim().replace(/[.\s]+$/, '');

export function insuranceRequestLetter({ worries = /** @type {string[]} */ ([]), renewal = '', premium = '', hoaName = '', name = '', home = '', today = fineToday() }) {
  const due = addDays(today, INSURANCE_DAYS);
  const has = (k) => worries.includes(k);
  const why = [
    has('premium') && 'the insurance share of our assessments has risen sharply',
    has('deductible') && 'I do not know how the deductible is divided among owners',
    has('inside') && 'I cannot tell from the governing documents what the association\'s policy covers inside my unit',
    has('claim') && 'a claim was denied or attributed to my unit',
    has('lapse') && 'I understand the policy may lapse, be cancelled or not be renewed',
  ].filter(Boolean);
  const asks = [
    'A copy of the declarations page of the association\'s master property policy and of its general liability policy, showing the insurer, the policy period, the coverage limits and the deductibles.',
    'A current certificate of insurance for each policy.',
    'How the deductible is applied and who pays it: whether it is per occurrence, whether the association pays it or charges it to the owner whose unit is affected, and the section of the governing documents that says so.',
    'In plain words, whether the master policy covers the interior of the units (fixtures, walls, flooring, cabinets) or only the building as originally built, and the limit of any loss assessment coverage.',
    `The renewal date${renewal ? ` (I understand it is ${t(renewal)})` : ''}, the premium before and after renewal${premium ? ` (I understand it is now about ${t(premium)})` : ''}, and any notice of cancellation, non-renewal or premium increase the association has received.`,
    ...(has('claim') ? ['The claims the association has made in the last three years, and the status of any claim that affects my unit.'] : []),
    'The name and contact details of the insurance agent, so owners can ask them about coverage directly.',
  ];
  return [
    hoaName ? `To the Board of Directors and the manager, ${hoaName}` : 'To the Board of Directors and the manager',
    '',
    `I am asking the board to share the association's insurance coverage with owners${why.length ? `, because ${why.join('; ')}` : ''}. Owners need it to decide what insurance to carry on their own units.`,
    '',
    `Please send me, by ${human(due)}:`,
    ...asks.map((a, i) => `${i + 1}. ${a}`),
    '',
    'If any of these cannot be shared, please tell me which and why. I would also like this letter placed in the records of the next board meeting.',
    '',
    // 2026-12-18 jimmy：信里写明后果。保单是全楼的事：贷款、卖房的业主都靠它。
    `If I do not have these by ${human(due)}, I will send this request to the other owners, since every owner with a mortgage or a sale depends on this coverage, and my lender or insurer may ask you for it as well.`,
    '',
    'Please reply to this email.',
    ...([name, home].filter(Boolean).length ? ['', ...[name, home].filter(Boolean)] : []),
  ].join('\n');
}
