// 协会保险：总保单保了什么、免赔额多少、我的单元险该买什么、贷款方要保险证明、保费突然涨（2026-12-17，覆盖地图缺口：保险要求约 560 个帖子，多数是“不知道保了什么”）。
// 业主写给董事会和物业，要：总保单的声明页、承保范围（墙内/只保结构）、免赔额和谁承担、证明文件（点名业主或贷款方）、保费上涨的原因。
// 只写 2026-12-17 读过原文的加州 Civil Code §5300(b)(9)：年度预算报告里必须有协会财产险、一般责任险、地震险、洪水险和忠诚（犯罪）险的摘要——
//   保险人名称、险种、保额、免赔额（可以附声明页）；摘要里的法定声明写明业主可在合理通知后查看保单、付合理复印费后拿副本。
// 别的州一律不写条文号（没读过）。信不留 [方括号]，没填的整句省掉。
import { addDays, fineToday } from './fine-dispute.mjs';

export const INSURANCE_DAYS = 14;
export const INSURANCE_NEEDS = {
  coverage: 'I do not know what the association policy covers inside my home',
  premium: 'The insurance cost or my fees jumped',
  lender: 'A lender or buyer needs proof of the association insurance',
  claim: 'There is an insurance claim or a bill for a deductible',
  own: 'I need to know what insurance I should buy for my own unit',
};

export function insuranceRequestLetter({ needs = /** @type {string[]} */ ([]), extraAsks = /** @type {string[]} */ ([]), claimNote = '', state = '', hoaName = '', name = '', home = '', today = fineToday() }) {
  const due = addDays(today, INSURANCE_DAYS);
  const ca = state === 'California';
  const has = (k) => needs.includes(k);
  const note = String(claimNote || '').trim().replace(/[.\s]+$/, '');
  const asks = [
    'A copy of the declarations page of each insurance policy the association carries, with the insurer, the type of coverage, the limit and the deductible.',
    ...(has('coverage') || has('own') ? ['A written statement of what the association policy covers in my unit (for example the structure only, or the structure and the fixtures and finishes), and what I must insure myself.'] : []),
    ...(has('claim') ? ['The claim number, the amount of the deductible and who is responsible for paying it under the governing documents' + (note ? `, for ${note}` : '') + '.'] : []),
    ...(has('lender') ? ['A certificate of insurance for the association that I can give my lender or buyer, with the name and loss payee they require.'] : []),
    ...(has('premium') ? ['The renewal quote or invoice for the current and the previous year, and an explanation of what changed in the coverage, the deductible and the price.'] : []),
    ...extraAsks.map((q) => String(q).trim().replace(/[\r\n]+/g, ' ')).filter(Boolean).slice(0, 8),
    'The name and contact of the insurance agent, so I can ask what my own policy should cover.',
  ];
  return [
    hoaName ? `To the Board of Directors and the manager, ${hoaName}` : 'To the Board of Directors and the manager',
    '',
    'I am writing to understand what the association insurance covers and what I need to insure myself.',
    ...(ca ? [
      '',
      'Under California Civil Code §5300(b)(9), the association must give members, with the annual budget report, a summary of its property, general liability, earthquake, flood and fidelity insurance policies, showing for each the insurer, the type, the limit and the deductible, and the required statement says that any member may, on request and reasonable notice, review the policies and, on payment of reasonable duplication charges, obtain copies.',
    ] : []),
    '',
    `Please send me, by ${due}:`,
    ...asks.map((a, i) => `${i + 1}. ${a}`),
    '',
    'Please reply to this email.',
    ...([name, home].filter(Boolean).length ? ['', ...[name, home].filter(Boolean)] : []),
  ].join('\n');
}
