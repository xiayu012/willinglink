import { LATE_FEE_STATES, lateFeeRule } from '../late-fee-limits.mjs';

export default {
  topic: '会费逾期的滞纳金和利息有没有上限、宽限期和先抵扣什么',
  checked: '2026-12-23',
  // 有：条文对协会收会费滞纳金或逾期利息设了上限、宽限期、事先通知，或规定业主付款先抵哪一项；没有：本地和联网都没摘到。起因：5.5 万帖里“会费和滞纳金”1147 帖，按帖数排第二（jimmy 2026-12-21 13:03 “动手”）。
  // 2026-12-23 逐个辖区读过条文，上次记“存疑”的都有了结论；上限写在 late-fee-limits.mjs，账单异议信照着引。伊利诺伊、马萨诸塞、密歇根只写有权收，没有上限，记“没有”。
  citations: ['§100.405(4)(k)', '§11-110(e)', '§116.3115(3)', '§11B-112.1', '§1603-115(b)', '§18-13-116(b)(4)', '§3-115(b)', '§33-1256(K)', '§3314(b)', '§34-36.1-3.15(b)', '§34.08.460(b)', '§35-8A-315(b)', '§36B-3-115(b)', '§381.796(4)', '§381.9191(2)', '§42-1903.12(e)', '§44-3-109(b)', '§44-3-232(b)', '§448.3-115(2)', '§46:8B-15', '§46:8B-17', '§47-257(b)', '§47-7C-15', '§47C-3-102(11)', '§47F-3-102(11)', '§514B-144(b)', '§515B.3-102(a)', '§515B.3-102(a)(17)', '§5314(b)', '§55.1-1824', '§55.1-1964', '§5650', '§5650(b)', '§57-8-8.1', '§57-8a-201', '§58.1-3915', '§6314(b)', '§64.34.364', '§64.38.100', '§64.90.485', '§66-27-414(b)', '§703.165(6)', '§720.3085(3)(a)', '§76-873(b)', '§81-315(b)', '§94.630(1)(n)', '§9:1123.102(11)', '§9:1146'],
  where: {
    ...Object.fromEntries(LATE_FEE_STATES.map((state) => {
      const [hoa, condo] = [lateFeeRule(state, 'hoa'), lateFeeRule(state, 'condo')];
      const has = hoa === condo ? hoa.cite : [hoa && `独栋小区 ${hoa.cite}`, condo && `公寓 ${condo.cite}`].filter(Boolean).join('；');
      // section：给 section-text.mjs 找原文用的单个条号
      return [state, { has, section: (hoa || condo).cite.match(/(?:§|Section )([^\s]+)/)[1], url: (hoa || condo).url, read: '2026-12-23 人读过原文' }];
    })),
    'American Samoa': { blocked: '没有任何可读的英文条文来源：paclii.org 人机验证，asbar.org 拒绝程序访问', url: 'https://paclii.org/as/legis/consol_act/cap318', tried: ['https://paclii.org/as/legis/consol_act/cap318', 'https://pacliirms.austlii.edu.au/as/legis/consol_act/cap318', 'https://asbar.org/legal-resources/code-annotated/code-annotated-by-title-and-chapter/'] },
    'Texas': { has: '§209.0063（只有付款先抵什么，没有滞纳金上限）', url: 'https://statutes.capitol.texas.gov/Docs/PR/htm/PR.209.htm', read: '2026-12-23 人读过原文' },
    'Guam': { none: true, url: 'https://col.guamcourts.gov/sites/default/files/21gc045.pdf' },
    'Idaho': { none: true, url: 'https://www.hopb.co/idaho-condominium-property-act-title-55-chapter-15' },
    'Illinois': { none: true, url: 'https://www.hopb.co/illinois-condominium-property-act-765-ilcs-605' },
    'Indiana': { none: true, url: 'https://www.hopb.co/indiana-condominium-act-title-32-article-25' },
    'Iowa': { none: true, url: 'https://www.hopb.co/iowa-horizontal-property-act-condominiums-title-xii-chapter-499b' },
    'Kansas': { none: true, url: 'https://www.hopb.co/kansas-apartment-ownership-act-chapter-58-article-31' },
    'Massachusetts': { none: true, url: 'https://www.hopb.co/massachusetts-condominium-statute-part-ii-title-i-chapter-183a' },
    'Michigan': { none: true, url: 'https://www.hopb.co/michigan-condominium-act-59-of-1978' },
    'Mississippi': { none: true, url: 'https://www.hopb.co/mississippi-condominium-law-title-89-chapter-9' },
    'Montana': { none: true, url: 'https://www.hopb.co/montana-unit-ownership-act-condominiums-title-70-chapter-23' },
    'New Hampshire': { none: true, url: 'https://www.hopb.co/new-hampshire-condominium-act-title-xxxi-chapter-356b' },
    'New York': { none: true, url: 'https://www.nysenate.gov/legislation/laws/RPP/339-AA' },
    'North Dakota': { none: true, url: 'https://ndlegis.gov/cencode/t47c04-1.pdf' },
    'Oklahoma': { none: true, url: 'https://www.hopb.co/oklahoma-real-estate-development-act' },
    'South Carolina': { none: true, url: 'https://www.hopb.co/south-carolina-homeowners-association-act-title-27-chapter-30' },
    'South Dakota': { none: true, url: 'https://sdlegislature.gov/api/Statutes/43-15A.html?all=true' },
    'U.S. Virgin Islands': { none: true, url: 'https://usvipublicrecords.com/law/code/title-28' },
    'Wyoming': { none: true, url: 'https://wyoleg.gov/statutes/compress/title34.pdf' },
  },
};
