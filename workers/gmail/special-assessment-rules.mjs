// 特别摊派：各州要不要业主点头、按什么数、提前几天、紧急时怎么走（2026-12-23）。
// 起因：r/HOA 一位伊利诺伊 8 户公寓的新会长，要摊派 9000 美元修砌体，章程写着 67%，他分不清是到场的 67% 还是全体的 67%。
// 只收读到条文原文的州，网址记在 law-sweeps.mjs“特别摊派和会费上涨”那一条；没读到规定的州只按他们自己的文件走，页面照实说。
// 四种走法：
//   approve 业主投赞成票够数才能收；reject 业主不否决就生效（没去投的不算反对）；board 董事会自己定，但要先通知；没有州法就看文件。
// 很多州的法条只说“预算”要给业主否决的机会，没点名特别摊派（named: false）：我们照样走那个会，最稳，也照实说。
// 文件要求更严就按文件；只有加州超过 5% 的摊派和肯塔基，法条明说压过文件。
// 这个文件网页和收信程序都用，不碰网络和数据库。
// 每月会费（a.dues）走同一套，规则换成 dues-rules.mjs 那张表（2026-12-23）。
// 协会贷款（a.loan）：摊派的规则照旧，再加上 loan-rules.mjs 里借款本身的规则；一次会定两件事，谁更严按谁（2026-12-23）。
// 紧急（2026-12-23，r/HOA 1k5qhue）：新泽西那条只管主承重结构，而且要先有持牌工程师或建筑师的书面报告，所以他勾了 structure 才用；漏水这类只能靠章程自己的紧急条款。
// 章程自己写的会议通知天数（docsNotice）比法条长就按章程。
import { DUES, riseOf, summaryNote } from './dues-rules.mjs';
import { HALF, loanLaw, loanNotes } from './loan-rules.mjs';

/** @typedef {{ mode: 'approve' | 'reject' | 'board', pct?: number, base?: 'all' | 'voting', quorumPct?: number, min?: number, max?: number, law: string, says: string, named?: boolean, overrides?: boolean, secret?: boolean, after?: string, petition?: { pct: number, days: number } }} StateRule */
/** @typedef {{ needs: 'majority' | 'two-thirds' | 'all', law: string, only?: string, structure?: boolean }} Emergency */

const TWO_THIRDS = 200 / 3;
const MAJORITY = 50; // 过半数：要多于一半，见 meets()

/** 按“占今年预算多少”分界的州：没填预算就当超过，宁可多走一步。 */
const share = (x) => (x.budget > 0 ? ((x.total + x.other) / x.budget) * 100 : Infinity);
/** @returns {StateRule} */
const veto = (law, min, max, extra = {}) => ({ mode: 'reject', pct: MAJORITY, base: 'all', min, max, law, named: false, says: 'owners can reject the association’s budget at a meeting, and it stands unless more than half of all owners reject it', ...extra });
/** @returns {StateRule} */
const board = (law, min, says) => ({ mode: 'board', min, law, says });

