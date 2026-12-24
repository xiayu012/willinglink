// 董事会选举凑票用的规则（2026-12-23，起因 Reddit 1fs6vw1：佛州 HOA 七年同一批董事，开会人数不够，得再开一次，并允许委托票）。
// 每个州分 HOA 和公寓两列：能不能用委托票选董事、委托票上法律要求写什么、什么时候交、开会最低人数的州默认值、人数不够会怎样。
// 2026-12-22/23 逐条读过原文（来源网址见 law-sweeps.mjs 同名记录）。章程写了别的数字，多数州以章程为准，所以发起人口头告诉我们章程的数，就用他的。
// vote：proxy = 可以用委托票；ballot = 选董事不许用委托票，改催大家寄选票；bylaws = 章程写了允许才行，发起人回 PROXIES YES 才发委托票。
// 没读到专门规则的州（美属维尔京、美属萨摩亚，和少数州的一列）只说“看章程”，不编数字。
import { addDays } from './fine-dispute.mjs';

const TWENTY = { pct: 20 };
const TENTH = { pct: 10 };
const THIRD = { pct: 100 / 3, label: 'one-third' };
const OVER_THIRD = { pct: 100 / 3, over: true, label: 'more than one-third' };
const MAJORITY = { pct: 50, over: true, label: 'more than half' };
const quorum = (q, cite, more = {}) => ({ ...q, cite, ...more });
const r = (cite, q = null, more = {}) => ({ vote: 'proxy', cite, quorum: q, ...more });
const ballot = (cite, q = null, more = {}) => ({ vote: 'ballot', cite, quorum: q, ...more });
const ifBylaws = (cite, q = null, more = {}) => ({ vote: 'bylaws', cite, quorum: q, ...more });
const both = (x) => ({ hoa: x, condo: x });
const NONE = { vote: 'proxy', cite: '', quorum: null, unread: true };

const CAP = (n) => `A person holding proxies that do not say how to vote may not cast more than ${n}% of the votes with them, so ask owners to mark their choice on the form.`;
const HALVES = 'If too few owners come, the meeting can be adjourned to a later date, and the number needed is then cut in half.';
const NJ_NOTICE = 'NOTICE: Giving this proxy is voluntary. You may revoke it at any time before the vote. Absentee ballots are available.';

