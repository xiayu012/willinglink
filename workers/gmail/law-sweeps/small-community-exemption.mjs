import { MEETING_STATES } from '../special-meeting-states.mjs';
import lateFees from './late-fees.mjs';

export default {
  topic: '小小区或会费很低的小区，是不是不受该州业主协会法（大部分）管',
  checked: '2026-12-23',
  // 有：条文按户数、会费上限或全年预算，把某些独栋、联排小区从该州业主协会法里（大部分）免掉；公寓的小户数例外不在这里。
  // 没有：2026-12-23 用几种说法把法条库里全部辖区的原文搜过（户数、地块数、年均会费、豁免），没有搜到，没有逐条通读；网址是该州最近一次读过的条文。
  // 起因：读帖 16zcs2y（科罗拉多），网站 AI 说“没有这种豁免”，说错了。
  citations: ['§38-33.3-116', '§38-33.3-119', '§34.08.030', '§47-215', '§1-203', '§36B-1-203', '§81-118', '§81-120', '§47F-1-102', '§47F-1-102(b)', '§515B.1-102', '§515B.1-102(e)', '§47-16-15(B)', '§5102'],
  where: {
    ...Object.fromEntries(MEETING_STATES.map((s) => [s, { none: true, url: lateFees.where[s].url }])),
    'Alaska': { has: 'AS §34.08.030：1986 年后建、没有续建权、声明书写死会费上限（100 美元，随物价调）的规划小区只受 34.08.720 到 .740 管', url: 'https://www.hopb.co/alaska-uniform-common-interest-ownership-act-title-34-chapter-08' },
    'Colorado': { has: '§38-33.3-116：声明书写死每户年均会费上限（400 美元，随物价调），或 20 户以内；§38-33.3-119：1992 年 7 月前建的 10 户以内或同样有上限；只受 105 到 107 条管', url: 'https://www.hopb.co/colorado-common-interest-ownership-act-article-33-3' },
    'Connecticut': { has: '§47-215：声明书写死会费上限（300 美元，随物价调），另有两个条件', url: 'https://www.hopb.co/connecticut-common-interest-ownership-act-title-47-chapter-828' },
    'Delaware': { has: '§81-118：20 户以内或声明书写死上限；§81-120：法律生效前建的，20 户以内或实际年均会费不超过 500 美元（每年可上调）', url: 'https://delcode.delaware.gov/title25/c081/sc01/' },
    'Illinois': { has: '765 ILCS 160/1-75：按非营利公司法注册，且 10 户以内或全年预算会费不超过 10 万美元，没有自愿加入', url: 'https://www.ilga.gov/legislation/ilcs/fulltext?DocName=076501600K1-75' },
    'Kansas': { has: 'K.S.A. 58-4605、58-4606：业主权利法只管 12 户以上', url: 'https://www.hopb.co/kansas-uniform-common-interest-owners-bill-of-rights-act-chapter-58-article-46' },
    'Minnesota': { has: '§515B.1-102(e)(3)：1994 年 6 月前建的，或 1994 到 2006 年间建、不到 13 户的规划小区', url: 'https://www.revisor.mn.gov/statutes/2025/cite/515B/full' },
    'Nevada': { has: 'NRS 116.1203：12 户以内；超过 6 户的住宅小区仍受 116.3101 到 116.350 大部分条文管', url: 'https://www.leg.state.nv.us/nrs/nrs-116.html' },
    'New Mexico': { has: '§47-16-15(B)：2013 年 7 月前建、不到 30 块地的，只免三条（代理投票、审计、律师费），信里用通用问法', url: 'https://www.hopb.co/new-mexico-homeowner-association-act-chapter-47-article-16' },
    'North Carolina': { has: '§47F-1-102(b)：1999 年后建、20 块地以内，声明书没有写明适用', url: 'https://www.hopb.co/north-carolina-hoa-laws-planned-community-act-chapter-47f' },
    'Oregon': { has: 'ORS 94.550、94.570：2002 年后建的，按地块数和全年会费分三级，最小一级不受管', url: 'https://www.oregonlegislature.gov/bills_laws/ors/ors094.html' },
    // 2026-12-23 补：原来漏记成“没有”，原文是 1996 年法 §5102(a)(1)。
    'Pennsylvania': { has: '68 Pa.C.S. §5102', quote: 'such a planned community contains no more than 12 units and is not subject to any rights under section 5215', url: 'https://www.legis.state.pa.us/WU01/LI/LI/CT/HTM/68/00.051..HTM' },
    'Vermont': { has: '27A V.S.A. §1-203：24 户以内，或声明书写死会费上限（300 美元，随物价调）', url: 'https://legislature.vermont.gov/statutes/fullchapter/27A/001' },
    'Washington': { has: 'RCW 64.90：50 户以内且声明书写死年均会费上限 1000 美元的，只免一部分，查账、开会、留置权仍然管；信里用通用问法', url: 'https://app.leg.wa.gov/RCW/default.aspx?cite=64.90&full=true' },
    'West Virginia': { has: '§36B-1-203：12 户以内，或声明书写死会费上限（300 美元，随物价调）', url: 'https://code.wvlegislature.gov/36B-1/' },
    'American Samoa': { blocked: '没有任何可读的英文条文来源：paclii.org 人机验证，asbar.org 拒绝程序访问', url: 'https://paclii.org/as/legis/consol_act/cap318', tried: ['https://paclii.org/as/legis/consol_act/cap318', 'https://pacliirms.austlii.edu.au/as/legis/consol_act/cap318', 'https://asbar.org/legal-resources/code-annotated/code-annotated-by-title-and-chapter/'] },
  },
};
