// 查法条必须查遍全美（2026-12-19 jimmy：“正在开发的时候，就要看一下别的州，整个美国所有的州的法律都看一下……比如说华盛顿 D.C.，
// 比如说波多黎各。反正只要是美国，都要查阅法律”）。写在记忆里的原则没有被执行（当天合并 78 次，总纲只打开过 1 次），所以由测试强制：
// 代码里每出现一条新的法条引用，这里必须有一条记录，把下面 56 个辖区逐个交代清楚，否则 law-sweeps.test.mjs 失败。
import { MEETING_STATES } from './special-meeting-states.mjs';

export const JURISDICTIONS = MEETING_STATES;

/**
 * 一条记录 = 一个手段（比如“太阳能申请逾期视为批准”）。
 * citations：这次写进代码的引用原文（和代码里一字不差，如 '§714(e)(2)'）。
 * where：每个辖区一项，三种之一：
 *   { has: '引用', url }   读过官方原文，有这条手段
 *   { none: true, url }    查过官方原文或官方目录，没有
 *   { blocked: '原因', url } 官网打不开或要付费（不绕过），信里对这个辖区不写法条
 * @type {{ topic: string, checked: string, citations: string[], where: Record<string, { has?: string, none?: boolean, blocked?: string, url: string }> }[]}
 */