export const ELECTION_VOTE_RULES = {
  Alabama: { hoa: r('Ala. Code §10A-3-2.05', quorum(TENTH, 'Ala. Code §10A-3-2.06')), condo: r('Ala. Code §35-8A-310', quorum(TWENTY, 'Ala. Code §35-8A-309')) },
  Alaska: both(r('AS §34.08.410', quorum(TWENTY, 'AS §34.08.400'))),
  'American Samoa': both(NONE),
  Arizona: {
    hoa: ballot('A.R.S. §33-1812', quorum(TENTH, 'A.R.S. §10-3722'), { ballotNote: 'After the developer no longer controls the board, owners may not vote by proxy. The association must offer absentee ballots and let owners vote in person.' }),
    condo: ballot('A.R.S. §33-1250', quorum(TENTH, 'A.R.S. §10-3722'), { ballotNote: 'After the developer no longer controls the board, owners may not vote by proxy. The association must offer absentee ballots and let owners vote in person.' }),
  },
  Arkansas: both(r('Ark. Code §4-33-724', quorum(TENTH, 'Ark. Code §4-33-722'))),
  California: both(ballot('Cal. Civ. Code §5130', quorum(THIRD, 'Cal. Corp. Code §7512(a)'), {
    ballotNote: 'Directors are elected by secret ballot. A proxy cannot be used in place of a ballot.',
    failed: 'If too few ballots come in, the meeting can be reconvened at least 20 days later, and then 20% is enough unless your governing documents set a lower number (Cal. Civ. Code §5115(d)(2)).',
  })),
  Colorado: both(r('C.R.S. §38-33.3-310', quorum(TWENTY, 'C.R.S. §38-33.3-309'))),
  Connecticut: both(r('C.G.S. §47-252', quorum(TWENTY, 'C.G.S. §47-251'), { directed: true, tip: CAP(15) })),
  Delaware: both(r('25 Del. C. §81-310', quorum(TWENTY, '25 Del. C. §81-309'))),
  'District of Columbia': {
    hoa: r('D.C. Code §29-405.22'),
    condo: r('D.C. Code §42-1903.05', quorum(OVER_THIRD, 'D.C. Code §42-1903.04', { over: false, label: '33⅓%' }), { witness: true, fresh: true, tip: 'The signature must be witnessed by someone who signs with their full name and address.' }),
  },
  Florida: {
    hoa: r('Fla. Stat. §720.306(8)(a)', quorum({ pct: 30 }, 'Fla. Stat. §720.306(1)(a)', { cap: true }), {
      needsPlace: true, days: 90,
      tip: 'The form must be dated and signed and must state the date, time and place of the meeting.',
      failed: 'A signed proxy still counts when the same meeting is lawfully adjourned and continued within 90 days of its first date.',
    }),
    condo: ballot('Fla. Stat. §718.112(2)(b)2', quorum(TWENTY, 'Fla. Stat. §718.112(2)(d)4', { fixed: true, what: 'ballots' }), { ballotNote: 'Condo directors are elected by ballot, never by proxy, and nobody else may vote your ballot for you. At least 20% of eligible voters must cast one or the election does not count.' }),
  },
  Georgia: { hoa: r('O.C.G.A. §44-3-224', quorum(OVER_THIRD, 'O.C.G.A. §44-3-228')), condo: r('O.C.G.A. §44-3-79(c)', quorum(OVER_THIRD, 'O.C.G.A. §44-3-103')) },
  Guam: both(r('18 GCA §2207', quorum(MAJORITY, '18 GCA §2207'))),
  Hawaii: {
    hoa: r('HRS §421J-4', null, { dueDays: 4, printed: true, tip: 'The signed form must reach the secretary or the managing agent by 4:30 p.m. on the second business day before the meeting.' }),
    condo: r('HRS §514B-123', null, { dueDays: 4, printed: true, tip: 'The signed form must reach the secretary or the managing agent by 4:30 p.m. on the second business day before the meeting.' }),
  },
  Idaho: { hoa: r('Idaho Code §55-3204B', quorum(TENTH, 'Idaho Code §30-30-511'), { tip: 'In a community of 20 or more homes, one owner may not hold proxies for more than half of the votes. Split them between two people if you get that many.' }), condo: r('Idaho Code §30-30-513', quorum(TENTH, 'Idaho Code §30-30-511')) },
  Illinois: {
    hoa: ballot('765 ILCS 160 §1-25(i)', quorum(TWENTY, '765 ILCS 160 §1-40'), { ballotNote: 'Members may not vote by proxy in board elections. The association issues ballots.' }),
    condo: r('765 ILCS 605 §18(b)(9)', quorum(TWENTY, '765 ILCS 605 §18(b)'), { tip: 'If your association adopted voting by ballot (a rule passed at least 120 days before the election, or your declaration or bylaws), proxies cannot be used. Then reply PROXIES NO and we switch everyone to ballots.' }),
  },
  Indiana: {
    hoa: r('Ind. Code §32-25.5-3-10', quorum(TENTH, 'Ind. Code §23-17-11-4'), { perjury: true, tip: 'The form is void without the owner\'s name and address, the name of the person holding it, the date given, the meeting date, a signature, and the statement under penalty of perjury. Ours has all of them.', failed: 'If too few owners come, the current directors stay until new ones are elected (Ind. Code §32-25.5-3-11).' }),
    condo: r('Ind. Code §23-17-11-6', quorum(TENTH, 'Ind. Code §23-17-11-4')),
  },
  Iowa: both(r('Iowa Code §504.715', quorum(TENTH, 'Iowa Code §504.713'))),
  Kansas: both(r('K.S.A. §58-4614', quorum(TWENTY, 'K.S.A. §58-4613'), { directed: true, fresh: true, tip: CAP(15) })),
  Kentucky: { hoa: r('KRS §381.792', quorum(TENTH, 'KRS §381.792')), condo: r('KRS §273.201', quorum(TENTH, 'KRS §273.203')) },
  Louisiana: { hoa: r('La. R.S. §9:1141.28', quorum(TWENTY, 'La. R.S. §9:1141.27'), { fresh: true, tip: 'The proxy takes effect when the association receives it, so hand it in before the meeting starts.' }), condo: r('La. R.S. §12:232') },
  Maine: { hoa: r('13-B M.R.S. §604', quorum(TENTH, '13-B M.R.S. §605')), condo: r('33 M.R.S. §1603-110', quorum(TWENTY, '33 M.R.S. §1603-109')) },
  Maryland: {
    hoa: r('Md. Real Prop. §11B-113.6', null, { failed: 'If too few owners come and the notice warned about it, those present can vote to hold an additional meeting at least 15 days later, where whoever comes is enough (Md. Real Prop. §11B-111(6)).' }),
    condo: r('Md. Real Prop. §11-109(c)', quorum({ pct: 25 }, 'Md. Real Prop. §11-109(c)'), { directed: true, mustDirect: true, tip: 'A proxy that does not name the candidates can only count toward the number of owners needed. It cannot vote for directors.', failed: 'If too few owners come and the notice warned about it, those present can vote to hold an additional meeting at least 15 days later, where whoever comes is enough.' }),
  },
  Massachusetts: both(r('M.G.L. c. 180 §6A', null, { fresh: true })),
  Michigan: both(r('MCL §450.2421', quorum(MAJORITY, 'MCL §450.2415'))),
  Minnesota: both(ifBylaws('Minn. Stat. §515B.3-110', quorum({ pct: 20, over: true, label: 'more than 20%' }, 'Minn. Stat. §515B.3-109'))),
  Mississippi: both(r('Miss. Code §79-11-221', quorum(TENTH, 'Miss. Code §79-11-217'))),
  Missouri: { hoa: r('Mo. Rev. Stat. §355.291', quorum(TENTH, 'Mo. Rev. Stat. §355.281')), condo: r('Mo. Rev. Stat. §448.3-110', quorum(TWENTY, 'Mo. Rev. Stat. §448.3-109')) },
  Montana: both(r('Mont. Code §35-2-539', quorum(TENTH, 'Mont. Code §35-2-537'))),
  Nebraska: { hoa: r('Neb. Rev. Stat. §21-1963', quorum(TENTH, 'Neb. Rev. Stat. §21-1961')), condo: r('Neb. Rev. Stat. §76-868', quorum({ pct: 35 }, 'Neb. Rev. Stat. §76-867')) },
  Nevada: both(ballot('NRS §116.311', { pct: 0, none: true, cite: 'NRS §116.31034' }, { ballotNote: 'Directors are elected by secret ballot mailed to every owner, with at least 15 days to return it. Proxies cannot be used.' })),
  'New Hampshire': {
    hoa: NONE,
    condo: r('RSA §356-B:39', quorum(THIRD, 'RSA §356-B:38', { label: '33⅓%' }), { boardForm: true, fresh: true, tip: 'Use only the numbered proxy form the board sends with its notice; other forms are thrown out. One person may hold proxies for at most 10% of the votes cast (in a building of 20 or fewer units: less than half), so name several people.', failed: 'If too few owners come to an annual meeting, it must be rescheduled within 60 days (RSA §356-B:38).' }),
  },
  'New Jersey': both(r('N.J.S.A. §45:22A-45.2', null, { notice: NJ_NOTICE, tip: 'Proxies may be used for a board election only if absentee ballots are available too.' })),
  'New Mexico': { hoa: r('NMSA §47-16-9', null, { fresh: true, tip: 'Nobody may be paid to collect proxies.' }), condo: r('NMSA §47-7C-10', quorum(TWENTY, 'NMSA §47-7C-9')) },
  'New York': both(r('N.Y. N-PCL §609', quorum(MAJORITY, 'N.Y. N-PCL §608'))),
  'North Carolina': { hoa: r('N.C.G.S. §47F-3-110', quorum(TENTH, 'N.C.G.S. §47F-3-109'), { failed: HALVES }), condo: r('N.C.G.S. §47C-3-110', quorum(TWENTY, 'N.C.G.S. §47C-3-109'), { failed: HALVES }) },
  'North Dakota': both(ifBylaws('N.D.C.C. §10-33-77', quorum(TENTH, 'N.D.C.C. §10-33-76'))),
  'Northern Mariana Islands': both(r('N. Mar. I. Pub. L. 3-86 §3-110', quorum(TWENTY, 'N. Mar. I. Pub. L. 3-86 §3-109'))),
  Ohio: both(ifBylaws('Ohio R.C. §1702.20(D)', { pct: 0, any: true, cite: 'Ohio R.C. §1702.22' })),
  Oklahoma: both(r('18 O.S. §1060', quorum(THIRD, '18 O.S. §1060'))),
  Oregon: {
    hoa: r('ORS §94.660', quorum(TWENTY, 'ORS §94.655'), { tip: 'The board may not insist on its own proxy form.', failed: 'If too few owners come, those present can adjourn to a time at least 48 hours later, when a smaller number is enough: half of what your bylaws require, but not less than 20%.' }),
    condo: r('ORS §100.427', quorum(TWENTY, 'ORS §100.408'), { tip: 'The board may not insist on its own proxy form.', failed: 'If too few owners come, those present can adjourn to a time at least 48 hours later, when a smaller number is enough: half of what your bylaws require, but not less than 20%.' }),
  },
  Pennsylvania: { hoa: r('68 Pa.C.S. §5310', quorum(TWENTY, '68 Pa.C.S. §5309')), condo: r('68 Pa.C.S. §3310', quorum(TWENTY, '68 Pa.C.S. §3309')) },
  'Puerto Rico': {
    hoa: NONE,
    condo: r('Act 129-2020 (Condominium Act), Art. 51', null, { dueDays: 2, oneEach: true, fresh: true, tip: 'The signed form must be handed in at least 24 hours before the meeting, and one person may represent only one owner. So each neighbor who cannot come needs a different person.' }),
  },
  'Rhode Island': { hoa: r('R.I. Gen. Laws §7-6-20', quorum(TENTH, 'R.I. Gen. Laws §7-6-21')), condo: r('R.I. Gen. Laws §34-36.1-3.10', quorum(TWENTY, 'R.I. Gen. Laws §34-36.1-3.09')) },
  'South Carolina': both(r('S.C. Code §33-31-724', quorum(TENTH, 'S.C. Code §33-31-722'))),
  'South Dakota': both(r('SDCL §47-23-9', quorum(TENTH, 'SDCL §47-23-12'))),
  Tennessee: { hoa: r('Tenn. Code §48-57-205', quorum(TENTH, 'Tenn. Code §48-57-203')), condo: r('Tenn. Code §66-27-410', quorum(TWENTY, 'Tenn. Code §66-27-409')) },
  Texas: { hoa: r('Tex. Prop. Code §209.00592', quorum(TENTH, 'Tex. Bus. Orgs. Code §22.159')), condo: r('Tex. Prop. Code §82.110', quorum(TWENTY, 'Tex. Prop. Code §82.109')) },
  'U.S. Virgin Islands': both(NONE),
  Utah: both(r('Utah Code §16-6a-712', { pct: 0, any: true, cite: 'Utah Code §16-6a-714' })),
  Vermont: both(r('27A V.S.A. §3-110', quorum(TWENTY, '27A V.S.A. §3-106(a)(7)', { floor: true }), { directed: true, fresh: true, tip: CAP(15) })),
  Virginia: {
    hoa: r('Va. Code §55.1-1815'),
    condo: r('Va. Code §55.1-1953', quorum(OVER_THIRD, 'Va. Code §55.1-1952'), { directed: true, uninstructed: true, fresh: true }),
  },
  Washington: { hoa: r('RCW §64.38.120', quorum({ pct: 34 }, 'RCW §64.38.040')), condo: r('RCW §64.34.340', quorum({ pct: 25 }, 'RCW §64.34.336')) },
  'West Virginia': both(r('W. Va. Code §36B-3-110', quorum(TWENTY, 'W. Va. Code §36B-3-109'))),
  Wisconsin: { hoa: r('Wis. Stat. §181.0724', quorum(TENTH, 'Wis. Stat. §181.0722')), condo: r('Wis. Stat. §703.15(4)(d)', null, { days: 180 }) },
  Wyoming: both(r('Wyo. Stat. §17-19-724', quorum(TENTH, 'Wyo. Stat. §17-19-722'))),
};

