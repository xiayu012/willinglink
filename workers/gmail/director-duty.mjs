// 董事替自己留底，也让别的董事不能装不知道（2026-12-23，读帖 r/HOA 1psig51：科罗拉多公寓，新董事提了换物业、2.5 万保险差额，
// 会议记录只写“某某提出了关切”，多数董事听物业老板的）。两条各州公司法都有的规矩，正好管这件事：
//   ASSENT：开会时在场、没把反对记下来，就算同意了这个决定。所以要当场请求记进会议记录，或会后马上交一张书面异议。
//   RELY：董事可以依靠别人给的数字，但明知有疑点还照用就不行。备忘录把疑点告诉了每一位董事，从那天起谁也不能说“物业这么报的”。
// 56 个辖区见 law-sweeps/director-assent.mjs、law-sweeps/director-reliance.mjs。这里只收读到条文原句的，多数只管注册成非营利公司的协会，
// 所以每句都带这个条件。只管违法分配的（德州、纽约、路易斯安那、俄克拉荷马）、只读到转述的（佛蒙特）都不写进信。
/** vote：条文写的是“投反对票”；minutes：写的是“异议记进会议记录或书面交出”。act：写在小区法里，不用公司这个条件。 */
export const ASSENT = {
  Arizona: { cite: 'A.R.S. §10-3824(E)' },
  Colorado: { cite: 'C.R.S. §7-128-205(5)' },
  Connecticut: { cite: 'Conn. Gen. Stat. §33-1099(d)' },
  'District of Columbia': { cite: 'D.C. Code §29-406.24(d)' },
  Florida: { cite: 'Fla. Stat. §617.0824(4)', vote: true },
  Georgia: { cite: 'O.C.G.A. §14-3-824(d)' },
  Illinois: { cite: '805 ILCS 105/108.65(b)' },
  Iowa: { cite: 'Iowa Code §504.825(4)' },
  Maryland: { cite: 'Md. Code, Corps. & Ass\'ns §2-410', aloud: true },
  Minnesota: { cite: 'Minn. Stat. §317A.251, subd. 3', vote: true },
  Mississippi: { cite: 'Miss. Code §79-11-263(3)' },
  'New Jersey': { cite: 'N.J.S.A. §15A:6-13' },
  'North Carolina': { cite: 'N.C. Gen. Stat. §55A-8-24(c)' },
  Ohio: { cite: 'Ohio Rev. Code §1702.55(E)', silent: true },
  Oregon: { cite: 'ORS §94.641 for planned communities and ORS §100.419 for condominiums', vote: true, act: true },
  Pennsylvania: { cite: '15 Pa.C.S. §514' },
  'South Carolina': { cite: 'S.C. Code §33-31-824(c)' },
  Tennessee: { cite: 'Tenn. Code §48-58-205(c)' },
  Utah: { cite: 'Utah Code §16-6a-816(5)' },
  Washington: { cite: 'RCW §24.03A.565(6)' },
  'West Virginia': { cite: 'W. Va. Code §31E-8-824(d)' },
};
export const RELY = {
  Arizona: 'A.R.S. §10-3830(C)',
  Arkansas: 'Ark. Code §4-33-830(c)',
  California: 'Cal. Corp. Code §7231(b)',
  Colorado: 'C.R.S. §7-128-401(3)',
  Connecticut: 'Conn. Gen. Stat. §33-1104(c)',
  'District of Columbia': 'D.C. Code §29-406.30',
  Florida: 'Fla. Stat. §617.0830(3)',
  Hawaii: 'HRS §414D-149(c)',
  Idaho: 'Idaho Code §30-30-618(3)',
  Indiana: 'Ind. Code §23-17-13-1(c)',
  Iowa: 'Iowa Code §504.831',
  Kentucky: 'KRS §273.215(4)',
  Maine: '13-B M.R.S. §717(2)',
  Maryland: 'Md. Code, Corps. & Ass\'ns §2-405.1(d)',
  Massachusetts: 'Mass. Gen. Laws ch. 180, §6C',
  Michigan: 'Mich. Comp. Laws §450.2541(3)',
  Minnesota: 'Minn. Stat. §317A.251, subd. 2(b)',
  Mississippi: 'Miss. Code §79-11-267(2)',
  Montana: 'Mont. Code §35-2-416(3)',
  Nebraska: 'Neb. Rev. Stat. §21-1986(c)',
  Nevada: 'Nev. Rev. Stat. §82.221(2)',
  'New Mexico': 'N.M. Stat. §53-8-25.1',
  'North Carolina': 'N.C. Gen. Stat. §55A-8-30(c)',
  'North Dakota': 'N.D. Cent. Code §10-33-45(3)',
  Ohio: 'Ohio Rev. Code §1702.30(D)(2)',
  Oregon: 'ORS §65.357(3)',
  Pennsylvania: '15 Pa.C.S. §5712(b)',
  'Rhode Island': 'R.I. Gen. Laws §7-6-22(d)',
  'South Carolina': 'S.C. Code §33-31-830(c)',
  Tennessee: 'Tenn. Code §48-58-301(c)',
  Virginia: 'Va. Code §13.1-870(B)',
  Washington: 'RCW §24.03A.495',
  'West Virginia': 'W. Va. Code §31E-8-830',
  Wisconsin: 'Wis. Stat. §181.0850',
};
const IF_CORP = 'If the association is incorporated as a nonprofit corporation, then under';
const key = (state) => String(state ?? '').trim();
const t = (x) => String(x ?? '').trim().replace(/\s+/g, ' ').replace(/[.\s]+$/, '');

