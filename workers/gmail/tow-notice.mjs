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
import { addDays, fineToday } from './fine-dispute.mjs';

export const TOW_DAYS = 7;
const t = (x) => String(x || '').trim().replace(/[.\s]+$/, '');

export function towNoticeLetter({ state = '', when = '', where = '', company = '', amount = '', noSign = false, noNotice = false, hoaName = '', name = '', home = '', today = fineToday() }) {
  const due = addDays(today, TOW_DAYS);
  const ca = state === 'California';
  return [
    hoaName ? `To the Board of Directors and the manager, ${hoaName}` : 'To the Board of Directors and the manager',
    '',
    `My vehicle was towed${when ? ` on ${t(when)}` : ''}${where ? ` from ${t(where)}` : ''}${company ? ` by ${t(company)}` : ''}.${amount ? ` I paid ${t(amount)} to get it back.` : ''}`,
    ...(noSign ? ['I did not see a sign at the entrance that warned of towing.'] : []),
    ...(noNotice ? ['I did not receive a notice of a parking violation before the tow.'] : []),
    ...(ca ? [
      '',
      'Under California Vehicle Code §22658(a), an association may have a vehicle towed only if there is a sign of the required size at every entrance that prohibits public parking and names the towing company, or a notice of parking violation was issued and 96 hours passed, or an inoperable vehicle was reported to the police and 24 hours passed. Under §22658(f), the association must notify the local traffic law enforcement agency within one hour after authorizing a tow and must state the grounds for the removal if the owner asks. Under §22658(e)(1), an association that did not comply is liable for double the towing and storage charges.',
    ] : []),
    ...(state === 'Florida' ? [
      '',
      'Under Fla. Stat. §715.07(2)(a), a vehicle may be towed from private property only in substantial compliance with these conditions: a notice posted at each driveway entrance unless the owner was told in person; a report by the towing company to the local police within 30 minutes; the vehicle returned for no more than one-half of the posted towing charge if the owner arrives while it is being towed; storage within the required distance and open for redemption; and a detailed signed receipt.',
    ] : []),
    ...(state === 'Texas' ? [
      '',
      'If Texas Occupations Code chapter 2308 applies to this parking area, §2308.252(a) allows a tow only if compliant signs were up at the time and for the preceding 24 hours, or the owner of the vehicle had actual notice, or the required notice was placed on the vehicle, or on request the owner of the parking area gave the names of the towing company and storage facility and the vehicle was in a prohibited spot or blocking a driveway. Under §2308.255(a), the towing company must first have written verification from the parking area owner.',
    ] : []),    '',
    `Please send me, by ${due}:`,
    '1. The reason for the tow, in writing.',
    '2. The sign or notice the association relied on, with the date it was posted or issued.',
    '3. The name of the towing company and the authorization the association gave it.',
    ...(ca ? ['4. When the association notified the local traffic law enforcement agency.'] : []),
    ...(state === 'Texas' ? ['4. The written verification the association gave the towing company, and the signs or notice it relied on.'] : []),
    ...(state === 'Florida' ? ['4. Where the vehicle was stored, and when the towing company reported the tow to the police.'] : []),
    '',
    'Please keep all records of this tow, including photos of the signs and the notice, and any messages with the towing company.',
    ...(ca && amount ? [`If the association did not follow §22658(a), I ask it to refund ${t(amount)} and to pay the additional amount the law requires.`] : []),
    '',
    'Please reply to this email.',
    ...[name, home].filter(Boolean).length ? ['', ...[name, home].filter(Boolean)] : [],
  ].join('\n');
}
