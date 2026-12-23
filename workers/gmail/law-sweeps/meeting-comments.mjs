import { COMMENT_LAW } from '../owner-comment-law.mjs';

export default {
  topic: '董事会开会时业主有没有权发言、董事会能不能限时、能不能把扰乱会议的人请出去、线上会议要不要留电话',
  checked: '2026-12-23',
  // 起因：r/HOA t517g1，两位业主搅乱线上董事会会议。在法条库里搜“发言、评论、开放给业主、警告后请出、用电话参加”和董事会会议连在一起的条文，命中的逐条读过。
  // 有：条文给业主发言或旁听董事会会议的权利；没有：没搜到这类条文。规则和信里的句子在 owner-comment-law.mjs。
  citations: ['§47-16-17', '§11-109(c)(7)', '§11B-111', '§1603-108', '§209.0051(c)', '§3-108(b)(4)', '§32-25-8-2.5', '§32-25.5-3-3(g)', '§33-1248(A)', '§33-1804(A)', '§38-33.3-308(2.5)(b)', '§42-1903.03(c)', '§421J-5(a)', '§47-16-17(D)', '§47-250(b)(4)', '§47C-3-108(b)', '§47F-3-108(b)', '§4925(b)', '§4926', '§514B-125', '§515B.3-103(g)', '§55-3204', '§55.1-1816(D)', '§55.1-1949(D)', '§57-8-57(4)', '§57-8a-226(4)', '§718.112(2)(c)', '§720.303(2)', '§720.303(2)(b)', '§81-308A'],
  where: {
    ...Object.fromEntries(Object.entries(COMMENT_LAW).map(([state, x]) => {
      const laws = [x.both, x.hoa, x.condo].filter(Boolean);
      return [state, { has: laws.map((r) => r.cite).join('；'), url: laws[0].url, read: '2026-12-23 人读过原文' }];
    })),
    'Alabama': { none: true, url: 'https://www.hopb.co/alabama-uniform-condominium-act-of-1991-chapter-8a' },
    'Alaska': { none: true, url: 'https://www.akleg.gov/basis/statutes.asp?media=print&secStart=10.20.005&secEnd=10.20.995' },
    'American Samoa': { blocked: '没有任何可读的英文条文来源：paclii.org 人机验证，asbar.org 拒绝程序访问', url: 'https://paclii.org/as/legis/consol_act/cap318', tried: ['https://paclii.org/as/legis/consol_act/cap318', 'https://pacliirms.austlii.edu.au/as/legis/consol_act/cap318', 'https://asbar.org/legal-resources/code-annotated/code-annotated-by-title-and-chapter/'] },
    'Arkansas': { none: true, url: 'https://www.hopb.co/arkansas-nonprofit-corporation-act-of-1963-title-4-chapter-28' },
    'Georgia': { none: true, url: 'https://www.hopb.co/georgia-condominium-act-title-44-chapter-3-title-3' },
    'Guam': { none: true, url: 'https://col.guamcourts.gov/sites/default/files/21gc045.pdf' },
    'Iowa': { none: true, url: 'https://www.hopb.co/iowa-horizontal-property-act-condominiums-title-xii-chapter-499b', why: '公寓 499B.15 只要求章程规定董事会会议对业主开放，没说发言；686 是议案，不引' },
    'Massachusetts': { none: true, url: 'https://www.hopb.co/massachusetts-corporations-for-charitable-and-certain-other-purposes-part-i-title-xxii-chapter-180', why: '183A 只说业主大会可以线上开、要能提问发言，没说董事会会议' },
    'Michigan': { none: true, url: 'https://www.legislature.mi.gov/Laws/MCL?objectName=MCL-450-2402' },
    'Mississippi': { none: true, url: 'https://fightmyhoa.com/rights/mississippi', why: '只在 2011 年没通过的 HB 1366 里见到' },
    'Missouri': { none: true, url: 'https://www.hopb.co/missouri-uniform-condominium-act-title-xxix-section-448' },
    'Montana': { none: true, url: 'https://www.hopb.co/montana-nonprofit-corporation-act-title-35-chapter-2' },
    'Nebraska': { none: true, url: 'https://www.hopb.co/nebraska-condominium-act-chapter-76' },
    'New York': { none: true, url: 'https://newyork.public.law/laws/n.y._real_property_law_section_339-d' },
    'North Dakota': { none: true, url: 'https://ndlegis.gov/cencode/t47c04-1.pdf' },
    'Northern Mariana Islands': { blocked: '存疑：本地和联网下载的条文里没摘到，但独立的联网搜索称该州有（§§ 6306, § 6306., § 6308., § 6309., § 6310.），程序读了点名条文本身也没摘到这句，但一次没摘到不能证明没有，不能记没有', url: 'https://cnmilaw.gov/commonwealth-code', tried: ['https://cnmilaw.gov/commonwealth-code/8364', 'https://cnmilaw.gov/commonwealth-code/8366', 'https://cnmilaw.gov/commonwealth-code/8367', 'https://uscode.house.gov/us/usc/t48/s1801/', 'https://uscode.house.gov/us/usc/t48/chapter17.html', 'https://cnmilaw.gov/covenant'] },
    'Ohio': { none: true, url: 'https://codes.ohio.gov/ohio-revised-code/chapter-5311', why: '第 5312 章写明：除非董事会准许，业主不能旁听或参与董事会会议；信里不引' },
    'Oklahoma': { none: true, url: 'https://www.hopb.co/oklahoma-general-corporation-act-title-18-chapter-22' },
    'Pennsylvania': { none: true, url: 'https://cdn.attorneygeneral.gov/wp-content/uploads/Uniform-Planned-Community-Act.pdf' },
    'Puerto Rico': { none: true, url: 'https://constitutionpr.com/wp-content/uploads/2021/05/2020-a-129-2020-condominium-act.pdf' },
    'Rhode Island': { none: true, url: 'https://webserver.rilegislature.gov/Statutes/TITLE7/7-6/7-6-1.htm', why: '34-36.1-3.08 说的是业主大会；S3094 是议案' },
    'South Carolina': { none: true, url: 'https://www.scstatehouse.gov/code/t27c030.php', why: '只在 1991 年没通过的 3788 号议案里见到' },
    'South Dakota': { blocked: '存疑：本地和联网下载的条文里没摘到，但独立的联网搜索称该州有（47-23-7, 47-23-9, 47-23-18, 47-23-21, § 47-23-9），程序读了点名条文本身也没摘到这句，但一次没摘到不能证明没有，不能记没有', url: 'https://sdlegislature.gov/api/Statutes/43-15A.html?all=true', tried: ['https://sdlegislature.gov/api/Statutes/43-15A.html', 'https://sdlegislature.gov/Statutes/43-15A', 'https://sdlegislature.gov/api/Statutes/43-15A.html?all=true', 'https://www.hopb.co/south-dakota-condominium-law-title-43-chapter-15a', 'https://sdlegislature.gov/api/Statutes/47-23.html?all=true', 'https://sdlegislature.gov/api/Statutes/47-24.html?all=true'] },
    'Tennessee': { none: true, url: 'https://www.hopb.co/tennessee-condominium-act-of-2008-title-66-chapter-27-parts-2-to-5' },
    'U.S. Virgin Islands': { none: true, url: 'https://usvipublicrecords.com/law/code/title-28' },
    'West Virginia': { none: true, url: 'https://www.hopb.co/west-virginia-uniform-common-interest-ownership-act-chapter-36b' },
    'Wisconsin': { none: true, url: 'https://docs.legis.wisconsin.gov/statutes/statutes/703.pdf' },
    'Wyoming': { none: true, url: 'https://sos.wyo.gov/Forms/WyoBiz/NPCA.pdf' },
  },
};
