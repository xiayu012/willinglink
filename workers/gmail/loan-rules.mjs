// 协会贷款：协会向银行借钱、各户按月还时，各州要不要业主点头、借之前要告诉业主什么（2026-12-23）。
// 起因：r/fuckHOA 1uy40cr，华盛顿州一个岛上的小区，协会没投票就要每户两个月内交 18,500 美元修水井；业主愿意出这笔钱，但想要“协会贷款、按月还”这条路。
// 和 special-assessment-rules.mjs 同一套走法，两条规则一起管同一次会：谁更严按谁。
//   rule：借款本身要业主点头（approve）或业主能否决（reject）；pledge：能不能把以后的会费押给银行，'declaration' = 登记的声明里写了才行，'free' = 可以；note：只是要知道的一句。
// 只收读到条文原文的州，出处在 law-sweeps.mjs“协会借款”那条。没写在这里的州：没读到专门规定，按他们自己的文件，页面照实说。
// 银行通常要拿以后的会费作担保，所以“能不能押会费”等于“借不借得到”。

const MAJORITY = 50; // 过半数
export const HALF = 49.999999; // 刚好一半就够（夏威夷）
const TWO_THIRDS = 200 / 3;
const approve = (law, pct, base, min, says, extra = {}) => ({ rule: { mode: /** @type {const} */ ('approve'), pct, base, min, law, says, ...extra } });
const onlyIfDeclared = (law) => ({ pledge: { need: 'declaration', law } });
const free = (law, extra = '') => ({ pledge: { need: 'free', law, extra } });
const condo = (f) => (x) => (x.kind === 'condo' ? f(x) : null);

