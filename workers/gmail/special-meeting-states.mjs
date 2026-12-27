// 业主联名请愿召开特别会议：50 州 + DC 的规则（2026-12-10，来自 Reddit 案例：
// OH 罢免董事、PA 联名反对预算、TX 开发商控制的董事会要表决强制宽带合同、SC 想换物业、
// RI 董事会和物业都不回信、TN 业主会议总凑不够法定人数）。
// 首页浮层（app/special-meeting-preview.tsx）和收信程序（special-meeting.mjs）共用这一份数据。
//
// 每州一条：pct = 法律规定的联名比例（占全部投票权，百分数）；cite = 条文；
// boardDays = 董事会收到请愿后必须发会议通知的天数；ifIgnored = 董事会不理会时法律给业主的下一步。
// 只写核对过条文原文（或官方/镜像全文）的数字：
//   CA Corp. Code 7510(e)/7511(c)；FL 720.306(3)；AZ 33-1804(B)、33-1248(B)；NV NRS 116.3108；
//   CO 38-33.3-308；NC 47F-3-108、47C-3-108；WV 36B-3-108。
// 这些统一法条文都写"或章程规定的更低比例"。其余州不编数字（pct = null）：
// 让发起人从章程里抄比例（草稿里有一栏），我们按他给的比例算人数；他不知道就只报签名数。

export const MEETING_STATES = [
  'Alabama', 'Alaska', 'Arizona', 'Arkansas', 'California', 'Colorado', 'Connecticut', 'Delaware',
  'District of Columbia', 'Florida', 'Georgia', 'Hawaii', 'Idaho', 'Illinois', 'Indiana', 'Iowa',
  'Kansas', 'Kentucky', 'Louisiana', 'Maine', 'Maryland', 'Massachusetts', 'Michigan', 'Minnesota',
  'Mississippi', 'Missouri', 'Montana', 'Nebraska', 'Nevada', 'New Hampshire', 'New Jersey',
  'New Mexico', 'New York', 'North Carolina', 'North Dakota', 'Ohio', 'Oklahoma', 'Oregon',
  'Pennsylvania', 'Rhode Island', 'South Carolina', 'South Dakota', 'Tennessee', 'Texas', 'Utah',
  'Vermont', 'Virginia', 'Washington', 'West Virginia', 'Wisconsin', 'Wyoming',
  // 2026-12-19 jimmy：美国不只五十个州。属地的业主以前选不了自己的地方。
  'Puerto Rico', 'Guam', 'U.S. Virgin Islands', 'Northern Mariana Islands', 'American Samoa',
];

const BYLAWS = { pct: null, cite: null, boardDays: null, ifIgnored: null };

/** 统一共有产权法 / 统一公寓法 3-108 一类："X percent, or any lower percentage specified in the bylaws"。 */
const uniform = (pct, cite) => ({ pct, cite, boardDays: null, ifIgnored: null, lower: true });

/** @type {Record<string, { hoa: any, condo?: any }>} */
export const MEETING_RULES = Object.fromEntries(MEETING_STATES.map(s => [s, { hoa: BYLAWS }]));

