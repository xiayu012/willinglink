import { ACCESS_STATES, accessRule } from '../unit-access.mjs';

export default {
  topic: '进邻居那套房查漏修漏的权利（业主之间互相让路，或协会的进门权）',
  checked: '2026-12-23',
  // 有：读到条文原句，逐州写在 unit-access.mjs；没有：本地法条库按“进出、进入、让路＋单元／公寓＋维修”逐段搜过该州公寓法，没有这一句。
  // 起因：r/HOA 1lvmwoz（加州，隔壁不回话）。加州进门权只看章程，信里不引；加州的 §4775(a)(1) 是公用部分归协会修，同一条规则的全美记录在“维修责任归谁”那条。
  // 爱达荷、密西西比只说章程“可以”规定协会进门；路易斯安那公寓法没有这句，2025 年起独栋小区 9:1141.33 只给协会；俄亥俄公寓法没有，5312.08(B) 只为协会履行职责。都不写进信。
  citations: ['§100.540(2)', '§100.540(4)', '§11-108.1', '§11-125(e)', '§116.3107', '§1603-107', '§27-31-280', '§3-107', '§32-25-4-3(h)', '§33-1247', '§3307(a)', '§339-i(5)', '§34-36.1-3.07(a)', '§34.08.380', '§35-8A-307', '§356-B:41', '§36B-3-107', '§38-33.3-307', '§381.9175(1)', '§4(2)', '§42-1903.07(a)', '§44-3-105', '§448.3-107', '§45106(f)', '§46:8B-14(a)', '§46:8B-15(b)', '§47-249', '§47-7C-7', '§4775(a)(1)', '§47C-3-107', '§514B-137', '§515B.3-107(a)', '§515B.3-107(c)', '§527', '§55.1-1955', '§57-8-7', '§57-8-7(8)', '§58-3106(f)', '§64.34.328', '§64.90.440', '§66-27-407', '§70-23-504(2)', '§703.32(4)', '§718.111(5)(a)', '§718.113(1)', '§76-865', '§81-307', '§82.107(a)', '§905(f)'],
  where: {
    ...Object.fromEntries(ACCESS_STATES.map((state) => { const r = accessRule(state); return [state, { has: r.owners ? `${r.cite}（业主之间和协会）` : `${r.cite}（只有协会）`, url: r.url, read: '2026-12-23 读过原句' }]; })),
    'Arkansas': { none: true, url: 'https://www.hopb.co/arkansas-horizontal-property-act-title-18-subtitle-2-chapter-13' },
    'California': { none: true, url: 'https://www.hopb.co/california-davis-stirling-common-interest-development-act' },
    'Idaho': { none: true, url: 'https://www.hopb.co/idaho-condominium-property-act-title-55-chapter-15' },
    'Iowa': { none: true, url: 'https://www.hopb.co/iowa-horizontal-property-act-condominiums-title-xii-chapter-499b' },
    'Louisiana': { none: true, url: 'https://legis.la.gov/legis/Law.aspx?d=106569' },
    'Michigan': { none: true, url: 'https://www.hopb.co/michigan-condominium-act-59-of-1978' },
    'Mississippi': { none: true, url: 'https://www.hopb.co/mississippi-condominium-law-title-89-chapter-9' },
    'North Dakota': { none: true, url: 'https://www.hopb.co/north-dakota-condominium-ownership-of-real-property-title-47-chapter-47-04-1' },
    'Ohio': { none: true, url: 'https://codes.ohio.gov/ohio-revised-code/chapter-5311' },
    'South Dakota': { none: true, url: 'https://sdlegislature.gov/api/Statutes/43-15A.html?all=true' },
    'Wyoming': { none: true, url: 'https://wyoleg.gov/statutes/compress/title34.pdf' },
    'American Samoa': { blocked: '没有任何可读的英文条文来源：paclii.org 人机验证，asbar.org 拒绝程序访问', url: 'https://paclii.org/as/legis/consol_act/cap318', tried: ['https://paclii.org/as/legis/consol_act/cap318', 'https://pacliirms.austlii.edu.au/as/legis/consol_act/cap318', 'https://asbar.org/legal-resources/code-annotated/code-annotated-by-title-and-chapter/'] },
    'Puerto Rico': { has: '2020 年第 129 号法（公寓法）：紧急时董事会可进屋查漏，漏点在哪户由哪户还修理费；条号没有核到，信里不引', url: 'https://constitutionpr.com/wp-content/uploads/2021/05/2020-a-129-2020-condominium-act.pdf', read: '2026-12-23 读过原句' },
  },
};
