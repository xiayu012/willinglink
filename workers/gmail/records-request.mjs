// 向协会要文件和账目（2026-12-19 从手写页面改成说明书功能：以前信里没有小区名、没有落款，也说不出要过几次、对方怎么回的，
// AI 在聊天和邮件里写不出这封信）。业主要的常常不是整套财务记录，而是某一份，所以可以点名，也可以勾几样。
// 2026-12-10/11/12 读帖：强制宽带合同、物业合同、授权砍树的会议纪要、一笔扣款的发票；加州买家贷款因为没有阳台检查报告被拒
//   （Civ. Code §5551：公寓在 2025-01-01 前做完阳台等外部高架构件检查、每 9 年一次，报告要留档）；新罕布什尔协会输了官司没告诉业主；
//   储备金只有应有的 16%、年报晚发对不上；佛州被指控遛狗不清理、不给录像，也找不到那条规定。
// 2026-12-19 读 records 主题：只给自己打的汇总表、不给发票和对账单（10aiu90、113gy9a、11vuqt6）；要过几次没人理（10sqao8、119bu0i、11251ks、11s874c）；
//   外州业主被要求到办公室看（103gu8w）；物业和董事会互相踢（10hwevm）；“依法不能给”却不说哪条（11vuqt6）。
// 信里不说谁贪了钱，说不准；只把“汇总看过了，要的是底下的单据”说清楚。没读过的条文不写时限天数，只说“法律允许的时间内”。

import { claimsExempt, exemptionAsk, tooSmallForAct } from './small-community-exemption.mjs';
import { replyRule } from './records-reply-rules.mjs';

