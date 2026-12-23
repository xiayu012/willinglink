// 协会要“出租的业主”另交一笔押金或费用（读帖 2026-12-23，r/HOA jvkswg：公寓董事会开会通过，凡出租的业主要押一个月租金在协会，搬回来或卖房才退）。
// 站两边想：董事会怕租客弄坏公共区域、找不到人赔，这个担心是真的；但钱从哪一条收、押在哪、什么时候能扣、什么时候退，都没说。
// 所以先请它拿出授权的条款和表决记录，再问清这笔钱怎么管；没有授权就请交给全体业主决定，不替谁下“违法”的结论。
// 算完：要么条款、专户、扣款和退款规矩都书面讲清，要么撤回，要么全体业主投过票。
// 各州条文 2026-12-23 逐个读过原文（56 个辖区记在 law-sweeps/rental-deposit.mjs）：
//   亚利桑那每个新租约最多 25 美元，此外不得对出租的房子另收费或另加要求；弗州不得向业主或租客收押金、费用以 50 美元为限（章程明写的除外）；
//   犹他除每 12 个月最多 200 美元的一种费用外不得因出租另收费；佛州公寓只有登记文件给了权，才可以要“租客”押不超过一个月租金、放专户；
//   加州收费不得超过成本；内华达要章程先授权限制出租才能立规矩；康州、特拉华、夏威夷、堪萨斯、路易斯安那、佛蒙特、华盛顿州限制规矩能管到房子里的哪些事；
//   爱达荷不得新加限制出租的条款，除非业主书面同意。
//   新泽西法院 1981 年判过几乎一样的事（Coventry Square，每户 225 美元押金，不许收）：理由是单独挑出租的业主、而且本来就能向业主追赔。别的州没有约束力，信里照实说。
import { addDays, fineToday } from './fine-dispute.mjs';
import { human } from './dates.mjs';

const DAYS = 14;
const t = (x) => String(x || '').trim().replace(/[.\s]+$/, '');
const RULES_ONLY = 'an association may adopt rules that affect the use of homes only for limited purposes, such as carrying out a provision of the declaration';

/** 各州读过原文的一句。没有的州不写条文。 */
export const RENTAL_CHARGE_LAW = {
  Arizona: 'Under A.R.S. §33-1260.01 (condominiums) and §33-1806.01 (planned communities), an association may charge at most $25 for each new tenancy. Apart from that and recreational facility fees, it may not charge a fee or impose a requirement on a rental home any differently than on an owner-occupied one.',
  California: 'Under California Civil Code §5600(b), an association may not impose a fee that exceeds the amount necessary to defray the costs for which it is levied.',
  Connecticut: `Under Conn. Gen. Stat. §47-261b(f), ${RULES_ONLY} or meeting the requirements of mortgage lenders.`,
  Delaware: `Under 25 Del. C. §81-320(d), unless the declaration permits more, ${RULES_ONLY} or meeting the requirements of mortgage lenders.`,
  Florida: 'If this is a condominium, Florida Statutes §718.112(2)(k) allows a security deposit only if the declaration, articles or bylaws give that authority. It is then placed by the prospective tenant, may not exceed one month\'s rent, must be kept in an escrow account, and protects against damage to the common elements or association property.',
  Hawaii: 'If this is a condominium, HRS §514B-105(b) lets an association adopt rules that affect the use of homes only for limited purposes, unless the declaration or bylaws permit more.',
  Idaho: 'Under Idaho Code §55-3211, a homeowners association may not add or enforce a restriction that limits or prohibits renting unless the owner of that home agreed to it in writing.',
  Kansas: `Under K.S.A. 58-4617(f), ${RULES_ONLY}, and every rule must be reasonable.`,
  Louisiana: `If this is a planned community, under La. R.S. 9:1141.37(E) ${RULES_ONLY}, and every rule must be reasonable.`,
  Nevada: 'Under NRS 116.335(1), an association may adopt rules that restrict renting only if the declaration authorizes it to restrict renting or sets a maximum number of rentals, and only as far as lender or insurer requirements reasonably call for.',
  'New Jersey': 'In Coventry Square Condominium Association v. Halpern, 181 N.J. Super. 93 (1981), the court refused to enforce a very similar deposit. It found it unreasonable to single out owners who rent when the association could already charge an owner for damage by a tenant.',
  Utah: 'Under Utah Code §57-8-10.1 (condominiums) and §57-8a-209 (other associations), an association may not require an owner to pay an additional fee because the home is rented, except an administrative fee of up to $200 every 12 months. That fee is open only to associations that permit at least 35 percent rentals, after notice to every owner and a vote at a board meeting.',
  Vermont: `Under 27A V.S.A. §3-120(f), ${RULES_ONLY} or meeting the requirements of mortgage lenders, and every rule must be reasonable.`,
  Virginia: 'Under Virginia Code §55.1-1973 (condominiums) and §55.1-1806 (property owners\' associations), an association may not charge any deposit from an owner who rents or from the tenant, or more than $50 in rental or processing fees during a lease, unless the recorded documents or the law expressly authorize it.',
  Washington: `If chapter 64.90 RCW covers our community, RCW 64.90.510 says ${RULES_ONLY} or meeting the requirements of mortgage lenders.`,
};
const ELSEWHERE = 'A New Jersey court refused to enforce a very similar deposit in Coventry Square Condominium Association v. Halpern, 181 N.J. Super. 93 (1981), because it singled out owners who rent when the association could already charge an owner for damage by a tenant. That decision does not bind anyone here, but the question is the same.';

