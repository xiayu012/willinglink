export default {
  topic: '公寓里协会必须投保的部分受损后，谁修、要不要尽快修',
  checked: '2026-12-23',
  // 有：条文说损坏由协会修（多数写明“promptly”），或保险金必须用来修；括号里写了只管哪一种。没有：读过公寓法，没有这类规定（括号外的说明在下面各行注释里）。
  // 起因：r/HOA 1pcf8kk、r/fuckHOA bx25n1。只用在公寓；很多州的独栋小区法也有同句，业主自己投保的房子用不上，没接。
  // 协会 5 个工作日内给保险证明的义务只在乔治亚 44-3-107(c) 读到；用“保险证明”“保险公司应业主要求出具”扫过其他公寓法，别处是保险公司应业主要求出具，没有给协会定期限。
  citations: ['§100.605(2)', '§11-114(g)', '§116.31135', '§1603-113', '§17(a)', '§18-13-118(a)', '§2239', '§27-31-240', '§27-31-250', '§3-112(g)', '§3-113(h)', '§32-25-8-10(a)', '§33-1253', '§3312(g)', '§339-cc(1)', '§34-36.1-3.13(h)', '§34.08.440(h)', '§35-8A-313(h)', '§356-B:43', '§36A-8-2', '§36B-3-113(h)', '§38-33.3-313(9)', '§381.9187(6)(a)', '§42-1904.01(i)', '§44-3-107(a)(1)', '§44-3-107(c)', '§44-3-94', '§448.3-113(8)', '§46:8B-24(a)', '§47-255(h)', '§47-7C-13', '§47-84(a)', '§47A-25', '§47C-3-113(h)', '§515A.3-112(g)', '§515B.3-113(h)', '§527', '§5311.14', '§57-8-30', '§57-8-31', '§63', '§64.34.352(7)', '§64.90.470(8)', '§66-27-413(h)', '§703.18(2)(a)', '§718.111(11)(f)', '§718.111(11)(j)', '§76-871(h)', '§81-313(h)', '§82.111(i)', '§9:1123.112'],
  where: {
    'Alabama': { has: '35-8A-313(h)', url: 'https://www.hopb.co/alabama-uniform-condominium-act-of-1991-chapter-8a' },
    'Alaska': { has: '34.08.440(h)', url: 'https://www.hopb.co/alaska-uniform-common-interest-ownership-act-title-34-chapter-08' },
    'Arizona': { has: '33-1253(I)、(J)', url: 'https://www.hopb.co/arizona-condominium-act-33-1201' },
    'Arkansas': { has: '18-13-118(a)（只规定保险金用来重建）', url: 'https://www.hopb.co/arkansas-horizontal-property-act-title-18-subtitle-2-chapter-13' },
    'California': { none: true, url: 'https://www.hopb.co/california-davis-stirling-common-interest-development-act' },
    'Colorado': { has: '38-33.3-313(9)', url: 'https://www.hopb.co/colorado-common-interest-ownership-act-article-33-3' },
    'Connecticut': { has: '47-255(h)、47-84(a)', url: 'https://www.cga.ct.gov/current/pub/chap_828.htm' },
    'Delaware': { has: '81-313(h)、2239', url: 'https://www.hopb.co/delaware-unit-property-act-title-25-chapter-22' },
    'District of Columbia': { has: '42-1904.01(i)', url: 'https://code.dccouncil.gov/us/dc/council/code/titles/42/chapters/19' },
    'Florida': { has: '718.111(11)(j)', url: 'https://florida.public.law/statutes/fla._stat._718.111' },
    'Georgia': { has: '44-3-94、44-3-107', url: 'https://www.hopb.co/georgia-condominium-act-title-44-chapter-3-title-3' },
    'Hawaii': { none: true, url: 'https://www.hopb.co/hawaii-condominium-property-act-title-28-chapter-514b' }, // 只说保险金由协会代管
    'Idaho': { none: true, url: 'https://www.hopb.co/idaho-condominium-property-act-title-55-chapter-15' },
    'Illinois': { has: '605/13（只规定保险金用来重建）', url: 'https://ilga.gov/Legislation/ILCS/Articles?ActID=2200&ChapterID=62' },
    'Indiana': { has: '32-25-8-10(a)', url: 'https://iga.in.gov/ic/2026/Title_32.html' },
    'Iowa': { none: true, url: 'https://www.legis.iowa.gov/docs/code/2025/499B.pdf' }, // 只说 30 天内没决定重建就变成共有
    'Kansas': { none: true, url: 'https://www.hopb.co/kansas-apartment-ownership-act-chapter-58-article-31' }, // 只说 120 天内没决定重建就变成共有
    'Kentucky': { has: '381.9187(6)(a)', url: 'https://codes.findlaw.com/ky/title-xxxii-ownership-and-conveyance-of-property/ky-rev-st-sect-381-9187/' },
    'Louisiana': { has: '9:1123.112(G)', url: 'https://www.hopb.co/louisiana-condominium-act-title-9-section-1141' },
    'Maine': { has: '1603-113', url: 'https://www.hopb.co/maine-condominium-act-title-33-chapter-31' },
    'Maryland': { has: '11-114(g)', url: 'https://www.hopb.co/maryland-condominium-act-title-11' },
    'Massachusetts': { has: '183A §17(a)（公共部分，损失不超过一成）', url: 'https://www.hopb.co/massachusetts-condominium-statute-part-ii-title-i-chapter-183a' },
    'Michigan': { none: true, url: 'https://www.legislature.mi.gov/documents/mcl/pdf/mcl-act-59-of-1978.pdf' }, // 交给章程写
    'Minnesota': { has: '515B.3-113(h)、515A.3-112(g)', url: 'https://www.revisor.mn.gov/statutes/2025/cite/515B/full' },
    'Mississippi': { none: true, url: 'https://www.hopb.co/mississippi-condominium-law-title-89-chapter-9' }, // 同句只在 2011 年没通过的议案里
    'Missouri': { has: '448.3-113(8)', url: 'https://revisor.mo.gov/main/ViewChapter.aspx?chapter=448' },
    'Montana': { none: true, url: 'https://www.hopb.co/montana-unit-ownership-act-condominiums-title-70-chapter-23' }, // 只说 60 天内没决定重建就退出公寓法
    'Nebraska': { has: '76-871(h)', url: 'https://nebraskalegislature.gov/laws/display_html.php?begin_section=76-801&end_section=76-894' },
    'Nevada': { has: 'NRS 116.31135', url: 'https://www.leg.state.nv.us/NRS/NRS-116.html' },
    'New Hampshire': { has: '356-B:43 III（只规定保险金用来修）', url: 'https://www.gc.nh.gov/rsa/html/XXXI/356-B/356-B-mrg.htm' },
    'New Jersey': { has: '46:8B-24(a)', url: 'https://www.hopb.co/new-jersey-condominium-act-chapter-46-8b' },
    'New Mexico': { has: '47-7C-13(H)', url: 'https://www.hopb.co/new-mexico-condominium-act-chapter-47-articles-7a-7b-7c-and-7d' },
    'New York': { has: '339-cc(1)', url: 'https://newyork.public.law/laws/n.y._real_property_law_article_9-b' },
    'North Carolina': { has: '47C-3-113(h)、47A-25', url: 'https://www.hopb.co/north-carolina-hoa-laws-condominium-act-chapter-47c' },
    'North Dakota': { none: true, url: 'https://ndlegis.gov/api/cencode/t47c04-1.pdf' }, // 交给章程写
    'Ohio': { has: '5311.14(A)（公共部分）', url: 'https://codes.ohio.gov/ohio-revised-code/chapter-5311' },
    'Oklahoma': { has: '60-527', url: 'https://www.hopb.co/oklahoma-unit-ownership-estate-act-title-60-sections-501-through-530' },
    'Oregon': { has: '100.605(2)', url: 'https://www.oregonlegislature.gov/bills_laws/ors/ors100.html' },
    'Pennsylvania': { has: '3312(g)', url: 'https://www.legis.state.pa.us/WU01/LI/LI/CT/HTM/68/00.033..HTM' },
    'Rhode Island': { has: '34-36.1-3.13(h)', url: 'https://webserver.rilegislature.gov/Statutes/TITLE34/34-36.1/34-III/34-36.1-3.13.htm' },
    'South Carolina': { has: '27-31-250(A)、(B)', url: 'https://www.scstatehouse.gov/Archives/CodeofLaws2024/t27c031' },
    'South Dakota': { none: true, url: 'https://sdlegislature.gov/api/Statutes/43-15A.html?all=true' }, // 只要求母契写明投保
    'Tennessee': { has: '66-27-413(h)', url: 'https://www.hopb.co/tennessee-condominium-act-of-2008-title-66-chapter-27-parts-2-to-5' },
    'Texas': { has: '82.111(i)', url: 'https://texas.public.law/statutes/tex._prop._code_section_82.111' },
    'Utah': { has: '57-8-30、57-8-31', url: 'https://le.utah.gov/xcode/Title57/Chapter8/C57-8_1800010118000101.pdf' },
    'Vermont': { has: '3-113(h)', url: 'https://legislature.vermont.gov/statutes/fullchapter/27A/003' },
    'Virginia': { none: true, url: 'https://law.lis.virginia.gov/vacodefull/title55.1/chapter19/' }, // 同句只在合作公寓法 55.1 第 21 章里
    'Washington': { has: '64.90.470(8)、64.34.352(7)', url: 'https://app.leg.wa.gov/RCW/default.aspx?cite=64.90.470' },
    'West Virginia': { has: '36B-3-113(h)、36A-8-2', url: 'https://www.hopb.co/west-virginia-uniform-common-interest-ownership-act-chapter-36b' },
    'Wisconsin': { has: '703.18(2)(a)（公共部分）', url: 'https://docs.legis.wisconsin.gov/statutes/statutes/703/165' },
    'Wyoming': { none: true, url: 'https://wyoleg.gov/statutes/compress/title34.pdf' },
    'Puerto Rico': { has: 'Act 129-2020 第 63 条（只管火灾，保险金用来重建）', url: 'https://constitutionpr.com/wp-content/uploads/2021/05/2020-a-129-2020-condominium-act.pdf' },
    'Guam': { none: true, url: 'https://col.guamcourts.gov/sites/default/files/21gc045.pdf' }, // 只说合理时间内没修好可以请求分割
    'U.S. Virgin Islands': { blocked: '第 925 条“损坏后的处理”正文打不开；读到的第 924 条只管投保', url: 'https://law.justia.com/codes/virgin-islands/2019/title-28/chapter-33/925/', tried: ['https://law.justia.com/codes/virgin-islands/2019/title-28/chapter-33/925/', 'https://law.justia.com/codes/virgin-islands/2019/title-28/chapter-33/924/', 'https://law.justia.com/codes/virgin-islands/2019/title-28/chapter-33'] },
    'Northern Mariana Islands': { has: 'Public Law 3-86 第 3-112(g) 条', url: 'https://cnmilaw.gov/pdf/public_laws/03/pl03-86.pdf' },
    'American Samoa': { blocked: '没有任何可读的英文条文来源：paclii.org 人机验证，asbar.org 拒绝程序访问；网上搜也只搜到行政规章', url: 'https://paclii.org/as/legis/consol_act/cap318', tried: ['https://paclii.org/as/legis/consol_act/cap318', 'https://pacliirms.austlii.edu.au/as/legis/consol_act/cap318', 'https://asbar.org/legal-resources/code-annotated/code-annotated-by-title-and-chapter/'] },
  },
};