/** 各州的业主查阅权条文。note：只管哪类小区，或法律要求怎么寄。 */
/** @type {Record<string, { citation: string; note?: string }>} */
export const RECORDS_LAWS = {
  // 特区和属地（2026-12-20 jimmy：“不多搜搜吗”）：共管法原文，PR/GU/MP 读全文，VI 读转引的条文。
  "District of Columbia": { citation: "D.C. Code §42-1903.14", note: "Condominiums" },
  "Puerto Rico": { citation: "Ley 129-2020 (Ley de Condominios), art. 53", note: "Condominiums: the books and receipts are open to every owner on business days at set hours." },
  Guam: { citation: "21 GCA §45121", note: "Condominiums (Horizontal Property Act)" },
  "U.S. Virgin Islands": { citation: "28 V.I.C. §919", note: "Condominiums" },
  "Northern Mariana Islands": { citation: "2 CMC §6316", note: "Condominiums" },
  // 2026-12-23（读帖 ck9er4）：亚拉巴马、密歇根、田纳西这一格原来放的是公寓法，独栋小区的信也引它；印第安纳漏了专管业主协会的那条。
  // 逐条读原文后改，和协会回信那边的表（records-reply-rules.mjs）对齐，测试会比对两张表。
  // 亚拉巴马 §35-20-13：收到书面申请后 30 天内；§35-20-3 只管 2016-01-01 以后登记的声明书，或多数业主选了适用的旧协会。
  Alabama: {
    citation: "Ala. Code §10A-3-2.32 or §35-20-13",
    note: "The first applies when the association is a nonprofit corporation; the second when its declaration was recorded in 2016 or later, or its members chose to be covered, and it gives the association up to 30 days.",
  },
  Alaska: {
    citation: "Alaska Stat. §34.08.490",
    note: "The cited provision applies to communities covered by Alaska’s Uniform Common Interest Ownership Act.",
  },
  Arizona: { citation: "A.R.S. §33-1805" },
  Arkansas: {
    citation: "Ark. Code §4-28-218",
    note: "The cited provision applies when the HOA is a nonprofit corporation and the homeowner is a member.",
  },
  California: { citation: "California Civil Code §§5200–5210" },
  Colorado: {
    citation: "Colorado Revised Statutes §38-33.3-317",
    note: "For the statutory request procedure, send this in writing by certified mail, return receipt requested.",
  },
  Delaware: { citation: "25 Del. C. §81-318", note: "Common-interest communities" },
  Connecticut: {
    citation: "Conn. Gen. Stat. §47-260",
    note: "The cited provision applies to common-interest communities.",
  },
  Florida: {
    citation: "Florida Statutes §720.303(4)–(5)",
    note: "For a rebuttable presumption of willful noncompliance, the written request must be sent by certified mail, return receipt requested.",
  },
  Illinois: {
    citation: "765 ILCS 160/1-30 and 1-45",
  },
  Georgia: {
    citation: "O.C.G.A. §§14-3-1602 and 14-3-1620",
    note: "The cited nonprofit-corporation provisions apply when the HOA is incorporated as a nonprofit and the homeowner is a member.",
  },
  Hawaii: {
    citation: "Haw. Rev. Stat. §421J-7",
    note: "The cited provision applies to planned community associations.",
  },
  Idaho: {
    citation: "Idaho Code §30-30-1102",
    note: "The nonprofit-corporation provision applies when the HOA is a nonprofit corporation and the homeowner is a member.",
  },
  Indiana: {
    // §32-25.5-1-1(b)：第 3-3 条 (e) 到 (o) 款管所有业主协会，不论哪年成立。
    citation: "Ind. Code §32-25.5-3-3(g)",
    note: "Name the records you want. The association may leave out records more than two years old, and may not charge you for finding or copying the rest.",
  },
  Iowa: {
    citation: "Iowa Code §504.1602",
    note: "The nonprofit-corporation provision applies when the HOA is a nonprofit corporation and the homeowner is a member.",
  },
  Kansas: {
    citation: "Kan. Stat. Ann. §58-4616",
    note: "The cited provision applies to communities covered by the Kansas Uniform Common Interest Owners Bill of Rights Act.",
  },
  Kentucky: { citation: "KRS §381.795", note: "Planned communities; the association's own rules can set the time, the place and a copying fee." },
  Louisiana: { citation: "La. R.S. §9:1141.36", note: "Homeowners associations; ask for specific records." },
  Maine: {
    citation: "33 M.R.S. §1603-118",
    note: "Condominiums; the law calls for 10 days’ written notice.",
  },
  Maryland: { citation: "Md. Code, Real Prop. §11B-112" },
  Massachusetts: {
    citation: "Mass. Gen. Laws ch. 183A, §10(c)",
    note: "The cited provision applies to condominiums; other HOAs may be covered by different law or governing documents.",
  },
  Michigan: { citation: "MCL §450.2487", note: "The cited provision applies when the association is a nonprofit corporation. It asks the owner to name the records and the reason for wanting them." },
  Minnesota: {
    citation: "Minn. Stat. §515B.3-118",
    note: "The cited provision applies to communities under the Minnesota Common Interest Ownership Act.",
  },
  Mississippi: {
    citation: "Miss. Code Ann. §79-11-285",
    note: "The nonprofit-corporation provision applies when the HOA is a nonprofit corporation and the homeowner is a member.",
  },
  Missouri: {
    citation: "Mo. Rev. Stat. §355.821",
    note: "The nonprofit-corporation provision applies when the HOA is a nonprofit corporation and the homeowner is a member.",
  },
  Montana: {
    citation: "Mont. Code Ann. §35-2-907",
    note: "The nonprofit-corporation provision applies when the HOA is a nonprofit corporation and the homeowner is a member.",
  },
  Nebraska: {
    citation: "Neb. Rev. Stat. §21-19,166",
    note: "The nonprofit-corporation provision applies when the HOA is a nonprofit corporation and the homeowner is a member.",
  },
  "New Hampshire": {
    citation: "N.H. Rev. Stat. §356-B:37-e",
    note: "The cited provision applies to condominiums; other HOAs may be covered by different law or governing documents.",
  },
  "New Jersey": {
    citation: "N.J. Stat. §15A:5-24",
    note: "The nonprofit-corporation provision applies when the HOA is a nonprofit corporation and the homeowner is a member.",
  },
  "New Mexico": { citation: "NMSA §47-16-5" },
  "New York": { citation: "N.Y. Not-for-Profit Corp. Law §621", note: "The nonprofit-corporation provision applies when the HOA is a not-for-profit corporation and the homeowner is a member." },
  Nevada: { citation: "NRS §§116.31175 and 116.3118" },
  "North Carolina": {
    citation: "N.C. Gen. Stat. §47F-3-118",
  },
  "North Dakota": {
    citation: "N.D.C.C. §10-33-80",
    note: "The cited provision applies when the HOA is a nonprofit corporation and the homeowner is a member.",
  },
  Ohio: {
    citation: "Ohio Rev. Code §5312.07",
  },
  Oklahoma: {
    citation: "Okla. Stat. tit. 18, §1065",
    note: "The nonprofit-corporation provision applies when the HOA is a nonprofit corporation and the homeowner is a member.",
  },
  Oregon: { citation: "ORS §94.670" },
  Pennsylvania: { citation: "68 Pa.C.S. §5316" },
  "Rhode Island": {
    citation: "R.I. Gen. Laws §34-36.1-3.18",
    note: "The cited provision applies to communities under Rhode Island’s Common Interest Ownership Act.",
  },
  "South Carolina": {
    citation: "S.C. Code §33-31-1602",
    note: "The nonprofit-corporation provision applies when the HOA is a nonprofit corporation and the homeowner is a member.",
  },
  "South Dakota": {
    citation: "S.D. Codified Laws §47-24-2",
    note: "The nonprofit-corporation provision applies when the HOA is a nonprofit corporation and the homeowner is a member.",
  },
  Tennessee: {
    citation: "Tenn. Code §48-66-102",
    note: "The cited provision applies when the association is a nonprofit corporation. For accounting records it asks the owner to name the records and the reason for wanting them.",
  },
  Texas: {
    citation: "Texas Property Code §209.005",
    note: "Texas requires a records request by certified mail to the association address in its management certificate; this email alone does not meet that delivery requirement.",
  },
  Utah: { citation: "Utah Code §57-8a-227" },
  Vermont: { citation: "27A V.S.A. §3-118", note: "Common-interest communities; the law calls for five days' notice naming the records." },
  Virginia: { citation: "Virginia Code §55.1-1815", note: "Virginia asks the owner to name the records and the reason for wanting them." },
  Washington: {
    citation: "RCW 64.38.045 or RCW 64.90.495",
    note: "Which statute applies depends on when the community was formed or whether it opted into the newer law.",
  },
  "West Virginia": { citation: "W. Va. Code §36B-3-118", note: "Common-interest communities." },
  Wisconsin: {
    citation: "Wis. Stat. §181.1602",
    note: "The nonprofit-corporation provision applies when the HOA is a nonprofit corporation and the homeowner is a member.",
  },
  Wyoming: {
    citation: "Wyo. Stat. §17-19-1602",
    note: "The nonprofit-corporation provision applies when the HOA is a nonprofit corporation and the homeowner is a member.",
  },
};

