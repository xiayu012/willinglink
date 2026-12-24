// 把维修办下来（2026-12-11，从 Reddit 案例来：加州 1y7zq5j 阳台门漏水三年、短信和会议都只换来"会去看看"；
// 康州 1yc06fz 公共门坏了，物业说"会排期"但不管排期）。
//
// 谁最有动力：家里在漏水 / 漏风的业主。谁能拍板：董事会（有物业就同时给物业）。
// 我们的价值：一封带完整时间线的书面维修要求（第一次报修日期、之后几次、已经造成的损失、可以上门的时间），
// 要一个书面的维修日期；抄送我们记期限；14 天没回就给业主下一步（加州是 IDR：Civ. Code §5915，
// 业主书面要求面谈，协会不能拒绝；首页就有我们的免费 IDR）。信里不留 [方括号]，没填的整句省掉。
import { whereElse } from './state-offices.mjs';
import { human } from './dates.mjs';
import { addDays, fineToday } from './fine-dispute.mjs';
import { groupTag, newGroupRef } from './thread-tags.mjs';
import { lossKind, lossLawLines, masterPolicyAsk, ownInsurerLetter } from './insured-loss.mjs';
import { isMissingPart, missingPartLetter } from './missing-part.mjs';
import { isDryerVent, throughAsks, throughNotice } from './through-home.mjs';
import { utilityLawLines, utilityStartAsk, LOW_PRESSURE } from './utility-restore.mjs';
import { whoseJointItems, whoseLines } from './unit-line.mjs';
import { isShellLeak, shellAsks, shellFirst, shellJointItems } from './shell-leak.mjs';
import { fireAccessLines, harmKind, isRoad, onRoad, roadAsks, roadConsequence, roadDueLines, roadJointItems } from './road-repair.mjs';
// postgres 的 date 列回来是 Date 对象，String(d).slice(0,10) 会变成 "Fri Dec 11"（2026-12-11 全流程实测发现）。
const ymd = (d) => (d instanceof Date ? d.toISOString().slice(0, 10) : String(d || '').slice(0, 10));

