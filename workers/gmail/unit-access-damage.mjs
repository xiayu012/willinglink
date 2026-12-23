// 为了修公共部位进了业主家里、把里面弄坏（拆墙板、刷漆），谁负责修好（2026-12-23，r/HOA cz6psg：协会请的屋顶公司为找漏水拆了卧室墙板，账单却寄给业主）。
// 统一公寓法一系的州写得很直：协会有责任的，协会要及时修好。56 个辖区查过，结论在 law-sweeps.mjs；这里只收读到原句的。
// 都带条件写（“由这部法管的小区”“协会有责任的”），不说“协会一定要付”：章程可以另有分工，所以信里同时请对方引出章程原句。
// 不收夏威夷（§514B-137 明写协会不负责恢复饰面）；不收北马里亚纳（只读到 1983 年公法的扫描件，没读到现行编号）。
// kind：condo 只管公寓，hoa 只管独栋和联排小区，both 都管。佛蒙特、华盛顿等州老小区可能归旧法，所以都写成“如果由这部法管”。
const RULE = 'if a home is entered for work on the common elements and damaged, the association, where it is responsible for the damage, is liable for its prompt repair';
const AGENT = 'if an agent of the association damages a home while acting for it, the association is liable to repair the damage or reimburse the owner';
const UTAH = 'an association is liable to repair, within a reasonable time, damage it causes to a home it uses to reach the common areas';

/** @type {Record<string, { kind: 'condo' | 'hoa' | 'both', cite: string, rule?: string }[]>} */
const STATES = {
  Alabama: [{ kind: 'condo', cite: 'Alabama Code §35-8A-307(a)' }],
  Alaska: [{ kind: 'both', cite: 'AS §34.08.380(a)' }],
  Arizona: [{ kind: 'condo', cite: 'A.R.S. §33-1247(A)' }],
  Colorado: [{ kind: 'both', cite: 'C.R.S. §38-33.3-307(1)', rule: 'if a home is entered for work on the common elements and damaged, the association, where it is responsible, is liable for the cost of prompt repair' }],
  Connecticut: [{ kind: 'both', cite: 'Connecticut General Statutes §47-249(a)' }],
  Delaware: [{ kind: 'both', cite: '25 Del. C. §81-307(a)' }],
  'District of Columbia': [{ kind: 'condo', cite: 'D.C. Code §42-1903.07' }],
  Georgia: [{ kind: 'condo', cite: 'O.C.G.A. §44-3-105', rule: 'if a home is entered for work on the common elements and damaged, the association is liable for the prompt repair of damage it causes, whether by itself or through agents, employees or others' }],
  Kentucky: [{ kind: 'condo', cite: 'KRS §381.9175' }, { kind: 'hoa', cite: 'KRS §381.789', rule: 'damage to a home caused by access for the association\'s work is the responsibility of the association or its agent, and the association is liable for its prompt repair' }],
  Maine: [{ kind: 'condo', cite: '33 M.R.S. §1603-107(a)' }],
  Maryland: [{ kind: 'condo', cite: 'Real Property §11-125(e)(3)', rule: 'if a unit is entered for investigation or repair and damaged, the council of unit owners is liable for the prompt repair' }],
  Minnesota: [{ kind: 'both', cite: 'Minnesota Statutes §515B.3-107(a)', rule: 'damage to a home resulting from the association\'s acts is the association\'s responsibility' }],
  Missouri: [{ kind: 'condo', cite: 'RSMo §448.3-107' }],
  Nebraska: [{ kind: 'condo', cite: 'Neb. Rev. Stat. §76-865(a)' }],
  Nevada: [{ kind: 'both', cite: 'NRS §116.3107(1)' }],
  'New Hampshire': [{ kind: 'condo', cite: 'RSA §356-B:41' }],
  'New Mexico': [{ kind: 'condo', cite: 'NMSA §47-7C-7(A)' }],
  'North Carolina': [{ kind: 'condo', cite: 'N.C. Gen. Stat. §47C-3-107(c)', rule: AGENT }, { kind: 'hoa', cite: 'N.C. Gen. Stat. §47F-3-107(c)', rule: AGENT }],
  Ohio: [{ kind: 'hoa', cite: 'Ohio Revised Code §5312.08(B)' }],
  Pennsylvania: [{ kind: 'condo', cite: '68 Pa.C.S. §3307(a)' }, { kind: 'hoa', cite: '68 Pa.C.S. §5307(a)' }],
  'Rhode Island': [{ kind: 'condo', cite: 'R.I. Gen. Laws §34-36.1-3.07(a)' }],
  Tennessee: [{ kind: 'condo', cite: 'Tenn. Code §66-27-407(a)', rule: 'if a home is entered for work on the common elements and damaged, the association, where it is responsible, is liable for the cost of prompt repair that the property insurance required by the declaration does not cover' }],
  Texas: [{ kind: 'condo', cite: 'Texas Property Code §82.107(a)' }],
  Utah: [{ kind: 'condo', cite: 'Utah Code §57-8-7(9)', rule: UTAH }, { kind: 'hoa', cite: 'Utah Code §57-8a-224(4)', rule: UTAH }],
  Vermont: [{ kind: 'both', cite: '27A V.S.A. §3-107' }],
  Virginia: [{ kind: 'condo', cite: 'Virginia Code §55.1-1955(A)' }],
  Washington: [{ kind: 'both', cite: 'RCW §64.90.440(3)' }],
  'West Virginia': [{ kind: 'both', cite: 'W. Va. Code §36B-3-107(a)' }],
};
export const ACCESS_STATES = Object.keys(STATES);

/** 信里的一段：这个州没有，或只管另一种小区，就是空串。 */
export function accessLine(/** @type {string} */ state, condo = false) {
  const laws = Object.hasOwn(STATES, state) ? STATES[state] : [];
  const law = laws.find((l) => l.kind === 'both' || l.kind === (condo ? 'condo' : 'hoa'));
  return law ? `If this community is governed by ${law.cite}, that law says that ${law.rule || RULE}.` : '';
}