// 公寓（condominium）归公寓法管，和上面的不是一条的州（2026-12-21 逐州读原文；起因：网站上一位弗吉尼亚公寓业主拿到的信引的是业主协会法）。
// 上面的表是普通 HOA 或两类都管的条文；用户说是公寓就只引这里的，没说就两条都写明各管谁，不替他猜。
// 没列的州：同一条管两类（CA CO CT DE MN NV 等），或公寓法里没找到查阅条文（GA ID MS MT ND SD WY）。
/** @type {Record<string, { citation: string; note?: string }>} */
export const CONDO_RECORDS_LAWS = {
  // 这八个州原来两条并在上面一格里，说了是公寓的信也印着业主协会法（2026-12-23 读帖 1e9pupt，迈阿密海滩公寓）。
  Alabama: { citation: "Ala. Code §35-8A-318" },
  Michigan: { citation: "MCL §559.157" },
  Tennessee: { citation: "Tenn. Code §66-27-417" },
  Arizona: { citation: "A.R.S. §33-1258" },
  Florida: {
    citation: "Florida Statutes §718.111(12)",
    note: "For a rebuttable presumption of willful noncompliance, the written request must be sent by certified mail, return receipt requested.",
  },
  Illinois: { citation: "765 ILCS 605/19" },
  "North Carolina": { citation: "N.C. Gen. Stat. §47C-3-118" },
  Ohio: { citation: "Ohio Rev. Code §5311.091" },
  Oregon: { citation: "ORS §100.480" },
  Pennsylvania: { citation: "68 Pa.C.S. §3316" },
  Utah: { citation: "Utah Code §57-8-17" },
  Arkansas: { citation: "Ark. Code §18-13-110", note: "The condominium law opens the book of receipts and expenses and its vouchers to every owner." },
  Hawaii: { citation: "Haw. Rev. Stat. §514B-154.5" },
  Indiana: { citation: "Ind. Code §32-25-8-8", note: "The condominium law opens the expense records and the vouchers behind the payments." },
  Iowa: { citation: "Iowa Code §§499B.15 and 499C.2" },
  Kentucky: { citation: "KRS §381.9197" },
  Louisiana: { citation: "La. R.S. §9:1123.108" },
  Maryland: { citation: "Md. Code, Real Prop. §11-116" },
  Missouri: { citation: "Mo. Rev. Stat. §448.3-118" },
  Nebraska: { citation: "Neb. Rev. Stat. §76-876" },
  "New Jersey": { citation: "N.J. Stat. §46:8B-14(g)", note: "The condominium law opens the accounting records, with an account for each unit." },
  "New Mexico": { citation: "NMSA §47-7C-18" },
  "New York": { citation: "N.Y. Real Prop. Law §339-w", note: "The condominium law opens the records of receipts and expenses and the vouchers behind the payments." },
  Oklahoma: { citation: "Okla. Stat. tit. 60, §521", note: "The condominium law opens the book of receipts and expenses and its vouchers." },
  "South Carolina": { citation: "S.C. Code §27-31-180", note: "The condominium law opens the book of receipts and expenses and its vouchers." },
  Texas: {
    citation: "Texas Property Code §82.1141",
    note: "Texas requires a condominium records request by certified mail to the association address in its management certificate; this email alone does not meet that delivery requirement.",
  },
  Virginia: { citation: "Virginia Code §55.1-1945", note: "Virginia asks the owner to name the records and the reason for wanting them." },
  Wisconsin: { citation: "Wis. Stat. §703.20" },
};

/** 信里引的条文：公寓只引公寓法；没说是哪类就两条都写，各注明管谁。 */
export function recordsLaw(state = '', condo = false, house = false) {
  const own = RECORDS_LAWS[state]?.citation;
  const unit = CONDO_RECORDS_LAWS[state]?.citation;
  if (!unit) return own;
  // 他说了是独栋小区，就不再把公寓法也印上（2026-12-23）。
  return condo ? unit : house ? own : `${own} (homeowners associations) or ${unit} (condominiums)`;
}
/** 页面和 AI 看到的提醒。 */
export function recordsNote(state = '', condo = false) {
  const unit = CONDO_RECORDS_LAWS[state];
  return condo && unit ? unit.note : RECORDS_LAWS[state]?.note;
}

