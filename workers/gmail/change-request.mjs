// 申请批准修改自己的单元（2026-12-16，覆盖地图缺口四：空调、太阳能、烘干机排气、网线、安全纱窗……约 227 个帖子）。
// 业主写给董事会和物业，要书面决定、理由和复议程序；有残疾相关的需要时，另写明这也是合理便利/合理改建的请求。
// 只写 2026-12-16 读过原文的条文：
//   加州 Civil Code §4765（leginfo.legislature.ca.gov）：章程要求协会批准时，决定须出于善意、不得不合理/武断/反复无常，必须书面；
//   加州 Civil Code §714(a)(b)（leginfo，2026-12-17 读）：治理文件中实际禁止或限制安装使用太阳能系统的条款无效不可执行，只有“合理限制”（不显著增加成本——光伏系统超出原定成本 1000 美元、或效率下降超过 10% 才算显著——或允许成本和效率相当的替代系统）才有效；
//   德州 Property Code §202.010(b)(d)(e)（statutes.capitol.texas.gov）：协会不得包含或执行禁止或限制业主安装太阳能装置的条款（(d) 列了例外，如超出屋顶线、不在屋顶或围栏院内、未经事先批准）；(e) 满足条件的不得拒批，除非书面认定会严重妨碍他人使用土地；
//   佛州 Fla. Stat. §163.04(2)（leg.state.fl.us）：契约、声明等不得禁止或实际上禁止在建筑上安装太阳能集热器、晒衣绳等可再生能源装置，有审批权的主体不得拒绝，只可在南向或正南偏东西 45° 内指定屋顶位置，(3) 诉讼胜诉方可追偿律师费；
//   不批准要写明理由和董事会复议程序；申请人有权在董事会公开会议上要求复议。§4760(a)(2)：为残疾人改造单元，协会不得无正当理由拒绝。
//   联邦 Fair Housing Act 42 U.S.C. §3604(f)(3)(A)(B)（law.cornell.edu）：拒绝合理改建、拒绝在规则上做合理便利都构成歧视。
// 太阳能权利（CA §714、各州太阳能法）没读过原文，不写。别的州不写州法条文。信不留 [方括号]，没填的整句省掉。
import { APPROVAL } from './situations.mjs';
import { human } from './dates.mjs';
import { addDays, fineToday } from './fine-dispute.mjs';
import { MODIFICATION_CA, MODIFICATION_FL, MODIFICATION_TX, SOLAR_TX, SOLAR_FL, SOLAR_CA } from './law-notes.mjs';
import { keepsAidDownstairs, needLines, SPOT_ASKS } from './shared-spot.mjs';
import { changeAgreement } from './answer-change-request.mjs';
import { sayEntries } from './knowledge.mjs';
import { insideLines } from './inside-unit.mjs';
import { cameraLines } from './security-camera.mjs';

export const CHANGE_DAYS = 14;
// 读帖 2026-12-19：东西坏了等审批的（1dohgzs 空调坏了 17 天、室内 85 度；1hzxarg 破窗等了两个多月；1l1n63d 屋顶在漏、规定最多等 45 天）。
// 卡住的多半是“材料不全”拖着不说，或者要等下次开会。所以要三样：一次说清还缺什么、会前由有权的人先定、定之前先准做临时保护。
// 不写“不回就自己动工”：没批准先动工会被罚，也没读过能这么做的条文。
export const URGENT_CHANGE_DAYS = 3;
export const CHANGES = {
  ac: 'an air conditioner',
  solar: 'solar panels',
  skylight: 'a skylight or sun tunnel',
  dryer: 'a dryer vent',
  vent: 'a vent on an outside wall or roof',
  gutter: 'a gutter',
  internet: 'an internet or cable line',
  screens: 'security screens or doors',
  fence: 'a fence',
  // 2026-12-23（1fsl4a0）：工具房原来只能归进“外观改动（油漆、门窗、绿化）”，董事会读着不知道是什么。
  shed: 'a shed, workshop or other outbuilding',
  roof: 'a roof repair or replacement',
  interior: 'a change inside my home',
  exterior: 'an exterior change (paint, windows, doors or landscaping)',
  animal: 'an exception to the pet rules for an assistance animal',
  // 残疾住户要的是规矩通融或一项服务，不是改房子（2026-12-22，帖子 1cak352 收垃圾桶、fos6q1 术后临时通融）。
  service: 'an exception to a rule, or a change in a service, that I need because of a disability',
  other: 'a change to my home',
};
const t = (x) => String(x || '').trim().replace(/[.\s]+$/, '');

// Civil Code §714(e)(2)、(f)、(g)：2026-12-19 在 leginfo 读过原文（读帖 16jy23n：申请三个月还卡着）。45 天没书面拒绝视为批准，
// 除非拖延是因为合理地要补充材料；故意违反赔实际损失加最多 1000 美元罚款；律师费归胜诉方（对双方都一样，照实写）。
const SOLAR_CA_DECIDE = 'Under §714(e)(2), the association must approve or deny a solar application in writing, and an application that is not denied in writing within 45 days of receipt is deemed approved, unless the delay results from a reasonable request for additional information. An association that willfully violates §714 is liable for actual damages and a civil penalty of up to $1,000, and the prevailing party in an action to enforce it is awarded reasonable attorney’s fees (§714(f) and (g)).';

// 2026-12-19 查遍 56 辖区（law-sweeps.mjs“太阳能逾期”一条）：除加州外，科罗拉多、明尼苏达、密歇根也有逾期后果。都读过官方原文。
// 科罗拉多是 HB21-1229 会期法（leg.colorado.gov 签署版）改的 38-30-168(2)(a)；明尼苏达只管整栋独占的房子；密歇根不管公共区域和共用屋顶。
export const SOLAR_DEADLINE = {
  Colorado: 'Under Colorado law (C.R.S. §38-30-168(2)(a)), an application for a renewable energy generation device that is not denied or returned for modifications within sixty days is deemed approved, and a denial must not be arbitrary or capricious.',
  Minnesota: 'Under Minnesota Statutes §500.216, an association must approve or deny a solar application in writing, and an application not denied in writing within 60 days of receipt is deemed approved unless the delay is the result of a reasonable request for additional information. This covers a roof-mounted system where the owner solely owns and maintains the whole building; the written application includes a copy of the utility interconnection application.',
  Illinois: 'Under Illinois law (765 ILCS 165/30), a solar application must be processed within 30 days of submission (120 days if the association has not adopted its energy policy statement). If it is not, the owner may give written notice of the failure and, after ten business days to cure, proceed with the installation, and may not be fined for it. A willful violation makes the association liable for actual damages (165/35), and the prevailing party in litigation receives costs and reasonable attorney fees (165/40).',
  Connecticut: 'Under Connecticut law (Conn. Gen. Stat. §47-261h), the executive board must approve or deny a solar application, or ask for more information, in writing within 60 days, or the application is deemed approved (30 days after any information it asked for). This covers detached single-family homes (not units that share walls), and an association formed by 2026 may vote to opt out, so check the land records.',
  Nevada: 'Under NRS 116.333, an association that has adopted solar rules must approve or deny the request within 35 days (15 days for a resubmission), or it is deemed approved.',
  Michigan: 'Under Michigan law (MCL §559.311), an association must approve or deny a solar request within 30 days after receiving the written application (120 days if it has not yet adopted its solar policy). If it does not, the member may proceed with the installation and may not be fined for it. This does not apply to a common area or a shared roof (§559.313), and a member may sue for damages for a violation (§559.315).',
};

// 协会能限制到什么程度（跟逾期后果分开）。只写读过原句的州；2026-12-20 发现堪萨斯总表把 VA、WI 标成“无立法”是错的。
export const SOLAR_LIMITS = {
  Arizona: 'Under A.R.S. §33-1816, an association may not prohibit a solar energy device; its placement rules may not prevent the installation or impair how it works, and the prevailing party in a case is awarded fees.',
  Colorado: 'Under C.R.S. §38-30-168, a restriction may not raise the cost of a renewable energy device or cut its performance by more than 10%.',
  Delaware: 'Under 25 Del. C. §318, a covenant that effectively prohibits or unreasonably restricts a roof-mounted solar system on your property is void.',
  'District of Columbia': 'Under D.C. law (Law 22-142), an association may not prohibit solar on your unit or on a roof that covers only your unit, and may not impose aesthetic guidelines on it.',
  Florida: 'Under Fla. Stat. §163.04, a covenant or declaration may not prohibit solar collectors, and an owner may not be denied permission to install them.',
  Idaho: 'Under Idaho Code §55-3208, a homeowners’ association may not prohibit rooftop solar; it may choose the roof location only if south, or within 45 degrees of due south, remains allowed.',
  Illinois: 'Under Illinois law (765 ILCS 165/20), an association may not prohibit solar, and its choice of placement on a roof face may not cut production by more than 10%.',
  Maine: 'Under 33 M.R.S. §1423, a covenant may not prohibit you from installing a solar energy device on residential property you own, subject to the statute’s exceptions.',
  Massachusetts: 'Under M.G.L. c. 184 §23C, a provision that forbids or unreasonably restricts installing a solar energy system is void.',
  Missouri: 'Under RSMo §442.404, a homeowners’ association may set placement rules for solar on a roof you own and maintain only if they do not prevent the installation, impair it or add cost or reduce efficiency.',
  'New Jersey': 'Under N.J.S.A. §45:22A-48.2, an association may not prohibit solar collectors on the roof of a single-family home that you solely own and that is not a common element.',
  Oregon: 'Under ORS 94.778, a planned community provision that prohibits solar panels on a roof or exterior you may use for them is void, apart from the statute’s exceptions.',
  Texas: 'Under Texas Property Code §202.010, a property owners’ association may not prohibit a solar device except on the listed grounds, and may not withhold approval when the permitted conditions are met unless it states in writing why the placement would interfere with others.',
  Vermont: 'Under 27 V.S.A. §544, a covenant may not prohibit solar collectors, you may not be denied permission to install them, and the prevailing party in a case gets attorney fees.',
  Washington: 'Under RCW 64.38.055, the governing documents may not prohibit a solar panel on your property that meets the statute’s health, safety and installation standards.',
  Maryland: 'Under Md. Code, Real Prop. §2-119, a restriction may not impose unreasonable limits on solar on a roof or wall you own or have exclusive use of; it is unreasonable if it raises the installation cost by 5% or cuts energy production by 10%, shown by a certified solar design specialist.',
  'North Carolina': 'Under N.C.G.S. §22B-20, a covenant that would prohibit solar on residential property is void (not including condominiums in certain multi-story buildings). The covenant may still regulate location and screening without preventing reasonable use, and may bar panels visible from common or public areas; a court may award fees to the prevailing party.',
  'West Virginia': 'Under W. Va. Code §36-4-19, a housing association restriction, in a document signed or recorded after the section took effect, that effectively prohibits or restricts a solar system is void, unless the members have voted to adopt it. Please identify any such vote.',
  Utah: 'Under Utah Code §57-8a-701, for a detached home whose roof the association does not own, only the declaration may prohibit solar, not another governing document.',
  Indiana: 'Under Ind. Code §32-25.5-3.5-4, an owner whose request is refused may collect signatures from members (the number needed to amend the governing documents or 65%, whichever is less), and the request may then not be denied if the statute’s requirements are met.',
  Nevada: 'Under NRS 111.239, a restriction that prohibits or unreasonably restricts using a solar system on your property is void; cutting its performance by more than 10% without a comparable alternative is unreasonable.',
  Virginia: 'Under Virginia Code §55.1-1820.1 (property owners’ associations) and §55.1-1951.1 (condominiums), the association may not prohibit solar on the owner’s property unless the recorded declaration does, and a restriction is not reasonable if it adds 5% to the installation cost or cuts energy production by 10%.',
  Wisconsin: 'Under Wis. Stat. §236.292(2), restrictions on platted land that prevent or unduly restrict a solar energy system are void.',
  'New York': 'Under N.Y. Real Property Law §342, a homeowners’ association may not effectively prohibit solar or limit it unreasonably (for example by cutting efficiency or adding more than 10% to the initial cost), and any denial must give the exact basis in writing with specific examples.',
  Hawaii: 'Under Haw. Rev. Stat. §196-7, no covenant may prevent solar on a single-family home or townhouse you own, rules may not cut efficiency by more than 25% or add more than 15% to the cost, and no fee may be charged for placing it.',
};