/** 这个州选董事时，HOA 和公寓的规则不一样（页面才需要问是哪一种）。 */
export const splitElectionRule = (state) => Boolean(ELECTION_VOTE_RULES[state]) && ELECTION_VOTE_RULES[state].hoa !== ELECTION_VOTE_RULES[state].condo;
export const electionRule = (state, kind = 'hoa') => ELECTION_VOTE_RULES[state]?.[kind === 'condo' ? 'condo' : 'hoa'] || NONE;

/**
 * 对一项提案（涨会费、改章程）投票时，委托票的条文。2026-12-24 读过原文：
 * ORS 94.660 / 100.427（俄勒冈议会官网）：章程没另定就可用委托票；董事会不得要求用它的表格；撤销只能实际通知主持人（书面投票代替开会时通知董事会）；传真、邮件副本有效。
 * N.Y. N-PCL §609（纽约州参议院官网）：委托票随时可撤；十一个月失效。只套在非营利公司形式的 HOA 上，纽约公寓按另一部法，不套。
 * 别的州没按提案表决读过，不引。
 */
const PROPOSAL_PROXY = {
  Oregon: {
    hoa: { cite: 'ORS §94.660', revoke: 'In Oregon a proxy is revoked only by actual notice to the person presiding over the meeting, or to the board if the vote is by written ballot instead of a meeting (ORS §94.660).', extra: 'The board may not require its own proxy form, and a copy sent by email or another electronic way the board uses is valid (ORS §94.660).' },
    condo: { cite: 'ORS §100.427', revoke: 'In Oregon a proxy is revoked only by actual notice to the person presiding over the meeting, or to the board if the vote is by written ballot instead of a meeting (ORS §100.427).', extra: 'The board may not require its own proxy form, and a copy sent by email or another electronic way the board uses is valid (ORS §100.427).' },
  },
  'New York': {
    hoa: { cite: 'N.Y. N-PCL §609', revoke: 'In a New York not-for-profit corporation, a member may revoke a proxy at any time, except as the law says otherwise (N.Y. N-PCL §609).', extra: '' },
  },
};
export const proposalProxyRule = (state, kind = 'hoa') => PROPOSAL_PROXY[state]?.[kind === 'condo' ? 'condo' : 'hoa'] || null;