// 拖着不给记录要赔多少（2026-12-19 查遍 56 辖区，见 law-sweeps.mjs；条文原句读自 leginfo/hopb.co 全文）。
// CO、FL(HOA) 的罚款认挂号信；邮件本身不够，所以句子里写明。
// 2026-12-21 云端重跑 records_penalty 后逐句读原文补：UT（每天 $25，旧记录漏了）、TX、IL 公寓、MN、ND，以及按示范非营利法要赔律师费的各州。
export const RECORDS_PENALTY = {
  // 2026-12-21 读原文：胜诉方都能要律师费，业主输了也得付，所以写成“胜的一方”，不写成业主一定拿得到。
  Virginia: "If the records are not provided in the time the law allows, I may ask a court to order them, and the side that prevails is entitled to recover its reasonable attorney fees and costs (Va. Code §55.1-1915(A) for condominiums, §55.1-1828(A) for other associations).",
  California: 'Under Civil Code §5235, a court may award a civil penalty of up to $500 for the denial of each separate written request, with costs and attorney’s fees, and the claim can be brought in small claims court.',
  Colorado: 'Under C.R.S. §38-33.3-317(4.5), if records are not made available within thirty calendar days after a written request sent by certified mail, return receipt requested (with any fee paid), the association is liable for $50 a day from the eleventh business day, up to $500 or my actual damages, whichever is greater.',
  Florida: 'If the association willfully fails to provide access, an owner may recover actual damages or minimum damages of $50 a calendar day for up to 10 days, beginning on the 11th business day after the written request is received (Fla. Stat. §720.303(5) for homeowners associations, §718.111(12) for condominiums). Certified mail, return receipt requested, strengthens the request.',
  Nevada: 'Under NRS 116.31175(3), if the board does not provide the copies required by subsection 2 within 21 days, it must pay a penalty of $25 for each day it fails to provide them.',
  'New Mexico': 'Under the Homeowner Association Act (NMSA §47-16-5), an owner denied access is entitled to the greater of actual damages for a willful failure or $50 a calendar day, starting on the eleventh business day after the association received the written request.',
  Utah: "Under Utah Code §57-8a-227(5) (§57-8-17(5) for condominiums), an association that fails to comply must pay the cost of inspecting and copying, $25 a day for its governing documents, latest approved minutes and latest budget and financial statement starting the eleventh business day after my request, and my reasonable attorney fees. For a homeowners association a court can also award $1,000 or my actual damages, whichever is greater (§57-8a-227(6)).",
  Texas: "Under Tex. Prop. Code §209.005, if the association does not provide the records, the justice court can order it to release them and award me court costs and attorney's fees, which I may deduct from future assessments.",
  Illinois: "For a condominium, records not made available within 10 business days of a written request are treated as denied, and I may seek relief including attorney's fees and costs (765 ILCS 605/19(d)).",
  Minnesota: "Under Minn. Stat. §317A.461, a member wrongfully denied access to or copies of these documents may sue for injunctive relief, damages, costs and reasonable attorney fees.",
  'North Dakota': "Under N.D.C.C. §10-33-80, a member wrongfully denied access to or copies of these records may sue for injunctive relief, damages, costs and reasonable attorney's fees.",
  Michigan: "If the association is a nonprofit corporation and does not permit the inspection within 5 business days after my demand, I may ask the circuit court to compel it, and a court that orders the inspection must also order the corporation to pay my costs, including reasonable attorney fees, unless it proves it refused in good faith (MCL 450.2487).",
  Georgia: "If the association is a nonprofit corporation and refuses, a court that orders the inspection must also order it to pay my costs, including reasonable attorney's fees, unless it proves it refused in good faith with a reasonable doubt about my right to the records (O.C.G.A. §14-3-1604).",
  // 印第安纳 §32-25.5-3-3(g)、(k)(5)、(m)，§32-25.5-4-1(4)：违反 3-3 条，州检察长可以起诉董事会或董事个人。
  Indiana: 'For a homeowners association, Ind. Code §32-25.5-3-3 says contracts, invoices, receipts and bank records from the last two years must be open to each member on written request, without a charge for the search or the copies. The Indiana attorney general may bring an action over a violation of that section (Ind. Code §32-25.5-4-1). If the association is a nonprofit corporation, a court that orders the inspection must also order it to pay my costs, including reasonable attorney\'s fees, unless it proves it refused in good faith with a reasonable doubt about my right to the records (Ind. Code §23-17-27-4).',
  Iowa: "If the association is a nonprofit corporation and refuses, a court that orders the inspection must also order it to pay my costs, including reasonable attorney's fees, unless it proves it refused in good faith with a reasonable doubt about my right to the records (Iowa Code §504.1604).",
  Maine: "If the association is a nonprofit corporation and refuses, a court that orders the inspection must also order it to pay my costs, including reasonable attorney's fees, unless it proves it refused in good faith with a reasonable doubt about my right to the records (13-B M.R.S. §715).",
  Mississippi: "If the association is a nonprofit corporation and refuses, a court that orders the inspection must also order it to pay my costs, including reasonable attorney's fees, unless it proves it refused in good faith with a reasonable doubt about my right to the records (Miss. Code §79-11-289).",
  'North Carolina': "If the association is a nonprofit corporation and refuses, a court that orders the inspection must also order it to pay my costs, including reasonable attorney's fees, unless it proves it refused in good faith with a reasonable doubt about my right to the records (N.C. Gen. Stat. §55A-16-04(c)).",
  Wisconsin: "If the association is a nonprofit corporation and refuses, a court that orders the inspection must also order it to pay my costs, including reasonable attorney's fees, unless it proves it refused in good faith with a reasonable doubt about my right to the records (Wis. Stat. §181.1604(3)).",
  'District of Columbia': "If the association is a nonprofit corporation and refuses, a court that orders the inspection must also order it to pay my costs, including reasonable attorney's fees, unless it proves it refused in good faith with a reasonable doubt about my right to the records (D.C. Code §29-413.04).",
  // 2026-12-21 云端串按 law-sweeps 的“有”逐句读原文补（只写读到的原句）：
  // 堪萨斯 K.S.A. 58-4616(b)“upon 10 days' written notice reasonably identifying the specific records”，58-4621(a)“The court may award reasonable attorney's fees and costs.”（业主协会权利法，公寓那边只在评注里见到引用，没读到条文，所以只给业主协会）。
  Kansas: "Under K.S.A. 58-4616(b), association records must be available for examination and copying upon 10 days' written notice reasonably identifying the records requested, and under K.S.A. 58-4621 I may bring an action to enforce that right, in which the court may award reasonable attorney's fees and costs.",
  // 夏威夷规划社区法 HRS §421J-7(e)：“The board shall give written authorization, or written refusal with an explanation of the refusal, for the examination within sixty calendar days of receipt of the request.”（公寓是 514B，另一部法，没读，不用这句）
  Hawaii: 'Under HRS §421J-7(e), the board must give written authorization, or a written refusal with an explanation, within sixty calendar days of receiving this request.',
  // 马里兰公寓法 §11-116(c)(1)(ii)：财务报表、董事会纪要“Within 21 days after receipt of the written request”（三年内的），“Within 45 days”（更早的）。只管公寓。
  Maryland: 'Under Md. Code, Real Prop. §11-116(c)(1)(ii), a written request for financial statements or board minutes must be answered by sending them within 21 days if they were prepared in the last 3 years, or within 45 days if they are older.',
  // 俄勒冈公寓法 ORS 100.480(11)：“The association, within 10 business days after receipt of a written request by an owner, shall furnish the requested information required to be maintained under subsection (10)”（声明书、章程、规则、最近年度财报、当前预算、储备金研究、建筑标准）。只管公寓。
  Oregon: 'Under ORS 100.480(11), the association must furnish the declaration, bylaws, rules, latest annual financial statement, current budget, reserve study and architectural standards within 10 business days after receiving a written request.',
};