/** x：{ kind, borrow, budget, loanDocs }。loanDocs：'vote' 文件要业主投票，'none' 文件让董事会自己借、自己押会费，'silent' 没写或不确定。 */
const STATES = {
  Alabama: condo(() => onlyIfDeclared('Ala. Code § 35-8A-302(a)(14)')),
  Alaska: () => onlyIfDeclared('AS 34.08.320(a)(14)'),
  Arizona: condo(() => onlyIfDeclared('A.R.S. § 33-1242(A)(14)')),
  California: () => free('Civil Code § 5735(a)', 'only to a bank or lender that is licensed or chartered under state or federal law'),
  Colorado: () => onlyIfDeclared('C.R.S. § 38-33.3-302(1)(n)'),
  Connecticut: () => approve('Conn. Gen. Stat. § 47-261e(d) and (e)', MAJORITY, 'all', 14, 'at least 14 days before the association takes a loan, owners must get its amount and terms and the effect on their assessments, and be able to comment. Pledging future assessments for it needs a majority of all votes'),
  Delaware: () => free('25 Del. C. § 81-302(a)(14)', 'unless the declaration limits it'),
  'District of Columbia': condo(() => free('D.C. Code § 42-1903.08(a)(14)', 'unless the condominium instruments forbid it')),
  Florida: condo(() => ({ note: 'If the loan is meant to fund required reserves, not to pay for this work directly, Florida asks for a majority of all voting interests (Fla. Stat. § 718.112(2)(f)). Ask the association’s lawyer which one yours is.' })),
  Georgia: (x) => free(x.kind === 'condo' ? 'O.C.G.A. § 44-3-106' : 'O.C.G.A. § 44-3-231', 'unless the recorded documents forbid it'),
  Hawaii: condo(() => approve('HRS § 514B-105(e)', HALF, 'all', 14, 'the board may borrow for repairs or improvements only after written notice of the purpose and use of the money goes to all owners, and owners with 50 percent of the common interest vote for it or agree in writing', { spend: true, byShare: true })),
  Illinois: condo(() => ({ note: 'Pledging future assessments for the loan takes a majority of the entire board, not only of those at the meeting (765 ILCS 605/18.4(m)).' })),
  Indiana: (x) => (x.kind === 'hoa' && x.borrow > Math.max(5000, (x.budget || 0) * 0.1)
    ? approve('IC § 32-25.5-3-5', MAJORITY, 'voting', 30, 'borrowing more in a year than $5,000 or 10 percent of last year’s budget, whichever is greater, needs a majority of the members who vote. The vote is on paper ballots, sent out at least 30 days before they are counted at a public meeting', { paper: true }) : null),
  Kentucky: condo(() => ({ note: 'When insurance does not cover rebuilding after damage, a majority of the council of owners may authorize the borrowing (KRS § 381.890(2)). For other work your documents decide.' })),
  Louisiana: (x) => x.kind === 'hoa'
    ? approve('La. R.S. § 9:1141.29', TWO_THIRDS, 'voting', 10, 'pledging the association’s assessments for a loan binds the association only after two-thirds of the voting interest at a meeting approves, and the money may be used only for what was approved', { max: 60 })
    : x.loanDocs === 'none' ? null : approve('La. R.S. § 12:207(D)', MAJORITY, 'voting', 10, 'a nonprofit corporation may borrow only after its voting members approve it at a meeting called for that purpose, unless its articles or bylaws say otherwise'),
  Maine: condo(() => approve('33 M.R.S. § 1603-102(a)(14)', MAJORITY, 'all', 10, 'the association may pledge its future assessments only if a majority of unit owners approve')),
  Missouri: condo(() => onlyIfDeclared('RSMo § 448.3-102')),
  Nebraska: condo(() => onlyIfDeclared('Neb. Rev. Stat. § 76-860')),
  Nevada: () => onlyIfDeclared('NRS § 116.3102(1)(q)'),
  'New Jersey': () => ({ note: 'For corrective work on the building’s primary load-bearing structure, the board may borrow without the owners’ consent, whatever the documents say, once a licensed engineer or architect has reported in writing that it is needed (N.J.S.A. § 45:22A-45a). For other work your documents decide.' }),
  'New Mexico': condo(() => onlyIfDeclared('NMSA § 47-7C-2')),
  'New York': condo((x) => (x.loanDocs === 'none' ? null : approve('N.Y. Real Property Law § 339-jj', MAJORITY, 'all', 10, 'unless the declaration or bylaws already let the board borrow, it needs the consent of a majority of owners by common interest, and at least five years since the first unit was sold', { byShare: true }))),
  'North Carolina': (x) => free(x.kind === 'condo' ? 'N.C.G.S. § 47C-3-102(a)(14)' : 'N.C.G.S. § 47F-3-102(15)'),
  Ohio: (x) => x.kind === 'condo' ? onlyIfDeclared('Ohio Rev. Code § 5311.081(B)(17)')
    : x.loanDocs === 'none' ? null : approve('Ohio Rev. Code § 5312.09(A)(1)', 75, 'all', 10, 'the association may pledge its assessments only if the declaration specifically allows it or 75 percent of the voting power approves'),
  Oregon: (x) => free(x.kind === 'condo' ? 'ORS § 100.405(4)' : 'ORS § 94.630(1)(q)'),
  Pennsylvania: (x) => free(x.kind === 'condo' ? '68 Pa.C.S. § 3302(a)(17)' : '68 Pa.C.S. § 5302(a)(17)', 'but not the reserve funds held for future major repairs'),
  'Rhode Island': condo(() => free('R.I. Gen. Laws § 34-36.1-3.02(a)(14)')),
  Tennessee: condo(() => free('Tenn. Code § 66-27-402(a)(15)', 'to pay for common expenses')),
  Texas: (x) => x.kind === 'hoa' ? { note: 'The board votes on borrowing only in an open meeting that owners were told about beforehand (Tex. Prop. Code § 209.0051(h)).' }
    : x.loanDocs === 'vote' ? approve('Tex. Prop. Code § 82.102(g)', x.loanPct || 67, 'all', 10, 'where the documents ask for an owner vote to borrow, it takes 67 percent of all voting interests unless the documents set a lower number', { ownDocs: true })
      : free('Tex. Prop. Code § 82.102(f)', 'by a board resolution, unless the documents ask for an owner vote'),
  Vermont: () => free('27A V.S.A. § 3-102(a)(14)', 'unless the declaration limits it'),
  Virginia: (x) => free(x.kind === 'condo' ? 'Va. Code § 55.1-1964(I)' : 'Va. Code § 55.1-1825(D)', 'for repairs, replacement and reserves, unless the documents give the board less power'),
  Washington: () => ({ rule: { mode: /** @type {const} */ ('reject'), pct: MAJORITY, base: 'all', min: 14, max: 50, law: 'RCW § 64.90.405(4)', spend: true, says: 'a loan secured by future assessments takes effect only if owners get its purpose, largest amount, rate and term, the assessments that repay it and how the money will be spent, with a meeting 14 to 50 days later, and it stands unless a majority of all votes reject it' } }),
  'West Virginia': () => onlyIfDeclared('W. Va. Code § 36B-3-102(a)(14)'),
  Wisconsin: condo(() => ({ note: 'The association may borrow in the manner its bylaws set (Wis. Stat. § 703.15(3)(b)). Find that clause before you sign.' })),
};