/**
 * 这次选举用哪种办法凑票：proxy（委托票）或 ballot（寄选票）。发起人说了章程怎么写就听他的；
 * 州法明说选董事不许用委托票的，说了也不改。ask = 还得问章程允不允许委托票。
 */
export function electionMethod(p) {
  const rule = electionRule(p.state, p.kind);
  const said = p.proxies_ok ?? p.proxiesOk ?? null;
  if (rule.vote === 'ballot') return { by: 'ballot', ask: false, law: true };
  // 对一项提案投票（proposal-vote.mjs）：上面的表是按选董事读的。只有读过“任何表决都能用委托票”原文的州直接发，别处先问文件许不许。
  if (p.mode === 'vote' && said === null) return proposalProxyRule(p.state, p.kind) ? { by: 'proxy', ask: false, law: false } : { by: 'ballot', ask: true, law: false };
  if (said === false) return { by: 'ballot', ask: false, law: false };
  if (rule.vote === 'bylaws' && said !== true) return { by: 'ballot', ask: true, law: false };
  return { by: 'proxy', ask: false, law: false };
}

/** 需要多少户到场或交来委托票（选票州：寄出选票）。章程的数优先；法律写死的（佛州公寓 20%）不听章程；佛州 HOA 章程只能更低。 */
export function quorumOf(p) {
  const q = electionRule(p.state, p.kind).quorum;
  const own = Number(p.bylaws_pct ?? p.bylawsPct) || null;
  if (q?.none) return { homes: null, none: true, cite: q.cite };
  const useOwn = own && !q?.fixed && !(q?.cap && own > q.pct) && !(q?.floor && own < q.pct);
  if (!useOwn && !q) return { homes: null };
  if (!useOwn && q.any) return { homes: null, any: true, cite: q.cite };
  const pct = useOwn ? own : q.pct;
  const homes = Number(p.homes) || null;
  // over = “超过”那个比例：正好一半不够。
  const n = homes && (!useOwn && q.over ? Math.floor((homes * pct) / 100 + 1e-9) + 1 : Math.ceil((homes * pct) / 100 - 1e-9));
  return { homes: n, pct, own: Boolean(useOwn), fixed: Boolean(q?.fixed), cap: Boolean(q?.cap), label: useOwn ? `${own}%` : q.label || `${pct}%`, cite: useOwn ? '' : q.cite };
}