// 上面这两州的句子把两部法写在一起；说了是公寓就只留公寓那一半（同一条文，字句照上面的，2026-12-23）。
const CONDO_PENALTY = {
  Indiana: "If the association is a nonprofit corporation and refuses, a court that orders the inspection must also order it to pay my costs, including reasonable attorney's fees, unless it proves it refused in good faith with a reasonable doubt about my right to the records (Ind. Code §23-17-27-4).",
  Florida: 'If the association willfully fails to provide access, an owner may recover actual damages or minimum damages of $50 a calendar day for up to 10 days, beginning on the 11th business day after the written request is received (Fla. Stat. §718.111(12)). Certified mail, return receipt requested, strengthens the request.',
  Utah: 'Under Utah Code §57-8-17(5), an association that fails to comply must pay the cost of inspecting and copying, $25 a day for its governing documents, latest approved minutes and latest budget and financial statement starting the eleventh business day after my request, and my reasonable attorney fees.',
};

// 这几条罚则只管业主协会，不管公寓。
const HOA_ONLY_PENALTY = new Set(['Texas', 'New Mexico', 'Kansas', 'Hawaii']);
// 这两条只管公寓（马里兰 §11-116、俄勒冈 ORS 100.480 都是公寓法）。
const CONDO_ONLY_PENALTY = new Set(['Maryland', 'Oregon']);