// 董事会要在公开会上表决（law-sweeps.mjs 的董事会公开开会一条已查过各州）。这里只用直接说到“执法”或“一切事项”的两州原句：
// 德州 §209.0051(h)：罚款、发起执法行动，不在事先通知过业主的公开会上不得审议或表决（2026-12-23 读原句）；加州 §4910(a)。
export const OPEN_VOTE = {
  Texas: 'If this association is a property owners\' association governed by Texas Property Code chapter 209, §209.0051(h) says the board may not consider or vote on fines or on starting an enforcement action except in an open meeting for which owners were given prior notice (with an exception for temporary restraining orders and threats to health or safety).',
  California: 'Under California Civil Code §4910(a), the board may not take action on any item of business outside of a board meeting.',
};
const cited = (say) => (say.match(/§[\d.:-]+(?:\([\da-zA-Z]+\))*/) ?? say.match(/\d+ ILCS [\d/]+|NRS [\d.]+|RCW [\d.]+/))?.[0] ?? '';
const law = (say, sweep) => ({ say, law: { cite: cited(say), sweep } });
/** 知识条目：什么事实下多引哪一句（2026-12-24）。SOLAR_LIMITS、得州和佛州太阳能那两句还没有查遍记录，留在信里。
 * @type {import('./knowledge.mjs').Entry[]} */