/** 每州：rule 收 { kind, total, other, budget, homes, improvement }，返回这一次适用的规则或 null（没读到规定）。 */
const STATES = {
  Alabama: { rule: (x) => x.kind === 'condo' ? veto('Ala. Code § 35-8A-303(c)', 10, 50, { base: 'voting', says: 'owners can reject the association’s budget at a meeting, and it stands unless more than half of the owners present in person or by proxy reject it' }) : null },
  Alaska: { rule: () => veto('AS 34.08.330(c)', 14, 30) },
  Arizona: { rule: (x) => x.kind === 'condo' ? veto('A.R.S. § 33-1243(D)', 14, 30) : null },
  California: {
    budget: 'California counts this against 5 percent of the year’s budgeted gross expenses.',
    rule: (x) => share(x) > 5
      ? { mode: 'approve', pct: MAJORITY, base: 'voting', quorumPct: MAJORITY, min: 30, law: 'Civil Code § 5605(b)', overrides: true, secret: true, says: 'special assessments above 5 percent of the year’s budgeted gross expenses need a majority of the votes, with more than half of all members voting' }
      : { ...board('Civil Code § 5605(b)', 4, 'the board may impose special assessments of up to 5 percent of the year’s budgeted gross expenses without a member vote'), overrides: true },
    emergency: { needs: 'majority', law: 'Civil Code § 5610', only: 'a court order, a threat to personal safety, or a repair the board could not reasonably have foreseen when it made the budget' },
    due: { min: 30, max: 60, law: 'Civil Code § 5615' },
  },
  Colorado: { rule: () => veto('C.R.S. § 38-33.3-303(4)', undefined, undefined) },
  Connecticut: {
    budget: 'Connecticut counts this, with other special assessments this calendar year, against 15 percent of the last adopted budget.',
    rule: (x) => share(x) > 15
      ? veto('Conn. Gen. Stat. § 47-261e(b)', 10, 60, { named: true, says: 'owners can reject a special assessment above 15 percent of the budget, and it stands unless more than half of all owners reject it' })
      : board('Conn. Gen. Stat. § 47-261e(b)', 10, 'a special assessment of 15 percent of the budget or less takes effect without an owner vote'),
    emergency: { needs: 'two-thirds', law: 'Conn. Gen. Stat. § 47-261e(c)' },
  },
  Delaware: {
    rule: () => veto('25 Del. C. § 81-324(b)', 14, 30, { named: true, says: 'a special assessment takes effect only if owners get a meeting where they can reject it, and it stands unless more than half of all owners do' }),
    emergency: { needs: 'all', law: '25 Del. C. § 81-324(c)' },
  },
  Florida: { rule: (x) => x.kind === 'condo'
    ? board('Fla. Stat. § 718.112(2)(c)', 14, 'owners get written notice at least 14 days before the board meeting, with the estimated cost and the purpose, mailed, delivered or emailed and also posted on the property')
    : board('Fla. Stat. § 720.303(2)(c)2', 14, 'owners get written notice at least 14 days before the board meeting, saying that assessments will be considered and what they are for, and it is also posted on the property') },
  Georgia: {
    budget: 'Georgia condominiums count this against one-sixth of the year’s regular assessments.',
    rule: (x) => x.kind === 'condo' && share(x) > 100 / 6 ? { mode: 'approve', pct: MAJORITY, base: 'all', min: 10, law: 'O.C.G.A. § 44-3-80(g)', says: 'in condominiums recorded on or after July 1, 2015, a special assessment above one-sixth of the unit’s yearly assessment needs a majority of all owners' } : null,
  },
  Hawaii: {
    budget: 'Hawaii condominiums count this against 20 percent of the adopted yearly operating budget.',
    rule: (x) => x.kind === 'condo' && share(x) > 20 ? { mode: 'approve', pct: MAJORITY, base: 'all', min: 14, law: 'HRS § 514B-148(e)', says: 'the board may not go more than 20 percent over the adopted yearly budget without a majority of all owners, except in an emergency' } : null,
    emergency: { needs: 'majority', law: 'HRS § 514B-148(e)', only: 'one of the emergency situations the statute lists' , condo: true },
  },
  Idaho: { rule: (x) => x.kind === 'hoa' && !x.docs ? { mode: 'approve', pct: MAJORITY, base: 'all', min: 10, law: 'Idaho Code § 55-3204(3)(d)', says: 'when the governing documents do not say how assessments are set, they need a majority of the members' } : null },
  Illinois: {
    budget: 'Illinois compares this year’s assessments with last year’s. Enter last year’s total.',
    // 物业公寓法第 18(a)(8)：董事会自己就能通过 separate assessment，业主只有请愿权；文件写的投票要求还作不作数让他们问律师，我们先照文件办。
    rule: (x) => x.improvement && x.kind === 'condo'
      ? { mode: 'approve', pct: TWO_THIRDS, base: 'all', min: 10, law: '765 ILCS 605/18(a)(8)', says: 'an assessment for additions or alterations that are not in the adopted budget needs two-thirds of the total votes of all owners' }
      : x.kind === 'hoa' && (x.homes <= 10 || (x.budget > 0 && x.budget <= 100000)) ? null
      : board(x.kind === 'condo' ? '765 ILCS 605/18(a)(8)' : '765 ILCS 160/1-45', 10, 'the board may adopt a separate assessment itself'),
    petition: (x) => (x.budget > 0 && x.total + x.other <= x.budget * 0.15 ? null : { pct: 20, days: x.kind === 'condo' ? 21 : 14 }),
    emergency: { needs: 'majority', law: '765 ILCS 605/18(a)(8)', only: 'an immediate danger to the structure or to life, health, safety or property, or work the law requires', condo: true },
  },
  Indiana: { rule: (x) => x.kind === 'hoa' ? { mode: 'approve', pct: MAJORITY, base: 'voting', min: 10, named: false, law: 'IC § 32-25.5-3-3', says: 'the association’s budget needs a majority of the members attending a meeting' } : null },
  Kansas: {
    rule: () => board('K.S.A. § 58-4620', 10, 'owners get notice at least 10 days before the board meets on a special assessment, and may comment before it acts'),
    emergency: { needs: 'two-thirds', law: 'K.S.A. § 58-4620(c)' },
  },
  Kentucky: { rule: (x) => x.kind === 'hoa' ? veto('KRS § 381.797', 10, 30, { named: true, overrides: true, says: 'a majority of the full board may adopt a special assessment, and owners then get a meeting within 30 days where a majority of all lots can rescind or reduce it' }) : null },
  Louisiana: {
    rule: (x) => x.kind === 'hoa' ? { mode: 'approve', pct: MAJORITY, base: 'voting', min: 10, max: 60, law: 'La. R.S. § 9:1141.34', says: 'a special assessment takes effect only if owners ratify it by majority vote at a meeting' } : null,
    emergency: { needs: 'two-thirds', law: 'La. R.S. § 9:1141.34(C)', hoa: true },
  },
  Maine: { rule: (x) => x.kind === 'condo' ? veto('33 M.R.S. § 1603-103(c)', 10, 30) : null },
  Maryland: {
    budget: 'Maryland counts this against 15 percent of the adopted budget.',
    rule: (x) => share(x) > 15 ? board(x.kind === 'condo' ? 'Md. Code, Real Prop. § 11-109.2(e)' : 'Md. Code, Real Prop. § 11B-112.2(f)', 10, 'spending that raises the year’s assessments by more than 15 percent of the budget needs a budget amendment at a special meeting, on at least 10 days’ written notice') : null,
    emergency: { needs: 'majority', law: 'Md. Code, Real Prop. § 11-109.2(e) and § 11B-112.2(f)', only: 'a condition that threatens health or safety, or a significant risk of damage to the property' },
  },
  Massachusetts: { rule: (x) => x.kind === 'condo' && x.improvement ? { mode: 'approve', pct: 75, base: 'all', min: 10, law: 'M.G.L. c. 183A, § 18', says: 'an improvement can be charged to every owner only if owners with 75 percent of the ownership interest agree' } : null },
  Missouri: { rule: (x) => x.kind === 'condo' ? veto('RSMo § 448.3-103', 14, 30) : null },
  Nebraska: { rule: (x) => x.kind === 'condo' ? veto('Neb. Rev. Stat. § 76-861(c)', 14, 30) : null },
  Nevada: { rule: () => board('NRS § 116.3115', 21, 'owners get written notice at least 21 days before a meeting that considers an assessment for a capital improvement') },
  'New Hampshire': {
    rule: (x) => x.kind === 'condo' ? veto('RSA § 356-B:40-c', 10, 60, { pct: TWO_THIRDS, named: true, says: 'a special assessment takes effect only if owners get a meeting where they can reject it, and it stands unless two-thirds of all owners do' }) : null,
    emergency: { needs: 'two-thirds', law: 'RSA § 356-B:40-c', only: 'an emergency as the statute defines it', condo: true },
  },
  'New Jersey': { emergency: { needs: 'majority', law: 'N.J.S.A. § 45:22A-45a', only: 'corrective work on the building’s primary load-bearing system, after a licensed engineer or architect has reported in writing that putting it off is a hazard, breaks the state’s structural law or makes the work cost much more', structure: true } },
  'New Mexico': { rule: (x) => x.kind === 'condo' ? veto('NMSA § 47-7C-3(C)', 14, 30) : null },
  'North Carolina': { rule: (x) => veto(x.kind === 'condo' ? 'N.C.G.S. § 47C-3-103(c)' : 'N.C.G.S. § 47F-3-103(c)', 10, 60) },
  Pennsylvania: { rule: (x) => veto(x.kind === 'condo' ? '68 Pa.C.S. § 3303(b)' : '68 Pa.C.S. § 5303(b)', 10, 30, { named: true, says: 'owners must be told promptly of any capital expenditure, and more than half of all owners may reject it within 30 days after the board approves it' }) },
  'Puerto Rico': { rule: (x) => x.kind !== 'condo' ? null : x.improvement
    ? { mode: 'approve', pct: 100, base: 'all', min: 10, law: 'Act 129-2020', says: 'improvement works paid for by a special assessment need the unanimous vote of the Council of Owners' }
    : { mode: 'approve', pct: MAJORITY, base: 'voting', min: 1, named: false, law: 'Act 129-2020', says: 'special and urgent works are authorized by a majority of the Council of Owners at a special meeting' } },
  'Rhode Island': { rule: (x) => x.kind === 'condo' ? veto('R.I. Gen. Laws § 34-36.1-3.03(c)', 14, 30) : null },
  'South Carolina': { rule: (x) => x.kind === 'hoa' ? { ...board('S.C. Code § 27-30-140', 2, 'owners get at least 48 hours’ notice of a meeting that raises the yearly budget'), named: false } : null },
  Tennessee: { rule: (x) => x.improvement ? { mode: 'approve', pct: TWO_THIRDS, base: 'all', min: 10, law: 'Tenn. Code § 66-27-706', says: 'a special assessment for a nonessential amenity needs two-thirds of all members, and owners must be offered a payment plan' } : null },
  Texas: { rule: (x) => x.kind === 'hoa' ? board('Tex. Prop. Code § 209.0051', 10, 'the board votes on a special assessment only in an open meeting that owners were told about beforehand') : null },
  Vermont: {
    rule: () => veto('27A V.S.A. § 3-123(b)', 10, 60, { named: true, says: 'a special assessment takes effect only if owners get a meeting where they can reject it, and it stands unless more than half of all owners do' }),
    emergency: { needs: 'two-thirds', law: '27A V.S.A. § 3-123(c)' },
  },
  Virginia: {
    rule: (x) => x.kind === 'condo' ? board('Va. Code § 55.1-1964', 14, 'the board may levy an additional assessment, and must tell owners in writing the amount, the reasons and the due date') : board('Va. Code § 55.1-1825', 14, 'the board may levy an additional assessment that is in the association’s best interests and goes mainly to maintenance and upkeep'),
    due: { min: 90, lump: true, condo: true, law: 'Va. Code § 55.1-1964' },
  },
  Washington: { rule: () => veto('RCW § 64.90.525(3)', 14, 50, { named: true, says: 'a special assessment takes effect only if owners get a meeting where they can reject it, and it stands unless a majority of all votes do' }) },
  'West Virginia': { rule: () => veto('W. Va. Code § 36B-3-103(c)', 14, 30) },
};

