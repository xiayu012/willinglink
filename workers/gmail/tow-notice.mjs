// HOA 把我的车拖走了 / 威胁要拖（2026-12-16，覆盖地图缺口：拖车和停车权利约 310 个帖子）。
// 业主写给董事会和物业。只写 2026-12-16 读过原文的加州 Vehicle Code §22658（leginfo.legislature.ca.gov）：
//   (a) 共管社区协会可以拖车的三种情形：入口处按规格挂了牌（至少 17x22 英寸、字高一英寸、写明禁止公共停车、执法机关电话和合同拖车公司名和电话），
//   或发出违规停车通知后过了 96 小时，或无法行驶的车辆已通知执法机关满 24 小时；
//   (e)(1) 没有遵守 (a)(1)(2)(3)、或被要求而不说明拖车理由的，协会要赔双倍的拖车和保管费；
//   (f) 授权拖车后一小时内要通知当地交通执法机关；车主要求时要说明拖车理由；
//   (b) 拖车司机要立即书面通知车主拖走的事实、理由和存放地点。
//   佛州 Fla. Stat. §715.07(2)(a)（leg.state.fl.us）：拖车须“实质遵守”——拖走前要在每个车道入口按规定贴告示（本人已被当面告知的除外）；
//   拖车方须在拖走后 30 分钟内报告当地警方；车主在拖走过程中出现时必须停下，收不超过公告价一半的费用就放车；存放点须在 10 或 15 英里内并且营业；必须给详细签字收据。
//   德州 Occupations Code §2308.252(a)（statutes.capitol.texas.gov；停车设施所有人拖车的条件）：拖走时及之前 24 小时内按 Subchapter G 立着合规告示，或车主已收到实际通知，或已按 (b) 给了通知，或应要求提供了拖车公司和存放点名称且车辆堵了车道/违规；
//   §2308.255(a)：拖车公司须先拿到停车设施所有人的书面核实。是否适用于具体协会停车区由业主自己判断，信里只说“如果适用”。
// 别的州一律不写条文号（没读过）：信只要求写明理由、依据的标牌和通知、拖车公司和授权、费用，并保留证据。信不留 [方括号]，没填的整句省掉。
import { onWhen } from './dates.mjs';
import { addDays, fineToday } from './fine-dispute.mjs';
import { TOW_CA, TOW_FL, TOW_TX } from './law-notes.mjs';

export const TOW_DAYS = 7;
const t = (x) => String(x || '').trim().replace(/[.\s]+$/, '');