// 佛州公寓收的是“费用”时，同一款的前半句：没有审批权就不能收，续租不收。
const FL_FEE = 'If this is a condominium, Florida Statutes §718.112(2)(k) allows a fee in connection with a lease only if the association is required to approve leases and the declaration, articles or bylaws provide for the fee. The fee is capped per applicant, and there is none when the same tenant renews.';

const isDeposit = (x) => /deposit|escrow|refund|押金/i.test(x);

export function rentalChargeLetter({ charge = '', adopted = '', state = '', hoaName = '', name = '', home = '', today = fineToday() }) {
  const due = human(addDays(today, DAYS));
  const dep = isDeposit(charge);
  const law = dep ? RENTAL_CHARGE_LAW[state] || ELSEWHERE : state === 'Florida' ? FL_FEE : state === 'New Jersey' ? '' : RENTAL_CHARGE_LAW[state] || '';
  const it = dep ? 'deposit' : 'charge';
  const asks = [
    `Send me, by ${due}, the section of the recorded declaration or bylaws that allows the association to collect this ${it} from owners who rent, with the motion or rule, the minutes and the vote.`,
    `If the declaration does not already provide for it, please put it to all owners, with the wording, the reason and the figures, instead of adopting it by board motion.`,
    ...(dep ? [
      'Tell me what the money may be used for, who decides to keep any of it, and what notice and chance to answer the owner gets first.',
      'Tell me which account it is held in, whether it is kept apart from the association\'s own money, whether it earns interest, and on what date it is returned after I stop renting or sell.',
    ] : ['Tell me which cost it covers, how the amount was worked out, and whether it is charged once, for each lease or every year.']),
    'Tell me what damage by tenants has cost the association in the last three years, and how much of that could not be recovered from the owner of the home.',
    `Until this is answered, please do not collect the ${it}, fine anyone for not paying it, or hold up a lease because of it.`,
  ];
  return [
    hoaName ? `To the Board of Directors and the manager, ${hoaName}` : 'To the Board of Directors and the manager',
    '',
    `I am writing about what the association wants owners to pay in order to rent out their homes${t(charge) ? `: ${t(charge)}` : ''}.${t(adopted) ? ` As I understand it, this is how it was decided: ${t(adopted)}.` : ''}`,
    ...(law ? ['', law] : []),
    '',
    'Please:',
    ...asks.map((x, i) => `${i + 1}. ${x}`),
    '',
    'I understand the worry about damage by tenants. If that is the reason, I can give you my tenant\'s name, contact details and lease dates, so the association can reach us both quickly.',
    '',
    'Please reply to this email.',
    ...([name, home].filter(Boolean).length ? ['', ...[name, home].filter(Boolean)] : []),
  ].join('\n');
}

