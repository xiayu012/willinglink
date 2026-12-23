/* 协会说“有没整改的违规（或欠费），不能参选、不能投票”时，本州的法律怎么说（2026-12-23，r/fuckHOA jkabef：选举前董事会给每个想参选的人开了几页违规单，当场又说还没来得及看整改照片）。
 * 56 个辖区逐个查过，结论在 law-sweeps.mjs；这里只收读到原句、而且帮得上业主的州，照条文的意思写，不多说一步。
 * 不收：路易斯安那（准许因违规停权）、内华达（准许因违规停投票）、佐治亚公寓（准许暂停投票权）、俄亥俄和特区（准许因欠费停投票）——条文站在协会那边或两边都不帮。
 * 协会类型不同、条文不同的，按 kind（hoa / condo）取；没说是哪种就用“如果是……”的写法。 */

/** @typedef {{ cite: string, url: string, law: string }} StandingLaw */

const vote = (/** @type {string} */ act, /** @type {string} */ cite, /** @type {string} */ rest) => `If this community is governed by ${act}, ${cite} lets the association suspend privileges of an owner who fails to pay an assessment, but ${rest}`;

const both = (/** @type {StandingLaw} */ x) => ({ hoa: x, condo: x });
/** @type {Record<string, { hoa?: StandingLaw, condo?: StandingLaw }>} */
export const STANDING_LAW = {
  Texas: { hoa: { cite: 'Tex. Prop. Code §209.0059(a) and §209.00591(a)', url: 'https://statutes.capitol.texas.gov/docviewer/?docName=PR.209.htm',
    law: 'If this association is governed by Texas Property Code chapter 209, a provision in a dedicatory instrument that would disqualify a property owner from voting in an election of board members is void (§209.0059(a)), and, apart from the exceptions that section lists, so is a provision that restricts a property owner\'s right to run for the board (§209.00591(a)).' } },
  Minnesota: both({ cite: 'Minn. Stat. §515B.3-110(a)', url: 'https://www.revisor.mn.gov/statutes/2025/cite/515B/full',
    law: 'If this is a common interest community governed by Minnesota Statutes chapter 515B, §515B.3-110(a) makes void any provision that restricts an owner\'s right to vote because of nonpayment of assessments or a purported violation of the governing documents.' }),
  Pennsylvania: {
    hoa: { cite: '68 Pa.C.S. §5302(a)(11)', url: 'https://www.legis.state.pa.us/WU01/LI/LI/CT/HTM/68/00.053..HTM',
      law: 'If this is a planned community governed by 68 Pa.C.S. chapter 53, §5302(a)(11) lets an association suspend an owner\'s right to vote or to serve on the board only after notice and an opportunity to be heard, and only for a period during which assessments are delinquent or violations remain uncured.' },
    condo: { cite: '68 Pa.C.S. §3302(a)(11)', url: 'https://www.legis.state.pa.us/WU01/LI/LI/CT/HTM/68/00.033..HTM',
      law: 'If this is a condominium governed by 68 Pa.C.S. chapter 33, §3302(a)(11) lets an association suspend an owner\'s right to vote or to serve on the board only after notice and an opportunity to be heard, and only for a period during which assessments are delinquent or violations remain uncured.' } },
  Maryland: {
    hoa: { cite: 'Md. Code, Real Prop. §11B-111.10(b)', url: 'https://mgaleg.maryland.gov/mgawebsite/Laws/StatuteText?article=grp&section=11B-111.10',
      law: 'Unless the declaration or bylaws say otherwise, Md. Code, Real Prop. §11B-111.10(b) does not let a homeowners association suspend voting, or infringe on any other right of an owner, for a rule violation until it has followed that section\'s steps, which start with a written demand that allows at least 15 days to fix a continuing violation.' },
    condo: { cite: 'Md. Code, Real Prop. §11-113(b)', url: 'https://mgaleg.maryland.gov/mgawebsite/Laws/StatuteText?article=grp&section=11-113',
      law: 'Unless the declaration or bylaws say otherwise, Md. Code, Real Prop. §11-113(b) does not let a condominium suspend voting, or infringe upon any other right of an owner, for a rule violation until it has followed that section\'s steps, which start with a written demand.' } },
  Georgia: { hoa: { cite: 'O.C.G.A. §44-3-223', url: 'https://www.hopb.co/georgia-property-owners-association-act-title-44-chapter-3-article-6',
    law: 'If this community is governed by the Georgia Property Owners\' Association Act, O.C.G.A. §44-3-223 provides that fines do not impact voting rights and that voting rights may be suspended for failure to pay regular and special assessments, but not in board elections for unpaid fines.' } },
  California: both({ cite: 'Cal. Civ. Code §5105', url: 'https://www.hopb.co/california-davis-stirling-common-interest-development-act',
    law: 'Under California Civil Code §5105(h)(1), election rules must prohibit denying a ballot to a member for any reason other than not being a member when ballots are distributed. §5105(b) to (d) list the reasons a candidate may be disqualified. An open violation is not on that list, and §5105(d) does not allow it for unpaid fines. Under §5105(e), nobody may be disqualified without first having the opportunity for internal dispute resolution.' }),
  'New Jersey': both({ cite: 'N.J.S.A. 45:22A-23(r)', url: 'https://www.hopb.co/new-jersey-planned-real-estate-development-full-disclosure-act-predfda-chapter-45-22a-21',
    law: 'If this association is governed by New Jersey\'s Planned Real Estate Development Full Disclosure Act, N.J.S.A. 45:22A-23(r) defines "good standing", for voting and for running for the board, by whether charges lawfully assessed are paid. It does not mention open violations. An owner with a pending dispute over a charge, raised through dispute resolution or in court, is in good standing.' }),
  Connecticut: both({ cite: 'Conn. Gen. Stat. §47-244(a)(19)', url: 'https://www.cga.ct.gov/current/pub/chap_828.htm',
    law: vote('the Connecticut Common Interest Ownership Act', '§47-244(a)(19)', 'it may not suspend the right to vote or prevent the owner from seeking election as a director, even then.') }),
  Vermont: both({ cite: '27A V.S.A. §3-102(a)(18)', url: 'https://legislature.vermont.gov/statutes/fullchapter/27A/003',
    law: vote('Vermont\'s Uniform Common Interest Ownership Act', '27A V.S.A. §3-102(a)(18)', 'it may not suspend the right to vote or prevent the owner from seeking election as a director, even then.') }),
  Washington: both({ cite: 'RCW §64.90.405(2)(x)', url: 'https://app.leg.wa.gov/RCW/default.aspx?cite=64.90&full=true',
    law: vote('chapter 64.90 RCW', '§64.90.405(2)(x)', 'it may not suspend the right to vote, even then.') }),
  Kansas: both({ cite: 'K.S.A. §58-4608(a)(6)', url: 'https://ksrevisor.gov/statutes/chapters/ch58/058_046_0008.html',
    law: vote('the Kansas Uniform Common Interest Owners Bill of Rights Act', 'K.S.A. §58-4608', 'it may not suspend the right to vote, except on issues of assessments and fees.') }),
  Delaware: both({ cite: '25 Del. C. §81-302(a)(11)', url: 'https://www.hopb.co/delaware-uniform-common-interest-ownership-act-title-25-chapter-81',
    law: vote('the Delaware Uniform Common Interest Ownership Act', '25 Del. C. §81-302(a)(11)', 'not the right to vote on a matter submitted to the owners.') }),
  Indiana: { hoa: { cite: 'Ind. Code §32-25.5-3-7', url: 'https://iga.in.gov/ic/2026/Title_32/Article_25.5.pdf',
    law: 'If this is a homeowners association governed by Indiana Code article 32-25.5, §32-25.5-3-7 does not let it suspend a member\'s voting rights for unpaid assessments unless the governing documents provide for it and the assessments are more than six months delinquent.' } },
  Florida: {
    hoa: { cite: 'Fla. Stat. §720.306(9) and §720.305(4)', url: 'https://www.flsenate.gov/Laws/Statutes/2026/Chapter720/All',
      law: 'If this is a homeowners\' association governed by Florida Statutes chapter 720, §720.306(9)(a) makes all members eligible to serve on the board except as §720.306(9)(b) provides. That paragraph names money owed to the association and certain felony convictions, not an open violation. §720.305(4) allows voting rights to be suspended for money more than 90 days delinquent.' },
    condo: { cite: 'Fla. Stat. §718.303(5)', url: 'https://flsenate.gov/Laws/Statutes/2026/Chapter718/All',
      law: 'If this is a condominium governed by Florida Statutes chapter 718, §718.303(5) allows voting rights to be suspended for money owed only when it is more than $1,000 and more than 90 days delinquent, with proof given to the owner 30 days before.' } },
};

/** @param {string} state @param {string} [kind] 'hoa' | 'condo' | ''，不知道时两种都给 @returns {StandingLaw[]} */
export function standingLaw(state, kind = '') {
  const x = /** @type {Record<string, { hoa?: StandingLaw, condo?: StandingLaw }>} */ (STANDING_LAW)[state];
  if (!x) return [];
  const pick = kind === 'hoa' ? [x.hoa] : kind === 'condo' ? [x.condo] : [x.hoa, x.condo];
  return [...new Set(pick)].filter((/** @type {any} */ v) => !!v);
}