Object.assign(MEETING_RULES, {
  California: {
    hoa: {
      pct: 5,
      cite: 'Cal. Corp. Code §7510(e)',
      boardDays: 20,
      ifIgnored: 'If the board has not given notice of the meeting within 20 days, the owners who signed may give the notice themselves (Cal. Corp. Code §7511(c)). The meeting must be at least 35 days after the board received the request.',
      lower: false,
    },
  },
  Florida: {
    hoa: { pct: 10, cite: 'Fla. Stat. §720.306(3)', boardDays: null, ifIgnored: null, lower: false, docs: true },
    // Florida 公寓（ch. 718）没核对到通用比例：按章程。
    condo: BYLAWS,
  },
  Arizona: { hoa: uniform(25, 'A.R.S. §33-1804(B)'), condo: uniform(25, 'A.R.S. §33-1248(B)') },
  Nevada: { hoa: uniform(10, 'NRS 116.3108') },
  Colorado: { hoa: uniform(20, 'C.R.S. §38-33.3-308') },
  'North Carolina': { hoa: uniform(10, 'N.C.G.S. §47F-3-108'), condo: uniform(20, 'N.C.G.S. §47C-3-108') },
  'West Virginia': { hoa: uniform(20, 'W. Va. Code §36B-3-108') },

  // ---- 2026-12-10 第二轮深挖：逐州核对条文后补上 ----
  // 统一法州（CT、DE、VT、WA）条文还写了"协会不发通知时，请求的业主可以自己通知全体业主"。
  Connecticut: { hoa: selfNotice(20, 'Conn. Gen. Stat. §47-250', 15) },
  Delaware: { hoa: selfNotice(20, '25 Del. C. §81-308', 30) },
  Vermont: { hoa: selfNotice(20, '27A V.S.A. §3-108', 30) },
  Washington: { hoa: selfNotice(20, 'RCW 64.90.445(1)(b)(i)', 30) },
  // 2026-12-27 读原文（法条索引库）：业主自召的州顺带把联名比例补上。俄勒冈章程可定 10%–50%，没定就是 30%。
  Kansas: { hoa: selfNotice(10, 'K.S.A. §58-4611(b)', 30) },
  Oregon: { hoa: selfNotice(30, 'ORS §94.650', 30) },
  'New Hampshire': { hoa: BYLAWS, condo: selfNotice(33, 'RSA §356-B:37', 30) },
  Hawaii: { hoa: BYLAWS, condo: { pct: 25, cite: 'Haw. Rev. Stat. §514B-121(c)', boardDays: 14, ifIgnored: null, lower: false } },
  // MN：除非章程另有规定，董事会过半数或 20% 业主书面请求即须召开。
  Minnesota: { hoa: { pct: 20, cite: 'Minn. Stat. §515B.3-108', boardDays: null, ifIgnored: null, lower: false, docs: true } },
  // 只核对到公寓法的州：独栋 HOA 仍按章程。
  Illinois: { hoa: BYLAWS, condo: { pct: 20, cite: '765 ILCS 605/18', boardDays: null, ifIgnored: null, lower: false } },
  'Rhode Island': {
    hoa: BYLAWS,
    condo: {
      pct: 20, cite: 'R.I. Gen. Laws §34-36.1-3.08', boardDays: null, lower: true,
      ifIgnored: 'Under R.I. Gen. Laws §34-36.1-3.08, the board must call the meeting when owners holding 20% ask for it to amend the declaration or bylaws, reject the budget, remove a director or officer, or vote on any other owner matter.',
    },
  },
  Texas: { hoa: BYLAWS, condo: { pct: 20, cite: 'Tex. Prop. Code §82.108', boardDays: null, ifIgnored: null, lower: false, docs: true } },
  Missouri: { hoa: BYLAWS, condo: uniform(20, 'RSMo §448.3-108 (condos created after Sept. 28, 1983)') },
  Georgia: { hoa: BYLAWS, condo: { pct: 15, cite: 'O.C.G.A. §44-3-102 (condo documents recorded on or after July 1, 1990)', boardDays: null, ifIgnored: null, lower: false } },
});

/** 统一法里"协会 N 天内不通知，请求的业主可以自己通知全体业主"的州。 */
function selfNotice(pct, cite, days) {
  return {
    pct, cite, boardDays: days, lower: true,
    ifIgnored: `If the association has not notified owners within ${days} days of the request, the owners who asked may notify all owners of the meeting themselves (${cite}).`,
  };
}

// ---- 用案例丰富（2026-12-10 第二轮）：凑够人开会，往往是为了某件具体的事，有的州另有现成的法律工具 ----