// 被拖的不一定是本人的车（2026-12-23，1q6wn3x：是她过世母亲的车，信里写成“我的车”）。
const vehicle = (x) => { const w = t(x).replace(/['’]s$/, '$& vehicle'); return w ? w[0].toUpperCase() + w.slice(1) : 'My vehicle'; };

export function towNoticeLetter({ state = '', when = '', where = '', company = '', amount = '', noSign = false, noNotice = false, whose = '', hoaName = '', name = '', home = '', today = fineToday() }) {
  const due = addDays(today, TOW_DAYS);
  const ca = state === 'California';
  return [
    hoaName ? `To the Board of Directors and the manager, ${hoaName}` : 'To the Board of Directors and the manager',
    '',
    `${vehicle(whose)} was towed${onWhen(when)}${where ? ` from ${t(where)}` : ''}${company ? ` by ${t(company)}` : ''}.${amount ? ` I paid ${t(amount)} to get it back.` : ''}`,
    ...(noSign ? ['I did not see a sign at the entrance that warned of towing.'] : []),
    ...(noNotice ? ['I did not receive a notice of a parking violation before the tow.'] : []),
    ...(ca ? [
      '',
      TOW_CA,
    ] : []),
    ...(state === 'Florida' ? [
      '',
      TOW_FL,
    ] : []),
    ...(state === 'Texas' ? [
      '',
      TOW_TX,
    ] : []),    '',
    `Please send me, by ${due}:`,
    '1. The reason for the tow, in writing.',
    '2. The sign or notice the association relied on, with the date it was posted or issued.',
    '3. The name of the towing company and the authorization the association gave it.',
    ...(ca ? ['4. When the association notified the local traffic law enforcement agency.'] : []),
    ...(state === 'Texas' ? ['4. The written verification the association gave the towing company, and the signs or notice it relied on.'] : []),
    ...(state === 'Florida' ? ['4. Where the vehicle was stored, and when the towing company reported the tow to the police.'] : []),
    '',
    // 2026-12-18 整堆读拖车 45 帖：拖车公司是第二个有自己责任的当事方，让它和协会对同一件事各交一份依据。
    ...(company ? [`To ${t(company)}: a copy of this letter goes to you. Please send me, by the same date, the authorization you received from the association for this tow and an itemized receipt, and keep your records and photos of the vehicle.`, ''] : []),
    // 2026-12-18 jimmy：信里写明后果和手段，把对方拉进来；法院、报案等材料在功能里当后手。
    state === 'California'
      ? `If I do not have this by ${due}, I will file in small claims court for what Vehicle Code §22658 provides: up to four times the towing and storage charges for a violation of subdivision (l), and double charges under subdivision (e)(1). The claim is already prepared.`
      : state === 'Texas'
        ? 'I can ask a justice court for a tow hearing under Occupations Code §2308.452; the request is due before the 14th day after the tow (weekends and holidays not counted). The request is already prepared, and I will file it in time unless this is resolved first.'
        : state === 'Florida'
          ? `If I do not have this by ${due}, I will file a claim under Fla. Stat. §715.07(4), which makes a person who improperly causes a removal liable for towing and storage, damages, attorney’s fees and court costs. The claim is already prepared.`
          : `If I do not have this by ${due}, I will file in small claims court to recover what I paid. The claim is already prepared.`,
    '',
    'Please keep all records of this tow, including photos of the signs and the notice, and any messages with the towing company.',
    ...(ca && amount ? [`If the association did not follow §22658(a), I ask it to refund ${t(amount)} and to pay the additional amount the law requires.`] : []),
    '',
    'Please reply to this email.',
    ...[name, home].filter(Boolean).length ? ['', ...[name, home].filter(Boolean)] : [],
  ].join('\n');
}

// 2026-12-18 jimmy：拖车公司多半联系不上，不理就什么也没发生。默认不再是请求信，而是业主一个人就能交出去、让对方必须出面的材料：
// 报案陈述、刷卡争议、法院听证或小额诉讼。只写读过原文的：加州 Vehicle Code §22658（2026-12-18 读全文：(a)、(e)(1)、(l)(1)(A)(C)、(l)(4)(5)、(m)）、
// 佛州 §715.07(2)(a)、(4)、(5)；德州 Occupations Code §2308.404、.452、.453、.454、.456、.458（同日读）。只写业主勾了的事实，不下结论。
const gaps = ({ state, noSign, noNotice, noAuth, nobodyThere, notReleased }) => [
  ...(noSign ? [`I did not see a towing sign at the entrance.${state === 'California' ? ' (§22658(a)(1) requires one at all entrances unless another ground in §22658(a) applies.)' : state === 'Florida' ? ' (§715.07(2)(a)5 requires a posted notice unless an exception applies.)' : ''}`] : []),
  ...(noNotice ? [`I did not receive a parking violation notice before the tow.${state === 'California' ? ' (§22658(a)(2) is one ground: a notice and then 96 hours.)' : ''}`] : []),
  ...(noAuth ? [`I was not given a copy of the written authorization for the tow before I paid.${state === 'California' ? ' (§22658(l)(1)(C) requires it.)' : ''}`] : []),
  ...(nobodyThere ? [`As far as I know, nobody from the association was present to verify the violation.${state === 'California' ? ' (§22658(l)(1)(A) requires the person authorizing the tow to be present, with limited exceptions.)' : ''}`] : []),
  ...(notReleased ? [`I asked for the vehicle while it was still there and it was not released.${state === 'California' ? ' (§22658(g) requires release before the vehicle leaves the property.)' : state === 'Florida' ? ' (§715.07(2)(a)3 requires the tow to stop.)' : ''}`] : []),
];
const facts = ({ whose = '', when, where, company, amount, hoaName }) => [
  `${vehicle(whose)} was towed${onWhen(when)}${where ? ` from ${t(where)}` : ''}${company ? ` by ${t(company)}` : ''}${hoaName ? ` at the request of, or on property run by, ${t(hoaName)}` : ''}.`,
  ...(amount ? [`I paid ${t(amount)} to get it back.`] : []),
];
const attach = ['', 'Attached: the receipt, photos of every entrance and of where the vehicle was parked, any notice or sticker, and my messages or call log.'];
const sign = ({ name, home, phone }) => [name, home, phone].filter(Boolean).length ? ['', ...[name, home, phone].filter(Boolean)] : [];

export function towReport(a) {
  const g = gaps(a);
  return [
    'To the police department or prosecuting agency for the place where the vehicle was towed',
    '',
    'I am reporting a tow from private property that I believe did not meet the legal requirements.',
    '',
    ...facts(a),
    ...(g.length ? ['', ...g.map((x, i) => `${i + 1}. ${x}`)] : []),
    ...(a.state === 'California' ? ['', 'A violation of §22658(l) is a misdemeanor, and a towing company must notify local law enforcement after a tow (§22658(m)). Please tell me whether and when this tow was reported, and by whom it was authorized.'] : []),
    ...(a.state === 'Florida' ? ['', 'A towing company must report a tow to the police within 30 minutes (§715.07(2)(a)2). Please tell me whether and when this tow was reported.'] : []),
    '',
    'Please take a report and give me the report number.',
    ...attach, ...sign(a),
  ].join('\n');
}

export function towCardDispute(a) {
  return [
    'To my card issuer',
    '',
    `I dispute the charge${a.amount ? ` of ${t(a.amount)}` : ''}${a.company ? ` from ${t(a.company)}` : ''}${a.when ? ` for a tow on ${t(a.when)}` : ''}. I paid it only to get my vehicle back.`,
    ...gaps(a).map((x, i) => `${i + 1}. ${x}`),
    '',
    'Please open a dispute, ask the merchant for the written authorization for this tow, and tell me what else you need.',
    ...attach, ...sign(a),
  ].join('\n');
}

export function towCourt(a) {
  const tx = a.state === 'Texas';
  const g = gaps(a);
  return [
    tx ? 'To the Justice Court for the county where the vehicle was towed' : 'To the small claims court',
    '',
    tx ? 'Request for a tow hearing under Texas Occupations Code §2308.452.' : 'Statement of my claim about a tow from private property.',
    '',
    ...facts(a),
    ...(tx && a.hoaName ? [`The removal was authorized by (parking facility owner): ${t(a.hoaName)}${a.hoaAddress ? `, ${t(a.hoaAddress)}` : ''}.`] : []),
    ...(tx && a.company ? [`Towing company: ${t(a.company)}${a.companyAddress ? `, ${t(a.companyAddress)}` : ''}.`] : []),
    ...(tx && a.storage ? [`Vehicle storage facility: ${t(a.storage)}.`] : []),
    ...(tx && a.noSign ? ['No sign restricting parking was posted at the parking facility.'] : []),
    ...(g.length ? ['', ...g.map((x, i) => `${i + 1}. ${x}`)] : []),
    ...(tx ? ['', 'I ask the court to decide whether there was probable cause for the removal and whether the charge was more than allowed, and to order the costs repaid (§2308.451). If the chapter was violated, I also claim what §2308.404 provides.'] : []),
    ...(a.state === 'California' ? ['', 'I claim what Vehicle Code §22658 provides for the failures listed: up to four times the towing and storage charges for a violation of subdivision (l) (§22658(l)(5)), three times if police were not notified in 30 minutes (§22658(m)(3)), and double charges from the association under §22658(e)(1).'] : []),
    ...(a.state === 'Florida' ? ['', 'If the removal was improper, Fla. Stat. §715.07(4) makes the person who caused it liable for the cost of removal and storage, damages, attorney’s fees and court costs, and I claim them.'] : []),
    '',
    tx ? 'Attached: a copy of each receipt or notice I received, and photos of any sign posted at the facility.' : 'Attached: the receipt, photos of the entrances, and my messages or call log.',
    ...sign(a),
  ].join('\n');
}
