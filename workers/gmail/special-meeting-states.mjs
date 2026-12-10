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
  'New Hampshire': { hoa: 'A condo budget is ratified unless two-thirds of all unit owners reject it at the meeting (RSA 356-B:40-c).' },
  Illinois: {
    hoa: 'If this year\'s assessments exceed 115% of last year\'s, owners holding 20% of the votes can petition within 14 days of adoption. The board must then hold a meeting within 30 days, and the increase fails if a majority of all owners votes no (765 ILCS 160/1-45).',
    condo: 'If this year\'s assessments exceed 115% of last year\'s, owners holding 20% of the votes can petition within 14 days of adoption. The board must then hold a meeting within 30 days, and the increase fails if a majority of all owners votes no (765 ILCS 605/18(a)(8)).',
  },
};

// 开发商还控制董事会（TX 强制宽带合同案）。2026-12-10 核对 Tex. Prop. Code §209.00591(c)。
const DEVELOPER = {
  Texas: 'If the developer still controls the board: within 120 days after 75% of the lots are sold to owners, at least one-third of the board must be elected by owners other than the developer (Tex. Prop. Code §209.00591(c)).',
};

/** 反对预算 / 涨费的现成工具；没有返回 null。 */
export function budgetTool(state, kind = 'hoa') {
  const r = BUDGET[state];
  if (!r) return null;
  return (kind === 'condo' && r.condo) || r.hoa;
}

export function developerTool(state) {
  return DEVELOPER[state] || null;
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
