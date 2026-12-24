// 协会说“这不是罚款，是费用”，把别人弄出来的钱算到一户头上（2026-12-23 读帖 r/HOA 15kqdjf：邻居扔沙发，账算给了隔壁新住户；
// 手册写了警告、第二封信、三周后才罚，协会改口说是代付的清运费，开会听完也不给结论，账上还长了利息）。
// 用词关键字粗数，两个 HOA 版里约一百帖是“不是我干的，却收我的钱”。
// 证据、指认的人、发票都在协会手里，所以请它拿出来；也可能只是有人认错了门，信里不说协会撒谎，也不指控是哪位邻居。
//
// 各州：把钱单独算到一户头上（代修、代清理、损坏），也要先通知、给机会申辩，改叫“费用”绕不过去。56 个辖区查过，见 law-sweeps/damage-charge-hearing.mjs。
// 每条都读过原文。范围各不一样，照原文写：有的只管“损坏”，有的管任何因业主的过错多出来的开支，弗吉尼亚管违规的收费。得州公寓那条的原文只读到开头一句和其余的转述。
const OHIO = (cite) => `Under Ohio Rev. Code ${cite}, before the board charges me for damages or for breaking a rule, it must send me a written notice with a description, the amount and my right to a hearing. If I ask for a hearing within 10 days, it may not charge me before that hearing, and it must tell me in writing within 30 days after the hearing if it charges me. Please send me a copy of that notice.`;
const VIRGINIA = (cite, who) => `Under Virginia Code ${cite}, before charging ${who} for breaking a rule, the association must give written notice, a chance to correct it and a hearing with 14 days' notice, and must send the result within seven days of the hearing. Such charges may not exceed $50 for a single offense or $10 a day. Please tell me when each of these steps was done.`;
/** @type {Record<string, { hoa?: string, condo?: string, either?: string }>} */
const LAW = {
  Alabama: { condo: 'Under Alabama Code §35-8A-315(e), the association may charge one unit for an expense caused by its owner\'s misconduct only after notice and an opportunity to be heard.' },
  Connecticut: { hoa: 'Under Conn. Gen. Stat. §47-257(e), an expense caused by an owner\'s willful misconduct or gross negligence may be charged to that owner\'s unit only after notice and hearing.' },
  Kentucky: { hoa: 'If this community is governed by the Kentucky Planned Community Act, KRS 381.797(2) requires written notice and an opportunity to be heard before the board imposes a charge for fines, damages or an individual assessment.' },
  Minnesota: { hoa: 'If this community is governed by Minnesota Statutes chapter 515B, §515B.3-102(c) requires a dated written notice that identifies the damage and the act that caused it, and describes my right to be heard by the board.' },
  'North Carolina': { hoa: 'Under N.C. Gen. Stat. §47F-3-107(d), I may ask for a hearing to decide whether I am responsible for damage to the common elements, with notice of the charge, a chance to present evidence and notice of the decision. I ask for that hearing.' },
  Ohio: {
    hoa: OHIO('§5312.11(C) and (D)'), condo: OHIO('§5311.081(C)'),
    either: OHIO('§5312.11(C) and (D) for planned communities, and §5311.081(C) for condominiums'),
  },
  Texas: {
    hoa: 'Under Texas Property Code §209.006, before the association charges me for property damage or fines me, it must send written notice by certified mail that describes the damage or violation and tells me I may request a hearing within 30 days. Please send me a copy of that notice.',
    condo: 'Under Texas Property Code §82.102(d), before the association charges me for property damage or fines me, it must send written notice that describes the damage or violation, states the amount and tells me I may request a hearing within 30 days. Please send me a copy of that notice.',
    either: 'Under Texas Property Code §209.006 for property owners\' associations, and §82.102(d) for condominiums, before the association charges me for property damage or fines me, it must send written notice that describes the damage or violation and tells me I may request a hearing within 30 days. Please send me a copy of that notice.',
  },
  Vermont: { hoa: 'Under 27A V.S.A. §3-115(e), an expense caused by an owner\'s willful misconduct or gross negligence may be charged to that owner\'s unit only after notice and hearing.' },
  Virginia: { hoa: VIRGINIA('§55.1-1819', 'a member'), condo: VIRGINIA('§55.1-1959', 'a unit owner'), either: VIRGINIA('§55.1-1819 for homeowners associations, and §55.1-1959 for condominiums', 'an owner') },
  Washington: { hoa: 'If this community is governed by RCW chapter 64.90, RCW 64.90.480(7) requires notice and an opportunity for a hearing before the association charges one owner for a loss that the owner caused.' },
};
/** 两种房子都管的共同利益法：公寓也用同一句。 */
const BOTH = ['Connecticut', 'Minnesota', 'Vermont', 'Washington'];

/** 该州的一句；没说是公寓还是独栋时，两部法规矩一样的州把两条都写上，只有一部法有的州不写。 */
export function damageChargeLaw(state, kind = '') {
  const l = LAW[state];
  if (!l) return '';
  if (BOTH.includes(state)) return l.hoa ?? '';
  return kind === 'condo' ? l.condo ?? '' : kind === 'hoa' ? l.hoa ?? '' : l.either ?? '';
}

export const BLAMED_DAYS = 14;
/** “不是我干的”要问的几件事。law：该州的一句（没有就不写）。 */
export function blamedAsks({ due, law = '' }) {
  return [
    'I did not do this. Tell me what connects it to me: who reported it, on what date, what they saw, and any photo, camera recording or note. If it is one person\'s word, please say so. You may leave out the person\'s name.',
    'Send me the invoice for the work, with the date it was ordered, the date it was done and what was removed or repaired.',
    `Show me the provision that lets the association bill one owner for this cost, whether it is called a fee, a reimbursement or a fine, and the notices I was sent before it went on my account.${law ? ` ${law}` : ''}`,
    `Send me the board's decision in writing by ${due}. If nothing shows that I did it, take the charge and any interest or late fee on it off my account, and send me a statement that shows this.`,
    'Until then, keep every recording, photo and message about it. Cameras often record over footage within weeks.',
    // 读帖 16ewldr（布鲁克林喷淋头，向业主收 6.3 万美元）：先看协会自己的保单有没有报案。
    'If this charge is for damage to property, tell me whether the loss was reported to the association\'s own insurer, the claim number and the deductible, and what the insurer paid. If it was not reported, tell me why.',
  ];
}
