// 罚款金额有没有法定上限（2026-12-23，r/HOA 1br15pe：佛州独栋，前廊放个烤架，没通知没听证就罚一千。法条写着每次违规最多一百，信里却没提）。
// 以前上限只写在网页步骤里，写给董事会的信只要听证。罚得过高时，这是最硬的一条，信自己把数字对出来。
// 56 个辖区查过，结论在 law-sweeps.mjs；这里只收读到原句的。每条都带着原文自己的例外（章程另有规定、健康安全、连续违规），
// 所以信只要求协会写明这个数怎么落在上限以内，或者改掉，不替业主断言罚款无效。
// 弗州和北卡的 $50、$100 也在这里；弗州的上限原来已经写在 basis 里，这里只补一句要求，不重复条文。
// 明尼苏达的上限 2027-01-01 才生效（2026 Laws ch. 82），之前的信不写。犹他只有公寓法有，独栋小区法（57-8a-208）读过，没有。

/** over：一次违规超过这个数才写。
 * @typedef {{ over: number, from?: string, law: string, due?: string }} Cap */
const FL_CONDO = { over: 100, law: 'Florida Statutes §718.303(3) also limits the amount: a fine may not exceed $100 per violation, or $1,000 in the aggregate. More than $100 is possible only for the days of a continuing violation, after notice and a hearing.' };
const FL_HOA = { over: 100, law: 'If this is a homeowners\' association governed by Florida Statutes chapter 720, §720.305(2) also limits the amount: unless the governing documents provide otherwise, a fine may not exceed $100 per violation, or $1,000 in the aggregate for the days of a continuing violation.', due: 'Under §720.305(2)(f), a fine cannot be due until at least 30 days after the committee\'s written findings are delivered to me, so please confirm that nothing is due before then.' };
const CA = { over: 100, law: 'California Civil Code §5850 also limits the amount: a penalty may not exceed the lesser of the amount in the schedule in effect at the time and $100 per violation. A higher amount needs a written finding of a specific health or safety impact, made by the board in a meeting open to members.' };
const NV = { over: 100, law: 'NRS 116.31031 allows more than $100 for each violation, or $1,000 per hearing, only where the violation poses an imminent threat of a substantial adverse effect on health, safety or welfare.' };
const CO = { over: 500, law: 'If this community is governed by the Colorado Common Interest Ownership Act, C.R.S. §38-33.3-209.5 also limits the amount: unless the violation threatens public safety or health, the fines for a violation may not total more than $500, and may be imposed only after notice by certified mail, 30 days to cure and an inspection.' };
const MN = { over: 100, from: '2027-01-01', law: 'If this community is governed by Minnesota Statutes chapter 515B, §515B.3-102(a)(11) also limits the amount: a fine may not exceed $100 for a single violation unless owners holding a majority of the votes approved more at a board meeting. The exceptions are a repeat of the same conduct, a serious and immediate effect on health or safety, physical damage to another unit or a common element, and use of the property for financial gain.' };
const VA = { over: 50, law: '' };
const NC = (/** @type {string} */ cite) => ({ over: 100, law: `${cite} also limits the amount: a fine may not exceed $100 for the violation. More can be added only for each day the violation continues, starting more than five days after the hearing decision.` });

/** @type {Record<string, { hoa: Cap | null, condo: Cap | null }>} */
const CAPS = {
  California: { hoa: CA, condo: CA },
  Colorado: { hoa: CO, condo: CO },
  Florida: { hoa: FL_HOA, condo: FL_CONDO },
  Minnesota: { hoa: MN, condo: MN },
  Nevada: { hoa: NV, condo: NV },
  'North Carolina': { hoa: NC('N.C.G.S. §47F-3-107.1'), condo: NC('N.C.G.S. §47C-3-107.1') },
  // 条文上限已经在 fine-dispute-states.mjs 的 basis 里。
  'Puerto Rico': { hoa: null, condo: { over: 100, law: '' } },
  Utah: { hoa: null, condo: { over: 500, law: 'Utah Code §57-8-37(2)(d) also limits the amount: fines for violations of the same rule may not exceed $500 in any one calendar month.' } },
  Virginia: { hoa: VA, condo: VA },
};
export const CAP_STATES = Object.keys(CAPS);

/** 每一行罚款里最大的一个金额（“$1,000 for a grill”）。认不出金额就是 0。 */
const biggest = (/** @type {string[]} */ fines) => Math.max(0, ...fines.flatMap((f) => [...f.matchAll(/\$\s?(\d[\d,]*(?:\.\d+)?)/g)].map((m) => Number(m[1].replace(/,/g, '')))));

/** 罚款超过本州单次上限时，信里多一段；没超、没有上限、没说金额，就是空数组。
 * @param {{ state: string, condo?: boolean, fines: string[], today: string }} a */
export function capLines({ state, condo = false, fines, today }) {
  const cap = Object.hasOwn(CAPS, state) ? CAPS[state][condo ? 'condo' : 'hoa'] : null;
  const most = biggest(fines);
  if (!cap || most <= cap.over || (cap.from && today < cap.from)) return [];
  return ['', `${cap.law ? `${cap.law} ` : ''}Please show me in writing how the $${most.toLocaleString('en-US')} is within that limit, including each violation and date it counts, or correct the amount.${cap.due ? ` ${cap.due}` : ''}`];
}