export const RECORDS = {
  financial: 'Budget, yearly financial statements and financial records',
  ledger: 'What was actually paid: bank statements, ledger and vendor invoices',
  meetings: 'Meeting minutes',
  governing: 'CC&Rs, bylaws, rules, and who is on the board',
  contract: 'A contract',
  minutes: 'How one decision was made',
  invoice: 'Invoices behind a charge or a payment',
  inspection: 'Balcony inspection and reserve study',
  reserves: 'Reserve study and the records behind the financial report',
  evidence: 'The rule and evidence behind a warning',
  lawsuit: 'Lawsuits the association is part of',
  // 2026-12-23（r/HOA 15xszmo）：要全体业主投票的事，材料得到得了每一户手里。
  roster: 'The owner list, or my letter sent on to every owner',
  // 2026-12-12 加州 1yisdi7（水电费几个月后才发现）、1yiqdo3（物业一换再换，未结的事每次重讲）：这两项是董事会写给物业经理的。
  utilities: 'Board: utility bills and high-use alerts',
  openitems: 'Board: one list of open issues from our manager',
};
export const RECORDS_ANSWERS = {
  none: 'Nothing. They have not answered',
  promised: 'They said they would send them, and have not',
  summary: 'Only a summary, not the documents behind it',
  cannot: 'They say they cannot or will not share them',
  inperson: 'I have to come and look in person',
  missing: 'They say the records do not exist or cannot be found',
  passed: 'The board and the manager send me to each other',
};
const t = (x) => String(x ?? '').trim().replace(/\s+/g, ' ').replace(/[.\s]+$/, '');

const ASKS = (ca) => ({
  financial: ['the current budget, the latest annual financial statements, and the financial records of the past three fiscal years'],
  ledger: ['the bank statements for the operating and reserve accounts for the last 12 months', 'the general ledger or check register for the same months', 'the invoices and receipts behind the payments to vendors'],
  meetings: ['the minutes of every board and owner meeting in the past 12 months, including drafts if they are not approved yet'],
  governing: ['the recorded declaration (CC&Rs), the bylaws and the current rules, with all amendments', 'the names of the current directors and officers, and how an owner can write to them'],
  contract: ['the contract, including the price, the term, how it can be ended or opted out of, and any disclosure that a director or the developer has an interest in the vendor'],
  minutes: ['the minutes, written consents and votes of the board that authorized the decision, and the notice of the meeting where it was decided'],
  invoice: ['the invoices, estimates, photos and reports supporting the charges or payments in question'],
  inspection: [`the most recent inspection reports for balconies, decks and other exterior elevated elements${ca ? ' (including the inspection required by California Civil Code §5551)' : ''}, the latest reserve study, and any repair plan, bids or timeline for the work they recommend`],
  reserves: [`the full current reserve study, with the site-visit date and the reserve funding plan${ca ? ' (Civil Code §5560)' : ''}`, "the annual financial report exactly as the accountant issued it, with the accountant's letter", 'the bank statements and bank reconciliations for the operating and reserve accounts for the last 12 months', 'the minutes and recorded votes of every board meeting in the last three years where reserves, dues or special assessments were discussed'],
  evidence: ['the exact rule I am said to have broken, with the date the board adopted it and the minutes of that meeting', 'the evidence behind the warning I received, including any photos or video'],
  lawsuit: ['for each lawsuit the association has been part of in the past five years: the complaint, any judgment or settlement, the engagement letter with the association\'s lawyer, the legal invoices and the amounts paid'],
});

// 他点了名的那份文件里已经说到的，就不再叠一整套同类的（2026-12-23 读帖 16hzr9l，科州：点名要纪要、合同、储备金研究，
// 信里又各来一遍，还多出“授权该决定的纪要”，可他没说过什么决定；十条长单子正好给对方拖延和收费的理由）。
const NAMED = {
  financial: /budget|financial|statement of/i,
  ledger: /bank statement|ledger|check register/i,
  meetings: /minutes/i,
  contract: /contract|agreement/i,
  minutes: /minutes/i,
  invoice: /invoice/i,
  reserves: /reserve/i,
  governing: /cc&r|declaration|covenant/i,
};

const ANSWER = {
  none: 'I have not had an answer.',
  promised: 'I was told they would be sent. They have not come.',
  summary: 'I was given a summary. It does not show who was paid, for what, or when, so I am asking for the documents behind it.',
  cannot: 'I was told these records cannot be shared. Please tell me the exact provision that prevents it, and send everything it does not cover. Account numbers and other owners\' personal details can be blacked out.',
  inperson: 'I was told I have to come and look in person. That is hard for me. Please send electronic copies instead, or tell me the provision that does not allow it.',
  missing: 'I was told these records do not exist or cannot be found. Please confirm in writing which ones, and for which period.',
  passed: 'The board sends me to the manager and the manager sends me to the board. Please tell me who holds these records, and have that person answer me.',
};

