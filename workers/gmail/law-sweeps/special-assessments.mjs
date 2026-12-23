export default {
  topic: '特别摊派和会费上涨要不要业主投票、有没有上限，储备金和储备金研究是不是必须做',
  checked: '2026-12-23',
  // 有：条文对特别摊派或会费上涨设了上限、要求业主投票或批准、要求事先通知，或要求协会设储备金、做储备金研究；没有：本地和联网都没摘到。起因：5.5 万帖里“特别摊派和储备金”1111 帖，按帖数排第三（jimmy 2026-12-21 13:03 “动手”）。
  citations: ['§ 11-109.2(e)', '§ 116.3115', '§ 11B-112.2(f)', '§ 1603-103(c)', '§ 18', '§ 209.0051', '§ 27-30-140', '§ 3-123(b)', '§ 3-123(c)', '§ 32-25.5-3-3', '§ 33-1243', '§ 3303(b)', '§ 34-36.1-3.03(c)', '§ 35-8A-303(c)', '§ 356-B:40-c', '§ 36B-3-103(c)', '§ 38-33.3-303(4)', '§ 381.797', '§ 44-3-80(g)', '§ 448.3-103', '§ 47-261e(b)', '§ 47-261e(c)', '§ 47-7C-3', '§ 47C-3-103(c)', '§ 47F-3-103(c)', '§ 5100(a)', '§ 514B-148(e)', '§ 5303(b)', '§ 55-3204(3)(d)', '§ 55.1-1825', '§ 55.1-1964', '§ 5605(b)', '§ 5610', '§ 5615', '§ 58-4620', '§ 58-4620(c)', '§ 64.90.525(3)', '§ 66-27-706', '§ 718.112(2)(c)', '§ 720.303(2)(c)', '§ 76-861(c)', '§ 81-324(b)', '§ 81-324(c)', '§ 9:1141.34'],
  where: {
    'Alabama': { has: '35-8A-303(c)', url: 'https://www.hopb.co/alabama-uniform-condominium-act-of-1991-chapter-8a' },  // 2026-12-23 读原文确认
    'Alaska': { has: '34.08.330(c)', url: 'https://www.hopb.co/alaska-uniform-common-interest-ownership-act-title-34-chapter-08' },  // 2026-12-23 读原文确认
    'American Samoa': { blocked: '没有任何可读的英文条文来源：paclii.org 人机验证，asbar.org 拒绝程序访问', url: 'https://paclii.org/as/legis/consol_act/cap318', tried: ['https://paclii.org/as/legis/consol_act/cap318', 'https://pacliirms.austlii.edu.au/as/legis/consol_act/cap318', 'https://asbar.org/legal-resources/code-annotated/code-annotated-by-title-and-chapter/'] },
    'Arizona': { has: '33-1803', url: 'https://www.hopb.co/arizona-planned-communities-act-ars-section-33-1801' },
    'Arkansas': { has: '18-13-116', url: 'https://www.hopb.co/arkansas-horizontal-property-act-title-18-subtitle-2-chapter-13' },  // 存疑项由 verify.mjs 读点名条文确认
    'California': { has: '5605(b), (d)(3)', url: 'https://www.hopb.co/california-davis-stirling-common-interest-development-act' },
    'Colorado': { has: '38-33.3-317(1)', url: 'https://www.hopb.co/colorado-common-interest-ownership-act-article-33-3' },
    'Connecticut': { has: '47-261e', url: 'https://www.hopb.co/connecticut-common-interest-ownership-act-title-47-chapter-828' },
    'Delaware': { has: 'special assessments', url: 'https://www.hopb.co/delaware-uniform-common-interest-ownership-act-title-25-chapter-81' },
    'District of Columbia': { none: true, url: 'https://code.dccouncil.gov/us/dc/council/code/titles/42/chapters/19/index.full.html' },  // 2026-12-23 读原文确认
    'Florida': { has: '718.112(2)(c)', url: 'https://www.hopb.co/florida-condominium-act-chapter-718' },
    'Georgia': { has: 'special assessments', url: 'https://www.hopb.co/georgia-condominium-act-title-44-chapter-3-title-3' },
    'Guam': { none: true, url: 'https://col.guamcourts.gov/sites/default/files/21gc045.pdf' },
    'Hawaii': { has: '514B-148', url: 'https://www.hopb.co/hawaii-condominium-property-act-title-28-chapter-514b' },
    'Idaho': { has: '55-3204(3)(d)', url: 'https://legislature.idaho.gov/wp-content/uploads/statutesrules/idstat/Title55/T55CH32.pdf' },
    'Illinois': { has: '160/1-45(c)', url: 'https://www.hopb.co/illinois-common-interest-community-association-act-765-ilcs-160' },
    'Indiana': { has: 'special assessments', url: 'https://www.hopb.co/indiana-condominium-act-title-32-article-25' },
    'Iowa': { none: true, url: 'https://www.legis.iowa.gov/docs/code/2025/499B.pdf' },  // 2026-12-23 读原文确认
    'Kansas': { has: '58-4620', url: 'https://www.hopb.co/kansas-uniform-common-interest-owners-bill-of-rights-act-chapter-58-article-46' },
    'Kentucky': { has: '381.797', url: 'https://www.hopb.co/kentucky-planned-community-act' },
    'Louisiana': { has: '9:1121.108', url: 'https://www.hopb.co/louisiana-condominium-act-title-9-section-1141' },
    'Maine': { has: '1603-103', url: 'https://www.hopb.co/maine-condominium-act-title-33-chapter-31' },
    'Maryland': { has: '11-109', url: 'https://www.hopb.co/maryland-condominium-act-title-11' },
    'Massachusetts': { has: '§ 10(i)', url: 'https://www.hopb.co/massachusetts-condominium-statute-part-ii-title-i-chapter-183a' },
    'Michigan': { has: '559.205', url: 'https://www.hopb.co/michigan-condominium-act-59-of-1978' },
    'Minnesota': { has: '515B.3-1141', url: 'https://www.hopb.co/minnesota-common-interest-ownership-act-chapter-515b' },
    'Mississippi': { none: true, url: 'https://www.hopb.co/mississippi-condominium-law-title-89-chapter-9' },
    'Missouri': { has: '448.3-103', url: 'https://revisor.mo.gov/main/OneChapter.aspx?chapter=448' },  // 2026-12-23 读原文确认
    'Montana': { none: true, url: 'https://www.hopb.co/montana-unit-ownership-act-condominiums-title-70-chapter-23' },
    'Nebraska': { has: '76-861(c)', url: 'https://nebraskalegislature.gov/laws/laws-index/chap76-full.html' },  // 2026-12-23 读原文确认
    'Nevada': { has: 'NRS 116B.600', url: 'https://www.hopb.co/nevada-condominium-hotel-act-chapter-116b' },
    'New Hampshire': { has: '356-B:40-c', url: 'https://www.hopb.co/new-hampshire-condominium-act-title-xxxi-chapter-356b' },
    'New Jersey': { has: '45:22A-45a（只管主承重结构的维修；别的摊派没读到要业主投票的条文）', quote: 'the executive board may, without the consent of the owners or approval of a developer selling units in the planned real estate development, adopt an assessment payable by the owners over one or more fiscal years', url: 'https://www.hopb.co/new-jersey-planned-real-estate-development-full-disclosure-act-predfda-chapter-45-22a-21' },
    'New Mexico': { has: '47-7C-3(C)', url: 'https://codes.findlaw.com/nm/chapter-47-property-law/nm-st-sect-47-7c-3/' },  // 2026-12-23 读原文确认
    'New York': { has: '339-mm', url: 'https://newyork.public.law/laws/n.y._real_property_law_section_339-d' },  // 存疑项由 verify.mjs 读点名条文确认
    'North Carolina': { has: '47F-3-103(c), 47C-3-103(c)', url: 'https://house.ncleg.gov/Laws/GeneralStatuteSections/Chapter47C' },  // 2026-12-23 读原文确认
    'North Dakota': { none: true, url: 'https://ndlegis.gov/cencode/t47c04-1.pdf' },
    'Northern Mariana Islands': { none: true, url: 'https://cnmilaw.gov/commonwealth-code' },
    'Ohio': { has: '5311.081', url: 'https://codes.ohio.gov/ohio-revised-code/chapter-5311' },
    'Oklahoma': { none: true, url: 'https://www.hopb.co/oklahoma-unit-ownership-estate-act-title-60-sections-501-through-530' },  // 2026-12-23 读原文确认
    'Oregon': { has: '100.175', url: 'https://www.oregonlegislature.gov/bills_laws/ors/ors100.html' },
    'Pennsylvania': { has: '3303(b), 5303(b)', url: 'https://www.legis.state.pa.us/WU01/LI/LI/CT/HTM/68/00.033..HTM' },  // 2026-12-23 读原文确认
    'Puerto Rico': { has: '49', url: 'https://constitutionpr.com/wp-content/uploads/2021/05/2020-a-129-2020-condominium-act.pdf' },
    'Rhode Island': { has: '34-36.1-3.03(c)', url: 'https://webserver.rilegislature.gov/Statutes/TITLE34/34-36.1/34-III/34-36.1-3.03.htm' },  // 2026-12-23 读原文确认
    'South Carolina': { has: '27-30-140', url: 'https://www.scstatehouse.gov/code/t27c030' },  // 2026-12-23 读原文确认
    'South Dakota': { none: true, url: 'https://sdlegislature.gov/api/Statutes/43-15A.html?all=true' },
    'Tennessee': { has: '66-27-403', url: 'https://www.hopb.co/tennessee-condominium-act-of-2008-title-66-chapter-27-parts-2-to-5' },
    'Texas': { has: '204.001', url: 'https://statutes.capitol.texas.gov/Docs/PR/htm/PR.204.htm' },
    'U.S. Virgin Islands': { blocked: '只找到 Justia（人机验证），官方站没有可读条文', url: 'https://law.justia.com/codes/virgin-islands/title-28/chapter-33/', tried: ['https://law.justia.com/codes/virgin-islands/title-28/chapter-33/', 'https://law.justia.com/codes/virgin-islands/2019/title-28/chapter-23/531/', 'https://codes.findlaw.com/vi/'] },
    'Utah': { has: '57-8a-211', url: 'https://le.utah.gov/xcode/Title57/Chapter8A/C57-8a_1800010118000101.pdf' },
    'Vermont': { has: '§ 3-123', url: 'https://legislature.vermont.gov/statutes/fullchapter/27A/003' },
    'Virginia': { has: '§ 55.1-1826', url: 'https://law.lis.virginia.gov/vacodefull/title55.1/chapter18/' },
    'Washington': { has: '64.34.308', url: 'https://app.leg.wa.gov/RCW/default.aspx?cite=64.34&full=true' },
    'West Virginia': { has: '36B-3-103(c)', url: 'https://code.wvlegislature.gov/36B-3/' },  // 2026-12-23 读原文确认
    'Wisconsin': { has: '703.163(4)', url: 'https://docs.legis.wisconsin.gov/statutes/statutes/703.pdf' },
    'Wyoming': { none: true, url: 'https://wyoleg.gov/statutes/compress/title34.pdf' },
  },
};
