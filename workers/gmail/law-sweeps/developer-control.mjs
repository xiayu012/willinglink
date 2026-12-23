import { CONTROL_STATES, controlRule } from '../developer-control.mjs';

export default {
  topic: '开发商控制期：卖到多少后业主能选几席董事、多少天内选，控制期最晚何时结束',
  checked: '2026-12-23',
  // 有：条文按卖出比例写明业主选几席或控制期何时结束；没有：读过条文没有这种比例。规则和句子在 developer-control.mjs。起因：r/HOA 1x0vyuw（得州）。
  // 只有一类有的：犹他公寓（57-8-16.5 三种情形以最后发生的为准）、佐治亚独栋（44-3-232.1 没有比例）、肯塔基独栋（381.788 只叫声明书自己写）、北卡独栋（47F-3-103 没有数字）不收。
  // 加州只有房地产专员的规章，通过网页摘录核对了“20%”“45 days”“six months”几处原句。和全美协会（CAI）的移交条文总表对过，总表漏了好几个州，以条文为准。
  // 华盛顿州和田纳西公寓只管某年以后设立的（64.90.360(2)、66-27-202(a)）；华盛顿更早的公寓看 64.34.308，更早的独栋（64.38）没有。
  citations: ['§100.200(2)', '§100.205', '§100.210(1)', '§100.210(3)', '§11-109(c)(16)', '§116.31032(1)', '§116.31032(2)', '§116.31032(3)', '§11B-106.1(a)', '§1603-103(d)', '§209.00591(c)', '§2792.17(a)', '§2792.19(c)(1)', '§3-103(d)', '§3-103(e)', '§33', '§33-1243', '§3303(c)', '§3303(d)', '§34-36.1-3.03(d)', '§34-36.1-3.03(e)', '§34.08.330(d)', '§34.08.330(e)', '§35-8A-303(d)', '§35-8A-303(e)', '§356-B:40', '§36B-3-103(d)', '§36B-3-103(e)', '§38-33.3-303(5)', '§38-33.3-303(6)', '§381.9169(4)', '§381.9169(5)', '§42-1903.02(a)', '§42-1903.02(d)', '§44-3-101(a)', '§44-3-101(c)', '§448.3-103(4)', '§448.3-103(5)', '§45:22A-47(a)', '§46:8B-12.1(a)', '§46:8B-12.1(b)', '§47-16-8', '§47-245(d)', '§47-245(e)', '§47-7C-3', '§47C-3-103(d)', '§47C-3-103(e)', '§514B-106(d)', '§515B.3-103(d)', '§515B.3-103(d)(3)', '§5303(c)', '§5303(d)', '§5311.08', '§55-3204A(1)(b)', '§55-3204A(1)(c)', '§55-3204A(3)', '§55.1-1943', '§559.152(2)', '§57-8a-502(1)', '§6303(c)', '§6303(d)', '§64.90.415', '§64.34.308(5)(b)', '§64.34.308(5)', '§64.34.308(6)', '§66-27-403(c)', '§66-27-403(d)', '§703.15(2)(c)', '§703.15(2)(d)', '§718.301(1)', '§718.301(2)', '§720.307(1)', '§720.307(2)', '§76-861(d)', '§76-861(e)', '§81-303(c)', '§81-303(d)', '§82.103(c)', '§82.103(d)', '§94.604(1)', '§94.604(3)', '§94.609(1)', '§94.609(3)', '§9:1141.22'],
  where: {
    ...Object.fromEntries(CONTROL_STATES.map((state) => {
      const [hoa, condo] = [controlRule(state, false), controlRule(state, true)];
      const cites = (r) => [...new Set(r.steps.map((s) => s.cite))].join('、');
      const has = hoa === condo ? cites(hoa) : [hoa && `独栋小区 ${cites(hoa)}`, condo && `公寓 ${cites(condo)}`].filter(Boolean).join('；');
      return [state, { has, url: (hoa || condo).url, read: '2026-12-23 读过原文' }];
    })),
    'American Samoa': { blocked: '没有任何可读的英文条文来源：paclii.org 人机验证，asbar.org 拒绝程序访问', url: 'https://paclii.org/as/legis/consol_act/cap318', tried: ['https://paclii.org/as/legis/consol_act/cap318', 'https://pacliirms.austlii.edu.au/as/legis/consol_act/cap318', 'https://asbar.org/legal-resources/code-annotated/code-annotated-by-title-and-chapter/'] },
    'Arkansas': { none: true, url: 'https://www.hopb.co/arkansas-horizontal-property-act-title-18-subtitle-2-chapter-13' },
    'Guam': { none: true, url: 'https://col.guamcourts.gov/sites/default/files/21gc045.pdf' },
    'Indiana': { none: true, url: 'https://iga.in.gov/ic/2026/Title_32/Article_25.5.pdf' },
    'Iowa': { none: true, url: 'https://www.legis.iowa.gov/docs/code/2025/499B.pdf' },
    'Kansas': { none: true, url: 'https://www.hopb.co/kansas-uniform-common-interest-owners-bill-of-rights-act-chapter-58-article-46' },
    'Massachusetts': { none: true, url: 'https://www.hopb.co/massachusetts-condominium-statute-part-ii-title-i-chapter-183a' },
    'Mississippi': { none: true, url: 'https://www.hopb.co/mississippi-condominium-law-title-89-chapter-9' },
    'Montana': { none: true, url: 'https://www.hopb.co/montana-unit-ownership-act-condominiums-title-70-chapter-23' },
    'New York': { none: true, url: 'https://newyork.public.law/laws/n.y._real_property_law_article_9-b', why: '法律没有；13 NYCRR 22.3 只要求发售文件披露开发商控制董事会的期限' },
    'North Dakota': { none: true, url: 'https://ndlegis.gov/cencode/t47c04-1.pdf' },
    'Oklahoma': { none: true, url: 'https://www.hopb.co/oklahoma-unit-ownership-estate-act-title-60-sections-501-through-530' },
    'South Carolina': { none: true, url: 'https://www.scstatehouse.gov/code/t27c031.php' },
    'South Dakota': { none: true, url: 'https://sdlegislature.gov/api/Statutes/43-15A.html?all=true' },
    'U.S. Virgin Islands': { none: true, url: 'https://usvipublicrecords.com/law/code/title-28' },
    'Wyoming': { none: true, url: 'https://wyoleg.gov/statutes/compress/title34.pdf' },
  },
};