export const budgetQuestion = (state) => STATES[state]?.budget ?? '';
/** 本州对这笔特别摊派的规定；金额、预算不知道时按要多走一步的算。没读到返回 null。 */
export const specialRule = (state, x) => STATES[state]?.rule?.(x) ?? null;
/** 本州的紧急例外（条文点名的）；condo / hoa 标了只管一种的，对不上就没有。 @returns {Emergency | null} */
export const emergencyRule = (state, homeKind = '') => { const e = STATES[state]?.emergency; return !e || (e.condo && homeKind === 'hoa') || (e.hoa && homeKind === 'condo') ? null : e; };
export const hasStateRule = (state) => Boolean(STATES[state]?.rule);

/** x 占 base 的比例够不够 pct；50 的意思是“过半数”，刚好一半不算。 */
export const meets = (x, base, pct) => (pct === MAJORITY ? x * 2 > base + 1e-9 : x * 100 >= pct * base - 1e-6 && x > 0);
/** 每户一票时至少要几户。 */
export const homesNeeded = (homes, pct) => { let k = 0; while (k < homes && !meets(k, homes, pct)) k++; return k; };
export const pctText = (pct) => (pct === MAJORITY ? 'more than half' : pct === HALF ? 'at least half' : Math.abs(pct - TWO_THIRDS) < 0.01 ? 'two-thirds' : pct === 100 ? 'all' : `at least ${pct} percent`);