// 反对预算 / 涨费（PA 涨 20% 联名、WA 月费涨到 $730、TN 特别摊派）：这些州的预算要业主会议"认可"，
// 只要全体业主（不是到会的人）过半数（NH 三分之二）投反对，预算就不成立，继续用上一份。
// 2026-12-10 核对：CT 47-261e；NC 47F-3-103(c)（1999 年后成立的社区）、47C-3-103(c)；NH 356-B:40-c；
// IL 605/18(a)(8)、160/1-45：一年摊派超过上年 115% 时，20% 业主可在 14 天内请愿，董事会 30 天内开会，全体业主过半数反对即作废。
const BUDGET = {
  Connecticut: { hoa: 'A budget is approved unless a majority of all owners (not just those at the meeting) votes to reject it (Conn. Gen. Stat. §47-261e). Get enough neighbors to the budget meeting to vote no.' },
  'North Carolina': {
    hoa: 'The budget is ratified at an owners\' meeting unless a majority of all lot owners rejects it, and no quorum is needed (N.C.G.S. §47F-3-103(c), communities created since 1999). If it is rejected, last year\'s budget continues.',
    condo: 'The budget is ratified at an owners\' meeting unless a majority of all unit owners rejects it, and no quorum is needed (N.C.G.S. §47C-3-103(c)). If it is rejected, last year\'s budget continues.',
  },
  // 2026-12-10 重读 WA 月费 $578→$730 案后核对 RCW 64.90.525：董事会通过预算后 30 天内要发给全体业主，
  // 并在发出后 14–50 天内开认可会议；不需要法定人数。否决所需比例 2025 年刚修过（HB 2354），没核对到新数字，不写。
  Washington: { hoa: 'The board must send every owner the proposed budget within 30 days of adopting it and hold a meeting 14 to 50 days later where owners can reject it, with no quorum needed (RCW 64.90.525). If owners reject it, the last ratified budget continues. Check the current text of the statute for how many votes it takes to reject.' },
  // 2026-12-13 PA 案 1yfhhh3（涨费 20% + 转售时收近 $4,000）。核对 68 Pa.C.S. §3303(b)/§5303(b)、§3302(a)/§5302(a)。
  Pennsylvania: { hoa: 'A majority of all unit owners (or a larger share if your declaration says so) can reject a budget or capital expense within 30 days after the board approves it. A fee charged when a home is sold may only be a capital improvement fee, no more than a year of regular dues, kept in a separate account (68 Pa.C.S. §3302, §3303 for condos; §5302, §5303 for planned communities).' },
  'New Hampshire': { hoa: 'A condo budget is ratified unless two-thirds of all unit owners reject it at the meeting (RSA 356-B:40-c).' },
  Illinois: {
    hoa: 'If this year\'s assessments exceed 115% of last year\'s, owners holding 20% of the votes can petition within 14 days of adoption. The board must then hold a meeting within 30 days, and the increase fails if a majority of all owners votes no (765 ILCS 160/1-45).',
    condo: 'If this year\'s assessments exceed 115% of last year\'s, owners holding 20% of the votes can petition within 14 days of adoption. The board must then hold a meeting within 30 days, and the increase fails if a majority of all owners votes no (765 ILCS 605/18(a)(8)).',
  },
};

// 开发商还控制董事会：各州业主什么时候能选自己的董事（2026-12-23 起 56 个辖区一张表，原来只有得州一句）。
export { developerTool } from './developer-control.mjs';

/** 反对预算 / 涨费的现成工具；没有返回 null。 */
export function budgetTool(state, kind = 'hoa') {
  const r = BUDGET[state];
  if (!r) return null;
  return (kind === 'condo' && r.condo) || r.hoa;
}

/** 会议要决定的事是不是跟预算 / 涨费有关。 */
export const aboutBudget = (items) => (items || []).some(i => /\b(budget|dues|assessment|increase|fee|fees|raise)\b/i.test(i));

/** 这个州公寓和独栋 HOA 的规则是不是不一样（不一样才让用户选）。 */
export function hasSeparateCondoMeetingRule(state) {
  const r = MEETING_RULES[state];
  return Boolean(r?.condo) && JSON.stringify(r.condo) !== JSON.stringify(r.hoa);
}

/** kind: 'hoa' | 'condo'。 */
export function meetingRule(state, kind = 'hoa') {
  const r = MEETING_RULES[state];
  if (!r) return null;
  return kind === 'condo' && r.condo ? r.condo : r.hoa;
}

/** 首页和邮件共用的一句话："需要多少业主联名"。 */
export function petitionNeedLine(rule) {
  if (!rule?.pct) return 'Your bylaws set how many owners must sign. Look for "special meetings" in the bylaws.';
  const lower = rule.lower ? ', or fewer if your bylaws allow it' : rule.docs ? ', unless your governing documents set a different number' : '';
  return `Owners holding ${rule.pct}% of the votes must sign${lower} (${rule.cite}).`;
}

/** total = 社区房屋数；pct = 百分数。返回需要签名的房屋数（向上取整，至少 1）。 */
export function signaturesNeeded(total, pct) {
  if (!Number.isInteger(total) || total < 1 || !(pct > 0 && pct <= 100)) return null;
  return Math.max(1, Math.ceil((total * pct) / 100 - 1e-9));
}