/** 在场不反对就算同意：一句话；没有的州返回空。 */
export function assentLaw(state) {
  const r = /** @type {Record<string, { cite: string, vote?: boolean, aloud?: boolean, silent?: boolean, act?: boolean }>} */ (ASSENT)[key(state)];
  if (!r) return '';
  const unless = r.vote ? 'the director votes against it' : r.aloud ? 'the director says so at the meeting and the dissent is entered in the minutes or put in writing right away' : 'the director\'s dissent is entered in the minutes or given in writing';
  const who = r.silent ? 'a director who is at a meeting and does not vote is presumed to have voted for what the board does, unless a written dissent is filed' : `a director who is at a meeting when the board acts is treated as having agreed, unless ${unless}`;
  return `${r.act ? 'Under' : IF_CORP} ${r.cite}, ${who}.`;
}

/** 明知数字有疑点，就不能再说是照物业报的办：一句话；没有的州返回空。 */
export function relyLaw(state) {
  const cite = /** @type {Record<string, string>} */ (RELY)[key(state)];
  return cite ? `${IF_CORP} ${cite}, a director may rely on reports and figures from others, but not when the director knows something that makes relying on them unwarranted. With this memo, each of us knows that this figure is in question.` : '';
}

/** 表决没通过时交的书面异议：一张纸，散会前交给主持人和秘书。 */
export function dissentNote({ state = '', agenda = '', position = '', hoaName = '', name = '', role = '' } = {}) {
  const items = t(agenda).split(/\s*(?:;|\n)\s*/).filter(Boolean);
  const law = assentLaw(state);
  return [
    `To the presiding officer and the secretary${t(hoaName) ? `, ${t(hoaName)}` : ''}`,
    '',
    'I am a director and I was at today\'s board meeting. I do not agree with what the board decided on:',
    ...(items.length ? items : ['the matter in my memo to the board']).map((x, i) => `${i + 1}. ${x[0].toUpperCase()}${x.slice(1)}`),
    ...(t(position) ? ['', `My position: ${t(position)}.`] : []),
    '',
    'Please enter my dissent in the minutes of this meeting, with how each director voted, and attach this page and my memo to them. This page is also my written notice of dissent to the association.',
    ...(law ? ['', law] : []),
    '',
    'I will respect the board\'s decision and keep working with all of you. I am asking only that the record be complete.',
    '', ...[t(name), t(role) || 'Director'].filter(Boolean),
  ].join('\n');
}

/** 他是董事，而别的董事不同意或不理他：给物业的信不能写成“代表董事会”。 */
export const outvotedDirector = (said) => {
  const s = String(said ?? '');
  const onBoard = /\b(?:i'?m|i am|i'?ve been|as) (?:also |currently )?(?:a |an |the |on )?(?:new(?:er)? )?(?:the )?(?:(?:hoa|condo|association|minority) )*(?:board(?: member)?|director|secretary|treasurer)\b|\bmy (?:role|seat|position) (?:as a board member|on the board)\b/i.test(s);
  const alone = /\b(?:majority|rest of the board|other (?:board members|directors)|remaining (?:board members|directors))\b[^.]{0,90}\b(?:won'?t|will not|refus\w*|defer\w*|ignor\w*|declin\w*|no (?:response|reply|concern)|do(?:es)? not|don'?t|doesn'?t|side with|trust\w*)\b|\b(?:outvoted|the only (?:one|director|board member))\b/i.test(s);
  return onBoard && alone;
};
/** 物业报的数字跟董事会定过的对不上。 */
export const figureInDoubt = (said) => /\b(?:manage(?:r|ment)|property company)\b/i.test(String(said ?? '')) && /\b(?:deficit|shortfall|line item|budget|insurance line)\b/i.test(String(said ?? '')) && /\b(?:increased|raised|higher|discrepanc\w*|found|sudden(?:ly)?|changed)\b/i.test(String(said ?? ''));