export const REPAIR_DAYS = 14;
// 2026-12-11 晚 加州 1yhtbre：下水道倒灌、家里不能用水，问"临时找自己的水管工、费用算协会的行不行"没人回。
// 急事不等 14 天：两天内要日期和人，并请协会对「我先找人临时处理、费用由协会出」给一个明确的行或不行。
export const URGENT_DAYS = 2;
// 2026-12-16 读“HOA 不修公共部分”类（已通知超过 3 个月的帖子）：评论里被反复提到的第一杠杆是保险——先让协会向它的保险公司报案，业主自己也报。
// 华盛顿州保险专员的页面也这么建议（先通知协会，由协会决定是否开总保单的理赔）。已经造成损失时才加这一句。
// 读帖 2026-12-19：协会常说“查过了、评估过了”却不给报告、工单。
const REPORT_ASK = (n) => `${n}. If anyone has already inspected or looked at this, send me copies of the report, findings, bids or work orders, with the date and who did it.`;
// 读帖 2026-12-19（1aguykw 连排屋鼠患、1byo711 费城墙里老鼠拖四个月、1aj4450）：虫鼠只治一户没用，协会常只放一个毒饵盒就算办了。
// 信里改要：找出入口、封堵、连着的各户一起查；没答复就请市县卫生部门来看（不引法条，各地管不管、归谁管不一样，所以只说“请他们查看”）。
const PEST = /\b(rats?|mouse|mice|rodents?|(?:cock)?roach(?:es)?|bed ?bugs?|termites?|bats?|squirrels?|raccoons?|opossums?|possums?|wasps?|hornets?|fleas?|pests?|infestation)\b/i;
// 读帖 2026-12-23（1du70tr 得州：协会叫人挖了水管，之后全家水压只剩一点）：多半是阀门没开回去，或减压阀被动过，花不了多少钱。
// 请持证水管工量一次、查阀门，也问问同一条管上的邻居：几家都低就是总管的事，只有一家低才查这一家。不说谁故意调低。
const PRESSURE = new RegExp(`${LOW_PRESSURE}|\\btrickle\\b|\\bno water\\b`, 'i');
// 公寓没有自家的外墙龙头，也常只是一根立管堵了（读帖 2026-12-23，1g8rzqc）：量出问题的那个龙头，查同一根立管。
const RISER_ASK = (n) => `${n}. Have a licensed plumber measure the pressure and flow at the tap with the problem, check the valves and the shared pipe that feeds it, and ask the homes on the same pipe whether theirs dropped too. Please send me the findings.`;
const PRESSURE_ASK = (n) => `${n}. Have a licensed plumber or the water company measure the pressure at an outside tap at my home, check that every valve that was closed is fully open again, and check any pressure regulator that was changed. Please ask the homes on the same line whether theirs dropped too, and send me the readings.`;
const PEST_ASK = (n) => `${n}. Have a licensed pest control company find and seal the entry points, check the connected homes and shared walls too, and send me its report and the dates of its follow-up visits.`;
// 读帖 2026-12-19（1c5xc5i 加州阳台烂了、1qpf0mv、1fybgh6 地基、1d7mner、10s01rx 等约十帖）：协会一句“没钱修”就没下文。
// 不说“没钱也得修”（要看各州和章程，没读过）：请董事会把账说清楚、说打算怎么筹、什么时候能修，这也是给董事会一条路。
const FUNDS_ASK = (n) => `${n}. I was told there is no money for this repair. Please tell me the current reserve balance, the date of the last reserve study, what the budget sets aside for this item, and how and by when the board plans to pay for it (reserves, a special assessment, a loan or an insurance claim).`;
// 读帖 2026-12-19（1fw4mft 说等整栋换灯具、灯泡都不换，1e6nt6x 围栏“在询价”好几年，1exsnig、1dscw0q、1ghc70o）：一句“等大工程”就一直拖。
// 大工程慢是正常的，所以不催它：要一张能对照的时间表，再请先做个小的、安全的临时处理。
const WAITING_ASK = (n) => `${n}. I was told this has to wait for a larger project or for bids. I understand that takes time. Please tell me how many bids the board has and how many it needs, the date of the meeting where it will vote, and the expected start date. Until then, please do a small interim fix or make the spot safe, separately from that project.`;
// 读帖 2026-12-19（1me0c07 树挡住车道五周，不剪也不许自己剪；1fgw8ng、1dscw0q、1cw4ird 都说愿意自己出力或出钱）：给董事会一条省事的路。
// 要书面许可和条件，动工前先说清谁付钱。不写“不答应我就自己干”：公共部分没许可动手会被罚，钱也多半要不回来。
// 业主已经自己掏钱止损（请了水管工、除湿公司等）：问协会是否照付。从他说过的话里认，不另加栏位（读帖 15g6tn0）。
export const paidOwnMoney = (/** @type {string} */ said) => /\b(I|we)( have|'ve| had)? (to )?(paid|hired|brought in|called in)\b[^.\n]{0,60}\b(plumb|restor|remediat|mitigat|contractor|roofer|electrician|dry)/i.test(said);
const SPENT_ASK = (n) => `${n}. I have paid, or will be billed, for work to limit the damage. Tell me whether the association will reimburse it. I will send the invoices and receipts.`;
const SELF_ASK = (n) => `${n}. If the association cannot do this by then, I am willing to have it done myself. Please give me written permission, with any conditions (a licensed or insured contractor, materials, hours), and tell me before I spend anything whether the association will reimburse the cost.`;
// 读帖 2026-12-19（1nt3235 灭鼠的来了两次只看一眼，1lpfjsa 工单写“已解决”其实没做，1hht1xy 新屋顶还漏）：来过了不等于修好了。
const REDO_ASK = (n) => `${n}. Someone has already come, and the problem is still there. Please reopen this, send me what the contractor reported doing and when, and have the next visit look for the cause. Please agree on a time when I can be there, and do not close it until we have both checked the result.`;
// 读帖 2026-12-19（1oidka2 路边冒水，市里、协会、开发商互推好几年；1f7bie6 六个协会共用的路；1fftg2z、1ohuexy、1o6f5m2）：
// 谁都说不归自己。业主一个人问不出结果，协会能把几方叫到一起，所以请它牵头一次现场碰面、拿图纸和文件定归属。不指责哪一方。
export const BLAME_ASK = (others) => (n) => `${n}. I have been sent from one party to another, and each says this is not theirs to fix: ${others}. Please set up one visit at the site with everyone who may be responsible, and bring the plat, the drainage or road plans and any maintenance agreement that shows who maintains this. Then tell me in writing who is responsible. If the association believes it is someone else, please send that party a written request and copy me.`;
// 读帖 2026-12-19（1hht1xy、1s1gjyf、1smz0y7：董事住的那几栋先修好了，别的楼没动静）：不说谁偏心，那说不准；问排序的依据，
// 有依据董事会一句话就能答，没有依据它也会想到要有。
const ORDER_ASK = (done) => (n) => `${n}. The same kind of work has already been done ${SENTENCE.test(done) ? `elsewhere: ${low(done)}` : `at ${done}`}. There may be a good reason for the order. Please tell me how the association decides which repairs come first, and where mine stands on the list.`;
// 读帖 2026-12-19（1cm3sa9 屋顶的摊派交了、自己那栋没修，1dscw0q 门廊，1xhyfqp 两年没修完还因此贷不了款）：钱收了，活没干。
// 不说挪用：只请对账和剩下的日期，改了计划也请说清钱怎么办。
const PAID_ASK = (paid) => (n) => `${n}. Owners have already paid for this work (${paid}). Please tell me how much was collected for it, how much has been spent and on what, how much is left, and the dates for the work still to do. If the plan has changed, tell me what will happen to the money.`;
// 读帖 2026-12-19（41xip5、1exsnig、1llvkph、1kdtcjm、1m2czec：要卖房或重新贷款，卡在协会没修的东西上）：修好来不及，
// 但一页书面说明（谁修、谁出钱、什么时候）买家和贷款方就能往下走。协会写这个不花钱，也免得它自己的房子都卖不掉。
const SELLING_ASK = (n) => `${n}. I am selling or refinancing my home, and the buyer or lender will ask about this. Whatever the repair date is, please send me a short signed statement I can show them: what will be repaired, that the association is responsible for it and will pay, and when the work is expected. The sale or loan cannot wait for the repair, so please send this statement first.`;
// 读帖 2026-12-19（abc05j 经理先说围栏归协会、第四次催才改口；1fjza2z、1ks7zvz、1lirmi0）：把对方自己写过的话原样放回去，问改口的依据。
// 不说“你们承认过就得赔”：经理说的话能不能约束协会，各地不一样，没读过。
const ADMITTED_ASK = (said) => (n) => `${n}. The association told me earlier that this is its responsibility: ${said}. If it now takes a different view, please tell me what changed, who decided it and when, and the provision it relies on. That message should be in your records.`;
// 读帖 2026-12-19（1f7ukyh 楼里垃圾味、1mtai53 房子震动、jzcnlt 屋顶空调机响、1u2bsvc 下水气体）：物业来一次“没闻到、没听到”就不管了，
// 还要业主自己找人证明。这类问题时有时无，所以约在它出现的时候来，派对口的人查，不靠谁的鼻子。
const UNSEEN_ASK = (n) => `${n}. I was told that no one else could notice it. It comes and goes. Please send the right specialist (for example a plumber, an electrician or a ventilation contractor) to test the shared systems near my home, at a time when it usually happens, and send me the findings. I can write down the dates and times it happens.`;
// 读帖 2026-12-19（hscibi 半个家没电六天，到会才发现物业根本没告诉董事会，主席第二天就来了；1tec7lj、1vzgfv5、1cdc4v7 也一直只跟物业打交道）：
// 所以第 3 条固定请对方转给每一位董事。
// 读帖 2026-12-23（1spuocm 新泽西：邻居阳台底烂穿，浣熊钻进来死在业主墙里；别的楼去年换过阳台）：家里的损坏谁出钱，常看协会事先知不知道、来不来得及防。
// 知不知道的证据全在协会手里（检查报告、更换计划、别人的报修），所以有损坏、又看得出这不是头一处时，直接请它拿出来。不替业主断定“你们有过失”。
const KNEW_ASK = ' Send me also earlier reports from owners about the same thing and any repair or replacement plan with its dates. Whether this could have been prevented matters to who pays for the damage in my home, so please tell me whether the association will pay for it.';
// 洞一封、墙一补，证据就没了；但不能为了留证据拖着不修，所以只要求先拍照、留样。
const KEEP_ASK = ' Do not wait to make it safe, but take dated photos before anything is covered or thrown away, and send them to me.';
const INSURER_ASK = (n) => `${n}. Tell me whether the association has reported this loss to its insurance company. If it has, send me the claim number. If it has not, I ask that it do so now.${KEEP_ASK}`;

// 栏位要的是一个名词，AI 常填成整句（“Other buildings had balconies replaced last year”），硬接就成了 “done at Other buildings … had”（2026-12-23 实跑）。
const SENTENCE = /\b(is|are|was|were|has|have|had|got|get|gets|keep|keeps|leak|leaks|leaked)\b/i;
const low = (/** @type {string} */ x) => x.replace(/^(Rain|Rainwater|Water|Sewage|Mold|The|My|Our|Their|A|An|Other|Another|Many|Most|Some|Several|All|Both|Every|Each|One|Two|Three|Four|Five|At|In|On)\b/, (m) => m.toLowerCase());

// 地点原话可能自带介词或大写（"By my driveway"、"The hallway"），直接接 at 会变成 "at By my driveway"（2026-12-19 实跑两次）。
const place = (w) => {
  const x = w.replace(/^(The|My|Our|In|On|At|By|Near|Behind|Under|Next|Between|Outside|Inside|Above|Below|Facing|Along|Across|Beside|Around)\b/, (m) => m.toLowerCase());
  return /^(in|on|at|by|near|behind|under|next to|between|outside|inside|above|below|facing|along|across|beside|around)\b/.test(x) ? x : `${onRoad(x) ? 'on' : 'at'} ${x}`;
};

// 栏位问的是“你做不了什么”，常只填动词（“Use the kitchen”），直接接上去不通（2026-12-21 线上抽查）。
const canNot = (x) => (/^(use|sleep|cook|live|stay|work|shower|bathe|wash|get|go|enter|open|close|turn|run|flush|drink|heat|cool|park|leave|access|reach|walk|sit|stand|keep|store|have|do|let)\b/i.test(x) ? `I can't ${x[0].toLowerCase()}${x.slice(1)}` : x);

// 公寓、已经有损坏、又是漏水火灾风暴：协会必须投保的部分由协会修（法条和各州差别在 insured-loss.mjs）。别的情形照旧只问一句报没报案。
export const insuredLoss = ({ condo = false, problem = '', damage = '', history = '' }) => (condo && damage ? lossKind(problem, damage, history) : '');

/** 同一件事给业主自己保险公司的一份；不是公寓的漏水火灾就没有。 */
export const repairInsurerLetter = (/** @type {any} */ a) => (insuredLoss(a) ? ownInsurerLetter({ ...a, cannot: a.urgent && a.cannot ? canNot(t0(a.cannot)) : '', loss: insuredLoss(a) }) : null);
const HOUSE = /\b(ceilings?|walls?|floors?|flooring|drywall|carpets?|furniture|roof|cabinets?|mold|basement|kitchen|bathroom)\b/i;
const HURT_ASK = (/** @type {number} */ n) => `${n}. I am giving notice that this has affected my health. Please send this letter to the association's liability insurer and tell me the date it was sent.`;
const t0 = (/** @type {string} */ x) => String(x || '').trim().replace(/[.\s]+$/, '');

/**
 * 协会不修，业主愿意自己出钱修，协会又拖着不许（2026-12-23，1k6e51k：连排屋一月冰坝漏水，董事会说只漏过一次不修；她要自己出钱、用协会用过的承包商，
 * 会长说五月要换两位董事，推到六月底再说，夏天的雨会先来）。
 * 再问一遍“哪天修”没有用，董事会已经答了。它怕的是担责任和开先例，所以把一段现成的许可摆在它面前：同样材料、有执照有保险、眼下不花协会的钱、谁该付钱两边都不让步，回一句同意就行。
 * 不说“等选举就是不对”，也不说现任一定能定：请它写出是哪一条不让它现在定。没有许可就动公共部分会惹麻烦，所以只先要一个临时遮盖的许可。
 */
function letMeRepair({ due, problem, where, firstReported, timeline, damage, putOff, crew, doneAt, name, home, hoaName }) {
  const what = low(problem);
  const wait = /\b(election|elected|new (?:board|directors?|members?)|seats?|term)\b/i.test(putOff);
  return [
    hoaName ? `To the Board of Directors, ${hoaName}` : 'To the Board of Directors', '',
    `I am asking for written permission to have a repair done at my own cost for now. The problem: ${what}${where ? `, ${place(where)}` : ''}.`,
    ...(firstReported ? [`First reported: ${firstReported}.`] : []),
    ...(timeline.length ? ['', 'Since then:', ...timeline.map((/** @type {string} */ x) => `- ${x}`)] : []),
    ...(damage ? ['', `The damage so far: ${damage}.`] : []),
    '', `When I offered to do this, I was told: ${putOff}.`,
    '', 'If the board agrees, a reply with these words is enough:', '',
    `"The association permits the owner${home ? ` of ${home}` : ''} to have this repaired: ${what}. A licensed and insured contractor${crew ? ` (${crew})` : ''} will do the work, with materials that match what is there. The owner pays for now. Neither the owner nor the association gives up its position on who has to pay in the end."`,
    '', 'Please:',
    ...[
      `Decide this by ${due}, at a special meeting or in another way the governing documents allow.`,
      ...(wait ? ['If the board believes it cannot decide before new directors take their seats, quote the provision that says so.'] : []),
      'Until you decide, allow a temporary cover that keeps water and weather out and can be removed. Please answer yes or no.',
      'If you want conditions (insurance papers, hours, an inspection afterward), list all of them in one reply.',
      'If the answer is no, give me the reasons in writing, what the association will do instead and when, and who will pay if my home is damaged while we wait.',
      'Send me any inspection report, photos or bids for this, and the minutes of any vote on it.',
      ...(doneAt ? [`The association already agreed to the same kind of work elsewhere: ${low(doneAt)}. Tell me what was different.`] : []),
      "Send this request to every board member, and keep it in the association's records.",
    ].map((x, i) => `${i + 1}. ${x}`),
    '', 'I will not start permanent work on anything the association maintains without your written answer.',
    '', `If I have no answer by ${due}, I will ask the other owners to join me in asking for a special meeting on it${damage ? ', and I will report the damage to my own home insurer' : ''}.`,
    '', 'Please reply to this email.',
    ...([name, home].filter(Boolean).length ? ['', ...[name, home].filter(Boolean)] : []),
  ].join('\n');
}

/** 信里给董事会几天。页面步骤和收信程序跟它走，别各算各的（2026-12-24 二十帖 1li6f3n：信给 7 天，跟进按 2 天就报没回音）。 */
export function repairDays({ urgent = false, cannot = '', history = '', damage = '' }) {
  if (!urgent) return REPAIR_DAYS;
  const longRunning = !cannot && /\b(\d+(\.\d+)?|a|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|several|many)( and a half)?[- ](years?|months?)\b/i.test(`${history} ${damage}`);
  return longRunning ? 7 : URGENT_DAYS;
}

// 明尼苏达 §515B.3-107（2026-12-24 二十帖 1li6f3n；原文读自 revisor.mn.gov）。(a) 共用部分归协会修；(b) 董事会须批准书面预防性维护计划并发给全体业主。
// 适用范围：515B 社区，以及 1994-06-01 前建的公寓（§515B.1-102(b)(2) 点名 3-107）。“没维护造成的损坏”只对 2017-08-01 及以后的社区写明，老社区只写 acts or omissions。
export function mnUpkeepLaw(damage = '') {
  return `Minnesota Statutes §515B.3-107(a) makes the association responsible for the maintenance, repair and replacement of the common elements, except as the declaration, that subsection or §515B.3-113 provides otherwise. It applies to communities under chapter 515B, and to condominiums created before June 1, 1994.${damage ? ' The same subsection puts damage caused by the association\'s acts or omissions on the association; for communities created on or after August 1, 2017, that expressly includes damage from a failure to maintain or to make necessary repairs.' : ''}`;
}
// 书面维护计划：明州、俄勒冈的条文要求董事会做（56 辖区见 law-sweeps/maintenance-plan.mjs）。俄勒冈 1999-10-23 前登记的要先经决议或请愿才适用。
const PLAN_LAW = {
  Minnesota: () => 'Send me the written preventative maintenance plan, maintenance schedule and maintenance budget for the common elements. Minnesota Statutes §515B.3-107(b) requires the board to approve them, and requires the association to give every unit owner a copy or electronic access.',
  Oregon: (/** @type {boolean} */ condo) => `Send me the maintenance plan for the property the association is responsible for. ORS ${condo ? '100.175(4)' : '94.595(4)'} requires the board to prepare one (for communities recorded before October 23, 1999, this can depend on a board resolution or an owners' petition).`,
};
const planAsk = (/** @type {string} */ state, /** @type {boolean} */ condo) => (state === 'Minnesota' || state === 'Oregon') && ((/** @type {number} */ n) => [`${n}. ${PLAN_LAW[state](condo)}`]);

// 加州 §4775(a)(4)（2026-12-24 读帖 15285z1，原句读自法条库里的 Davis-Stirling Act）：专用公共部分（阳台、露台），除非声明另有规定，业主做保养，协会负责修理和更换。
export const caExclusiveUseLaw = (/** @type {string} */ state, /** @type {string} */ said) => (state === 'California' && /balcon|\bdecks?\b|\bpatios?\b|exclusive[- ]use|阳台|露台/i.test(said.replace(/\b(balcony|deck|patio)([- ](sliding|glass))?[- ](door|window)s?\b/gi, ''))
  ? 'Under California Civil Code §4775(a), unless the declaration provides otherwise, the owner maintains an exclusive use common area that belongs with their home, such as a balcony or patio, but the association is responsible for repairing and replacing it.'
  : '');

// 新泽西公寓法 §46:8B-14(a)（2026-12-24 读帖 15c3zzd，原句读自法条库里的 New Jersey Condominium Act）：共用部分的维护、修理、更换归协会。
export const njCommonLaw = (/** @type {string} */ state, /** @type {boolean} */ condo) => (state === 'New Jersey' && condo
  ? 'Under N.J.S.A. §46:8B-14(a), the association is responsible for the maintenance, repair, replacement, cleaning and sanitation of the common elements, and the cost is a common expense.'
  : '');

export function repairLetter({ state = '', condo = false, problem = '', where = '', firstReported = '', history = '', damage = '', access = '', name = '', home = '', hoaName = '', urgent = false, cannot = '', tempFix = '', others = '', noFunds = false, waiting = false, selfDo = false, selling = false, redo = false, unseen = false, passedTo = '', doneAt = '', paidFor = '', admitted = '', through = '', visit = '', putOff = '', crew = '', plat = '', earlier = '', theirWords = '', readIt = '', ourWords = '', today = fineToday() }) {
  // 拖了几个月、几年的事，又没说生活用不了：标了急也给一周，两天太赶（2026-12-24 二十帖 1li6f3n）。
  const due = addDays(today, repairDays({ urgent, cannot, history, damage }));
  // 用户填的话末尾可能自带句号（"5 p.m."），统一去掉再由信加标点，避免 ".."。
  const t = (x) => String(x || '').trim().replace(/[.\s]+$/, '');
  const pest = PEST.test(String(problem));
  const loss = insuredLoss({ condo, problem, damage, history });
  const road = isRoad(problem, where);
  const shell = !road && !urgent && isShellLeak({ problem, where, others });
  // 伤的是人、不是房子：自己的房屋保险不管，信里不能说“会报给我的房屋保险”（2026-12-23，u2sr8w 颠到脖子疼）。
  const hurt = harmKind(damage) === 'body' && !HOUSE.test(String(damage));
  const insurerAsks = road ? null : hurt ? HURT_ASK : loss ? (/** @type {number} */ n) => masterPolicyAsk(state, loss)(n).map((x, i) => (i ? x : x + KEEP_ASK)) : damage && INSURER_ASK;
  const pressure = PRESSURE.test(`${problem} ${damage}`);
  const other = throughAsks({ through, visit, state, condo, problem, where }).map((x) => (/** @type {number} */ n) => `${n}. ${x}`);
  const vent = isDryerVent(`${problem} ${where}`) && /\b(clog\w*|block\w*|lint|back\w*|fire|smok\w*|hot|overheat\w*|clean\w*)\b/i.test(`${problem} ${where} ${damage}`);
  const service = { state, condo, said: [t(problem), t(cannot)] };
  const timeline = String(history || '').split('\n').map(l => l.replace(/^\s*[-*•]\s*/, '').trim()).filter(Boolean);
  // 少了一样东西，不是坏了（2026-12-23，1lb0uqh）：先查图纸和以前的工程，再说谁出钱。
  if (!urgent && !t(through) && !(selfDo && t(putOff)) && isMissingPart(t(problem))) return missingPartLetter({ problem: t(problem), where, plat, earlier, damage, others, timeline, firstReported, access, state, condo, due, name, home, hoaName });
  if (selfDo && t(putOff) && !t(through)) return letMeRepair({ due: human(due), problem: t(problem) || 'the damage', where: t(where), firstReported: t(firstReported), timeline, damage: t(damage), putOff: low(t(putOff)).replace(/^(It|They|He|She|We|This|That|There|Wait|No|Not)\b/, (m) => m.toLowerCase()), crew: t(crew), doneAt: t(doneAt), name, home, hoaName });
  return [
    hoaName ? `To the Board of Directors, ${hoaName}` : 'To the Board of Directors',
    '',
    // 说了好几句的，地点不能接在最后一句后面。
    problem && /[.!?]\s/.test(t(problem)) ? `I am asking in writing for a repair${where ? ` ${place(t(where))}` : ''}. The problem: ${t(problem)}.` : problem && where && t(problem).length > 90 ? `I am asking in writing for a repair: ${low(t(problem))}.\nWhere: ${low(t(where))}.` : problem ? `I am asking in writing for a repair: ${low(t(problem))}${where ? `, ${place(t(where))}` : ''}.` : `I am asking in writing for a repair${where ? ` ${place(t(where))}` : ''}.`,
    ...(firstReported ? [`First reported: ${t(firstReported)}.`] : []),
    ...(timeline.length ? ['', 'Since then:', ...timeline.map(t => `- ${t}`)] : []),
    ...(damage ? ['', `It is already causing ${harmKind(damage) === 'body' && !HOUSE.test(damage) ? 'harm' : 'damage'}: ${t(damage)}.`] : []),
    ...(others ? ['', SENTENCE.test(t(others)) ? `This is not only my home: ${low(t(others))}.` : `This is not only my home. Also affected: ${t(others)}.`] : []),
    ...(urgent ? ['', `This is urgent.${cannot ? ` Because of it, ${canNot(t(cannot))}.` : ''}`] : []),
    '',
    'Please:',
    ...(urgent && !road
      ? [
          `1. Tell me by ${due} the date work will start and who will do it.`,
          // 活在别人家里，他自己请的人进不去：只问从我这边能做的。
          `2. Until then, may I have ${other.length && !tempFix ? 'my own technician clear what can be reached from my side, at the association\'s cost? Please answer yes or no.' : `${tempFix ? t(tempFix) : 'my own contractor do a temporary fix'} at the association's cost? Please answer yes or no.`}`,
          '3. Send this request to every board member, and keep it in the association\'s records.',
          REPORT_ASK(4) + (damage && (others || doneAt || firstReported || admitted) ? KNEW_ASK : ''),
          ...[...other, utilityStartAsk(service), pressure && (condo ? RISER_ASK : PRESSURE_ASK), pest && PEST_ASK, admitted && ADMITTED_ASK(t(admitted)), redo && REDO_ASK, unseen && UNSEEN_ASK, passedTo && BLAME_ASK(t(passedTo)), doneAt && ORDER_ASK(t(doneAt)), paidFor && PAID_ASK(t(paidFor).replace(/^(A|An|The|Our|My)\b/, (m) => m.toLowerCase())), noFunds && FUNDS_ASK, waiting && WAITING_ASK, selfDo && SELF_ASK, selling && SELLING_ASK, !road && planAsk(state, condo), !road && paidOwnMoney([history, damage, t(tempFix), problem].join('. ')) && SPENT_ASK, insurerAsks].filter(Boolean).flatMap((ask, i) => ask(5 + i)),
        ]
      : [
          road ? `1. Tell me in writing, by ${due}, who on the board or at the management company is in charge of the roads.` : shell ? shellFirst(human(due))[0] : `1. Tell me in writing, by ${due}, when the repair will be done.`,
          road ? '2. Tell me what road work is planned now, with its dates and contractor. If none is, please say so.' : shell ? shellFirst(human(due))[1] : '2. Tell me who will do it.',
          '3. Send this request to every board member, and keep it in the association\'s records.',
          REPORT_ASK(4) + (damage && (others || doneAt || firstReported || admitted) ? KNEW_ASK : ''),
          ...[...(road ? roadAsks({ redo, damage, due }) : []), ...(shell ? shellAsks(today) : []), ...other, utilityStartAsk(service), pressure && (condo ? RISER_ASK : PRESSURE_ASK), pest && PEST_ASK, admitted && ADMITTED_ASK(t(admitted)), redo && !road && REDO_ASK, unseen && !road && UNSEEN_ASK, passedTo && BLAME_ASK(t(passedTo)), doneAt && ORDER_ASK(t(doneAt)), paidFor && PAID_ASK(t(paidFor).replace(/^(A|An|The|Our|My)\b/, (m) => m.toLowerCase())), noFunds && FUNDS_ASK, waiting && WAITING_ASK, selfDo && SELF_ASK, selling && SELLING_ASK, !road && planAsk(state, condo), !road && paidOwnMoney([history, damage, t(tempFix), problem].join('. ')) && SPENT_ASK, insurerAsks].filter(Boolean).flatMap((ask, i) => ask(5 + i)),
        ]),
    ...utilityLawLines(service),
    ...(state === 'Minnesota' && !road ? ['', mnUpkeepLaw(damage)] : []),
    ...(!road && njCommonLaw(state, condo) ? ['', njCommonLaw(state, condo)] : []),
    ...(!road && caExclusiveUseLaw(state, `${problem} ${where}`) ? ['', caExclusiveUseLaw(state, `${problem} ${where}`)] : []),
    ...(loss ? lossLawLines(state, loss) : []),
    // 2026-12-18 整堆读“协会说是你的责任”41 帖：多是一句话带过、不给条文。先要条文，说清不给条文就按协会的责任走。
    '',
    ...(whoseLines({ state, condo, theirWords, readIt, ourWords, problem, where, due }) ?? ['If the association says this is my responsibility, please quote the provision of the governing documents or the map that assigns it, in writing. Without it, I will treat the repair as the association\'s.']),
    ...(access ? ['', /^(on|any|every|each|week|after|before|from|between|in|at|during|by|when|today|tomorrow|mon|tue|wed|thu|fri|sat|sun|\d)/i.test(t(access)) ? `You can reach the area ${t(access)}.` : `About access: ${t(access)}.`] : []),
    // 2026-12-18 jimmy：信里写明后果和手段。只在有损害或紧急时写，免得为一个坏掉的小物件搬出查验员和保险。
    ...(vent
      ? ['', `If I have no date by ${due}, I will ask the city or county fire marshal to look at the vent${damage ? ', and I will report the damage to my own home insurer, who may seek recovery from the association' : ''}.`]
      : road
      ? ['', roadConsequence(due)]
      : damage || urgent || pest
      ? ['', `If I have no date by ${due}, I will ask ${pest ? 'the city or county health department' : 'city or county code enforcement'} to inspect${loss ? '. If my own home insurer pays for any of this, it may seek recovery from the association' : damage && !hurt ? ', and I may also report the damage to my own home insurer; if it pays, it may seek recovery from the association' : pest || hurt ? '' : '. If my home is damaged, I will also report it to my own home insurer'}.`]
      // 读帖 2026-12-19：蟑螂、大门坏、井盖异响这类没写“损害”的，以前信里没有任何后果。
      : t(theirWords)
      ? ['', `If I have no answer by ${due}, I will ask the other owners who have the same part to join this question, and ask that it be put on the agenda of the next board meeting.`]
      : ['', `If I have no date by ${due}, I will send this request to the other owners and ask that it be put on the agenda of the next board meeting.`]),
    '',
    'Please reply to this email.',
    ...[name, home].filter(Boolean).length ? ['', ...[name, home].filter(Boolean)] : [],
    ...throughNotice({ through, visit, problem, where, home, hoaName, urgent, today }),
  ].join('\n');
}

/** 不止一家有这个问题时，请邻居联署的几条（走现成的联名信 [FG-SM]）；没说有别家就不出按钮。只写大家共有的，不带这一家的损失。 */
export function repairJointItems({ problem = '', others = '', doneAt = '', where = '', paidFor = '', theirWords = '' }) {
  if (isRoad(problem, where)) return roadJointItems({ problem, paidFor });
  const t = (/** @type {string} */ x) => String(x || '').trim().replace(/\s+/g, ' ').replace(/[.\s]+$/, '');
  if (t(theirWords)) return whoseJointItems();
  if (!t(others) || !t(problem)) return [];
  if (isShellLeak({ problem, where, others })) return shellJointItems();
  return [
    `Inspect every home with this problem and send the owners the report: ${low(t(problem))}`,
    'Give the owners a written repair schedule with dates for each home or building, and make anything unsafe safe now',
    ...(t(doneAt) ? ['Explain how the association decided which buildings were done first and where the others stand'] : []),
    'Put this on the agenda of the next board meeting and tell the owners the date',
  ];
}

const TAG = /\[FG-RP-([a-z0-9]{6,12})\]/i;
export const repairReference = (subject) => String(subject || '').match(TAG)?.[1]?.toLowerCase() || null;
/** 首页草稿主题："Repair request — California [FG-RP-…]"。 */
// 修路的案子在标题的州名后带 “(roads)”，到期那封才知道该写路的下一步。
export const repairIsRoad = (/** @type {string} */ state) => / \(roads\)$/.test(String(state || ''));
export const repairState = (subject) => String(subject || '').trim().match(/^(?:Urgent )?repair request\s*[—–-]\s*(.+?)\s*\[FG-RP-[a-z0-9]{6,12}\]\s*$/i)?.[1]?.trim() || null;
export const isUrgentRepair = (subject) => /^\s*urgent repair request/i.test(String(subject || ''));
const subj = (ref, what) => `${what} [FG-RP-${ref}]`;

// 信末一定有一句 “If I have no date/answer by 某日”。以寄出去的信写的日子为准（业主也可能自己改过）。
const LAST_DAY = /If I have no (?:answer|dates?) by (\d{4}-\d{2}-\d{2}|(?:January|February|March|April|May|June|July|August|September|October|November|December) \d{1,2}, \d{4})/g;
/** 邮件正文里的回复期限（YYYY-MM-DD）；认不出、已过去或远得不像的返回 null。 */
export function dueInLetter(body, today) {
  const flat = String(body || '').replace(/^[ \t]*>+/gm, '').replace(/\s+/g, ' ');
  const found = [...flat.matchAll(LAST_DAY)].at(-1)?.[1];
  if (!found) return null;
  const at = new Date(/^\d/.test(found) ? `${found}T12:00:00Z` : `${found} 12:00 UTC`);
  const day = Number.isNaN(at.getTime()) ? '' : at.toISOString().slice(0, 10);
  return day >= today && day <= addDays(today, 60) ? day : null;
}

export function repairAck(ref, due) {
  return {
    subject: subj(ref, 'Got it: your repair request'),
    body: `Your board has it. Answer due by ${due}.\n\nNo answer by then? We'll email you the next step.\n\nReply DONE when it is fixed.\n\nFretGone`,
  };
}

// 到期没回音时，除了催董事会，再给两步“把别人拉进来”（2026-12-18 jimmy：第一封信寄出就在计时，
// 让业主直接触发后果；两方以上用我们协作同一件事就行）。读 24 个拖了几个月的维修帖：房子受损的还能走自家保险
// （保险公司赔了会向协会追），受影响的不止一家时邻居一起上。邻居那封带 [FG-GA]，回复全部由我们计数。
const oneTap = (subject, body) => `mailto:?cc=${encodeURIComponent('contact@fretgone.com')}&subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
export function bringOthersIn(sentOn, groupRef = newGroupRef(), road = false) {
  const neighbors = oneTap(`Is this happening to you too? ${groupTag(groupRef)}`, `On ${sentOn} I asked our board in writing for a repair and have had no answer. If you have the same problem, or a repair of your own that is still waiting, please press Reply all and say which home and since when.`);
  const insurer = oneTap('Claim notice: damage to my home', `On ${sentOn} I asked my association in writing for a repair and have had no answer. My home has been damaged. Please open a claim under my policy and tell me what you need from me. If the association or its insurer is responsible, please pursue them.`);
  if (road) {
    const drivers = oneTap(`The condition of our roads ${groupTag(groupRef)}`, `On ${sentOn} I asked our board in writing for a lasting repair of our roads, with dates, bids and costs, and have had no answer. If you want the same, please press Reply all, say so, and tell us which spot is worst for you.`);
    return ['Bring in the other owners. One tap, sent by you:', `Add their addresses; we count the replies and send you the total in 7 days: ${drivers}`];
  }
  return [
    'Bring others into it. Each is one tap, sent by you:',
    `1. Your neighbors. Add their addresses; we count the replies and send you the total in 7 days: ${neighbors}`,
    `2. Your own home insurer, if anything in your home is damaged. Add their address. If they pay, they can go after the association for it: ${insurer}`,
  ];
}

// 不用等协会配合：市或县的查验员会自己上门，查到问题是对业主和协会之外的一方出面（2026-12-18 jimmy：别只做请求）。不引法条、不说结果。
export function inspectorReport(sentOn) {
  return [
    'You do not need the association to answer. If the problem is a safety or health matter (a leak, mold, sewage, rats or other pests, electrical or structural damage), report it to your city or county code enforcement or health department and ask for an inspection. You can send this, adding two sentences on the damage and dated photos:',
    '',
    '---',
    'To code enforcement',
    '',
    `I am reporting a problem at my home that the homeowners association is responsible for or has been asked to repair. I asked the association in writing on ${sentOn} and have had no answer. Please inspect, and give me a case number.`,
    '---',
    // 停水、污水、消防、建筑危险：部门、举报信和跟进有专门的一页（2026-12-23）。
    'No water, sewage, fire danger or a building that may fail? This page finds the office for your state, writes the report and tracks the answer: https://fretgone.com/#report-hazard-preview',
  ];
}

export function repairDueEmail(ref, c) {
  // 要放进一键邮件的链接里，发信出口改不到，所以这里就写成人看的日期。
  const sentOn = human(ymd(c.sent_on));
  const road = repairIsRoad(c.state);
  const state = String(c.state || '').replace(/ \(roads\)$/, '');
  const ca = state === 'California';
  return {
    subject: subj(ref, 'No answer yet: next step'),
    body: [
      `No written answer since ${sentOn}.`,
      '',
      ...(ca
        ? [
            'Next step: ask the board to meet with you.',
            'Under California Civil Code §5915, an owner can ask in writing to meet and confer, and the association cannot refuse. It costs you nothing.',
            '',
            'Send this from your own email:',
          ]
        : ['Send this from your own email:']),
      '',
      '---',
      road
        ? `${roadDueLines(sentOn)[0]}${ca ? ' Under Civil Code §5915, I also request to meet and confer about it. Please name the director who will meet with me and propose a time within 10 days.' : ''}`
        : ca
        ? `On ${sentOn} I asked in writing for a repair and have had no answer. Under Civil Code §5915, I request to meet and confer about it. Please name the director who will meet with me and propose a time within 10 days. If nothing is scheduled, I will ask code enforcement to inspect the condition.`
        : `On ${sentOn} I asked in writing for a repair and have had no answer. Please tell me within 7 days when it will be done and who will do it. Please also put it on the agenda of the next board meeting and tell me the date of that meeting. If there is no date, I will ask code enforcement to inspect the condition.`,
      '---',
      'Send it to every director, not only the manager.',
      '',
      ...(road ? fireAccessLines() : inspectorReport(sentOn)),
      '',
      ...bringOthersIn(sentOn, undefined, road),
      '',
      // 免费 IDR 只在这两个州能用，别的州原来也指过去（2026-12-21）。
      ...(['California', 'Delaware'].includes(state) ? ['If that goes nowhere, our free IDR service can take it from there: https://fretgone.com/#idr-preview', ''] : []),
      ...whereElse(state, 'repair'),
      '',
      'FretGone',
    ].join('\n'),
  };
}

export async function handleRepairMail({ ref, subject, body, sender }, { db, sendPlain, replyText, mailbox, today = fineToday() }) {
  if (!sender || sender === mailbox) return;
  const event = (step, detail) => db`insert into fretgone.funnel_event (flow, step, ref, detail) values ('repair', ${step}, ${ref}, ${detail ?? null})`.catch(() => {});
  const send = (mail) => sendPlain(sender, mail).catch(e => console.error('Repair email failed:', ref, e.message));
  const state = repairState(subject);
  if (state) {
    const due = dueInLetter(body, today) ?? addDays(today, isUrgentRepair(subject) ? URGENT_DAYS : REPAIR_DAYS);
    const created = await db`insert into fretgone.repair_case (reference, owner_email, state, sent_on, due_on, stage)
      values (${ref}, ${sender}, ${state}, ${today}, ${due}, 'waiting') on conflict do nothing returning reference`;
    if (!created.length) return;
    await send(repairAck(ref, due));
    await event('sent_to_board', state);
    return;
  }
  const [c] = await db`select * from fretgone.repair_case where reference=${ref} and owner_email=${sender} and stage <> 'closed'`;
  if (!c) return;
  if (/^\s*(done|fixed|repaired|closed|resolved)\b/i.test(String(replyText(body) || '').split('\n').find(l => l.trim()) || '')) {
    await db`update fretgone.repair_case set stage='closed' where reference=${ref}`;
    await send({ subject: subj(ref, 'Closed'), body: "Good. Closed. We won't email you about this again.\n\nFretGone" });
    await event('closed');
  }
}

// 信上写 “by 某日”，那一天还算期限内，第二天才说没回音。
export async function repairClock({ sql, sendPlain, today = fineToday() }) {
  const due = await sql`update fretgone.repair_case set stage='due_sent' where stage='waiting' and due_on < ${today} returning *`;
  for (const c of due) await sendPlain(c.owner_email, repairDueEmail(c.reference, c)).catch(e => console.error('Repair due email failed:', c.reference, e.message));
}