// ---- 罢免董事（2026-12-12 jimmy：并进联名功能，不另开一个）----
// 罢免的门槛和期限跟一般开会不一样。条文当天从官方页面读过：Fla. Stat. §720.303(10)、A.R.S. §33-1813、
// NRS 116.31036、Cal. Corp. Code §7222、§7510(e)、§7511(c)、Civ. Code §5100。
export const REMOVAL_FACTS = {
  Florida: {
    cite: 'Fla. Stat. §720.303(10)',
    scope: 'For HOAs; condos follow different rules.',
    mechanism: {
      trigger: 'A majority of all voting interests sign a written recall agreement or ballot. No meeting is needed.',
      action: 'The board holds a board meeting and certifies the recall, or takes it to arbitration or court.',
      deadline: 'Within 5 full business days after the signed recall is served by certified mail or in person.',
      enforcement: 'A board that will not certify must itself file in court or for state arbitration within 5 full business days.',
      consequence: 'Once certified, those directors are out immediately and must hand over records within 5 business days.',
    },
    tip: "Use the state's recall form, not a plain signature sheet. A signature counts for 120 days. If you recall most of the board, the form must list replacement candidates.",
  },
  Arizona: {
    cite: 'A.R.S. §33-1813',
    scope: 'For planned communities.',
    mechanism: {
      trigger: 'A petition signed by 25% of the votes or 100 votes, whichever is less. Over 1,000 members: 10% or 1,000 votes, whichever is less.',
      action: 'Call and hold a special meeting. A majority of those voting removes the director.',
      deadline: 'Within 30 days after the board receives the petition.',
      enforcement: 'If the board does not call and hold it in time, the board members are deemed removed at midnight on day 31.',
      consequence: 'Directors can be removed with or without cause, and a removed director cannot serve again until that term ends. If a majority is removed, owners elect replacements within 30 days.',
    },
    tip: 'You get one petition per director per term. Developer-appointed directors cannot be removed this way.',
  },
  Nevada: {
    cite: 'NRS 116.31036',
    mechanism: {
      trigger: 'A petition signed by 10% of voting members (or less if the bylaws say so), mailed return receipt requested or served on the board or community manager.',
      action: 'Hold a removal election by secret ballot.',
      deadline: 'Ballots go out 15 to 60 days after the petition arrives, and are counted within 90 days.',
      enforcement: 'The HOA may not make rules that unreasonably get in the way of collecting signatures. If it will not hold the vote, see Get a binding order.',
      consequence: 'Removal needs yes votes from at least 35% of all voting members and a majority of the votes cast.',
    },
    tip: 'Developer-appointed directors cannot be removed this way.',
  },
  California: {
    cite: 'Corp. Code §7222, §7510(e), §7511(c)',
    mechanism: {
      trigger: 'Owners with 5% of the voting power sign a written request for a special meeting to remove directors, handed to the president, vice president, secretary or board chair.',
      action: 'Give notice of the meeting and vote by secret ballot (Civil Code §5100).',
      deadline: 'Notice within 20 days. The meeting is 35 to 150 days after the request.',
      enforcement: 'If notice is not given in 20 days, the owners who signed may give it, or the superior court orders it.',
      consequence: 'Under 50 members, removal needs a majority of all members; with 50 or more, a member vote with a quorum.',
    },
    tip: 'If your HOA uses cumulative voting, removing a single director is harder.',
  },
};

/** 会议要决定的事是不是罢免董事。 */
export const aboutRemoval = (items) => (items || []).some(i => /\b(remov\w*|recall\w*)\b/i.test(i) && /\b(director|directors|board|president|treasurer|secretary)\b/i.test(i));

// 收信程序算人数、写请愿书和跟进信用的覆盖项。佛州的书面罢免要用州里的表，不走邮件联名。
const REMOVAL_OVERRIDE = {
  Arizona: {
    pct: 25, cite: 'A.R.S. §33-1813', boardDays: 30, waitDays: 30,
    needLine: 'To remove a director: 25% of the votes or 100 votes, whichever is less; over 1,000 members, 10% or 1,000 (A.R.S. §33-1813).',
    ask: 'A.R.S. §33-1813 requires the board to call, notice and hold this meeting within 30 days after receiving this petition.',
    ifIgnored: 'If the board has not called and held the meeting within 30 days of receiving the petition, its members are deemed removed at midnight on the 31st day (A.R.S. §33-1813).',
  },
  California: {
    cite: 'Cal. Corp. Code §7510(e)',
    ask: 'The purpose is removal of directors under Corp. Code §7222, by secret ballot (Civil Code §5100). The law requires the board to give that notice within 20 days of receiving this request (§7511(c)).',
  },
  Nevada: {
    pct: 10, cite: 'NRS 116.31036', boardDays: null, waitDays: 90, paper: true,
    needLine: 'To call a removal election: 10% of voting members, or less if the bylaws say so (NRS 116.31036).',
    ask: 'This petition calls for a removal election under NRS 116.31036, to be held and counted within 90 days of its receipt.',
    ifIgnored: 'Nevada requires the removal election within 90 days of the petition. If it has not happened, file with the Nevada Ombudsman (see Get a binding order on the homepage).',
  },
};