export const SWEEPS = [
  {
    topic: '太阳能申请逾期未答复的后果（视为批准或可直接安装）',
    checked: '2026-12-19',
    // 堪萨斯立法研究部总表（2024-02）标“无相关立法”的州记 none，出处就是那张表；表本身漏过明尼苏达和密歇根，以后读到原文要改。
    citations: ['§714(e)(2)', '§38-30-168(2)(a)', '§500.216', '§559.311', '§559.313', '§559.315'],
    where: {
      'California': { has: '§714(e)(2)', url: 'https://leginfo.legislature.ca.gov/faces/codes_displaySection.xhtml?lawCode=CIV&sectionNum=714.' },
      'Colorado': { has: '§38-30-168(2)(a)', url: 'https://leg.colorado.gov/sites/default/files/2021a_1229_signed.pdf' },
      'Minnesota': { has: '§500.216', url: 'https://www.revisor.mn.gov/statutes/cite/500.216' },
      'Michigan': { has: '§559.311', url: 'https://www.legislature.mi.gov/documents/mcl/pdf/mcl-Act-68-of-2024.pdf' },
      'Arizona': { none: true, url: 'https://www.azleg.gov/ars/33/01816.htm' },
      'Washington': { none: true, url: 'https://app.leg.wa.gov/RCW/default.aspx?cite=64.38.055' },
      'Nevada': { none: true, url: 'https://www.leg.state.nv.us/NRS/NRS-278.html' },
      'North Carolina': { none: true, url: 'https://www.ncleg.gov/EnactedLegislation/Statutes/HTML/BySection/Chapter_22B/GS_22B-20.html' },
      'Maryland': { none: true, url: 'https://mgaleg.maryland.gov/mgawebsite/Laws/StatuteText?article=grp&section=2-119&enactments=false' },
      'West Virginia': { none: true, url: 'https://code.wvlegislature.gov/36-4-19/' },
      'Maine': { none: true, url: 'https://legislature.maine.gov/statutes/33/title33sec1423.html' },
      'Florida': { none: true, url: 'https://www.leg.state.fl.us/statutes/index.cfm?App_mode=Display_Statute&URL=0100-0199/0163/Sections/0163.04.html' },
      'Massachusetts': { none: true, url: 'https://malegislature.gov/Laws/GeneralLaws/PartII/TitleI/Chapter184/Section23C' },
      'Vermont': { none: true, url: 'https://legislature.vermont.gov/statutes/section/27/005/00544' },
      'Missouri': { none: true, url: 'https://revisor.mo.gov/main/OneSection.aspx?section=442.404' },
      'Ohio': { none: true, url: 'https://codes.ohio.gov/ohio-revised-code/section-5312.16' },
      'Delaware': { none: true, url: 'https://delcode.delaware.gov/title25/c003/index.html' },
      'New Jersey': { none: true, url: 'https://pub.njleg.gov/bills/2006/PL07/153_.HTM' },
      'Indiana': { none: true, url: 'https://iga.in.gov/ic/2025/Title_32/Article_25.5/Chapter_3.5.pdf' },
      'Texas': { none: true, url: 'https://statutes.capitol.texas.gov/Docs/PR/htm/PR.202.htm' },
      'Utah': { none: true, url: 'https://le.utah.gov/xcode/Title57/Chapter8A/57-8a-S701.html' },
      'Connecticut': { none: true, url: 'https://www.cga.ct.gov/current/pub/chap_828.htm' },
      'Wyoming': { none: true, url: 'https://wyoleg.gov/statutes/compress/title34.pdf' },
      'Iowa': { none: true, url: 'https://www.legis.iowa.gov/docs/code/564A.8.pdf' },
      'Illinois': { has: '765 ILCS 165/30(c)', url: 'https://www.ilga.gov/documents/legislation/ilcs/documents/076501650K30.htm' },
      'Idaho': { blocked: '总表标有合理限制条，现行节号没找到', url: 'https://legislature.idaho.gov/statutesrules/idstat/title55/t55ch32/sect55-3212/' },
      'Alabama': { none: true, url: 'https://klrd.gov/2024/02/01/state-regulations-of-homeowners-associations-abilities-to-restrict-solar-panels/' },
      'Alaska': { none: true, url: 'https://klrd.gov/2024/02/01/state-regulations-of-homeowners-associations-abilities-to-restrict-solar-panels/' },
      'Arkansas': { none: true, url: 'https://klrd.gov/2024/02/01/state-regulations-of-homeowners-associations-abilities-to-restrict-solar-panels/' },
      'Georgia': { none: true, url: 'https://klrd.gov/2024/02/01/state-regulations-of-homeowners-associations-abilities-to-restrict-solar-panels/' },
      'Kansas': { none: true, url: 'https://klrd.gov/2024/02/01/state-regulations-of-homeowners-associations-abilities-to-restrict-solar-panels/' },
      'Kentucky': { none: true, url: 'https://klrd.gov/2024/02/01/state-regulations-of-homeowners-associations-abilities-to-restrict-solar-panels/' },
      'Mississippi': { none: true, url: 'https://klrd.gov/2024/02/01/state-regulations-of-homeowners-associations-abilities-to-restrict-solar-panels/' },
      'Nebraska': { none: true, url: 'https://klrd.gov/2024/02/01/state-regulations-of-homeowners-associations-abilities-to-restrict-solar-panels/' },
      'North Dakota': { none: true, url: 'https://klrd.gov/2024/02/01/state-regulations-of-homeowners-associations-abilities-to-restrict-solar-panels/' },
      'Oklahoma': { none: true, url: 'https://klrd.gov/2024/02/01/state-regulations-of-homeowners-associations-abilities-to-restrict-solar-panels/' },
      'Pennsylvania': { none: true, url: 'https://klrd.gov/2024/02/01/state-regulations-of-homeowners-associations-abilities-to-restrict-solar-panels/' },
      'South Carolina': { none: true, url: 'https://klrd.gov/2024/02/01/state-regulations-of-homeowners-associations-abilities-to-restrict-solar-panels/' },
      'South Dakota': { none: true, url: 'https://klrd.gov/2024/02/01/state-regulations-of-homeowners-associations-abilities-to-restrict-solar-panels/' },
      'Tennessee': { none: true, url: 'https://klrd.gov/2024/02/01/state-regulations-of-homeowners-associations-abilities-to-restrict-solar-panels/' },
      'Virginia': { none: true, url: 'https://klrd.gov/2024/02/01/state-regulations-of-homeowners-associations-abilities-to-restrict-solar-panels/' },
      'Wisconsin': { none: true, url: 'https://klrd.gov/2024/02/01/state-regulations-of-homeowners-associations-abilities-to-restrict-solar-panels/' },
      'Rhode Island': { none: true, url: 'https://klrd.gov/2024/02/01/state-regulations-of-homeowners-associations-abilities-to-restrict-solar-panels/' },
      'Oregon': { blocked: '读到的是非官方转载，官网原文待核', url: 'https://www.oregonlegislature.gov/bills_laws/ors/ors094.html' },
      'Hawaii': { blocked: '官网拒绝访问', url: 'https://www.capitol.hawaii.gov/hrscurrent/Vol03_Ch0121-0200D/HRS0196/HRS_0196-0007.htm' },
      'Louisiana': { blocked: '没找到现行条文页面', url: 'https://legis.la.gov/legis/Law.aspx?d=107285' },
      'Montana': { blocked: '条文页面 404', url: 'https://leg.mt.gov/bills/mca/title_0700/chapter_0010/part_0050/section_0230/0700-0010-0050-0230.html' },
      'New York': { blocked: '只读到地役权条文，协会限制条没找到', url: 'https://www.nysenate.gov/legislation/laws/RPP/335-B' },
      'New Mexico': { blocked: '官方数据库拒绝访问', url: 'https://nmonesource.com/nmos/nmsa/en/item/4370/index.do' },
      'New Hampshire': { blocked: '共管法页面没有相关内容，未读全', url: 'https://gc.nh.gov/rsa/html/XXXI/356-B/356-B-mrg.htm' },
      'District of Columbia': { blocked: '只查了共管章目录', url: 'https://code.dccouncil.gov/us/dc/council/code/titles/42/chapters/19/' },
      'Puerto Rico': { blocked: '没有取到现行法条', url: 'https://www.oslpr.org/' },
      'Guam': { blocked: '官网跳转后没取到', url: 'https://guamcourts.org/CompilerofLaws/GCA/21gca.html' },
      'U.S. Virgin Islands': { blocked: '官方代码只在付费服务商页面', url: 'https://www.lexisnexis.com/hottopics/vicode/' },
      'Northern Mariana Islands': { blocked: '官网只到目录，未逐节查', url: 'https://cnmilaw.gov/commonwealth-code' },
      'American Samoa': { blocked: '网站拒绝访问', url: 'https://asbar.org/code-annotated/' },
    },
  },
];