const stricter = (a, b) => (a.base === b.base ? a.pct > b.pct : a.base === 'all');

/**
 * 这一次摊派该怎么走。
 * docs：'vote' 文件要求业主投票（docsPct、docsBase）；'none' 文件写了但不要投票；'silent' 没写或不确定。
 * @param {{ state: string, kind: 'condo' | 'hoa', total: number, reserves?: number, other?: number, budget?: number, homes: number, improvement?: boolean, docs?: string, docsPct?: number, docsBase?: string, quorumPct?: number, docsEmergency?: boolean, docsNotice?: number, structure?: boolean, dues?: { now: number, monthly: number }, loan?: { rate: number, months: number }, loanDocs?: string, loanPct?: number, loanBase?: string }} a
 */
export function assessmentPlan(a) {
  const s = (a.dues ? DUES : STATES)[a.state] || {};
  const x = { up: a.dues ? riseOf(a.dues.now, a.dues.monthly) : 0, ...a, other: a.other || 0, budget: a.budget || 0, improvement: Boolean(a.improvement), docs: a.docs === 'vote' || a.docs === 'none' };
  /** @type {StateRule | null} */
  const st = s.rule?.(x) ?? null;
  const doc = a.docs === 'vote' ? { mode: /** @type {const} */ ('approve'), pct: a.docsPct || MAJORITY, base: a.docsBase === 'voting' ? /** @type {const} */ ('voting') : /** @type {const} */ ('all'), quorumPct: a.quorumPct || undefined } : null;
  // 文件说要投票：只有法条明说压过文件时才不用理；州法也要投票时取更严的那个。
  const fromDocs = Boolean(doc && !st?.overrides && !(st?.mode === 'approve' && !stricter(doc, { base: st.base, pct: st.pct || MAJORITY })));
  let rule = fromDocs && doc ? doc : st;
  // 借款：法条的一条、文件的一条，比现在这条更严就换成它。
  const loan = a.loan ? loanLaw(a).rule ?? null : null;
  const loanDoc = a.loan && a.loanDocs === 'vote' && !loan?.ownDocs ? { mode: /** @type {const} */ ('approve'), pct: a.loanPct || MAJORITY, base: a.loanBase === 'voting' ? /** @type {const} */ ('voting') : /** @type {const} */ ('all') } : null;
  const rank = { board: 0, reject: 1, approve: 2 };
  let lead = fromDocs ? 'docs' : 'law';
  for (const [r, who] of /** @type {const} */ ([[loan, 'loan'], [loanDoc, 'docs']])) if (r && (!rule || rank[r.mode] > rank[rule.mode] || (r.mode === 'approve' && rule.mode === 'approve' && stricter({ base: r.base, pct: r.pct }, { base: rule.base, pct: rule.pct || MAJORITY })))) { rule = { ...r, quorumPct: rule?.quorumPct }; lead = who; }
  const byDocs = lead === 'docs';
  const mode = rule?.mode ?? 'board';
  const applies = (e) => e && (!e.condo || a.kind === 'condo') && (!e.hoa || a.kind === 'hoa') && (!e.structure || a.structure);
  const e = applies(s.emergency) ? s.emergency : null;
  // 本来就由董事会定的，紧急时也能定；别的情形要法条或文件给了口子。
  const emergency = a.dues || a.loan ? null : e ? { needs: e.needs, law: e.law, only: e.only ?? '' } : a.docsEmergency || mode === 'board' ? { needs: 'majority', law: '', only: '' } : null;
  const d = applies(s.due) ? s.due : null;
  const min = Math.max(st?.min ?? 0, loan?.min ?? 0, st?.min || loan?.min ? 0 : 14, byDocs ? 10 : 0);
  const max = Math.min(st?.max ?? 60, loan?.max ?? 60);
  const own = Math.min(a.docsNotice || 0, max);
  const longer = own > min;
  return {
    mode, pct: rule?.pct ?? 0, base: rule?.base ?? 'all', quorumPct: rule?.quorumPct ?? 0,
    noticeMin: Math.max(min, own), noticeOwn: longer, noticeStated: Boolean(st?.min || loan?.min) && !fromDocs && !longer, noticeMax: max,
    noticeLaw: (loan?.min ?? 0) > (st?.min ?? 0) ? loan.law : st?.law ?? '',
    // voteLaw：门槛那句话引的法条；law、says 始终是摊派那条。
    voteLaw: lead === 'loan' ? loan.law : loan && loan.mode === 'reject' && mode === 'reject' && st?.law ? `${st.law}; ${loan.law}` : st?.law ?? '',
    law: st?.law ?? '', says: st?.says ?? '', named: st?.named !== false, fromDocs, byDocs, overrides: Boolean(st?.overrides),
    secret: Boolean(st?.secret) && !fromDocs, emergency,
    loan: Boolean(a.loan), loanSpend: Boolean(loan?.spend), byShare: Boolean(loan?.byShare && lead === 'loan'), paper: Boolean(loan?.paper),
    petition: !byDocs && mode === 'board' ? st?.petition ?? s.petition?.(x) ?? null : null, after: fromDocs ? '' : st?.after ?? '', dues: Boolean(a.dues),
    dueMin: d?.min ?? 0, dueMax: d?.max ?? 0, dueLump: Boolean(d?.lump), dueLaw: d?.law ?? '',
  };
}
/** @typedef {ReturnType<typeof assessmentPlan>} Plan */