/** 他说的是不是要全体业主投票、表决、追认的事：是就由代码勾上业主名单（2026-12-23）。董事会自己表决的不算。 */
export function ownersVote(said) {
  return String(said || '').replace(/\u2019/g, "'").split(/[.!?。！？;；\n]+/).some((c) =>
    (/\b(owners?|homeowners?|members?|membership|residents?|neighbou?rs?|community|everyone|every (?:home|unit|house))\b/i.test(c) && /\b(vot(?:e|es|ed|ing)|ballots?|ratif\w+|referendum)\b/i.test(c) && !/\b(?:without|no|never|not|didn't|wasn't)\b[^,]{0,30}\b(?:vote|voted|voting|ballot)\b/i.test(c) && !/\bboard members?\b[^,]{0,30}\bvot/i.test(c))
    || /\b(?:asking|asks|asked|want|wants|need|needs) (?:us|all of us) to (?:vote|ratify|approve)\b|\bwe (?:have to|must|are being asked to|will|get to) (?:vote|ratify)\b/i.test(c)
    || /(全体|业主|每一?户|大家)[^，。]{0,12}(投票|表决|追认)|追认/.test(c));
}
/** 他说了不要名单，就不替他勾。 */
export const noRoster = (said) => /\b(?:don't|do not|no need to|without|remove|drop|leave out|skip)\b[^.!?\n]{0,40}\b(?:owner list|list of owners|roster|owners' addresses)\b|(不要|不用|去掉|删掉)[^。\n]{0,8}名单/i.test(String(said || '').replace(/\u2019/g, "'"));

/* 单独一段，放在法条和后果后面：各州对名单的规定没逐州读过，不能让人以为上面引的那条也管名单。
   退路是请协会把这封信转给每一户：不愿给地址也行，信要到得了。 */
const ROSTER = (plain) => [
  `${plain ? 'I am an owner, and I ask' : 'I also ask'} for this, so that I can write to the other owners about association matters:`,
  '- The list of owners, with the mailing or email address the association uses for each one.',
  '',
  'If you would rather not share addresses, please forward this letter to every owner instead, and tell me the date it went out.',
];

const MANAGER = {
  utilities: 'On behalf of the board: a large utility bill can sit for months before anyone on the board sees it. Could you do three things?\n- Give the board view access to each utility account.\n- Turn on high-use alerts and send them to the board too. If a utility has no alerts, please tell us.\n- Send us the last 12 months of bills, and copy us on each new one when it arrives.',
  openitems: 'On behalf of the board: we want nothing to get lost when staff change. Could you send us one list of every open issue and project, with these for each?\n- what it is\n- who has it now\n- the last step and its date\n- the next step and when it is due\n\nPlease update it before each board meeting.',
};

// 加州 §§5200–5210 把“协会记录”逐项列死（财务、合同、发票批准、纪要、名单、章程、选举材料、检查报告等），别人的装修申请和照片不在其中。
export function recordsOffList(state = '', which = '') {
  return state === 'California' && /\b(photos?|pictures?)\b|\b(architectural|flooring|renovation|remodel(ing)?|improvement|alteration)\b.*\bapplication|\bapplication\b.*\b(floor|architectur|renovation|remodel)/i.test(String(which ?? ''));
}