/** 联名用的规则：罢免董事时换成罢免专用的门槛和期限。 */
export function ruleFor(state, kind = 'hoa', items = []) {
  const base = meetingRule(state, kind);
  const over = kind !== 'condo' && base && aboutRemoval(items) ? REMOVAL_OVERRIDE[state] : null;
  return over ? { ...base, lower: false, docs: false, ...over, removal: true } : base;
}

/** 亚利桑那罢免：比例和固定票数取小的那个。 */
export function removalNeeded(state, homes) {
  if (state !== 'Arizona' || !Number.isInteger(homes) || homes < 1) return null;
  return homes <= 1000 ? Math.min(signaturesNeeded(homes, 25), 100) : Math.min(signaturesNeeded(homes, 10), 1000);
}

export const RECALL_GUIDE_FL = 'https://www2.myfloridalicense.com/lsc/documents/CorrectedRecallGuideHOA.pdf';

/** 佛州给邻居的邀请（书面罢免用州里的表，业主自己发）。 */
export function floridaRecallInvite() {
  return [
    'Hi neighbor,',
    '',
    'I want owners to recall one or more directors from our board.',
    '',
    `In Florida this takes a written recall signed by a majority of all voting interests, on the state's form: ${RECALL_GUIDE_FL}`,
    '',
    'Can you sign? Reply and I will bring it to you.',
  ].join('\n');
}

// 首页那封发起信的草稿（2026-12-23，读帖 r/fuckHOA 1xjvt1i：田纳西 45 户联排，要罢免全部五名董事、同一场会补选、再撤掉禁摄像头的规则。
// 他在聊天里都说清了，打开页面却全是空格）。标签要和 special-meeting.mjs 的 parseSpecialMeetingBody 认的一致。
// 那一帖的章程：罢免后的空缺“可以”由留任董事指定。只写罢免、不写补选，换下三个，剩下两个就能再指三个自己人；会上通常也只能表决通知里写明的事。
// 所以罢免时补选单独列一项。加州、亚利桑那、内华达的罢免和选举各有法定步骤，不写死“同一场会”。
const REPLACE_ITEM = 'If any director is removed, owners elect a replacement for each open seat';
const OWN_ELECTION_STEPS = ['California', 'Arizona', 'Nevada'];
const isRemoval = (x) => /^\W*(remov\w*|recall\w*|vot\w+ out)\b/i.test(x) && aboutRemoval([x]);
const isReplacing = (x) => /\b(elect\w*|replac\w*|fill\w*|successors?)\b/i.test(x) && /\b(directors?|board|seats?|vacanc\w+|successors?|replacements?)\b/i.test(x);

/** 收信程序每项只收 300 字：过长的切在词边界。 */
const shortItem = (x) => (x.length <= 280 ? x : x.slice(0, 280).replace(/\s+\S*$/, ''));

export function petitionItems(mode, seed = {}, state = '') {
  const items = String(seed.items || '').split(/\s*[;\n]\s*/).map(x => shortItem(x.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, '').trim())).filter(Boolean);
  if (mode !== 'remove') return items.slice(0, 10);
  const named = String(seed.directors || '').trim();
  const removals = named ? [shortItem(`Remove director(s): ${named}`)] : items.filter(isRemoval);
  const rest = items.filter(x => !isRemoval(x));
  const replacing = rest.some(isReplacing) ? [] : [`${REPLACE_ITEM}${OWN_ELECTION_STEPS.includes(state) ? '' : ', at the same meeting'}`];
  return [...(removals.length ? removals : ['Remove director(s): ']), ...replacing, ...rest].slice(0, 10);
}

/** mode：meeting / letter / remove。bylaws：州法没给比例，要他填章程里的。 */
export function petitionDraft(mode, { bylaws = false, state = '', seed = {} } = {}) {
  const items = petitionItems(mode, seed, state);
  const list = (items.length ? items : ['']).map(x => `- ${x}`);
  const who = [`Your name: ${seed.name || ''}`, `Your home (address or unit): ${seed.home || ''}`];
  if (mode === 'letter') {
    return ['Hello FretGone,', '', `Community name: ${seed.hoaName || ''}`, 'What we ask the board (one per line):', ...list, '', 'Deliver by (for example the date of the board vote, if any): ', '', ...who].join('\n');
  }
  return [
    'Hello FretGone,',
    '',
    `Community name: ${seed.hoaName || ''}`,
    `Number of homes (units or lots): ${seed.homes || ''}`,
    'What the meeting should decide (one per line):',
    ...list,
    '',
    ...who,
    ...(bylaws ? [`Percentage your bylaws require to call a special meeting (if you know): ${seed.bylawsPct || ''}`] : []),
  ].join('\n');
}