/** 给其他业主的第二封：这件事管到每一户，要不要、怎么管由大家说。两种看法都给位置。 */
export function rentalChargeNeighbors({ charge = '', hoaName = '', name = '', home = '' }) {
  const it = isDeposit(charge) ? 'deposit' : 'charge';
  return [
    'Dear neighbors,',
    '',
    `The association${hoaName ? `, ${hoaName},` : ''} wants owners who rent out their homes to pay${t(charge) ? `: ${t(charge)}` : ' extra'}. It applies to anyone who rents now, or may need to later because of a job, family or a slow sale.`,
    '',
    `I have asked the board which recorded section allows it, how the money would be held and returned, and to put it to all owners if the declaration does not provide for it.`,
    '',
    'Please reply with:',
    '1. Whether you rent out your home, or may one day.',
    `2. Which you prefer: the ${it} as proposed; no ${it}, with the owner billed for actual damage by a tenant; or something else.`,
    '3. Whether you want all owners to vote on it.',
    '4. Any damage by a tenant that you know the association had to pay for.',
    '',
    'I will share the answers, without names, with everyone who replies and with the board.',
    ...([name, home].filter(Boolean).length ? ['', ...[name, home].filter(Boolean)] : []),
  ].join('\n');
}

/** 邻居可以一起签的几条。 @param {string} charge */
export const rentalChargeJointItems = (charge) => [
  `Show owners the section of the recorded declaration or bylaws that allows this charge on owners who rent: ${t(charge) || 'the rental charge'}.`,
  'If there is none, put it to a vote of all owners, with the wording, the reason and the figures.',
  'Until then, do not collect it, fine anyone over it or hold up a lease because of it.',
];

/** 他说过协会要出租的业主另交押金或费用：把说过的话整理成一小段，没说就是空。租客和房东之间的押金不算。 */
export function rentalChargeSaid(said) {
  const s = String(said || '').replace(/\u2019/g, "'");
  for (const x of s.split(/(?<=[.!?。！？])\s+|\n+/)) {
    const kind = /\bdeposit\b/i.test(x) ? 'deposit' : /\b(?:rental|leasing|lease|move-in|landlord) fee\b|\bfee (?:to|for|on) (?:rent|leas|own)/i.test(x) ? 'rental fee' : '';
    if (!kind || !/\b(?:owners?|landlords?|we|us|me|I)\b/i.test(x) || !/\b(?:rent(?:s|ed|ing|als?|ers?)?|leas(?:e|es|ed|ing)|tenants?)\b/i.test(x)) continue;
    if (!/\b(?:board|hoa|association|coa|condo|motion|rule|bylaws?)\b/i.test(s) || !/\b(?:requir\w*|must|has to|have to|pass\w*|motion|want\w*|charg\w*|need\w* to|pay|demand\w*|adopt\w*)\b/i.test(x)) continue;
    if (/\bmy (?:landlord|tenant)\b[^.]{0,60}\bdeposit\b/i.test(x)) continue;
    const month = /\b(?:one|1|a|two|2) months?'?s?'?(?: of)? rent\b/i.exec(x)?.[0];
    const money = /\$\s?\d[\d,]*/.exec(x)?.[0];
    return `a ${kind}${month ? ` equal to ${month}` : money ? ` of ${money}` : ''}`;
  }
  return '';
}