/** @returns {{ rule?: any, pledge?: { need: string, law: string, extra?: string }, note?: string }} */
export const loanLaw = (a) => STATES[a.state]?.({ kind: a.kind, budget: a.budget || 0, loanDocs: a.loanDocs, loanPct: a.loanPct || 0, borrow: Math.max(0, (a.total || 0) - (a.reserves || 0)) }) ?? {};

/** 给董事看的几句：借款本身的规定。 */
export function loanNotes(a, rule) {
  const l = loanLaw(a);
  const out = [];
  if (l.rule) out.push(`For the loan, state law (${l.rule.law}): ${l.rule.says}.`);
  if (l.pledge?.need === 'declaration') out.push(`Lenders usually ask for the association’s future assessments as security. State law (${l.pledge.law}) allows that only if ${a.state === 'Ohio' ? 'your declaration or bylaws say' : 'your declaration says'} so. ${a.loanDocs === 'none' ? 'You told us yours does. Show the lender that clause.' : 'Find that clause before the vote. If there is none, the declaration has to be amended first, or the loan has to do without that security.'}`);
  if (l.pledge?.need === 'free') out.push(`State law (${l.pledge.law}) lets the association pledge its future assessments for a loan${l.pledge.extra ? `, ${l.pledge.extra}` : ''}.`);
  if (l.note) out.push(l.note);
  if (!l.rule && !l.pledge && !l.note) out.push(`We found no state law on when an association in ${a.state || 'your state'} may borrow, so your governing documents decide. Look for “borrow”, “indebtedness” or “pledge”.`);
  if (a.loanDocs === 'vote' && !l.rule?.ownDocs) out.push('Your documents ask for an owner vote to borrow. We run one meeting for the loan and the assessment, and use whichever rule is stricter.');
  if (rule?.byShare) out.push('This vote is counted by ownership percentage, so give each home’s percentage.');
  return out;
}

const cents = (n) => Math.round(n * 100);
/** 等额月供：principal 本金，rate 年利率（百分数），months 期数。月供进位到分，总额 = 月供 × 期数。 */
export function loanCost(principal, rate, months) {
  const r = rate / 1200;
  const exact = r > 0 ? (principal * r) / (1 - (1 + r) ** -months) : principal / months;
  const monthly = Math.ceil(exact * 100 - 1e-6) / 100;
  const total = (cents(monthly) * months) / 100;
  return { monthly, total, interest: Math.max(0, cents(total) - cents(principal)) / 100 };
}
export const termText = (months) => (months % 12 ? `${months} months` : `${months / 12} year${months === 12 ? '' : 's'}`);