/** 给董事看的一段：规则从哪来、我们没读到什么。 */
export function planNotes(a, p) {
  const out = [];
  if (p.byDocs) out.push(`Your documents ask for ${pctText(p.pct)} of ${p.base === 'all' ? 'all homes, so a home that does not vote counts against it' : 'the votes cast, so homes that do not vote are not counted'}.`);
  if (a.docs === 'vote') out.push('Read the exact words again before you send. “Of the owners”, “of the total votes” or “of the membership” means every home. “Of those present” or “of the votes cast” means only those who vote.');
  if (p.law) out.push(`State law (${p.law}): ${p.says}.${p.named ? '' : ' It does not name special assessments, so we use the same meeting because it is the safest route.'}`);
  if (!p.law) out.push(`We found no state law that sets ${p.dues ? 'an owner vote on dues or a limit on raising them' : p.loan ? 'an owner vote on special assessments' : 'an owner vote for this'} in ${a.state || 'your state'}, so your governing documents decide.`);
  if (p.fromDocs && a.state === 'Illinois' && p.law && !a.improvement && !p.dues) out.push('Illinois law lets the board adopt this itself, so ask a lawyer whether the vote in your documents still binds you. Until then we run the vote they ask for.');
  if (p.overrides && a.docs === 'vote') out.push('The statute says it applies even where the documents are stricter.');
  if (p.paper) out.push('The ballots have to be on paper, so owners print and sign theirs, and you record each one.');
  if (p.noticeOwn) out.push(`Your documents ask for ${p.noticeMin} days’ notice of the meeting, so we use that.`);
  if (a.state === 'New Jersey' && !p.dues && !p.loan && !p.emergency?.law) out.push('For corrective work on the building’s primary load-bearing system, the New Jersey board may assess without the owners’ consent, whatever the documents say, once a licensed engineer or architect has reported in writing what happens if it is put off (N.J.S.A. § 45:22A-45a). A leak that does not touch that structure is not covered.');
  if (p.secret) out.push('California requires a secret ballot run by an independent inspector (Civil Code § 5100(a)). Your inspector sends and counts the ballots, and you enter the totals here.');
  if (p.petition) out.push(`Owners with ${p.petition.pct} percent of the votes may ask in writing for a vote within ${p.petition.days} days after the board acts. The letter tells them so.`);
  if (a.state === 'Hawaii' && p.mode === 'approve') out.push('Without that majority, the emergency route needs a written board resolution that explains why, sent with the notice.');
  if (p.after) out.push(p.after);
  if (p.dues && p.dueMin) out.push(`The letter with the new amount goes out at least ${p.dueMin} days${p.dueMax ? ` and no more than ${p.dueMax} days` : ''} before the first payment (${p.dueLaw}).`);
  if (p.dues) out.push(summaryNote(a.state));
  if (p.loan) out.push(...loanNotes(a, p));
  if (p.dues ? p.law : hasStateRule(a.state)) out.push('Some of these laws leave out older or very small communities. If yours is one, your documents decide.');
  return out;
}
