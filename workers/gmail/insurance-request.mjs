// 业主想看清协会的总保险单：保了什么、自负额怎么摊、单元里面保不保、续保和取消的通知（2026-12-18，覆盖地图：保险相关帖子约一千个，
// 其中“总保单”“自负额”“损失摊派”“保费一年涨很多”几类各有几十到一百多个）。不引法条（各州对协会必须买什么保险、业主能看什么的规定没读过）。
// 信只要求董事会书面给出保险单的实物文件和几个具体数字，并说明理由，不替业主下“保得够不够”的结论。信不留 [方括号]，没填的整句省掉。
// 读帖 2026-12-19，多了两种只要一张证明的：
//   贷款公司要协会的保险证明，协会不给，贷款公司就自己买一份让业主付（12ugf6l 找了两个月、15d4qv7 说文件不清楚、17f1td7 保单已经过期没人说）；
//   业主自己的保险有“摊派损失”这一项，理赔缺协会的文件（18ayrnt 信里写“老化磨损”被拒、11ra8fw 损失日期写成买房前）。
//   第二种只要协会把日期、原因、决议如实写清楚，不请它改原因：那是对保险公司不实陈述。
// 读帖 2026-12-23（1hq3vh6 及同堆断保的帖子），再多两种：断过保没人说、只赔折旧价贷款公司不收。这两种引各州法律（insurance-lapse.mjs），快要断保的也引，别的仍不引。
// 读帖 2026-12-23（1i4nngv，伊利诺伊联排屋）：协会修屋顶外墙，开会却说房子由各家自己保；文件只写协会保“公共部分”。
//   两边都可能对：屋顶外墙算不算公共部分，要看文件怎么定义、地块图怎么画。真正的危险是两边都以为对方保了，或业主买成只保室内的公寓险。
//   所以加一种“谁保房子外壳”：请协会指出条款、说清烧了谁重建谁领钱，并给屋顶年份（自家保险按屋顶年份定价，可屋顶归协会修）；
//   第二封给业主自己的保险公司，请它书面确认保到外壳。联排的几家共墙，所以也问别家保没保。答案在文件里，不引法条。
// 读帖 2026-12-23（1itn42b，得州公寓）：今天就没有保险，买家的贷款公司不放款。整封换成加急的（insurance-certificate.mjs），别的担心先放下。
import { addDays, fineToday } from './fine-dispute.mjs';
import { human } from './dates.mjs';
import { coverAsks, coverLaw } from './insurance-lapse.mjs';
import { insuranceOffLetter } from './insurance-certificate.mjs';

export const INSURANCE_DAYS = 14;
export const PROOF_DAYS = 7;
export const INSURANCE_WORRIES = {
  premium: 'The insurance part of my assessment has gone up a lot',
  deductible: 'I do not know how the deductible is divided among owners',
  inside: 'I cannot tell whether the policy covers the inside of my unit',
  shell: 'I cannot tell who insures the roof and outside walls of my home (townhouse or attached home)',
  claim: 'A claim was denied or blamed on my unit',
  off: 'There is no fire or property coverage right now, or nobody can say whether there is (not for a missing flood policy alone)',
  lapse: 'I heard the policy may lapse, be cancelled or not be renewed',
  lapsed: 'It already lapsed, was cancelled or was cut back, and owners were not told',
  cashvalue: 'It pays only actual cash value (a depreciated amount), or a lender says it is not enough',
  lender: 'My mortgage company needs proof of the association\'s insurance (master or flood policy)',
  ownclaim: 'My own insurer needs papers from the association for a loss assessment claim',
};
const t = (x) => String(x || '').trim().replace(/[.\s]+$/, '');

const SHELL_ASKS = [
  'Whether the roof, the outside walls, the walls I share with a neighbor and the foundation of my home are common area, limited common area or part of my own lot, with the section of the declaration and the page of the recorded plat that say so.',
  'Yes or no: does the association\'s policy pay to rebuild those parts after a fire, a storm or another covered loss? If the answer is different for different parts, please list them.',
  'If each owner has to insure the building: what policy and amount the declaration requires, whether the association collects proof every year, and whether it has current proof for the homes attached to mine.',
  'If a fire damages several attached homes: who hires the builder, who receives the insurance money, and what happens if one owner has no insurance.',
  'The year my roof was last replaced and when the next replacement is planned. My own insurer asks for this, and the association does that work.',
];

/** 给业主自己的保险公司：确认保到外壳。只在问“谁保外壳”时有。 */
export function ownInsurerLetter({ worries = /** @type {string[]} */ ([]), hoaName = '', name = '', home = '' } = {}) {
  if (!worries.includes('shell')) return null;
  const sign = [name, home].filter(Boolean);
  return {
    title: 'To your own insurance agent: does my policy cover the building itself?',
    recipient: 'Your own insurance agent or company',
    subject: 'Please confirm: does my policy cover the roof and outside walls?',
    watch: false,
    body: [
      `My home is attached to other homes${hoaName ? ` in ${t(hoaName)}` : ' in an owners\' association'}. The association may not insure the buildings, and I have asked it in writing. Please answer these in writing:`, '',
      '1. Does my policy cover the whole building of my home: roof, outside walls, shared walls and foundation? Or only the inside, as a condominium unit policy does?',
      '2. Is the limit enough to rebuild all of it at today\'s prices, and does it pay replacement cost for the roof or a depreciated amount?',
      '3. If the association turns out to insure the building, what should change so that I do not pay twice? If it does not, is anything missing today?',
      '4. If a fire starts next door and that owner has no insurance, what does my policy pay?',
      '5. Do I have loss assessment coverage, and what is the limit?', '',
      'Please do not reduce or cancel anything until I have the association\'s answer and have written to you again.',
      ...(sign.length ? ['', ...sign] : []),
    ].join('\n'),
  };
}

