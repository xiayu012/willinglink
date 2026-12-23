/* 任期到了没人接，和空出来的席位谁能补（2026-12-23，r/HOA 1wu0ry6：南卡，唯一做事的财务说任期满就走，没人肯接）。
 * 各州逐条读原文，56 个辖区的结果在 law-sweeps/term-ends-no-successor.mjs 和 law-sweeps/fill-empty-seat.mjs。
 * 两件事都只是默认规则：条文自己写着章程可以另定，而且多数写在非营利公司法里，协会不是公司就不适用，所以句子里都带着这两个条件。 */

/** 任期满了、接替的人还没选出来，董事仍然在任。 */
export const HOLD = {
  Alabama: 'Ala. Code §10A-3-2.09', Alaska: 'AS §10.20.096', Arizona: 'A.R.S. §10-3805(E)', Arkansas: 'Ark. Code §4-33-805(d)',
  California: 'Cal. Corp. Code §7220(b)', Colorado: 'C.R.S. §7-128-105(5)', Connecticut: 'Conn. Gen. Stat. §33-1085(e)', Delaware: '8 Del. C. §141(b)',
  'District of Columbia': 'D.C. Code §29-406.05(d)', Florida: 'Fla. Stat. §617.0806', Georgia: 'O.C.G.A. §14-3-805(d)', Guam: '18 GCA §2202',
  Hawaii: 'HRS §414D-135(d)', Idaho: 'Idaho Code §30-30-605(4)', Illinois: '805 ILCS 105 §108.10(d)', Indiana: 'Ind. Code §23-17-12-5(d)',
  Iowa: 'Iowa Code §504.805(4)', Kansas: 'K.S.A. §17-6301(b)', Kentucky: 'KRS §273.211(3)', Louisiana: 'La. R.S. §12:224(B)', Maine: '13-B M.R.S. §702(3)',
  Maryland: 'Md. Code, Corps. & Ass\'ns §2-405(a)', Michigan: 'MCL §450.2505(4)', Minnesota: 'Minn. Stat. §317A.207', Mississippi: 'Miss. Code §79-11-239(4)',
  Missouri: 'RSMo §355.331(4)', Montana: 'MCA §35-2-419(4)', Nebraska: 'Neb. Rev. Stat. §21-1972(d)', Nevada: 'NRS §82.301', 'New Jersey': 'N.J.S.A. §15A:6-3',
  'New Mexico': 'NMSA §53-8-18(C)', 'New York': 'N-PCL §703(c)', 'North Carolina': 'N.C.G.S. §55A-8-05(d)', 'North Dakota': 'N.D.C.C. §10-33-30(1)',
  Ohio: 'R.C. §1702.28(A)', Oklahoma: '18 O.S. §1027', Oregon: 'ORS §65.314(4)', Pennsylvania: '15 Pa.C.S. §5724(a)', 'Puerto Rico': 'Ley 164-2009, art. 4.01(B)',
  'Rhode Island': 'R.I. Gen. Laws §7-6-23(c)', 'South Carolina': 'S.C. Code §33-31-805(d)', 'South Dakota': 'SDCL §47-23-17', Tennessee: 'Tenn. Code §48-58-105(d)',
  Texas: 'Tex. Bus. Orgs. Code §22.208(b)', 'U.S. Virgin Islands': '13 V.I.C. §63', Utah: 'Utah Code §16-6a-805(5)', Vermont: '11B V.S.A. §8.05(d)',
  Virginia: 'Va. Code §13.1-857', Washington: 'RCW §24.03A.515(6)', 'West Virginia': 'W. Va. Code §31E-8-806(e)', Wisconsin: 'Wis. Stat. §181.0805(4)', Wyoming: 'Wyo. Stat. §17-19-805(d)',
};

