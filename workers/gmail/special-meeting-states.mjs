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
});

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