export function insuranceRequestLetter({ worries = /** @type {string[]} */ ([]), renewal = '', premium = '', needBy = '', lender = '', state = '', selling = false, heard = '', hoaName = '', name = '', home = '', today = fineToday() }) {
  if (worries.includes('off')) return insuranceOffLetter({ state, needBy, premium, selling, heard, hoaName, name, home, today });
  const due = addDays(today, INSURANCE_DAYS);
  const has = (k) => worries.includes(k);
  const proof = [
    ...(has('lender') ? [
      `The current proof of insurance for the association's master policy, and for the flood policy if there is one, made out so that my mortgage company${t(lender) ? ` (${t(lender)})` : ''} can use it: my address, the policy numbers, the dates, the limits and the deductibles.`,
      'If the insurance agent issues this, the agent\'s name and contact details, and your permission for the agent to send it to me and my mortgage company.',
      'If the coverage has ended or changed, the date it ended and what is in place now.',
    ] : []),
    ...(has('ownclaim') ? [
      'A signed statement about the assessment for my insurer: the date the board adopted it, the total, my share, what it pays for, and the date and the cause of the damage as your records show them.',
      'The notice and the minutes or resolution that adopted it.',
      'Whether the association made a claim on its own policy, with the claim number, the result, the amount paid and the deductible. If it made no claim, the reason.',
    ] : []),
  ];
  if (proof.length && worries.every((k) => k === 'lender' || k === 'ownclaim')) return [
    hoaName ? `To the Board of Directors and the manager, ${hoaName}` : 'To the Board of Directors and the manager',
    '',
    ...(has('lender') ? ['My mortgage company has asked me for proof of the association\'s insurance. Without it, the company may buy coverage itself and charge me for it.'] : []),
    ...(has('ownclaim') ? ['I am making a claim under the loss assessment coverage of my own policy, and my insurer needs papers that only the association has.'] : []),
    '',
    `Please send me, by ${t(needBy) ? t(needBy).replace(/^by /i, '') : human(addDays(today, PROOF_DAYS))}:`,
    ...proof.map((a, i) => `${i + 1}. ${a}`),
    '',
    'Please reply to this email.',
    ...([name, home].filter(Boolean).length ? ['', ...[name, home].filter(Boolean)] : []),
  ].join('\n');
  const why = [
    has('premium') && 'the insurance share of our assessments has risen sharply',
    has('deductible') && 'I do not know how the deductible is divided among owners',
    has('inside') && 'I cannot tell from the governing documents what the association\'s policy covers inside my unit',
    has('shell') && 'I cannot tell who has to insure the roof and outside walls of my home',
    has('claim') && 'a claim was denied or attributed to my unit',
    has('lapse') && 'I understand the policy may lapse, be cancelled or not be renewed',
    has('lapsed') && 'I understand the policy lapsed, was cancelled or was reduced, and I was not told',
    has('cashvalue') && 'I understand the policy pays only actual cash value, which some lenders will not accept',
    has('lender') && 'my mortgage company has asked me for proof of it',
    has('ownclaim') && 'my own insurer needs papers for a loss assessment claim',
  ].filter(Boolean);
  const gap = has('lapsed') || has('cashvalue');
  // 只问断保、折旧价时，不搭上自负额和单元内部那两条。
  const terms = !(gap || has('shell')) || worries.some((k) => !['lapsed', 'cashvalue', 'lapse', 'shell'].includes(k));
  const shell = has('shell') ? SHELL_ASKS : [];
  const law = coverLaw(state, { gone: has('lapsed') || has('lapse'), reduced: has('cashvalue') });
  const asks = [
    ...shell,
    ...coverAsks({ gone: has('lapsed'), reduced: has('cashvalue') }),
    'A copy of the declarations page of the association\'s master property policy and of its general liability policy, showing the insurer, the policy period, the coverage limits and the deductibles.',
    'A current certificate of insurance for each policy.',
    ...(terms ? [
      'How the deductible is applied and who pays it: whether it is per occurrence, whether the association pays it or charges it to the owner whose unit is affected, and the section of the governing documents that says so.',
      'In plain words, whether the master policy covers the interior of the units (fixtures, walls, flooring, cabinets) or only the building as originally built, and the limit of any loss assessment coverage.',
    ] : []),
    `The renewal date${renewal ? ` (I understand it is ${t(renewal)})` : ''}, the premium before and after renewal${premium ? ` (I understand it is now about ${t(premium)})` : ''}, and any notice of cancellation, non-renewal or premium increase the association has received.`,
    ...(has('claim') ? ['The claims the association has made in the last three years, and the status of any claim that affects my unit.'] : []),
    ...proof,
    'The name and contact details of the insurance agent, so owners can ask them about coverage directly.',
  ];
  return [
    hoaName ? `To the Board of Directors and the manager, ${hoaName}` : 'To the Board of Directors and the manager',
    '',
    `I am asking the board to share the association's insurance coverage with owners${why.length ? `, because ${why.join('; ')}` : ''}. Owners need it to decide what insurance to carry on their own units.`,
    ...law,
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