export function quorumLine(p) {
  const n = quorumOf(p);
  const { by } = electionMethod(p);
  const what = by === 'ballot' ? 'homes voting' : 'homes present in person or by signed proxy';
  if (n.none) return `There is no minimum turnout for this election (${n.cite}). Whoever gets the most votes wins, so every ballot counts.`;
  if (n.any) return `Unless your bylaws set a number, whoever takes part is enough (${n.cite}). Tell us the percentage if your bylaws have one.`;
  if (!n.pct) return 'Your bylaws set how many homes must take part. Tell us the percentage and we do the count.';
  const base = n.own ? `Your bylaws require ${n.label}` : n.fixed ? `The law requires ${n.label} (${n.cite})` : `The state default is ${n.label} (${n.cite}), unless your bylaws set ${n.cap ? 'a lower' : 'another'} number`;
  return n.homes ? `${base}. With ${p.homes} homes, that is ${n.homes} ${what}.` : `${base}. Tell us the number of homes and we do the count.`;
}

/** 给邻居看的一句：人数不够会不会白开。没有最低人数的州不吓唬人。 */
export function turnoutLine(p) {
  const n = quorumOf(p);
  if (n.none || n.any) return 'Our board election is decided by the owners who take part.';
  return n.homes ? `Our board election needs ${n.homes} of ${p.homes} homes to take part, or it does not count.` : 'Our board election needs enough owners to take part, or it does not count.';
}

/** 签好的委托票最晚哪天要到发起人手里：夏威夷、波多黎各法律有截止，其余提前一天。 */
export const proxiesDue = (p) => (p.meeting_on ? addDays(p.meeting_on, -(electionRule(p.state, p.kind).dueDays || 1)) : null);

/** 会议改期以后，原来签的委托票还算不算：fresh = 法律写明只管第一次会议；超过有效天数的也要重签。 */
export function needsFreshProxies(p, newDate) {
  const rule = electionRule(p.state, p.kind);
  if (rule.fresh) return true;
  const first = p.first_meeting_on || p.meeting_on;
  return Boolean(rule.days && first && newDate > addDays(first, rule.days));
}