export const CHANGE_ENTRIES = [
  { slot: 'tx', when: { state: ['Texas'] }, not: { rule: true, interior: true }, ...law(MODIFICATION_TX, 'architectural') },
  // §209.00505 不适用于开发期（见 law-notes.mjs）：开发商还管着时不替业主主张这项听证（读帖 2026-12-24，1nb4qsj）。
  { slot: 'hearing', when: { state: ['Texas'], denied: true }, not: { rule: true, interior: true, developer: true }, ...law('I request that hearing now, under §209.00505. Please send me its date, time and place.', 'architectural') },
  { slot: 'fl', when: { state: ['Florida'] }, not: { rule: true, interior: true }, ...law(MODIFICATION_FL, 'architectural') },
  ...Object.entries(SOLAR_DEADLINE).map(([state, say]) => /** @type {import('./knowledge.mjs').Entry} */ ({ slot: 'deadline', when: { change: ['solar'], state: [state] }, ...law(say, 'solar-deemed-approval') })),
  { slot: 'ca', when: { state: ['California'] }, not: { change: ['service'] }, ...law(MODIFICATION_CA, 'architectural') },
  { slot: 'ca', when: { state: ['California'], change: ['solar'] }, ...law(SOLAR_CA, 'solar-deemed-approval') },
  { slot: 'ca', when: { state: ['California'], change: ['solar'] }, ...law(SOLAR_CA_DECIDE, 'solar-deemed-approval') },
];
// 院子：节水景观、人造草、看不见的后院（2026-12-24，二十帖 12ze7z4、stxs1z：州法护着，写出的信一句没引）。原句见 law-sweeps/water-wise-landscaping.mjs；
// 佛州 §720.3045 是 2026-12-24 读的法条库里 flsenate 2026 年第 720 章原文。
const yardLaw = (/** @type {string} */ state, /** @type {string[]} */ kinds, /** @type {string} */ say) => /** @type {import('./knowledge.mjs').Entry} */ ({ slot: 'yard', when: { state: [state], yard: kinds }, not: { rule: true, interior: true }, ...law(say, 'water-wise-landscaping') });
export const YARD_ENTRIES = [
  yardLaw('Florida', ['water-wise'], 'If this is a homeowners\' association governed by Florida Statutes chapter 720, §720.3075(4)(b) says its documents may not prohibit, or be enforced so as to prohibit, any property owner from implementing Florida-friendly landscaping, as defined in §373.185, on the owner\'s land. If you say this plan is not Florida-friendly landscaping, tell me which part and why.'),
  yardLaw('California', ['water-wise', 'turf'], 'Under California Civil Code §4735(a), a provision of the governing documents or architectural or landscaping guidelines is void and unenforceable if it prohibits, or has the effect of prohibiting, low water-using plants as a replacement of existing turf, or the use of artificial turf.'),
  yardLaw('Texas', ['water-wise'], 'Under Texas Property Code §202.007(a)(4) and (b), a property owners\' association may not include or enforce a restriction that prohibits or restricts an owner from using drought-resistant landscaping or water-conserving natural turf, and such a provision is void.'),
  yardLaw('Colorado', ['water-wise', 'turf'], 'Under C.R.S. §38-33.3-106.5(1), an association may not prohibit xeriscape, nonvegetative turf grass or drought-tolerant vegetative landscapes as ground covering on property a unit owner is responsible for, although it may adopt design or aesthetic rules for them.'),
  yardLaw('Nevada', ['water-wise'], 'Under NRS §116.330(1), the governing documents must not prohibit a unit\'s owner from installing or maintaining drought tolerant landscaping in an area the owner has the exclusive right to use, including the front or back yard; the owner first submits a description or plans for architectural review.'),
  yardLaw('Washington', ['water-wise'], 'If this is a homeowners\' association governed by chapter 64.38 RCW, RCW 64.38.057(1) says its governing documents may not prohibit drought resistant landscaping (which includes stone and landscaping rock), pollinator habitat or wildfire ignition resistant landscaping; rules on placement and appearance must not make it unreasonably costly or effectively infeasible.'),
  yardLaw('Arizona', ['turf'], 'If this is a planned community that allows natural grass and the developer\'s control period has ended, A.R.S. §33-1819 says the association may not prohibit installing or using artificial turf on a member\'s property, although it may set reasonable rules for it.'),
  yardLaw('Florida', ['unseen'], 'If this is a homeowners\' association governed by Florida Statutes chapter 720, §720.3045 says that, unless general law or a local ordinance prohibits it, the association may not restrict installing, displaying or storing on a parcel any item that is not visible from the parcel\'s frontage, an adjacent parcel, an adjacent common area or a community golf course, including artificial turf, boats, flags, vegetable gardens, clotheslines and recreational vehicles. If you believe this can be seen from any of those places, tell me from where.'),
];
/** 他要弄的是哪一类院子事。 */
export const yardKinds = (/** @type {string} */ said) => [
  /\b(?:xeri\w*|drought|native (?:plants?|plantings?|landscap\w*|garden)|low[- ]water|water[- ](?:wise|saving|efficient|conserving)|(?:florida|water)[- ]friendly|pollinator|(?:replac|remov|convert|swap|tear)\w*\b[^.]{0,40}\b(?:lawn|grass|sod)\b)/i.test(said) ? 'water-wise' : '',
  /\b(?:artificial|synthetic|fake)\s+(?:turf|grass|lawn)\b|\bastroturf\b/i.test(said) ? 'turf' : '',
  /\b(?:back ?yards?|rear yards?|behind (?:the|my|our) (?:house|home)|(?:not|can(?:not|'t|’t) be) (?:visible|seen))\b/i.test(said) ? 'unseen' : '',
].filter(Boolean);
const isDate = (x) => /^.{0,40}$/.test(t(x)) && /\d/.test(t(x));
// 只有他说过是书面的，信里才写“书面批准”。只给日期的，栏位问的就是书面批准的日子。
const inWriting = (x) => isDate(x) || /writ|email|e-mail|letter|form|signed|minutes|书面|邮件/i.test(t(x));

const NO_RECORD = /no (record|evidence|approval)|no [^.!?\n]{0,40}\bapplication\b[^.!?\n]{0,20}\bon file|(did not|didn['’]t|does not|doesn['’]t) exist|can(not|'t|’t) find|never approved|not approved|no such approval|official (copy|version|minutes)|没有(记录|批准)|查不到/i;

// 读帖 2026-12-23（r/fuckHOA 1ezdxww）：新房要围栏，交了 57 天没人答。章程写 30 天、逾期“视为不批”，市里又要协会的信才发许可。
// 一、章程写的是“视为不批”，信里就不能请他们“确认已视为批准”，也不替对方把那句话念出来：只写天数，请他们真的定一次，
//     要是他们当作没批，就拿同一套图纸请求重审，不用重交。
const DEEMED_NO = /\b(?:deemed|considered|treated as|automatically|presumed)\b[^.;]{0,30}\b(?:disapproved|denied|rejected|refused|not approved)\b/i;
export const deemedNo = (/** @type {unknown} */ limit) => DEEMED_NO.test(String(limit ?? ''));
const daysIn = (/** @type {string} */ x) => (x.match(/\b(\d{1,3}|ten|fifteen|twenty|thirty|forty-five|sixty|ninety)(?: \(\d+\))?[- ](?:calendar |business |working )?days?\b/i) ?? [''])[0].replace(/-(days?)$/i, ' $1');
// 二、等的是工期，不是东西坏了：不写“先准做止损的临时工程”，也不要求三天内答复。
const BROKEN = /\b(leak\w*|water|flood\w*|broken?|cool\w*|heat\w*|hot|cold|freez\w*|mold|damag\w*|rot\w*|unsafe|danger\w*|storm|rain|degrees|collaps\w*|fail\w*|fell|falling|crack\w*)\b/i;
/** 屋顶的水往他家流。 */
export const roofWater = (/** @type {string} */ x) => /\b(?:roof|gutter|downspout)\w*\b/i.test(x) && /\b(?:water|runoff|run-off|rain|drip\w*|pour\w*|pool\w*)\b/i.test(x);
/** 已经开了工、外面还没动，才想起要批（1v1t59x）。做完了的不算。 */
export const workUnderway = (/** @type {string} */ said) => /\b(?:(?:started|began|begun) (?:the |our |a |my )?(?:work|renovat\w*|remodel\w*|project|demo\w*|right away)|starting (?:a|the|our|my) (?:renovation|remodel|project)|demoed|demo'd|demolished|torn out|mid[- ]?(?:renovation|remodel|project)|under ?way)\b/i.test(said) && /\b(?:need\w*|requir\w*|without|get|got|ask\w*)\b[^.!?\n]{0,40}\b(?:approv\w*|permission)\b/i.test(said) && !/\b(?:already|all) (?:done|finished|complete[d]?|installed)\b/i.test(said);
const SCHEDULE = /\b(contractor|crew|dates?|schedul\w*|permit|quote|price|deposit)\b/i;
export const SCHEDULE_CHANGE_DAYS = 7;

const DEEMED_YES = /\b(?:deemed|considered|treated as|automatic(?:ally)?|presumed)\b[^.;]{0,30}\b(?:approved|approval|granted)\b/i;
/** 章程写了逾期就算批准、或者不用再批（phrq8c：“三十天没答复，就不再需要批准”）。 */
const NO_LONGER = /\b(?:approval|permission)\b[^.;]{0,25}\b(?:is |are )?(?:no longer|not) (?:be )?(?:needed|required|necessary)\b/i;
const NUMS = { ten: 10, fifteen: 15, twenty: 20, thirty: 30, 'forty-five': 45, sixty: 60, ninety: 90 };
/** 从交上去到拒绝一共几天（2026-12-23，r/HOA bitu5x：二月二十八日交、四月四日拒，章程写三十天不答复就算批准）。
 *  只在两个日期都看得懂、写的不是工作日、也确实超过时才返回天数；差一天的不算，留给他们自己对收到的日子。 */
export function overDays(/** @type {string} */ applied, /** @type {string} */ denied, /** @type {string} */ limit) {
  const l = daysIn(t(limit)).toLowerCase();
  if (!l || /business|working/.test(`${l} ${String(limit).toLowerCase()}`)) return 0;
  const most = Number(l.match(/\d+/)?.[0]) || NUMS[/** @type {keyof typeof NUMS} */ (l.replace(/ .*$/, ''))] || 0;
  const read = (/** @type {string} */ x) => {
    const m = t(x).replace(/(\d)(?:st|nd|rd|th)\b/gi, '$1').match(/^(?:on )?([a-z]{3,9}\.? \d{1,2})(?:,? (\d{4}))?$/i);
    return m ? { at: Date.parse(`${m[1]}, ${m[2] ?? '2026'} UTC`), year: m[2] ?? '' } : null;
  };
  const [a, d] = [read(applied), read(denied)];
  if (!most || !a || !d || a.year !== d.year || Number.isNaN(a.at) || Number.isNaN(d.at)) return 0;
  const days = Math.round((d.at - a.at) / 864e5);
  return days > most + 1 && days < 365 ? days : 0;
}

/** 还没答复的，到今天等了几天（2026-12-23，r/HOA i0q4lh：章程写十五天，交了五十七天，开工前两天才来问有没有第二种颜色）。
 *  只有超过他写的期限才返回；没写年份的，按最近一次过去的那一天算，超过半年就不算了，免得把去年的日子当今年。 */
export function waitedDays(/** @type {string} */ applied, /** @type {string} */ limit, /** @type {string} */ today) {
  const m = t(applied).replace(/(\d)(?:st|nd|rd|th)\b/gi, '$1').match(/^(?:on )?([a-z]{3,9}\.? \d{1,2})(?:,? (\d{4}))?$/i);
  if (!m) return 0;
  const now = Date.parse(`${today}T00:00:00Z`);
  const y = Number(today.slice(0, 4));
  const at = (/** @type {number} */ year) => Date.parse(`${m[1]}, ${year} UTC`);
  const from = m[2] ? at(Number(m[2])) : at(y) <= now ? at(y) : at(y - 1);
  if (Number.isNaN(from)) return 0;
  const l = daysIn(t(limit)).toLowerCase();
  const most = Number(l.match(/\d+/)?.[0]) || NUMS[/** @type {keyof typeof NUMS} */ (l.replace(/ .*$/, ''))] || 0;
  const days = Math.round((now - from) / 864e5);
  return most && !/business|working/i.test(String(limit)) && days > most + 1 && days <= 183 ? days : 0;
}

/** 他的话里有没有：市里要协会的批准信才发许可；小区还在开发商手里（新房、还没建完、章程写由 Declarant 批）。 */
export const cityWantsLetter = (/** @type {string} */ said) => /\b(?:city|county|town|township|village|permit(?:ting)?(?: office)?|building department)\b[^.!?\n]{0,60}\b(?:needs?|wants?|requires?|asks? for|without)\b[^.!?\n]{0,40}\b(?:letter|approval)\b[^.!?\n]{0,30}\b(?:hoa|association|board)\b|\b(?:hoa|association)(?:['’]s)? (?:approval )?letter\b[^.!?\n]{0,40}\b(?:permit|city|county|town)\b/i.test(said);
export const developerDecides = (/** @type {string} */ said) => /\b(?:declarant|developer|builder)\b[^.!?\n]{0,60}\b(?:approv\w*|controls?|decides?|runs?|still (?:owns?|has)|in charge)\b|\b(?:neighborhood|community|subdivision|development)\b[^.!?\n]{0,30}\b(?:is not|isn['’]?t|not) (?:yet )?(?:finished|complete|completed|built out)\b|\bstill (?:being built|under construction)\b/i.test(said);

/** 合租只为分担开支，不是残疾需要：残疾便利要和残疾本身有关（护理、协助起居这类），钱的困难一般不算。
 * 2026-12-23 读 1mtubnm（佛州公寓，残疾业主想招室友还房贷）：网站照“残疾便利”写信，还提到向 HUD 投诉，事实撑不起。改按一般请求写。 */
export function moneyRoommate(/** @type {{ change?: unknown, details?: unknown, why?: unknown, answer?: unknown, told?: unknown, person?: unknown }} */ a) {
  const text = [a.details, a.why, a.answer, a.told].map((x) => String(x || '')).join(' ');
  return (a.change === 'service' || a.change === 'other') && !a.person && /\broom ?mates?\b/i.test(String(a.details || ''))
    && /\b(costs?|expenses?|rent|bills?|money|mortgage|afford|share)\b/i.test(text)
    && !/\b(care|caregiver|aide|help me|bathe|bathing|dress(?:ing)?|medication|medical need|live[- ]in|assist)/i.test(text);
}

export function changeRequestLetter(input = {}) {
  return changeRequestText(moneyRoommate(input) ? { ...input, change: 'other', disability: false } : input);
}

function changeRequestText({ forNeighbor = false, theirHome = '', change = 'other', details = '', disability: disabilityIn = false, applied = '', approval = '', denied = '', silent = false, interim = '', urgent = '', noStandards = false, similar = '', limit = '', noRule = false, built = false, sound = '', records = false, person = '', fee = '', fined = false, why = '', answer = '', told = '', takeBack = '', common = false, permit = false, developer = false, theirRoof = false, started = false, ruleText = '', onList = false, asking = false, noticed = false, copyHome = '', support = '', willMatch = false, allows = '', wants = '', differs = '', noBoard = false, permitFirst = false, codeBars = '', pending = '', decider = '', privatePart = '', reviewCost = false, sameAgain = false, appFee = '', closingOn = '', wrongBy = '', anyOk = false, badTest = '', alternatives = '', toldTime = '', state = '', hoaName = '', name = '', home = '', today = fineToday() }) {
  const waiting = Boolean(urgent) && (started || SCHEDULE.test(urgent)) && !BROKEN.test(urgent);
  const due = human(addDays(today, waiting ? SCHEDULE_CHANGE_DAYS : urgent && !asking ? URGENT_CHANGE_DAYS : CHANGE_DAYS));
  const no = deemedNo(limit) && !denied && !approval;
  const days = daysIn(t(limit));
  const over = denied && !approval ? overDays(applied, denied, limit) : 0;
  const yes = Boolean(over) && (DEEMED_YES.test(limit) || NO_LONGER.test(limit));
  // 过了日子、没人答、章程又写了逾期算批准（2026-12-23，r/HOA phrq8c：章程三十天，协会自己来信也写了那一天，过后才说有位董事在度假；家里有狗，两个月后孩子出生）。
  const lapsed = silent && !denied && !approval && !built && !urgent && (DEEMED_YES.test(limit) || NO_LONGER.test(limit)) && waitedDays(applied, limit, today) > 0;
  // 小区还在开发商手里时，批不批是开发商定的，只写给董事会等于没写给能定的人。
  const board = noBoard ? 'To the builder or developer in charge of the association' : developer ? 'To the Declarant (developer), the Board of Directors and the manager' : 'To the Board of Directors and the manager';
  // 围栏之外还有水泥地：开头那句不能只要围栏。
  const more = change === 'fence' && /\b(concrete|pads?|patio|driveway|walkway|deck|shed|pergola)\b/i.test(t(details));
  const ca = state === 'California';
  // 助理动物是残疾相关的合理便利请求（联邦 FHA 3604(f)(3)(B) 的条文已读；动物的后果句见下面 §3613 那段）
  const disability = disabilityIn || change === 'animal' || change === 'service';
  const interior = change === 'interior';
  const rule = change === 'animal' || change === 'service';
  // 替邻居写的（2026-12-23，1la2iwr）：说清是替谁、她同意了；没说是谁就写“我的邻居”。
  const helps = forNeighbor && disability;
  const f = { state, change, denied: Boolean(denied), rule, interior, disability, developer: Boolean(developer || noBoard) };
  const yard = change === 'exterior' || change === 'other' ? yardKinds(`${t(details)} ${t(alternatives)}`) : [];
  const who = /^my [a-z][a-z '’-]{1,40}$/i.test(t(person)) ? t(person).toLowerCase() : helps ? 'my neighbor' : '';
  const aid = disability && rule && keepsAidDownstairs(details);
  const whose = who ? `${who}'s` : 'my';
  // 没有要申请什么，只是协会伸手要病历（2026-12-23，1jlftp9：儿子有脑外伤，协会要他的病历）：单写这一件，不假装在申请改房子。
  if (records && disability && !t(details) && (change === 'service' || change === 'other')) {
    return [
      hoaName ? `To the Board of Directors and the manager, ${hoaName}` : 'To the Board of Directors and the manager',
      '',
      `I am writing about the association's request for ${whose} medical records.`,
      '',
      'The joint statement of HUD and the Department of Justice on reasonable accommodations (May 2004, questions 17 and 18) says that when someone asks for an accommodation, a housing provider may ask for reliable information that shows the disability and the need for it. In most cases medical records or details about the nature of the disability are not necessary, and what is given must be kept confidential.',
      '',
      'Please:',
      `1. Tell me in writing, by ${due}, what decision you need this for and exactly what you need to know.`,
      '2. Withdraw the request for medical records. If a decision does need confirmation, I will give you a letter from a health care provider or another reliable source that confirms the disability and the need, without the records.',
      '3. Keep anything you already have about this confidential, and tell me who has seen it.',
      `4. If any notice or fine concerns something connected with ${who ? 'this' : 'my'} disability, tell me which one, and talk with me about a reasonable accommodation before taking it further.`,
      '',
      'The Fair Housing Act forbids interfering with or retaliating against a person for using these rights (42 U.S.C. §3617). A complaint to the U.S. Department of Housing and Urban Development must be filed within one year (42 U.S.C. §3610). I would rather settle this with you.',
      '',
      'Please reply to this email.',
      ...[name, home].filter(Boolean).length ? ['', ...[name, home].filter(Boolean)] : [],
    ].join('\n');
  }
  // 有书面批准、现在这届说“没有记录”：最小的一封信——交上批准，请归档并书面确认。不假定对方故意（2026-12-23 jimmy：最小必要）。
  if (t(approval) && NO_RECORD.test([why, denied, details, answer, told].join(' '))) {
    return [
      hoaName ? `To the Board of Directors and the manager, ${hoaName}` : 'To the Board of Directors and the manager',
      '',
      `The association has already approved a change to my home${home ? ` at ${t(home)}` : ''} in writing. ${t(told) ? `This is what I was told since: ${t(told)}. I think this is a mix-up, and I would like to clear it up for good.` : 'I understand the current board has no record of that approval; the files may not have been passed on to you.'}`,
      ...(/^.{0,40}$/.test(t(approval)) && /\d/.test(t(approval)) ? [`It was approved on ${t(approval)}.`] : [/^(?:last|this|in|on|about|early|late)\b/i.test(t(approval)) && !/approv/i.test(approval) ? `It was approved ${t(approval)}.` : `${t(approval)}.`]),
      'I attach the written approval, and any minutes I have that record it.',
      '',
      'Please:',
      '1. Add these to the association\'s records.',
      `2. Confirm in writing, by ${due}, that the approval stands.`,
      '3. If you believe it does not, tell me the provision you rely on and why.',
      // 一个董事私下来说“没有这份申请，再交一次”（1w057yl：批准信在手，物业也确认了，追问了三个月为什么）。要的不是谁认错，是以后不再有两种说法。
      ...(t(told) ? ['4. Let the person who told me otherwise know. If anyone has a question about this approval later, please have it come in writing from the board or the manager, so that I get one answer.'] : []),
      '',
      'Please reply to this email.',
      ...[name, home].filter(Boolean).length ? ['', ...[name, home].filter(Boolean)] : [],
    ].join('\n');
  }
  // 还没申请，怕花冤枉钱、也怕得罪人（2026-12-23，r/HOA 9m76dd，密西西比：规定大门必须是五十年前那扇原装的，门框已经烂得离了墙；上面还有一个总协会）。
  // 直接写“请批准”，他连该换还是该修都不知道。先问清楚什么样的能批、谁来批，再花钱请人估价。多半管的是样子，不是那块木头。
  if (asking && !applied && !denied && !approval && !built) {
    return [
      hoaName ? `${board}, ${hoaName}` : board,
      '',
      `Before I apply or pay for an estimate, I would like to know what the association needs for ${CHANGES[change] || CHANGES.other}${home ? ` at ${t(home)}` : ''}.`,
      ...(details ? [`What I have in mind: ${t(details)}.`] : []),
      ...(urgent ? [`How it is now: ${t(urgent)}. I attach photos.`] : []),
      ...(t(ruleText) ? [`The rule, as I understand it: ${t(ruleText)}.`] : []),
      '',
      `Please tell me by ${due}:`,
      ...[
        // 2026-12-23（lmgc6f：独栋里拆一面不承重的墙；ky9s2u：小塑料棚算不算例外）：很多事根本不用批，先问这一句，免得白等四十五天。
        'Whether this needs approval at all. If it does not, please say so in writing, so that I can keep it with my records. If it does, name the section.',
        'What you would approve: materials, sizes, colors and style. If something old cannot be saved, whether a new one that looks the same is allowed.',
        'What the application must include, who decides, how long it takes, and the date of the next meeting. If a master association must approve it too, whom to write to there, and whether one application can serve both.',
        'Whether I may choose my own licensed contractor, or what you require of one.',
        ...(urgent ? ['What I may do now to keep the home safe and closed until you decide.'] : []),
        'Whether someone from the board or the committee would look at it with me before I spend money.',
      ].map((x, i) => `${i + 1}. ${x}`),
      '',
      'I want to do this the right way from the start. Please reply to this email.',
      ...[name, home].filter(Boolean).length ? ['', ...[name, home].filter(Boolean)] : [],
    ].join('\n');
  }
  const approved = Boolean(t(approval)) && !denied;
  // 批准过、也做完了，这届董事会要他拆（读帖 2026-12-23，1er04dy 花园、xs8ju8 窗户、115og8l 后门、m5b2xm 围栏）。
  // 以前会写成“请批准我家的一处改动”，等于承认还没批准。这里只说批准过、照批准做完了，请对方说清依据、公开表决。
  // 地是公共区域时不跟董事会争怎么打理：它可以表决改，但那是协会自己的工程、协会自己的钱。不写“你无权”，没有读到这样的条文。
  if (t(takeBack) && t(approval)) {
    const shared = common || /common (area|element|ground|property)/i.test(details);
    const want = t(takeBack).replace(/^(that i |me to |i must |i have to |i should |to )/i, '');
    const vote = OPEN_VOTE[state] || '';
    const due = human(addDays(today, urgent ? 2 : CHANGE_DAYS));
    return [
      hoaName ? `To the Board of Directors and the manager, ${hoaName}` : 'To the Board of Directors and the manager',
      '',
      `The association approved ${change === 'other' ? 'a change' : CHANGES[change] || CHANGES.other}${home ? ` at ${t(home)}` : ''}${shared ? ' on the common area' : ''}, and I ${started && !built ? 'paid for materials and started the work' : 'did the work'} relying on that approval. I understand the board may now want ${started && !built ? 'something different' : 'me to undo it'}.`,
      ...(details ? [`What was approved: ${t(details)}.`] : []),
      isDate(approval) ? `When it was approved: ${t(approval)}.` : `${t(approval)}.`,
      `What I am told the board now wants: ${want}.`,
      // 2026-12-23（r/HOA sj66az：书面批准换屋顶上的热泵，吊车到了，协会说找不到材料，当场叫停；屋顶开着洞，家里没有暖气）：先把房子封好、暖气接上，再争批没批。
      ...(urgent ? [`This cannot wait: ${t(urgent)}.`] : []),
      '',
      shared
        ? 'I do not dispute that the board looks after the common area. I ask that the approval stand, and that I not be asked to undo, or pay to undo, work the association approved.'
        : started && !built ? (/\b(look\w*|like\w*|member|director|neighbor|ugly|view)\b/i.test(want) ? 'I ask that the approval stand. One person not liking how it looks is not, by itself, a reason to change what the association approved.' : 'I ask that the approval stand while the board looks into this.') : 'I ask that the approval stand. A change of directors is not, by itself, a reason to undo work the association approved.',
      '',
      `Please, by ${due}:`,
      ...[
        ...(urgent ? ['Today: allow my contractor to make the home weathertight and safe, and to finish the part that heat, water or power depends on. This does not decide anything else. If you will not allow it, tell me who takes responsibility for the damage meanwhile.', 'Name one person who can decide this now, with a phone number, and let my contractor go through the approved papers with them. I attach a copy, so nobody has to look for the file.'] : []),
        'Confirm in writing that the approval stands.',
        'Send me the minutes, emails and forms that record it, and keep them in the association\'s records.',
        // 2026-12-23（jpwrbt：批了露台，开工第二天一位董事嫌不好看，改图、停工、要县里的信、要承包商执照，一天一样）：要一次说全，并且说清照哪一版做。
        ...(started && !built && /\b(design|chang\w*|colou?rs?|materials?|different|smaller|lower|look\w*|like\w*)\b/i.test(want) ? ['Tell me which design I should finish: the one approved, or the one I was asked to change to. One answer from the board, not from one member.'] : []),
        ...(started && !built ? ['If you need anything else before work goes on, list all of it in one reply, with the section that asks for it, and tell me the day I may continue. I have paid for materials and labor, and each day of waiting costs money.'] : []),
        'If the board believes it can take the approval back, tell me the provision it relies on, and what is wrong with the work as approved.',
        'If the board wants to decide this, put it on the agenda of a board meeting that owners are told about, and let me and other owners speak before the vote.',
        ...(shared ? ['If the board votes to change the area, confirm that the association will do that work at its own cost, and tell me the cost before the vote.'] : []),
        ...(interim ? [/^(please|let|tell|whether|can|could|may|i|we|the|my)\b/i.test(t(interim)) ? `Until then, I would also like an answer on this: ${t(interim)}.` : `Until then, tell me whether I may ${t(interim)}.`] : []),
        started && !built ? 'Until this is settled, charge no fine for the unfinished work, and tell me what I may do now to leave the site safe.' : 'Until this is settled, please leave the work in place and charge no fine for it.',
      ].map((a, i) => `${i + 1}. ${a}`),
      ...(vote ? ['', vote] : []),
      '',
      'If something about it is a real problem, tell me what it is. I will meet with the board to work it out.',
      '',
      'Please reply to this email.',
      ...[name, home].filter(Boolean).length ? ['', ...[name, home].filter(Boolean)] : [],
    ].join('\n');
  }
  return [
    hoaName ? `${board}, ${hoaName}` : board,
    '',
    // 车轮 2026-12-18：办成一半的帖子里反复出现两种情况——被拒了想要求复议、交了申请没人回（很多章程写着逾期视为批准）。
    `I am asking ${noBoard ? 'you' : 'the board'} to ${denied ? 'reconsider its denial of my request for' : approval ? 'confirm its approval of' : 'approve'} ${change === 'screens' && /\b(porch|patio|lanai|balcony|enclosure)\b/i.test(t(details)) ? 'a porch or patio screen' : who && change === 'service' ? CHANGES.service.replace('I need', `${who} needs`) : CHANGES[change] || CHANGES.other}${more ? ' and the other work described below' : ''}${helps ? (theirHome ? ` (${t(theirHome)})` : '') : home ? (change === 'service' ? ` (${t(home)})` : ` at ${t(home)}`) : ''}.`,
    ...(helps ? ['I am writing for my neighbor, with their permission.'] : []),
    ...(details ? [`${change === 'service' ? (helps ? 'What is needed' : 'What I need') : built && !approval ? 'What was done' : 'What I plan to do'}: ${t(details)}.`] : []),
    ...(interior && t(sound) ? [`Sound: ${t(sound)}. I can send ${built ? 'the product details and photos' : 'the test report'}.`] : []),
    ...(urgent ? [waiting ? `${t(urgent)[0].toUpperCase()}${t(urgent).slice(1)}.` : `This cannot wait for the usual timeline: ${t(urgent)}.`] : []),
    ...(applied ? [`I applied ${/\bago$|^(?:on|in|last|early|late|about|this|yesterday)\b/i.test(t(applied)) ? t(applied) : `on ${t(applied)}`}.`] : []),
    ...(approval ? [/^.{0,40}$/.test(t(approval)) && /\d/.test(t(approval)) ? `The association approved this in writing on ${t(approval)}.` : /^(?:last|this|in|on|about|early|late)\b/i.test(t(approval)) && !/approv/i.test(approval) ? `The association approved this ${t(approval)}.` : `The association approved this${inWriting(approval) ? ' in writing' : ''}. ${t(approval)}.`] : []),
    // 2026-12-23，r/fuckHOA 10lyef3：佛州公寓的阳台纱窗 2019 年批过，换了董事，物业叫他重新申请。批准是协会给的，不是那几位董事给的。
    // 所以请它确认，不是从头再批；原来还一起要审批程序、不批的理由，等于自己承认要重来。
    ...(approved ? [APPROVAL.boardChanged] : []),
    ...(denied ? [/^(yes|true|denied)$/i.test(t(denied)) ? 'My request was denied.' : `The request was denied on ${t(denied)}.`] : []),
    ...(over ? [`From ${t(applied).replace(/^on /i, '')} to ${t(denied).replace(/^on /i, '')} is ${over} days. The documents, as I read them, say: ${t(limit)}.`] : []),
    ...(silent && !denied && !approval && !built ? [`I have not received a decision.${waitedDays(applied, limit, today) ? ` That is ${waitedDays(applied, limit, today)} days as of today.` : ''}`] : []),
    ...(lapsed ? [`The documents, as I read them, say: ${t(limit)}. I would still like us to agree on this before the work starts.`] : []),
    ...(no && days ? [`As I read the governing documents, they give ${days} to decide.`] : []),
    ...(t(toldTime) && !approval && !denied ? [`What I have been told about the time: ${t(toldTime)}.`] : []),
    ...(permit && !approved && !built ? ['The permit office will not issue a permit until it has the association\'s written approval, so I cannot start before you decide.'] : []),
    // 读帖 2026-12-19：拒批时给了理由，业主要对着理由说（12laitn 一楼的地板说声音往上传；127cckf 说外墙不许打孔，其实装在后院看不见；12i0nu3、107ta7y、13mqy1u）。
    // 分开写：对方的理由、我的回答。有回答才请它重新看，没有就请它说明怎样改能批。
    ...(denied && t(why) ? [`The reason I was given: ${t(why)}.`] : []),
    ...(denied && t(answer) ? [`My answer to that: ${t(answer)}.`] : []),
    // 2026-12-23（r/fuckHOA 1fsl4a0，北卡铁皮工具房）：申请前会长发短信说“不会有问题”。一个人的话不等于批准，信里不说它算数；
    // 但董事会该知道有这句话，并说明后来是什么不一样了。
    ...(t(told) && !approval ? [`What I was told before I applied: ${t(told)}. I do not say this is an approval, but the board should know of it.`] : []),
    // 读帖 2026-12-19：先做了才发现要批（10wm6me 搬家太赶忘了申请、16nbw5p 狗栏建了三年、18u4a5s 承包商说好去办批准却没办、1bvy2zt 围栏、1bpbmbx）。
    // 如实说没先拿到批准，不辩解；请对方照平常的标准审，不合的地方说清怎么改。
    // 2026-12-23（idqdnt）：先问过、没人回才搭的棚子，信里却只写“没先拿到批准”，对自己不公道。问过就说问过。
    // 2026-12-23（r/HOA r2iaod：换屋顶，会长说同色不用批；人不在家，工人照送错的货装了另一种颜色，装完承包商才告诉他）：如实说是装错的，趁还能找承包商负责，请协会早点答。
    ...(t(wrongBy) && !approval ? [`My contractor installed something other than what I ordered: ${t(wrongBy)}. I learned of it after the work was done, and I am telling you before anyone asks.`] : built && !approval ? [silent && !denied ? 'The work is already done. I asked for approval and have not received a decision, so I am asking for one now.' : 'The work is already done. I did not have the board\'s approval first, and I am asking for it now.'] : []),
    // 2026-12-23（r/HOA 1v1t59x，华盛顿州：厨房已经拆开，才想起后墙的排气口可能要批）：屋里开了工、外面那一点还没动，不是“已经做完了”。
    // 他照实说，只把外面看得见的那部分交上去；规定只管街上看得见的，就请对方先说清到底要不要批。
    ...(started && !built && !approval ? ['The work inside has started. I had not realized that the part that shows outside may need your approval, so I am asking before that part is done.'] : []),
    ...(t(ruleText) && !denied && !approval ? [`As I read the governing documents, this is what needs approval: ${t(ruleText)}.`] : []),
    // 2026-12-23（r/HOA 1whxk40，俄亥俄：门的颜色就在现行色单上，董事会说那是忘了删。后续 1wk65m4：她另交四种跟现有色系相配的蓝色，
    // 受邀去开会当面说，批了一种，色单也改对了）。光争“单子上有”会僵住；给董事会几个它能点头的选择，再请它把单子改对，两边都能收场。
    ...(onList && !approval ? ['What I chose is on the association\'s current written list. If the list is out of date, I could not have known that from the documents owners were given.'] : []),
    ...(t(alternatives) && !approval ? [`If the board still prefers something else, I would also be happy with any of these: ${t(alternatives)}.`] : []),
    // 2026-12-23（r/HOA 5buvpd）：违规通知叫他重刷，每天 100 美元；他照指定的色板挑了，又叫他先在后墙刷一块样板。最后是他指了小区里一户，
    // 协会把那户的漆号发来，照着刷，当天就完了。所以给一条最省事的路：照已经批过的那一户做。活是协会催的，批的这段时间就不该算钱。
    ...(noticed && !approval ? ['This is work the association\'s own notice asks me to do.'] : []),
    ...(t(copyHome) && !approval ? [`To make this simple, I am willing to use exactly what is already on this home: ${t(copyHome)}.`] : []),
    // 2026-12-23（r/fuckHOA dvgmsu：二十户有同样的围栏，委员会以“不合小区风格”拒绝；他在声明书里找到准许这种围栏的一条，会上一念，当场批了）。
    // 声明书和委员会自己的规定说得不一样时，请董事会答哪一份算数。只摆他找到的那一条，不替他断言。
    ...(t(allows) && !approval ? [`This is what I found in our documents that allows it: ${t(allows)}.`] : []),
    // 2026-12-23（gwopma：批的是一种石头，工人说没货，换成小区里常见的另一种，已经砌死）：如实说哪里不一样、为什么，请它改批准，不是从头再批。
    ...(t(differs) ? [`What was built differs from what was approved: ${t(differs)}. I should have asked before the change was made.`] : []),
    ...(t(wants) ? [`You have now asked for this: ${t(wants)}.`] : []),
    // 2026-12-23（k2pq7x：二十六户的新小区，协会要等半年后才成立，院子围栏太矮，小狗钻得出去）：现在能点头的只有开发商。口头说“应该没事”不算，
    // 请它写下来，并且交接给以后的董事会；它不肯写，也请它说清谁能批，别等半年后被人告。
    ...(noBoard && !approval ? ['The association\'s board has not been set up yet, so I am asking you, as the one in charge until then.'] : []),
    // 2026-12-23（kv9vy7，内华达：加建一间房，协会要先看市里的许可；章程只说开工时要有）：先花钱办了许可，协会再说不，图纸和许可都得重来。
    ...(permitFirst && !approval ? ['I was told to get the city or county permit before you decide. If you then ask for a change, I would have to redo the drawings and pay for the permit twice. No work will start before I have the permit.'] : []),
    // 2026-12-23（j7d0zx，加州六户小楼：会长说只准铝窗，可是铝窗已经过不了节能规范；董事会从不开会）：旧标准没人做得到，不是业主挑剔。请它定一个批得下来的。
    ...(t(codeBars) && !approval ? [`The product the association names can no longer be used or bought: ${t(codeBars)}.`] : []),
    // 2026-12-23（ixu1t4：交了好几份申请、也交了费，有的拒、有的没回音）：一份一份催会散，列在一张表里一次答清。
    ...(t(pending) && !approval ? [`My requests so far: ${t(pending)}.`] : []),
    ...(t(closingOn) && !approval ? [`I am buying this home. We close ${/^(on|in|by|at|the|next)\b/i.test(t(closingOn)) ? t(closingOn) : `on ${t(closingOn)}`}.`] : []),
    ...(t(badTest) && !approval ? [`Why the sound rating you ask for does not fit our building: ${t(badTest)}.`] : []),
    ...(t(decider) && !approval ? [`Who decided, as I understand it: ${t(decider)}.`] : []),
    ...(sameAgain && !approval ? ['I am not changing how it looks. I only want to put back what was there.'] : []),
    // 2026-12-23（mltlkr，北卡：协会只准装在屋后，他指出别家装在侧面，协会才说：安装公司的报告要是显示屋后不够，可以例外）：早点把这份报告摆出来。
    ...(change === 'solar' && !approval && /\b(back|rear|side|front|location|visible|street)\b/i.test(`${why} ${answer} ${told} ${ruleText}`) ? ['My installer can give you a report that compares what each side of the roof would produce. If it shows that the side you prefer does not work, please make an exception for my home.'] : []),
    ...(noRule ? ['I read our governing documents and did not find a rule against this.'] : []),
    ...(disability ? ['', `${who ? `This is needed because of a disability of ${who}.` : 'I need this because of a disability.'} I ask you to treat this as a request for a reasonable accommodation, and a reasonable modification where it applies, under the Fair Housing Act, 42 U.S.C. §3604(f)(3). ${needLines({ aid, helps, who })}`] : []),
    // 读帖 2026-12-19（1acqcq7、1ayjjrv：不交病历就法律行动）。HUD 与司法部 2004-05 联合声明第 17、18 问，当天读过原文：
    // justice.gov/sites/default/files/crt/legacy/2010/12/14/joint_statement_ra.pdf。可以要“可靠的残疾与需要证明”，通常不必病历或病情细节；
    // 残疾和需要都明显或已知时不能再要。给它要得起的那份，不是一口回绝。
    ...(disability && records ? ['', `I have been asked for ${whose} medical records or diagnosis. The joint statement of HUD and the Department of Justice on reasonable accommodations (May 2004, questions 17 and 18) says a housing provider may ask for reliable information that shows the disability and the need for this request, but in most cases medical records or details about the nature of the disability are not necessary, and that nothing more may be asked when both are obvious or already known. I will give the reliable confirmation. Please tell me in writing exactly what you still need and why, keep it confidential, and do not treat my request as withdrawn while we do this.`] : []),
    // 联合声明第 11 问（不得为合理便利加收费用或押金）、第 15 问（须及时答复，不当拖延可视为拒绝）；2026-12-22 读过原文，同一份 PDF。
    ...(disability && t(fee) ? ['', `I was told this would come with a charge: ${t(fee)}. The joint statement of HUD and the Department of Justice on reasonable accommodations (May 2004, question 11) says a housing provider may not require a person with a disability to pay an extra fee or deposit as a condition of receiving a reasonable accommodation.`] : []),
    // 2026-12-23（r/HOA 1uba9nh，宾州四联排：屋顶一年前刚由协会换过，下次还是协会换，他要开两个孔装采光管）。
    // 董事会真正怕的是以后漏水、换屋顶时多花钱，而且不知道该找谁。只讲自己多需要，它照样会拒；先把这笔账接过来，它就没有理由怕。
    ...(theirRoof && !approval ? [
      '',
      'I know the association replaces or looks after the roof, so this should cost the other owners nothing. I offer the following, and I am ready to sign the agreement below:',
      '- A licensed roofer does or checks every opening, and I send you the report and dated photos.',
      '- Leaks at or near the openings are mine to repair. When the association next works on the roof, I pay for the extra work around them.',
      '- I keep insurance for it, and the next owner of my home takes this over.',
      'If the roof is still under warranty, please send me the warranty terms, so that the roofer can keep it in force.',
    ] : []),
    ...(theirRoof && disability && !approval ? ['The work would be at my own expense. The health care provider\'s letter can also say why other measures inside the home are not enough.'] : []),
    '',
    'Please:',
    ...[
      ...(denied ? [
        'Tell me the exact rule or guideline the denial relied on, with its wording, and which part of my plan does not conform to it.',
        t(answer) ? 'Tell me whether my answer above settles the concern. If not, tell me what change to my plan would.' : 'Tell me what change to my plan would make it approvable.',
        ...(t(told) && !approval ? ['Tell me what changed between what I was told and the denial.'] : []),
        'Put my request for reconsideration on the agenda of the next open board meeting, and let me speak to it.',
      ] : []),
      // 2026-12-23（r/HOA 1ujfori，加州公寓：屋顶的水一直往门口流，檐沟被拒，隔壁一样的房子却有）：不让装，水还在流。
      // 屋顶的水总得有人管：要么让他装，要么协会自己来。只争公不公平，争赢了水照样进门。
      ...(denied && roofWater(`${details} ${urgent}`) ? ['If the answer is still no, tell me what the association itself will do to keep the water from the roof away from my home, and by what date. Please have someone look at it during or right after the next rain. I have photos or video.'] : []),
      // 章程写的是逾期算批准：请它确认，或者拿出收到的日子和表决的日子。没确认以前不动工（页面上提醒）。
      ...(yes ? ['Confirm in writing that my request was approved when that time ran out. If you count differently, send me the record of the day it was received, the day of the vote, and the provision you count by.'] : []),
      // 2026-12-23（r/HOA djpnds，公寓换窗：定做的窗，没批不能做，没做又拿不出照片，董事会说格子不一样，两次驳回）：
      // 照片不存在，图纸有。董事会怕的是装上去不一样，那就把“必须一样”写成批准的条件，不一样由业主自己换。
      ...(willMatch && !approval ? [
        'Approve it on this condition: the finished work matches what is there today in shape, pattern, size and color. If it does not, I correct it at my own cost.',
        'It is made to order, so there is no photo of it yet. Tell me which document would settle this: the maker\'s drawing with the pattern, measurements and color, or a sample. If you want something else, name it in one reply.',
      ] : []),
      ...(t(support) && !approval ? [`Take into account the owners who support this: ${t(support)}. I can bring their names to the meeting.`] : []),
      ...(t(allows) && !approval ? ['Tell me whether that provision covers what I asked for. If the committee\'s guidelines say something different, tell me which document controls and where it says so.'] : []),
      ...(t(differs) ? ['Change the approval to cover what is there now. If you will not, tell me what about it does not fit, whether a smaller correction would do, and whether it may stay until it next needs replacing.'] : []),
      // 2026-12-23（fck1ca：楼上公寓铺砖，交了六十天，又来要一块隔音垫的样品）：一次要一样，永远交不齐。
      ...(t(wants) ? ['Tell me where to send it, and whether anything else is missing. Please list all of it in one reply, with the date you will decide once you have it.'] : []),
      ...(t(wrongBy) && !approval ? [`Tell me by ${due} whether it may stay as it is. If it may not, say so in writing with the standard it misses, so that I can hold the contractor to it while the job is still open.`] : []),
      ...(noBoard && !approval ? ['If you approve, put it in writing with your name and title, and hand it to the first board with the association\'s records, so that nobody asks me to take it down later.', 'If you cannot approve it, tell me who can until the board is set up, and the date you expect that.'] : []),
      ...(permitFirst && !approval ? ['Decide on the enclosed drawings now, on the condition that I give you a copy of the permit before work starts. Look at it again only if the city or county changes something you can see from outside.', 'If you will not decide before the permit, send me the provision that says the permit comes first.'] : []),
      ...(t(codeBars) && !approval ? ['Approve a product that can be bought and permitted today and looks as close as possible to what is there in color, pattern and size. Please make it the written standard for every home, so that the next owner does not have to ask.', 'If the board wants to compare options first, set the date by which it will choose, and let owners whose product has failed go ahead with this one meanwhile.', ...(common ? ['If these belong to the association under the documents, tell me who replaces them, who pays, and by when.'] : [])] : []),
      // 2026-12-23（pwt3jk：拆了烟囱，屋顶开着洞四个月，定制的瓦全国找不到；一位董事说他有门路，承包商早就问过那家）：不争谁对，请他把货、价钱、日子写下来，到期没有就批替代的。
      ...(t(codeBars) && !approval ? [`If anyone on the board knows a supplier that has it, send me the name, the price and the delivery date by ${due}. If it cannot be delivered in reasonable time, please approve the alternative.`] : []),
      // 2026-12-23（ndf879：孩子的秋千被拒，理由是邻居不想看见，而那位邻居就是会长）：不说他存心，请没有切身利害的人来定；他当邻居的意见照样可以听。
      // 2026-12-23（ty1o1r：颜色换了两次还不批，他说随便给我一个你们批过的，还是不给；teef2o：棚子的颜色被开了三次单，没人说过什么颜色可以）：
      // 业主已经不挑了，球在协会手里。请它点一个；点不出来，就说谁能点。要样板的，刷在板上一样看得清。
      ...(anyOk && !approval ? [`Name one color or product you would approve today. I will use it. If nobody can name one by ${due}, tell me who decides and on what date.`, 'If you need to see a sample, let me put it on a board in front of the house. If the documents ask for a patch on the wall itself, show me that section.'] : []),
      // 2026-12-23（utk3iu：楼上地板要隔音 65，声学顾问说这栋楼的结构几乎做不到，委员会也承认测试是别的结构做的）：标准要量得出来、这栋楼做得到。
      ...(t(badTest) && !approval ? ['Set the number for a floor and ceiling built like ours, and tell me which tested build-up you accept. The figures makers publish are for the structure in the test, so please compare like with like.', 'If a paper test cannot settle it, agree to a sound test in the finished room by an acoustic consultant we both accept. If it passes, the floor stays. If it does not, tell me what would bring it there, such as rugs or a softer layer.'] : []),
      ...(t(decider) && !approval ? ['Have the members with no personal stake decide this. The neighbor\'s concern can be heard like any other owner\'s, and I am glad to hear it.', 'If the concern is the view, tell me whether another spot in the yard, a color or some shrubs would settle it. I can meet you there to look.'] : []),
      // 2026-12-23（np3tkj：设计已经批了，又要全套施工图和许可；施工图里有卧室位置、结构，花了不少钱画的）：对方要核对的是外面和许可，给它这两样就够。
      ...(t(privatePart) ? [`Confirm that you can check this from the outside drawings, the site plan and a copy of the permit. I would rather not hand over this part: ${t(privatePart)}. If you need something from it, tell me which question it would answer and the provision that asks for it.`, 'Tell me who will see the drawings and how they are kept, and do not post or pass them on.'] : []),
      // 2026-12-23（pod6mi：公寓顶楼要装采光管，董事会说要请建筑师看图，按小时收费，所以拒了）：它怕花别人的钱，那就由我出，先说好数。
      ...(reviewCost && !approval ? ['If you need a roofer, architect or attorney to look at this, tell me the price first. I will pay a reasonable one-time review cost that we agree on in writing, so that it costs the other owners nothing. The installer can answer their questions directly.'] : []),
      // 2026-12-23（pbmn1d，加州：车库门被涂鸦，只想照原色刷回去，物业要申请、要交五十美元）：刷回原样不是改动；墙可能再被涂，所以一次说好以后也算。
      ...(sameAgain && !approval ? ['Confirm that putting back what was there, in the same color and material, needs no application, and that the same answer covers the next time.', 'Send me the paint or product name and code that the association has on file, so that it matches.'] : []),
      ...(t(appFee) && !approval ? [`Tell me the provision that sets the charge I was told about (${t(appFee)}), who receives it, and whether it is waived here.`] : []),
      // 2026-12-23（qbtbue，得州：买家坐轮椅，门口要一条四十七英尺的坡道，过户以后才许交申请，再等三十个工作日）：审图不用等过户，批准可以写明过户那天生效。
      ...(t(closingOn) && !approval ? ['Accept and review my plans now, and make the approval take effect on the day I become the owner. If the present owner has to send the form, tell me, and I will ask them to sign it.', ...(disability ? ['Whatever is still open on that day, let me use a temporary ramp or other removable access from the first day.'] : [])] : []),
      ...(t(pending) && !approval ? ['Answer each request in one reply: approved, denied with the section and reason, or the one thing still missing. If a fee was paid for a request nobody reviewed, review it now without a new fee.', 'Tell me which work counts as ordinary repair, the same material and color as before, and needs no application.'] : []),
      ...(noticed && !approval ? ['Put the notice and any daily fine on hold while you decide, and count the time to finish from the day you approve.'] : []),
      ...(t(copyHome) && !approval ? ['Send me the brand, names and codes approved for that home, and confirm that the same is approved for mine, so that no test patch or second application is needed.'] : []),
      ...(onList && !approval ? ['If the board decided to take my choice off the list, send me the minutes with that decision and its date. If it did not, please approve it as listed.', 'Correct the written list so that it matches what is approved today, and send it to every owner, so that the next person does not run into this.'] : []),
      ...(t(alternatives) && !approval ? [`Decide on the other choices at the same time, so that I do not have to start again.${denied ? '' : ' Tell me when the board meets on this. I would like to come and show samples.'}`] : []),
      ...(disability && t(fee) ? ['Confirm in writing that there is no charge for this accommodation.'] : []),
      ...(disability && fined ? ['Hold the fines on this matter while you decide, add no new ones, and reverse those that came from the disability-related need described above.'] : []),
      ...(change === 'service' ? ['If you believe you cannot do exactly this, tell me what other arrangement would meet the same need, so we can discuss it. The joint statement of HUD and the Department of Justice on reasonable accommodations (May 2004, question 15) says an undue delay in responding may be treated as a refusal.'] : []),
      ...(aid && !approval ? SPOT_ASKS : []),
      ...(lapsed ? [] : [`Tell me in writing, by ${due}, whether ${noBoard ? 'you' : 'the board'} ${approval ? 'confirms its approval' : denied ? 'now approves, with the reasons if it does not' : noBoard ? 'approve' : 'approves'}.`]),
      ...(permit ? ['With the approval, send me a signed letter on the association\'s letterhead that I can give to the permit office. It should name my address and the work approved.'] : []),
      ...(permit && !built ? ['Count my start and finish dates from the day I have both the approval and the permit, not from the dates on my form.'] : []),
      ...(no ? ['If your file shows this as anything other than open, treat this letter as my request to reconsider on the same plans, tell me the reasons, and do not make me start a new application.'] : []),
      ...(lapsed ? [`Confirm in writing, by ${due}, that the time to decide has ended and that I may go ahead with the plan you have. If one point in the drawing worries you, name it in the same reply, and I will try to work it in.`, 'If you count the time differently, tell me the date you count from and the provision for a longer time.'] : silent && !denied && !approval && !no ? ['If the governing documents treat a request as approved when no decision is made within the time they allow, confirm in writing that my request is approved.'] : []),
      // 读帖 2026-12-19（12mie30 地板、15wk1kv 温室要拿到年会投票、164pd6i 种花、15m1j6u）：业主翻过文件，没找到禁止的条文。
      // 只说“我没找到”，请对方指出来；不说“所以我有权做”，很多章程笼统写着外观改动都要批。被拒的信里已经问了依据哪条。
      ...(noRule && !denied ? ['If a rule limits this, or requires approval or a vote for it, tell me the document and the section.'] : []),
      // 读帖 2026-12-19（10ly4fm：规格要批准后才给，申请又要先写规格；10wzejt：标准没写下来，批不批看心情；1mmz9um）。
      // 室内的事很多小区根本不用批（读帖 2026-12-23，bx3856）：先请对方说清要不要批，地板再问清隔音标准。
      ...((interior || t(ruleText)) && !denied && !approval ? ['If this needs no approval, say so in writing. If it does, name the section that requires it.'] : []),
      ...(interior && t(sound) ? ['If you require a sound rating for hard floors, tell me the number and where it is written.'] : []),
      ...(noStandards && approved ? ['Send me the written standards the rules refer to (sizes, colors, materials, placement, who may do the work), or tell me there are none in writing. I cannot choose materials without them. Once I have them, I will send you the final materials before work starts.'] : noStandards ? ['Send me the written standards you use for this kind of change (sizes, colors, materials, placement, who may do the work). If there are none in writing, say so and tell me what would be approved.'] : []),
      // 读帖 2026-12-19（1vha429 冬天没暖气、同样的机子别家有；10wzejt、1okifk9、11yinaz）：不指责谁偏心，只请说明差别在哪。
      // 2026-12-23（107ta7y）：以前的批准不一定约束现在的董事会，标准也可能改过。所以先问那几家是怎么批的，再问差别。
      // 2026-12-23（r/HOA 1yaoium，佛州联排：纱窗装好了，才听说要批，跟隔壁几家的一样）：自己主动来补手续的人，不必追问邻居当初批没批。
      // 他要的是照同一个标准过一遍；拿邻居说事，会把好好的补办变成告状。
      ...(similar && built && !denied && !approved ? [`It is like what is already in place here: ${t(similar)}. If you have a standard for those, please review mine by the same one.`] : []),
      // 空调被拒，拒的那条说的是窗机和墙机（1yeryq5）。董事会心里怕的多半是样子和声音，规定里没写就问出来，好对着解决。
      ...(denied && change === 'ac' ? ['If what concerns you is how the outdoor unit looks or sounds, tell me, and tell me whether a screen or shrubs around it, a different spot or its noise rating would settle that.'] : []),
      ...(similar && !(built && !denied) && !(approved && /\bapprov\w*/i.test(similar)) ? [`Similar changes are already in place here: ${t(similar)}. Please tell me whether those were approved, when, and under which standard or variance. If mine is treated differently, tell me what the difference is.${denied && !disability ? ' If they were not approved, tell me what the board requires of those homes, and by when.' : ''}`] : []),
      ...(urgent && !denied && !approval ? [
        `If anything is missing from my application (${permit ? '' : 'a permit, '}a certificate of insurance, a bid, a drawing), list all of it in one reply, so I can send everything at once.`,
        'If this would wait for the next meeting, tell me who can decide sooner, or whether the board can decide between meetings.',
        ...(interim || waiting ? [] : ['Until you decide, please allow temporary work that stops the damage and can be removed later.']),
      ] : []),
      // 读帖 2026-12-19（12xmisf 写明一周、13oq6qa 60 天、13wa8br 30 天又用一个图上早写清的问题重新计时）：
      // 业主自己查到了期限就直接引，请对方说从哪天算起；不替他断言“已经算批准”，各家章程写法不同。
      ...(!limit && t(toldTime) && !approval && !denied ? ['Tell me the section that sets that time, and the date you count from.'] : []),
      ...(lapsed ? [] : limit ? [
        no ? 'Tell me the date you received my plans, and the section that sets any longer time to decide.' : `The time the board has to decide, as I read it: ${t(limit)}. Tell me the date you count from and the date it ends.`,
        ...(no ? [] : ['If you say a later question restarted that time, tell me what was missing from my application.']),
        'Send me the procedure for deciding requests like this.',
      ] : approved ? [] : ['Send me the procedure and the time limit for deciding requests like this under the governing documents.']),
      ...(denied || approved || lapsed ? [] : ['If you disapprove, give me the reasons in writing and tell me how to ask the board to reconsider.']),
      ...(built && !approval ? ['Review it as you would have before the work. If something does not meet the standard, tell me what to change so that it can stay, and allow reasonable time.', 'Please hold any fine while you review this.',
        // 2026-12-23（r/HOA cdr8mc：窗框颜色跟十户一样，委员会说当年批错了，不想再错下去；刷漆会让保修失效，塑料框也挂不住漆）。
        // 它要守标准是正当的。给它一个守得住的办法：这一批留到寿命到头，下次换照标准来，写进记录，谁也不能再拿它当先例。
        ...(denied ? ['If the answer is still no, let it stay until it next needs replacing, and end the fines. I will agree in writing that the replacement will meet the standard and that this is not a precedent for other homes.'] : [])] : []),
      ...(started && !built && !approval && !interim ? ['Until you decide, I will leave the outside as it is and carry on only with the work inside. Tell me now if you see a problem with that.', 'If a closed-off opening has to be patched, tell me the siding, paint or cover you want, so that it matches.'] : []),
      ...(interim ? [/^(please|let|tell|whether|can|could|may|i|we|the|my)\b/i.test(t(interim)) ? `Until you decide, I would also like an answer on this: ${t(interim)}.` : `Until you decide, tell me whether I may ${t(interim)}.`] : []),
      ...(approval ? [`If the board believes ${approved ? 'the approval has expired or can be withdrawn' : 'it can withdraw its written approval'}, tell me the provision it relies on and why.`] : []),
      ...(applied && !limit && !t(toldTime) && !approved ? ['Tell me how many days the governing documents give the board to decide, and the date that period started.'] : []),
    ].map((a, i) => `${i + 1}. ${a}`),
    // 业主自己的摄像头（得州、犹他）：先写最对口的那条。这里不知道是不是公寓，条文自带适用范围。
    ...(rule ? [] : cameraLines(state, null, details)),
    ...(change === 'solar' && state === 'Texas' ? [
      '',
      SOLAR_TX,
    ] : []),
    ...(change === 'solar' && state === 'Florida' ? [
      '',
      SOLAR_FL,
    ] : []),
    // 佛州：对房屋外部的改动（不含助理动物，那不是“建筑或改良”）引 §720.3035。
    ...(interior && insideLines(state).length ? ['', ...insideLines(state, { notice: true })] : []),
    // 各州对外观改动决定的要求、太阳能逾期后果：知识条目 CHANGE_ENTRIES（见下）。
    ...sayEntries(CHANGE_ENTRIES, 'tx', f).flatMap((x) => ['', x]),
    // 2026-12-18：被拒了不只请求复议，直接要听证——董事会收到要求后必须在 30 天内开（§209.00505(e)）。
    ...sayEntries(CHANGE_ENTRIES, 'hearing', f),
    ...sayEntries(CHANGE_ENTRIES, 'fl', f).flatMap((x) => ['', x]),
    ...sayEntries(YARD_ENTRIES, 'yard', { ...f, yard }).flatMap((x) => ['', x]),
    // 佛州 §720.311(2)(a)（法条库里 2026 年版原文）：这类争议告之前要先发诉前调解要求。被拒了才写。
    ...(state === 'Florida' && denied && !approval && !rule && !interior ? ['', 'If we cannot settle this: if this is a homeowners\' association governed by Florida Statutes chapter 720, §720.311(2)(a) makes a dispute about changes to a parcel the subject of a demand for presuit mediation, served before either side files it in court. I would rather settle it before that.'] : []),
    ...(change === 'solar' && SOLAR_LIMITS[state] ? ['', SOLAR_LIMITS[state]] : []),
    ...sayEntries(CHANGE_ENTRIES, 'deadline', f).flatMap((x) => ['', x]),
    ...(ca && change !== 'service' ? ['', ...sayEntries(CHANGE_ENTRIES, 'ca', f),
      ...(disability ? ['Under §4760(a)(2), the association may not deny approval of a modification for a person with a disability without good cause.'] : [])] : []),
    // 残疾便利：写明后果（42 U.S.C. §3610(a)(1)(A)(i)、§3617，2026-12-19 读过条文）。
    // 动物不再写“向 HUD 投诉”（2026-12-24 核过原文）：HUD 2025-09-17 撤回 FHEO-2013-01、FHEO-2020-01 两份动物通知
    // （hud.gov/sites/dfiles/Main/documents/Notice-of-Withdrawal-of-Guidance-Documents.pdf；2004 年联合声明不在撤回清单上），
    // 2026-05-22 执法备忘录：只有动物 "has been individually trained to perform work or perform tasks directly related to the complainant's disability" 才认定有理由
    // （读的是 dredf.org 存的签字版；hud.gov 本环境打不开这份）。§3610 一年投诉期限是法条本身，没有变，但对没受训的动物这条路基本走不通。
    // 法院这条不受影响：§3613(a)(1)(A) "An aggrieved person may commence a civil action in an appropriate United States district court or State court"，两年内（备忘录也说不影响私人起诉）。信里没有“受没受训”这一栏，动物一律写法院。
    ...(disability ? [
      '',
      `${change === 'animal'
        ? `If this request is refused or left unanswered, ${helps ? 'a civil action may be brought' : 'I may bring a civil action'} under the Fair Housing Act in federal or state court within two years (42 U.S.C. §3613(a)(1)(A)).`
        : `If this request is refused or left unanswered, ${helps ? 'a fair housing complaint may be filed' : 'I may file a fair housing complaint'} with the U.S. Department of Housing and Urban Development, which must be filed within one year (42 U.S.C. §3610).`} The law also forbids interfering with or retaliating against a person for using these rights${helps ? ' or for helping someone use them' : ''} (§3617).`,
    ] : []),
    '',
    'Please reply to this email.',
    ...[name, home].filter(Boolean).length ? ['', ...[name, home].filter(Boolean)] : [],
    ...(theirRoof && !approval ? ['', '---', '', changeAgreement({ change: t(details) || CHANGES[change] || CHANGES.other, place: 'the roof', unit: home, owner: name, hoaName })] : []),
  ].join('\n');
}

/** 标准没写下来、或别家已经有同样的东西时，是每一户的事：请邻居一起要一份看得见的标准（2026-12-23，r/HOA 107ta7y：近百户迟早都要换屋顶，没人知道什么颜色能批）。
 *  只写大家共有的，不替这一家要批准。残疾和助理动物的申请是私事，不出联名。 */
export function changeRequestJointItems({ change = 'other', noStandards = false, similar = '', disability = false, denied = false, codeBars = '' }) {
  if (t(codeBars)) return [
    `Replace the old standard, because the product it names can no longer be used or bought: ${t(codeBars)}`,
    'Choose one product that meets today\'s code and looks as close as possible to what is there, and write it down for every home',
    'Set the date by which the board will choose, and let homes whose product has failed go ahead meanwhile',
    'Tell us who owns these parts under the documents, who replaces them and who pays',
  ];
  if (disability || change === 'animal' || change === 'service' || !(noStandards || t(similar))) return [];
  return [
    `Give all owners the written standards for exterior changes${change === 'roof' ? ', including the roof colors and materials that will be approved' : ' (colors, materials, sizes), with examples of what will be approved'}`,
    // 1fsl4a0：董事会说已经给别家发了信，有人改了，有人没钱改，有人不改。那几家和被拒的这家要的是同一件事：一条大家都做得到的标准。
    ...(denied && t(similar) ? ['Before asking anyone to redo finished work, consider one standard that homes already built and new requests can both meet, and a reasonable time to meet it'] : []),
    'Tell owners how long a decision takes and who makes it',
    'When a request is denied, name the standard it does not meet and say what would be approved',
    'Put these standards on the agenda of the next open board meeting so owners can comment before they are set',
  ];
}

/** 他说了要改什么，AI 却没填这一栏时，从原话里认：只有一种对得上才算（107ta7y：说了换屋顶，信里却没有）。 */
const SAID = [
  ['gutter', /\bgutters?\b/i],
  ['shed', /\b(build|install|put(?:ting)? up|add)\b[^.!?\n]{0,30}\b(sheds?|outbuildings?|metal (?:building|shop)|workshop)\b/i],
  ['skylight', /\b(?:sky ?lights?|(?:sun|solar|light) ?(?:tubes?|tunnels?)|solatubes?)\b/i], ['solar', /\bsolar\b(?! ?(?:tube|tunnel))/i], ['fence', /\b(build|install|put up|add|replace)\b[^.!?\n]{0,30}\bfence\b/i], ['roof', /\b(replac\w*|repair\w*|new|redo|re-?roof\w*)\b[^.!?\n]{0,30}\broof\b|\broof replacement\b/i],
  ['ac', /\b(install|replac\w*|add|new)\b[^.!?\n]{0,30}\b(air condition\w*|mini-?split|a\/?c unit|heat pump)\b/i], ['exterior', /\b(re)?paint(ing)?\b[^.!?\n]{0,30}\b(house|home|door|exterior|trim|shutters)\b/i],
];
export const changeSaid = (/** @type {string} */ said) => { const hit = SAID.filter(([, re]) => /** @type {RegExp} */ (re).test(said)); return hit.length === 1 ? String(hit[0][0]) : ''; };

/**
 * 给已经在等的师傅或供货商（2026-12-23，r/HOA 1kjbds8：佛州新房主订了软水机，装的当天师傅才问协会要埋地还是放在垫砖上；协会一周没回音，供货商催着提货）。
 * 没先问协会不是师傅的错，信里就这么说。只求三样：先替他留着或先送到家、价钱照书面报价、给一份董事会看得懂的安装说明（这份常能让审批快起来）。
 * 不许诺哪天批下来，也不让他先开工。师傅是小区以外的人，不提 FretGone。
 */
export function wrongWorkLetter({ wrongBy = '', details = '', name = '', home = '', today = fineToday() }) {
  if (!t(wrongBy)) return null;
  return [
    'Hello,', '',
    `The work${home ? ` at ${t(home)}` : ' at my home'} is not what we agreed${details ? ` (${t(details)})` : ''}: ${t(wrongBy)}. Thank you if you were the one who told me. I would like to settle it fairly.`, '',
    `Please send me by ${human(addDays(today, 7))}:`,
    '1. A signed page that says what I ordered, what was delivered and installed, and that I did not choose the change. I will give it to my homeowners association.',
    '2. The exact product name, color and warranty papers for what is there now, and whether your warranty and the maker\'s warranty cover it.',
    '3. Your written offer for both cases: what you will take off the price if it stays, and the date you will put in the right one at your cost if I do not keep it or the association does not accept it.', '',
    'I will not make a final decision, or treat the job as accepted, until I have the association\'s answer. Please leave the matter open until then, and do not start over before we agree in writing.',
    ...([name, home].filter(Boolean).length ? ['', ...[name, home].filter(Boolean)] : []),
  ].join('\n');
}

export function waitingContractorLetter({ waitingFor = '', details = '', denied = '', name = '', home = '' }) {
  const t = (/** @type {unknown} */ x) => String(x ?? '').trim().replace(/\s+/g, ' ').replace(/[.\s]+$/, '');
  if (!t(waitingFor)) return null;
  return [
    'Hello,', '',
    `This is about the work at ${t(home) || 'my home'}${t(details) ? `: ${t(details)}` : ''}.`,
    t(denied) ? 'My homeowners association has not approved it, and I am asking it to look again. Please do not start yet.' : 'My homeowners association has to approve it first, and I am still waiting for its answer. Please do not start yet. I have asked it for a written answer.',
    'I should have checked this with the association earlier, and I am sorry for the trouble it causes you.',
    '', `Where things stand on your side, as I understand it: ${t(waitingFor)}.`,
    '', 'Can you please tell me:',
    '1. How long you or your supplier can hold it. If that is a problem, whether you can deliver it to my home now so that it is out of your way.',
    '2. Whether the written price stays the same if the date moves. If anything is added, please tell me the amount and the reason before I agree to it.',
    '3. Which way of installing it you recommend, with one page I can give the board: the size, where it goes, a photo or drawing, and your license number.',
    '', 'I will write to you as soon as the board answers, so that we can set a date.',
    ...([name, home].map(t).filter(Boolean).length ? ['', ...[name, home].map(t).filter(Boolean)] : []),
  ].join('\n');
}
