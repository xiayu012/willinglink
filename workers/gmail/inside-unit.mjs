// 自己家里面（刷墙、换地板、厨房）业主能不能自己做主：各州公寓法怎么写（2026-12-23，r/HOA bx3856：12 户的公寓，
// 楼上董事嫌楼下换了硬地板吵，要在章程里加一条“室内颜色和材料不经全体业主书面同意不得改”）。
// 56 个辖区的结论在 law-sweeps/inside-unit.mjs（肯塔基、罗德岛、得州只读到大意、没读到原句，信里先不引）；这里只收读到条文的。四种写法：
//   alter：业主可以改造自己的单元，只要不伤结构、机电和支撑，但“受声明书约束”；
//   paint：业主对自己单元的内墙、天花、地面有粉刷装修的权利；
//   board：夏威夷，室内的非重大改动只要董事会批准，董事会不得不合理地不批；
//   finish：只写了油漆、墙纸、面层地板算单元的一部分，没写能不能改。
// 这些条文大多受声明书约束，所以信里照直写，并请对方指出是声明书哪一条在限制；不说限制无效。
// 多数是公寓法，有的只管某年以后建的公寓，信里请对方认为不适用时说明原因。纽约、印第安纳、蒙大拿等州的老式条文只禁止危及安全的工程，没给业主权利，不引。

const DECL = 'the declaration';
/** @type {Record<string, { kind: 'alter' | 'paint' | 'board' | 'finish', cite: string, mech?: boolean, docs?: string, also?: string }>} */
export const INSIDE = {
  Alabama: { kind: 'alter', cite: 'Alabama Code §35-8A-211(1)' },
  Alaska: { kind: 'alter', cite: 'Alaska Statutes §34.08.190(1)' },
  Arizona: { kind: 'alter', cite: 'A.R.S. §33-1221(A)(1)' },
  Arkansas: { kind: 'finish', cite: 'Arkansas Code §18-13-102(1)(B)', docs: 'the master deed or plans' },
  California: { kind: 'alter', cite: 'California Civil Code §4760(a)(1)', docs: 'the governing documents' },
  Colorado: { kind: 'alter', cite: 'C.R.S. §38-33.3-211(1)(a)' },
  Connecticut: { kind: 'alter', cite: 'Connecticut General Statutes §47-230(1)' },
  Delaware: { kind: 'alter', cite: '25 Del. C. §81-211(a)', also: 'It asks the owner to give the association written notice of the work first. This is that notice.' },
  'District of Columbia': { kind: 'alter', mech: false, cite: 'D.C. Code §42-1902.24(a)', docs: 'the condominium instruments' },
  Georgia: { kind: 'alter', mech: false, cite: 'O.C.G.A. §44-3-90(a)', docs: 'the condominium instruments' },
  Hawaii: { kind: 'board', cite: 'Hawaii Revised Statutes §514B-140(c)' },
  Idaho: { kind: 'paint', cite: 'Idaho Code §55-1509(d)' },
  Illinois: { kind: 'finish', cite: '765 ILCS 605/4.1(a)(2)', docs: 'the condominium instruments' },
  Kansas: { kind: 'finish', cite: 'K.S.A. §58-3102(a)' },
  Louisiana: { kind: 'alter', cite: 'La. R.S. §9:1122.113(1)' },
  Maine: { kind: 'alter', cite: '33 M.R.S. §1602-111(1)' },
  Maryland: { kind: 'alter', cite: 'Md. Code, Real Prop. §11-115(1)', docs: 'the declaration or bylaws' },
  Michigan: { kind: 'alter', mech: false, cite: 'MCL §559.147(1)', docs: 'the condominium documents' },
  Minnesota: { kind: 'alter', cite: 'Minnesota Statutes §515B.2-113(a)' },
  Mississippi: { kind: 'paint', cite: 'Mississippi Code §89-9-13(4)' },
  Missouri: { kind: 'alter', cite: 'RSMo §448.2-111(1)' },
  Nebraska: { kind: 'alter', cite: 'Nebraska Revised Statutes §76-848(1)' },
  Nevada: { kind: 'alter', cite: 'NRS §116.2111(1)(a)' },
  'New Hampshire': { kind: 'alter', mech: false, cite: 'RSA §356-B:30(I)', docs: 'the condominium instruments' },
  'New Mexico': { kind: 'alter', cite: 'NMSA §47-7B-11(A)' },
  'North Carolina': { kind: 'alter', cite: 'N.C.G.S. §47C-2-111(1)' },
  'North Dakota': { kind: 'paint', cite: 'N.D.C.C. §47-04.1-06(4)' },
  'Northern Mariana Islands': { kind: 'alter', cite: 'Public Law 3-86 §2-113(1)' },
  Ohio: { kind: 'paint', cite: 'Ohio Revised Code §5311.03(E)(1)' },
  Oregon: { kind: 'alter', cite: 'ORS §100.535(1)(a)', docs: 'the declaration or bylaws' },
  Pennsylvania: { kind: 'alter', cite: '68 Pa.C.S. §3213(1)' },
  Tennessee: { kind: 'alter', cite: 'Tenn. Code §66-27-311(1)' },
  Utah: { kind: 'finish', cite: 'Utah Code §57-8-7.2(2)(a)' },
  Vermont: { kind: 'alter', cite: '27A V.S.A. §2-111(1)' },
  Virginia: { kind: 'alter', mech: false, cite: 'Virginia Code §55.1-1931(A)', docs: 'the condominium instruments' },
  Washington: { kind: 'alter', cite: 'RCW §64.90.255(1)', docs: 'the governing documents' },
  'West Virginia': { kind: 'alter', cite: 'W. Va. Code §36B-2-111(1)' },
  Wisconsin: { kind: 'alter', cite: 'Wis. Stat. §703.13(5)(a)', docs: '' },
};

/** 信里的一段；没有条文的州返回 []。@param {string} state @param {{ notice?: boolean }} [o] notice：这封信本身就是动工前的书面通知（特拉华）。 @returns {string[]} */
export function insideLines(state, { notice = false } = {}) {
  const r = INSIDE[state];
  if (!r) return [];
  const docs = r.docs ?? DECL;
  const says = {
    alter: `Under ${r.cite}, a condominium unit owner may make improvements or alterations to their own unit that do not ${state === 'Wisconsin' ? 'impair the structure, lessen its support or create a nuisance that substantially affects other units' : `impair the structure${r.mech === false ? '' : ' or mechanical systems'} or lessen the building's support`}${docs ? `, subject to ${docs}` : ''}.${docs ? ` If you believe the documents limit this, please name the section of ${docs}.` : ''}`,
    paint: `Under ${r.cite}, ownership of a condominium unit includes the right to paint, tile, paper and otherwise refinish or decorate its inside surfaces, floors included.`,
    board: `Under ${r.cite}, a nonmaterial change inside a condominium unit needs the approval of the board, which may not unreasonably withhold it, and of other owners only if the declaration or bylaws require that.`,
    finish: `Under ${r.cite}, where walls, floors or ceilings are the boundaries of a condominium unit, the paint, wallpaper and finished flooring are part of the unit, unless ${docs} ${/ (instruments|plans)$/.test(docs) ? 'say' : 'says'} otherwise. If you believe ours ${/ (instruments|plans)$/.test(docs) ? 'do' : 'does'}, please name the section.`,
  }[r.kind];
  return [`${says}${notice && r.also ? ` ${r.also}` : ''} If you believe this law does not cover our community, please tell me why.`];
}
