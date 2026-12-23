export default {
  topic: '协会要不要给管钱的董事、高管投保“内部人盗窃”保险（fidelity bond、crime insurance）',
  checked: '2026-12-23',
  // 有：条文写明协会必须有这种保险或保证。[...] 处略去同一句里别的险种。范围不同（户数、公寓或小区、可以表决不买），写在行尾和 missing-money.mjs 里。
  // 没有：在本地条文库里把该辖区的公寓法、小区法按 fidelity、bond、crime、dishonesty、theft 几种说法都搜过，没有这样的要求；网址是当天已读过保险那一节的来源。
  citations: ['§9:1123.113', '§55.1-1827', '§55.1-1963', '§5312.06', '§5311.16', '§5806', '§38-33.3-313(10)', '§47-255(a)(4)', '§81-313(a)(3)', '§720.3033(5)', '§718.111(11)(h)', '§514B-143(a)(3)', '§9:1123.113(A)', '§11B-111.6(c)', '§11-114.1(c)', '§10(h)', '§79-11-759(1)', '§116.3113(1)(c)', '§5312.06(B)(4)', '§5311.16(C)(1)', '§94.675(7)', '§100.435(12)', '§66-27-902', '§3-113(a)(3)', '§55.1-1827(B)', '§55.1-1963(B)', '§64.90.470(1)(c)'],
  where: {
    "Alabama": { none: true, url: "https://www.hopb.co/alabama-uniform-condominium-act-of-1991-chapter-8a" }, // 35-20-5(d)(2) 只说章程“可以”规定
    "Alaska": { none: true, url: "https://www.akleg.gov/basis/statutes.asp?media=print&secStart=34.08.010&secEnd=34.08.995" },
    "Arizona": { none: true, url: "https://www.hopb.co/arizona-condominium-act-33-1201" },
    "Arkansas": { none: true, url: "https://www.hopb.co/arkansas-horizontal-property-act-title-18-subtitle-2-chapter-13" },
    "California": { has: "5806", quote: "Unless the governing documents require greater coverage amounts, the association shall maintain crime insurance, employee dishonesty coverage, fidelity bond coverage, or their equivalent, for its directors, officers, and employees in an amount that is equal to or more than the combined amount of the reserves of the association and total assessments for three months.", url: "https://www.hopb.co/california-davis-stirling-common-interest-development-act" },
    "Colorado": { has: "38-33.3-313(10)", quote: "If any unit owner or employee of an association with thirty or more units controls or disburses funds of the common interest community, the association must obtain and maintain, to the extent reasonably available, fidelity insurance.", url: "https://www.hopb.co/colorado-common-interest-ownership-act-article-33-3" }, // 30 户以上，而且由业主或雇员管钱
    "Connecticut": { has: "47-255(a)(4)", quote: "the association shall maintain, to the extent reasonably available and subject to reasonable deductibles: [...] and (4) fidelity insurance.", url: "https://cga.ct.gov/2024/sup/chap_828.htm" },
    "Delaware": { has: "81-313(a)(3)", quote: "the association shall maintain, to the extent reasonably available: [...] and (3) Fidelity insurance.", url: "https://delcode.delaware.gov/title25/c081/sc03/" }, // 老小区未必适用
    "District of Columbia": { none: true, url: "https://code.dccouncil.gov/us/dc/council/code/titles/42/chapters/19/index.full.html" },
    "Florida": { has: "720.3033(5)（小区）、718.111(11)(h)（公寓）", quote: "The association shall maintain insurance or a fidelity bond for all persons who control or disburse funds of the association. The insurance policy or fidelity bond must cover the maximum funds that will be in the custody of the association or its management agent at any one time.", url: "https://www.leg.state.fl.us/statutes/index.cfm?App_mode=Display_Statute&StatuteYear=2026&URL=0700-0799/0720/0720.html" }, // 公寓那条另说 “shall maintain insurance or fidelity bonding of all persons who control or disburse funds of the association”
    "Georgia": { none: true, url: "https://www.hopb.co/georgia-condominium-act-title-44-chapter-3-title-3" },
    "Hawaii": { has: "514B-143(a)(3)（公寓）", quote: "An association with more than five dwelling units shall obtain and maintain a fidelity bond covering persons, including the managing agent and its employees who control or disburse funds of the association", url: "https://www.hopb.co/hawaii-condominium-property-act-title-28-chapter-514b" }, // 五户以上的公寓
    "Idaho": { none: true, url: "https://www.hopb.co/idaho-condominium-property-act-title-55-chapter-15" },
    "Illinois": { has: "765 ILCS 605/12(a)(3)（公寓）、160/1-55（小区）", quote: "An association with 30 or more units shall obtain and maintain fidelity insurance covering persons who control or disburse funds of the association for the maximum amount of coverage that is commercially available or reasonably required to protect funds in the custody or control of the association.", url: "https://www.ilga.gov/legislation/ILCS/details?ActID=3273&ActName=Common+Interest+Community+Association+Act" }, // 公寓那条另说 “An association with 6 or more dwelling units must obtain and maintain a fidelity bond covering persons”
    "Indiana": { none: true, url: "https://www.hopb.co/indiana-condominium-act-title-32-article-25" },
    "Iowa": { none: true, url: "https://www.legis.iowa.gov/docs/code/2025/499B.pdf" },
    "Kansas": { none: true, url: "https://www.hopb.co/kansas-apartment-ownership-act-chapter-58-article-31" },
    "Kentucky": { none: true, url: "https://codes.findlaw.com/ky/title-xxxii-ownership-and-conveyance-of-property/ky-rev-st-sect-381-9187/" },
    "Louisiana": { has: "9:1123.113(A)（公寓）", quote: "Any unit owners' association collecting assessments for common expenses shall obtain and maintain a blanket fidelity bond or other equivalent form of insurance covering the officers, directors, and persons employed by the unit owners' association, and any managing agent and employees of the managing agent.", url: "https://www.hopb.co/louisiana-condominium-act-title-9-section-1141" }, // (D)(2) 任何成员都可以要求看投保证明
    "Maine": { none: true, url: "https://www.hopb.co/maine-condominium-act-title-33-chapter-31" },
    "Maryland": { has: "11B-111.6(c)（小区）、11-114.1(c)（公寓）", quote: "The board of directors or other governing body of a homeowners association shall purchase fidelity insurance not later than the time of the first conveyance of a lot to a person other than the declarant and shall keep fidelity insurance in place for each year thereafter.", url: "https://www.hopb.co/maryland-homeowners-association-act-title-11b" }, // 四户以下而且三个月会费不到 2,500 美元的除外；保单副本放在业主可查的记录里
    "Massachusetts": { has: "183A §10(h)（公寓）", quote: "The organization of unit owners in condominiums of more than ten units must secure and maintain, at its own cost and expense, blanket fidelity insurance coverage insuring against the dishonest acts of any person, trustee, manager, managing agent or employee, or the organization of unit owners who is responsible for handling organizational funds", url: "https://www.hopb.co/massachusetts-condominium-statute-part-ii-title-i-chapter-183a" }, // 十户以上；业主可以按 (m) 表决改掉
    "Michigan": { none: true, url: "https://www.legislature.mi.gov/documents/mcl/pdf/mcl-act-59-of-1978.pdf" },
    "Minnesota": { none: true, url: "https://www.hopb.co/minnesota-common-interest-ownership-act-chapter-515b" },
    "Mississippi": { has: "79-11-759(1)（小区）", quote: "the homeowners association shall maintain fidelity bond or comparable insurance coverage for its directors, officers, and employees in an amount that is equal to or more than the combined amount of the reserves of the association and total assessments for the highest balance during the previous year.", url: "https://www.hopb.co/mississippi-hoa-managing-agents-and-association-funds" }, // (2) 董事会过半数可以表决不买
    "Missouri": { none: true, url: "https://www.hopb.co/missouri-uniform-condominium-act-title-xxix-section-448" },
    "Montana": { none: true, url: "https://www.hopb.co/montana-unit-ownership-act-condominiums-title-70-chapter-23" },
    "Nebraska": { none: true, url: "https://nebraskalegislature.gov/laws/display_html.php?begin_section=76-801&end_section=76-894" },
    "Nevada": { has: "116.3113(1)(c)", quote: "Crime insurance which includes coverage for dishonest acts by members of the executive board and the officers, employees, agents, directors and volunteers of the association", url: "https://www.leg.state.nv.us/nrs/nrs-116.html" }, // 不许要求先定罪
    "New Hampshire": { none: true, url: "https://www.gc.nh.gov/rsa/html/XXXI/356-B/356-B-mrg.htm" },
    "New Jersey": { none: true, url: "https://www.hopb.co/new-jersey-condominium-act-chapter-46-8b" },
    "New Mexico": { none: true, url: "https://www.hopb.co/new-mexico-condominium-act-chapter-47-articles-7a-7b-7c-and-7d" }, // 47-16-5 只说有保单就要给业主看
    "New York": { none: true, url: "https://newyork.public.law/laws/n.y._real_property_law_section_339-d" },
    "North Carolina": { none: true, url: "https://www.ncleg.gov/EnactedLegislation/Statutes/PDF/ByChapter/Chapter_47C.pdf" },
    "North Dakota": { none: true, url: "https://ndlegis.gov/api/cencode/t47c04-1.pdf" },
    "Ohio": { has: "5312.06(B)(4)（小区）、5311.16(C)(1)（公寓）", quote: "Blanket fidelity, crime, or dishonesty insurance coverage for any person who controls or disburses association funds.", url: "https://codes.ohio.gov/ohio-revised-code/section-5312.06" },
    "Oklahoma": { none: true, url: "https://www.hopb.co/oklahoma-unit-ownership-estate-act-title-60-sections-501-through-530" },
    "Oregon": { has: "94.675(7)（小区）、100.435(12)（公寓）", quote: "An association of unit owners shall maintain fidelity bond coverage for: (A) All persons with access to association funds, including directors, officers, employees, managing agents and employees of a management company or entity with which the association contracts.", url: "https://www.oregonlegislature.gov/bills_laws/ors/ors100.html" }, // 小区那条管 Class I、Class II 的小区
    "Pennsylvania": { none: true, url: "https://www.legis.state.pa.us/WU01/LI/LI/CT/HTM/68/00.033..HTM" },
    "Rhode Island": { none: true, url: "https://webserver.rilegislature.gov/Statutes/TITLE34/34-36.1/34-III/34-36.1-3.13.htm" },
    "South Carolina": { none: true, url: "https://www.scstatehouse.gov/Archives/CodeofLaws2024/t27c031" }, // 同类要求只在 1991 年没通过的议案 H.3788 里
    "South Dakota": { none: true, url: "https://sdlegislature.gov/api/Statutes/43-15A.html?all=true" },
    "Tennessee": { has: "66-27-902", quote: "A homeowners' association collecting assessments for common expenses shall obtain and maintain a blanket fidelity bond to insure the HOA against losses resulting from theft or dishonesty committed by the officers, directors, or persons employed by the HOA, or committed by any managing agent or employee of the managing agent.", url: "https://www.hopb.co/tennessee-hoa-laws-title-66-chapter-27-parts-6-to-10" }, // 2027 年 1 月 1 日起
    "Texas": { none: true, url: "https://texas.public.law/statutes/tex._prop._code_section_82.111" }, // 204.010(15) 只说可以买
    "Utah": { none: true, url: "https://le.utah.gov/xcode/Title57/Chapter8/C57-8_1800010118000101.xml" },
    "Vermont": { has: "3-113(a)(3)", quote: "to the extent reasonably available and subject to reasonable deductibles, the association shall maintain the following insurance coverage: [...] (3) Fidelity insurance.", url: "https://legislature.vermont.gov/statutes/fullchapter/27A/003" },
    "Virginia": { has: "55.1-1827(B)（小区）、55.1-1963(B)（公寓）", quote: "Any association collecting assessments for common expenses shall obtain and maintain a blanket fidelity bond or employee dishonesty insurance policy insuring the association against losses resulting from theft or dishonesty committed by the officers, directors, or persons employed by the association or committed by any managing agent or employees of the managing agent.", url: "https://law.lis.virginia.gov/vacodefull/title55.1/chapter18/article3/" },
    "Washington": { has: "64.90.470(1)(c)", quote: "to the extent reasonably available and subject to reasonable deductibles: [...] (c) Fidelity insurance; and (d) Other insurance required under the declaration.", url: "https://app.leg.wa.gov/RCW/default.aspx?cite=64.90&full=true" }, // 只管受 64.90 章管辖的小区
    "West Virginia": { none: true, url: "https://code.wvlegislature.gov/email/36B/" },
    "Wisconsin": { none: true, url: "https://docs.legis.wisconsin.gov/statutes/statutes/703/165" },
    "Wyoming": { none: true, url: "https://wyoleg.gov/statutes/compress/title34.pdf" },
    "Puerto Rico": { none: true, url: "https://constitutionpr.com/wp-content/uploads/2021/05/2020-a-129-2020-condominium-act.pdf" }, // 只要求管理人和开发商过渡期投保，没有要求董事会给自己人投保
    "Guam": { none: true, url: "https://col.guamcourts.gov/sites/default/files/21gc045.pdf" },
    "U.S. Virgin Islands": { none: true, url: "https://law.justia.com/codes/virgin-islands/2019/title-28/chapter-33/924/" },
    "Northern Mariana Islands": { none: true, url: "https://cnmilaw.gov/pdf/public_laws/03/pl03-86.pdf" },
    "American Samoa": {"blocked":"没有任何可读的英文条文来源：paclii.org 人机验证，asbar.org 拒绝程序访问；网上搜也只搜到行政规章","url":"https://paclii.org/as/legis/consol_act/cap318","tried":["https://paclii.org/as/legis/consol_act/cap318","https://pacliirms.austlii.edu.au/as/legis/consol_act/cap318","https://asbar.org/legal-resources/code-annotated/code-annotated-by-title-and-chapter/"]},
  },
};