/** 空席可以由还在任的董事过半数补上，人数不到法定人数也行。伊利诺伊、罗得岛、美属萨摩亚的条文没提法定人数，加州多一道手续，单列在下面。 */
export const FILL = {
  Alabama: 'Ala. Code §10A-3-2.10(a)', Alaska: 'AS §10.20.101', Arizona: 'A.R.S. §10-3811(A)', Arkansas: 'Ark. Code §4-33-811(a)', California: 'Cal. Corp. Code §7224(a)',
  Colorado: 'C.R.S. §7-128-110(1)', Connecticut: 'Conn. Gen. Stat. §33-1091(a)', Delaware: '8 Del. C. §223(a)', 'District of Columbia': 'D.C. Code §29-406.10(a)',
  Florida: 'Fla. Stat. §617.0809(1)', Georgia: 'O.C.G.A. §14-3-811(a)', Hawaii: 'HRS §414D-141(a)', Idaho: 'Idaho Code §30-30-610(1)', Illinois: '805 ILCS 105 §108.30',
  Indiana: 'Ind. Code §23-17-12-14(a)', Iowa: 'Iowa Code §504.811(1)', Kansas: 'K.S.A. §17-6513(a)', Kentucky: 'KRS §273.213(1)', Louisiana: 'La. R.S. §12:224(E)(3)',
  Maine: '13-B M.R.S. §703(1)', Maryland: 'Md. Code, Corps. & Ass\'ns §2-407(b)', Michigan: 'MCL §450.2515a(1)', Minnesota: 'Minn. Stat. §317A.227(a)',
  Mississippi: 'Miss. Code §79-11-251(1)', Missouri: 'RSMo §355.361(1)', Montana: 'MCA §35-2-424(1)', Nebraska: 'Neb. Rev. Stat. §21-1978(a)', Nevada: 'NRS §82.296(4)',
  'New Jersey': 'N.J.S.A. §15A:6-5(a)', 'New Mexico': 'NMSA §53-8-19(A)', 'New York': 'N-PCL §705(a)', 'North Carolina': 'N.C.G.S. §55A-8-11(a)', 'North Dakota': 'N.D.C.C. §10-33-38(1)',
  Ohio: 'R.C. §1702.32', Oklahoma: '18 O.S. §1068(A)', Oregon: 'ORS §65.334(1)', Pennsylvania: '15 Pa.C.S. §5725(c)', 'Rhode Island': 'R.I. Gen. Laws §7-6-24(a)',
  'South Carolina': 'S.C. Code §33-31-811(a)', 'South Dakota': 'SDCL §47-23-19', Tennessee: 'Tenn. Code §48-58-111(a)', Texas: 'Tex. Bus. Orgs. Code §22.212(a)',
  Utah: 'Utah Code §16-6a-810(1)', Vermont: '11B V.S.A. §8.11(a)', Virginia: 'Va. Code §13.1-862', Washington: 'RCW §24.03A.535(1)', 'West Virginia': 'W. Va. Code §31E-8-811(a)',
  Wisconsin: 'Wis. Stat. §181.0811(1)', Wyoming: 'Wyo. Stat. §17-19-811(a)', 'American Samoa': 'A.S.C.A. §30.0141(c)',
};
const NO_QUORUM_WORDS = ['Illinois', 'Rhode Island', 'American Samoa'];

/** @param {string} state */
export const fillLaw = (state) => {
  const cite = /** @type {Record<string, string>} */ (FILL)[state];
  if (!cite) return '';
  const how = state === 'California' ? 'If too few are left for a quorum, they can do it by a majority at a meeting called with notice or by everyone\'s written consent, and a sole remaining director can do it alone'
    : NO_QUORUM_WORDS.includes(state) ? '' : 'A majority of those left is enough, even if too few are left for a quorum';
  return `Unless the bylaws say otherwise, the directors still in office can fill an empty seat when the association is a nonprofit corporation (${cite}).${how ? ` ${how}.` : ''}`;
};
/** @param {string} state */
export const holdLaw = (state) => {
  const cite = /** @type {Record<string, string>} */ (HOLD)[state];
  if (!cite) return '';
  const until = state === 'Illinois' ? 'until the next meeting that elects directors' : 'until someone is chosen to follow';
  return `When a term ends in ${state === 'District of Columbia' ? 'D.C.' : state}, a director of a nonprofit corporation normally stays in office ${until}, unless the association's documents say otherwise (${cite}). That is why the letter gives a last day.`;
};