export function recordsRequestLetter({ need = /** @type {string[]} */ ([]), which = '', asked = '', answer = '', state = '', condo = false, house = false, purpose = '', homes = '', exempt = false, court = false, hoaName = '', name = '', home = '' }) {
  const sign = [name, home].filter(Boolean).length ? ['', ...[name, home].filter(Boolean)] : [];
  const toManager = need.filter((k) => k in MANAGER);
  if (toManager.length) return ['Hi,', '', ...toManager.map((k) => MANAGER[/** @type {keyof typeof MANAGER} */ (k)]).join('\n\n').split('\n'), '', 'Please reply to all. Thank you.', ...sign].join('\n');
  const roster = need.includes('roster');
  const to = hoaName ? `To the Board of Directors and the manager, ${t(hoaName)}` : 'To the Board of Directors and the manager';
  // 只要名单：不带财务记录那一套，也不引法条。
  if (roster && need.length === 1 && !which) return [to, '', ...ROSTER(true), ...(t(purpose) ? ['', `Why I am asking: ${t(purpose)}.`] : []), ...(t(asked) ? ['', `I have asked before: ${t(asked)}.`] : []), '', 'Please reply to this email.', ...sign].join('\n');
  const law = recordsLaw(state, condo, house);
  // 户数在该州那部法的门槛以下：不把它写成现成的权利，也不写它的罚则和法院后果（2026-12-23）。
  const small = tooSmallForAct(state, homes, condo);
  const all = ASKS(state === 'California');
  const picked = need.filter((k) => k in all && !NAMED[/** @type {keyof typeof NAMED} */ (k)]?.test(t(which)));
  const lines = (picked.length || which ? picked : ['financial']).flatMap((k) => all[/** @type {keyof typeof all} */ (k)]);
  // 2026-12-23（r/HOA rz67vi）：原来照样写成依法可看、拒给可罚 500 美元。改成：依法要纪要，申请和照片另作请求。
  const offList = recordsOffList(state, which);
  if (offList && !lines.length) lines.push('the minutes of the board and committee meetings where this was discussed or decided');
  const before = t(asked);
  // 问过的经过里已经说了没人回，就不再说一遍（2026-12-23 线上实测连写两句）。
  const penalty = !small && RECORDS_PENALTY[state] && !(condo && HOA_ONLY_PENALTY.has(state)) && !(!condo && CONDO_ONLY_PENALTY.has(state)) ? (condo && CONDO_PENALTY[/** @type {keyof typeof CONDO_PENALTY} */ (state)]) || RECORDS_PENALTY[state] : '';
  const told = answer === 'none' && /\b(no|not|never|without)\b.{0,30}\b(answer|answered|reply|replied|respon\w+|heard)|ignor/i.test(before);
  const got = told ? '' : ANSWER[/** @type {keyof typeof ANSWER} */ (answer)] || '';
  return [
    to,
    '',
    small ? 'I own one of the homes and pay toward the shared costs, so I ask to see these records:' : `I am an owner, and I ask to see these records${law ? `, which are open to owners under ${law}, as applicable` : ''}:`,
    ...(which && !offList ? [`- ${t(which)}`] : []),
    ...lines.map((x) => `- ${x}`),
    ...(offList ? ['', `I also ask you to share the following. I do not claim it is on the statute’s list of association records: ${t(which)}.`] : []),
    // 弗吉尼亚和示范非营利法都要业主说明用途；只写用户自己说的理由，不替他编。
    // 法条要申请里写明用途的州（records-reply-rules.mjs 里 purpose 为 'state'）：他没说就留一格，不替他编（2026-12-24 线上实测：回话说信里有空格，其实没有，照发就缺一项）。
    ...(t(purpose) ? ['', `Why I am asking: ${t(purpose)}.`] : !small && replyRule(state, condo).purpose === 'state' ? ['', 'Why I am asking: [your reason, for example to see how dues are spent].'] : []),
    ...(before || got ? ['', [before ? `I have asked before: ${before}.` : '', got].filter(Boolean).join(' ')] : []),
    // 纽约 N-PCL §621(e-1)（2026-12-24 读自 nysenate.gov，1n5voi1）：房主协会会员还能看账单、账户和合同。
    ...(state === 'New York' && !condo && (picked.includes('financial') || (!picked.length && !which) || /invoice|contract|bank|ledger|money|spend|budget|dues/i.test(which)) ? ['', 'If our association is incorporated under New York’s Not-for-Profit Corporation Law, §621(e-1) also lets members of a homeowners association review, on request to the board, invoices, ledgers, bank accounts, reconciliations, contracts and any documents related to the spending of dues. Please include these.'] : []),
    '',
    'Please:',
    // 德州要求申请里写明是先看还是直接要副本（§82.1141(d)）。
    state === 'Texas' ? '1. Forward copies of these records to me, electronically if you can, within the time the law allows.' : `1. Send electronic copies, or give me a date and place to inspect them, within ${small ? '14 days' : 'the time the law allows'}.`,
    '2. If you hold anything back, send the rest and list what was held back and why.',
    // 印第安纳 §32-25.5-3-3(g)、(m)：业主协会不许收复印费和查找费。
    state === 'Indiana' && !condo && house ? '3. Send them without a charge, as the law says below.' : '3. If there is a copying charge, tell me the amount first.',
    ...[
      ...(need.includes('evidence') ? ['Keep any video of the incident and do not delete it while this is open.'] : []),
      // “CC&R 还没扫描完”拖了几个月，其实给他的那份 declaration 多半就是 CC&R（2026-12-23，r/fuckHOA k6a5z2）。请协会写明有没有别的，没有就到此为止。
      ...(need.includes('governing') ? ['Tell me in writing whether any other recorded document applies to my home. The declaration and the CC&Rs are often the same document, so if you have already sent me all of it, just say so.'] : []),
      // 协会说自己不受州法管（2026-12-23）：请它拿出依据；拿得出，业主照样可以按章程和公司法要文件。
      ...(claimsExempt(exempt, `${asked} ${purpose}`) ? [exemptionAsk(state, condo ? 'condo' : 'hoa', true)] : []),
    ].map((x, i) => `${4 + i}. ${x}`),
    ...(small ? ['', `State law treats some very small communities differently. If ${law} or the law on nonprofit corporations applies to us, please also treat this as my request under it. If nothing like that applies, I still ask that everyone who pays can see what the money was spent on.`] : []),
    ...(penalty ? ['', penalty] : []),
    // 2026-12-18 jimmy：信里写明后果。只有查得到法院路线的州才写。
    // 上一段已经写了法院能怎么办的，不再把“去请法院下令”说第二遍（弗州两段开头一字不差）。
    ...(court && !small && !/court/i.test(penalty) ? ['', 'If the records are not provided in the time the law allows, I may ask the court or the enforcing agency to order them, with whatever the law provides.'] : []),
    ...(roster ? ['', ...ROSTER(false)] : []),
    '',
    // 要走挂号信的州，纸信上不能写“回复这封邮件”。
    recordsNote(state, condo)?.includes('certified mail') ? 'Please reply in writing, by email or letter.' : 'Please reply to this email.',
    ...sign,
  ].join('\n');
}
