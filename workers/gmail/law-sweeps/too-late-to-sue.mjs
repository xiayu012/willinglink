export default {
  topic: '协会要求拆掉或改掉早就存在的东西，多久之内必须起诉',
  checked: '2026-12-23',
  // 有：条文自己写明管土地限制的，或上诉法院明说拿哪一条来管的。
  // 没有：没找到专管土地限制的期限，不等于没有期限。查的是各州管诉讼期限的条文，看的是网页工具的转述，
  //   阿拉斯加、亚利桑那、阿肯色、爱达荷、肯塔基、密西西比、新罕布什尔、新泽西、新墨西哥、南达科他、西弗吉尼亚、关岛只看了各条标题；
  //   内布拉斯加、堪萨斯、爱荷华、罗德岛、缅因、威斯康星只看了最像的一两条；俄克拉何马、华盛顿州、印第安纳、波多黎各看的是判决；马里兰看的是汇总页；
  //   田纳西、俄亥俄、伊利诺伊那一页没有读完；美属萨摩亚、北马里亚纳是从判决里看到的条文。
  //   这些州多半用书面合同或兜底的期限，法院怎么用没有逐州查，信里不引。印第安纳十年、蒙大拿八年是判例用的合同期限，太长，不引。
  // 信里引的九州都读到了原句，抄在各州那一行上面。
  citations: ['§6-2-34(6)', '§38-33.3-123(2)', '§52-575a', '§95.11(2)(b)', '§9-3-29', '§2001', '§1-50(a)(3)', '§16.051'],
  where: {
    // "The following must be commenced within six years: … [a]ctions for the use and occupation of land."（判决所引 §6-2-34(6)）；判决："we determine that the six-year time limitation of § 6-2-34(6) applies to this type of case."
    "Alabama": { has: "§6-2-34(6)", url: "https://law.justia.com/cases/alabama/court-of-appeals-civil/2016/2150365.html" },
    "Alaska": { none: true, url: "https://law.onecle.com/alaska/title-09/chapter-09.10/index.html" },
    "American Samoa": { none: true, url: "https://pacliirms.austlii.edu.au/as/cases/ASLawRp/2005/21.html" },
    "Arizona": { none: true, url: "https://www.azleg.gov/arsDetail?title=12" },
    "Arkansas": { none: true, url: "https://law.justia.com/codes/arkansas/2010/title-16/subtitle-5/chapter-56/subchapter-1/" },
    "California": { blocked: "§336(b) 五年：整句没读到，只读到片段", url: "https://california.public.law/codes/code_of_civil_procedure_section_336", tried: ["https://california.public.law/codes/code_of_civil_procedure_section_336", "https://findhoalaw.com/?p=4291", "https://findhoalaw.com/?p=4293", "https://rulesofcivilprocedure.com/ca/section-336/"] },
    // "… to compel the removal of any building or improvement because of the violation of the terms of any such building restriction unless the action is commenced within one year from the date from which the person commencing the action knew or in the exercise of reasonable diligence should have known of the violation …"
    "Colorado": { has: "§38-33.3-123(2)", url: "https://www.hopb.co/colorado-common-interest-ownership-act-article-33-3" },
    // "No action or any other type of court proceeding shall be brought to enforce a private restriction recorded in the land records … unless such action or proceeding shall be commenced within three years of the time that the person seeking to enforce such restriction had actual or constructive knowledge of such violation."
    "Connecticut": { has: "§52-575a", url: "https://codes.findlaw.com/ct/title-52-civil-actions/ct-gen-st-sect-52-575a/" },
    "Delaware": { none: true, url: "https://delcode.delaware.gov/title10/c081/index.shtml" },
    "District of Columbia": { none: true, url: "https://code.dccouncil.gov/us/dc/council/code/titles/12/chapters/3/index.full.html" },
    // (2) "WITHIN FIVE YEARS.— (b) A legal or equitable action on a contract, obligation, or liability founded on a written instrument …"；判决："the mandatory injunction was the appropriate means of enforcing the restrictions in this case, and the five-year statute of limitations applied."
    "Florida": { has: "§95.11(2)(b)", url: "https://law.justia.com/cases/florida/fourth-district-court-of-appeal/2009/4d08-2517-op.html" },
    // "All actions for breach of any covenant restricting lands to certain uses shall be brought within two years after the right of action accrues … the right of action shall accrue immediately upon the erection of a permanent fixture which results in a violation of the covenant restricting lands to certain uses …"
    "Georgia": { has: "§9-3-29", url: "https://codes.findlaw.com/ga/title-9-civil-practice/ga-code-sect-9-3-29/" },
    "Guam": { none: true, url: "https://www.legalfix.com/statutes/state-codes/guam/title-7/division-2/chapter-11" },
    "Hawaii": { none: true, url: "https://data.capitol.hawaii.gov/sessions/session2017/HRS-Chapter-PDF's/HRS_0657.pdf" },
    "Idaho": { none: true, url: "https://law.justia.com/codes/idaho/title-5/chapter-2/" },
    "Illinois": { none: true, url: "https://law.justia.com/codes/illinois/2019/chapter-735/act-735-ilcs-5/article-xiii/" },
    "Indiana": { none: true, url: "https://app.midpage.ai/document/marvin-hamilton-and-linda-hamilton-4033186" },
    "Iowa": { none: true, url: "https://www.legis.iowa.gov/docs/code/2025/614.24.pdf" },
    "Kansas": { none: true, url: "https://ksrevisor.gov/statutes/chapters/ch60/060_005_0011.html" },
    "Kentucky": { none: true, url: "https://apps.legislature.ky.gov/law/statutes/chapter.aspx?id=39261" },
    // "No action for injunction or for damages on account of the violation of a building restriction may be brought after two years from the commencement of a noticeable violation. … After the lapse of this period, the immovable on which the violation occurred is freed of the restriction that has been violated."
    "Louisiana": { has: "Civil Code article 781", url: "https://www.legis.la.gov/Legis/Law.aspx?d=110976" },
    "Maine": { none: true, url: "https://www.legislature.maine.gov/statutes/14/title14sec817.pdf" },
    "Maryland": { none: true, url: "https://www.hopb.co/miscellaneous-maryland-statutes-relevant-to-hoa" },
    "Massachusetts": { blocked: "第 184 章 23A 六年：整句没读到，只读到片段", url: "https://malegislature.gov/Laws/GeneralLaws/PartII/TitleI/Chapter184/Section23A", tried: ["https://malegislature.gov/Laws/GeneralLaws/PartII/TitleI/Chapter184/Section23A", "https://www.hopb.co/massachusetts-general-provisions-relative-to-real-property-part-ii-title-i-chapter-184", "https://syfert.com/massachusetts/sections/184-23A.html"] },
    "Michigan": { none: true, url: "https://www.legislature.mi.gov/documents/mcl/pdf/mcl-236-1961-58.pdf" },
    "Minnesota": { none: true, url: "https://www.revisor.mn.gov/statutes/cite/541/pdf" },
    "Mississippi": { none: true, url: "https://law.justia.com/codes/mississippi/title-15/chapter-1/" },
    "Missouri": { blocked: "516.095 两年：整句没读到，只读到片段", url: "https://www.revisor.mo.gov/main/OneSection.aspx?section=516.095", tried: ["https://www.revisor.mo.gov/main/OneSection.aspx?section=516.095", "https://codes.findlaw.com/mo/title-xxxv-civil-procedure-and-limitations/mo-rev-st-516-095/", "https://law.justia.com/codes/missouri/2022/title-xxxv/chapter-516/section-516-095/"] },
    "Montana": { none: true, url: "https://mca.legmt.gov/bills/mca/title_0700/chapter_0170/part_0020/section_0100/0700-0170-0020-0100.html" },
    "Nebraska": { none: true, url: "https://nebraskalegislature.gov/laws/statutes.php?statute=25-202" },
    "Nevada": { none: true, url: "https://www.leg.state.nv.us/Nrs/NRS-011.html" },
    "New Hampshire": { none: true, url: "https://gc.nh.gov/rsa/html/nhtoc/nhtoc-lii-508.htm" },
    "New Jersey": { none: true, url: "https://law.justia.com/codes/new-jersey/2018/title-2a/chapter-14" },
    "New Mexico": { none: true, url: "https://law.justia.com/codes/new-mexico/chapter-37/article-1" },
    // "An action to enforce the covenant or agreement by compelling the removal or alteration of a structure … cannot be maintained unless it is commenced (a) before the expiration of two years from the completion of the structure concerned …"
    "New York": { has: "§2001", url: "https://nysenate.gov/legislation/laws/RPA/2001" },
    // "Within six years an action - … (3) For injury to any incorporeal hereditament."；判决："N.C. Gen. Stat. § 1-50(a)(3) is the applicable statute of limitations in the present case."
    "North Carolina": { has: "§1-50(a)(3)", url: "https://cite.case.law/nc-app/134/645/" },
    "North Dakota": { none: true, url: "https://ndlegis.gov/cencode/T28C01.pdf" },
    "Northern Mariana Islands": { none: true, url: "https://cnmilaw.gov/docs/supreme/2009-MP-16.pdf" },
    "Ohio": { none: true, url: "https://codes.ohio.gov/ohio-revised-code/chapter-2305" },
    "Oklahoma": { none: true, url: "https://law.justia.com/cases/oklahoma/court-of-appeals-civil/2009/461300.html" },
    "Oregon": { none: true, url: "https://www.oregonlegislature.gov/bills_laws/ORS/ors012.html" },
    "Pennsylvania": { none: true, url: "https://www.legis.state.pa.us/WU01/LI/LI/CT/HTM/42/00.055..HTM" },
    "Puerto Rico": { none: true, url: "https://dts.poderjudicial.pr/ta/2022/KLAN202100425-29062022.pdf" },
    "Rhode Island": { none: true, url: "https://webserver.rilegislature.gov/Statutes/TITLE34/34-4/34-4-21.htm" },
    "South Carolina": { none: true, url: "https://www.scstatehouse.gov/code/t15c003" },
    "South Dakota": { none: true, url: "https://law.justia.com/codes/south-dakota/2006/15/15-2.html" },
    "Tennessee": { none: true, url: "https://unicourt.github.io/cic-code-tn/transforms/tn/octn/r76/gov.tn.tca.title.28.html" },
    // "Every action for which there is no express limitations period, except an action for the recovery of real property, must be brought not later than four years after the day the cause of action accrues."；判决："Actions regarding the breach of restrictive covenants are subject to a four-year statute of limitations when the legislature has provided no cause-specific limitations period."
    "Texas": { has: "§16.051", url: "https://law.justia.com/cases/texas/third-court-of-appeals/2002/11292.html" },
    "U.S. Virgin Islands": { none: true, url: "https://law.justia.com/codes/virgin-islands/2019/title-5/subtitle-1/part-i/chapter-3/31/" },
    "Utah": { none: true, url: "https://le.utah.gov/xcode/Title78B/Chapter2/C78B-2_1800010118000101.pdf" },
    "Vermont": { none: true, url: "https://legislature.vermont.gov/statutes/fullchapter/12/023" },
    "Virginia": { none: true, url: "https://law.lis.virginia.gov/vacodefull/title8.01/chapter4/" },
    "Washington": { none: true, url: "https://law.justia.com/cases/washington/court-of-appeals-division-ii/2021/54477-6.html" },
    "West Virginia": { none: true, url: "https://code.wvlegislature.gov/55-2/" },
    "Wisconsin": { none: true, url: "https://docs.legis.wisconsin.gov/document/statutes/893.36" },
    "Wyoming": { none: true, url: "https://law.justia.com/codes/wyoming/2010/Title1/chapter3.html" },
  },
};
