export default {
  topic: '协会财产保险的自付额由谁出（共同开支，还是向某一户收）',
  checked: '2026-12-23',
  // 有：条文写明自付额怎么分、向一户收要什么条件，或必须每年告诉业主。没有：公寓法或小区法里没提自付额由谁出，看小区文件。
  // 内华达 116.31135(2) 只说超出保险金、自付额和储备金的部分算共同开支，没说自付额本身谁出，记成没有。
  citations: ['§100.435(6)', '§11-114(g)(2)', '§33-1253', '§3312(i)', '§35-8A-313(j)', '§42-1904.01(j)', '§44-3-94', '§47-255(h)(1)', '§47-257(e)', '§514B-143(d)', '§515B.3-113(b)', '§5312(j)', '§57-8-43(9)(g)', '§57-8a-405(7)', '§64.90.480(6)', '§64.90.480(8)', '§718.111(11)(j)', '§82.111', '§82.111(k)', '§94.676(1)'],
  where: {
    'Alabama': { has: '35-8A-313(j)（公寓）', quote: "Unless the declaration provides otherwise, the association shall pay any cost in excess of insurance proceeds, including any deductible or retention under any contract of insurance as a common expense.", url: 'https://www.hopb.co/alabama-uniform-condominium-act-of-1991-chapter-8a' },
    'Alaska': { none: true, url: 'https://www.hopb.co/alaska-uniform-common-interest-ownership-act-title-34-chapter-08' },
    'Arizona': { has: '33-1253(K)（公寓；只管每年书面告知）', quote: "The association shall inform each unit owner annually in writing of both: 1. The unit owner's responsibility for the association's insurance deductibles for all property and liability coverage.", url: 'https://www.hopb.co/arizona-condominium-act-33-1201' }, // 没说该谁出
    'Arkansas': { none: true, url: 'https://www.hopb.co/arkansas-horizontal-property-act-title-18-subtitle-2-chapter-13' },
    'California': { none: true, url: 'https://www.hopb.co/california-davis-stirling-common-interest-development-act' },
    'Colorado': { has: '38-33.3-313(6)', quote: "it shall have the authority to assess negligent unit owners causing such loss or benefiting from such repair or restoration all deductibles paid by the association.", url: 'https://www.hopb.co/colorado-common-interest-ownership-act-article-33-3' }, // 对业主不利，只写在步骤里
    'Connecticut': { has: '47-255(h)(1)、47-257(e)', quote: "whether that portion results from the application of a deductible or otherwise, exclusively against that owner's unit.", url: 'https://www.cga.ct.gov/current/pub/chap_828.htm' }, // 故意、重大过失、不守书面维护标准三种才行，先通知和听证
    'Delaware': { none: true, url: 'https://www.hopb.co/delaware-unit-property-act-title-25-chapter-22' },
    'District of Columbia': { has: '42-1904.01(j)（公寓）', quote: "in an amount not to exceed $5,000; provided, that the unit owners' association affords notice to unit owners of this responsibility before the damage is caused.", url: 'https://code.dccouncil.gov/us/dc/council/code/titles/42/chapters/19/index.full.html' },
    'Florida': { has: '718.111(11)(j)（公寓）', quote: "All property insurance deductibles and other damages in excess of property insurance coverage under the property insurance policies maintained by the association are a common expense of the condominium, except that:", url: 'https://florida.public.law/statutes/fla._stat._718.111' }, // 例外：业主、家人、租客、客人故意、过失或违反文件
    'Georgia': { has: '44-3-94（公寓）', quote: "the amount of deductible which can be allocated to any one unit owner shall not exceed $5,000.00 per casualty loss", url: 'https://www.hopb.co/georgia-condominium-act-title-44-chapter-3-title-3' },
    'Hawaii': { has: '514B-143(d)（公寓）', quote: "After notice and an opportunity for a hearing, assess the deductible amount against the owners who caused the damage or from whose units the damage or cause of loss originated", url: 'https://www.hopb.co/hawaii-condominium-property-act-title-28-chapter-514b' },
    'Idaho': { none: true, url: 'https://www.hopb.co/idaho-condominium-property-act-title-55-chapter-15' },
    'Illinois': { has: '765 ILCS 605/12(c)（公寓）', quote: "after notice and an opportunity for a hearing, assess the deductible amount against the owners who caused the damage or from whose units the damage or cause of loss originated", url: 'https://www.hopb.co/illinois-condominium-property-act-765-ilcs-605' },
    'Indiana': { none: true, url: 'https://iga.in.gov/ic/2026/Title_32.html' },
    'Iowa': { none: true, url: 'https://www.legis.iowa.gov/docs/code/2025/499B.pdf' },
    'Kansas': { none: true, url: 'https://www.hopb.co/kansas-apartment-ownership-act-chapter-58-article-31' },
    'Kentucky': { none: true, url: 'https://www.hopb.co/kentucky-planned-community-act' },
    'Louisiana': { has: '9:1123.112(C)（公寓）', quote: "Nothing in this Section shall be construed to prevent the association from pursuing any deductible or out-of-pocket expenses not covered by the association's insurance policies from the negligent unit owner.", url: 'https://www.hopb.co/louisiana-condominium-act-title-9-section-1141' }, // 只写在步骤里
    'Maine': { none: true, url: 'https://www.hopb.co/maine-condominium-act-title-33-chapter-31' },
    'Maryland': { has: '11-114(g)(2)（公寓）', quote: "the owner of the unit where the cause of the damage or destruction originated is responsible for the council of unit owners’ property insurance deductible not to exceed $10,000.", url: 'https://www.hopb.co/maryland-condominium-act-title-11' },
    'Massachusetts': { none: true, url: 'https://www.hopb.co/massachusetts-condominium-statute-part-ii-title-i-chapter-183a' },
    'Michigan': { none: true, url: 'https://www.legislature.mi.gov/documents/mcl/pdf/mcl-act-59-of-1978.pdf' },
    'Minnesota': { has: '515B.3-113(b)', quote: "assess the deductible amount against one or more of the units affected in any reasonable manner", url: 'https://www.hopb.co/minnesota-common-interest-ownership-act-chapter-515b' },
    'Mississippi': { none: true, url: 'https://www.hopb.co/mississippi-condominium-law-title-89-chapter-9' },
    'Missouri': { none: true, url: 'https://www.hopb.co/missouri-condominium-property-act-title-xxix-chapter-448' },
    'Montana': { none: true, url: 'https://www.hopb.co/montana-unit-ownership-act-condominiums-title-70-chapter-23' },
    'Nebraska': { none: true, url: 'https://nebraskalegislature.gov/laws/display_html.php?begin_section=76-801&end_section=76-894' },
    'Nevada': { none: true, url: 'https://www.leg.state.nv.us/NRS/NRS-116.html' },
    'New Hampshire': { none: true, url: 'https://www.gc.nh.gov/rsa/html/XXXI/356-B/356-B-mrg.htm' },
    'New Jersey': { none: true, url: 'https://www.hopb.co/new-jersey-condominium-act-chapter-46-8b' },
    'New Mexico': { none: true, url: 'https://www.hopb.co/new-mexico-condominium-act-chapter-47-articles-7a-7b-7c-and-7d' },
    'New York': { none: true, url: 'https://newyork.public.law/laws/n.y._real_property_law_article_9-b' },
    'North Carolina': { none: true, url: 'https://www.ncleg.gov/EnactedLegislation/Statutes/HTML/ByChapter/Chapter_47C.html' },
    'North Dakota': { none: true, url: 'https://ndlegis.gov/api/cencode/t47c04-1.pdf' },
    'Ohio': { none: true, url: 'https://codes.ohio.gov/ohio-revised-code/chapter-5311' },
    'Oklahoma': { none: true, url: 'https://www.hopb.co/oklahoma-unit-ownership-estate-act-title-60-sections-501-through-530' },
    'Oregon': { has: '100.435(6)（公寓）、94.676(1)（规划小区），都只管 2007-09-27 之前成立的', quote: "do not assign the responsibility for payment of the amount of the deductible in an association insurance policy, the board of directors may adopt a resolution that assigns the responsibility", url: 'https://www.oregonlegislature.gov/bills_laws/ors/ors100.html' }, // 94.685 要章程写明谁出
    'Pennsylvania': { has: '3312(i)（公寓）、5312(j)（规划小区）', quote: "that portion of any loss or claim which is not covered by insurance due to the application of a deductible, as well as any claim or loss for which the association is self-insured", url: 'https://www.palegis.us/statutes/consolidated/view-statute&txtType=PDF&ttl=68&div=00.&chpt=033' }, // 后半句：由执行董事会按 3314(c) 摊派
    'Rhode Island': { none: true, url: 'https://webserver.rilegislature.gov/Statutes/TITLE34/34-36.1/34-III/34-36.1-3.13.htm' },
    'South Carolina': { none: true, url: 'https://www.scstatehouse.gov/Archives/CodeofLaws2024/t27c031' },
    'South Dakota': { none: true, url: 'https://sdlegislature.gov/api/Statutes/43-15A.html?all=true' },
    'Tennessee': { none: true, url: 'https://www.hopb.co/tennessee-condominium-act-of-2008-title-66-chapter-27-parts-2-to-5' },
    'Texas': { has: '82.111(j)–(l)（公寓）', quote: "If the dedicatory instruments are silent, the board of directors of the association by resolution shall determine", url: 'https://texas.public.law/statutes/tex._prop._code_section_82.111' }, // (k) 没有决议就是共同开支；(l) 业主或其客人造成的可以向他收
    'Utah': { has: '57-8-43(9)(f)–(i)、57-8a-405(7)、(9)', quote: "is responsible for an amount calculated by applying the unit damage percentage for that unit to the amount of the deductible under the property insurance policy of the association", url: 'https://le.utah.gov/xcode/Title57/Chapter8/C57-8_1800010118000101.pdf' }, // 没通知的，只在业主没有保险可赔时由协会承担
    'Vermont': { none: true, url: 'https://legislature.vermont.gov/statutes/fullchapter/27A/003' },
    'Virginia': { none: true, url: 'https://law.lis.virginia.gov/vacodefull/title55.1/chapter19/' },
    'Washington': { has: '64.90.480(6)–(8)', quote: "The assessment is limited to the expense the association incurred under subsection (6) of this section less any insured proceeds received by the association, whether the difference results from the application of a deductible or otherwise.", url: 'https://app.leg.wa.gov/RCW/default.aspx?cite=64.90&full=true' },
    'West Virginia': { none: true, url: 'https://www.hopb.co/west-virginia-uniform-common-interest-ownership-act-chapter-36b' },
    'Wisconsin': { none: true, url: 'https://docs.legis.wisconsin.gov/statutes/statutes/703/165' },
    'Wyoming': { none: true, url: 'https://wyoleg.gov/statutes/compress/title34.pdf' },
    'Puerto Rico': { none: true, url: 'https://constitutionpr.com/wp-content/uploads/2021/05/2020-a-129-2020-condominium-act.pdf' },
    'Guam': { none: true, url: 'https://col.guamcourts.gov/sites/default/files/21gc045.pdf' },
    'U.S. Virgin Islands': { none: true, url: 'https://law.justia.com/codes/virgin-islands/2019/title-28/chapter-33/924/' },
    'Northern Mariana Islands': { none: true, url: 'https://cnmilaw.gov/pdf/public_laws/03/pl03-86.pdf' },
    'American Samoa': { blocked: '没有任何可读的英文条文来源：paclii.org 人机验证，asbar.org 拒绝程序访问；网上搜也只搜到行政规章', url: 'https://paclii.org/as/legis/consol_act/cap318', tried: ['https://paclii.org/as/legis/consol_act/cap318', 'https://pacliirms.austlii.edu.au/as/legis/consol_act/cap318', 'https://asbar.org/legal-resources/code-annotated/code-annotated-by-title-and-chapter/'] },
  },
};
