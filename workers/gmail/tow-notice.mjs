// HOA 把我的车拖走了 / 威胁要拖（2026-12-16，覆盖地图缺口：拖车和停车权利约 310 个帖子）。
// 业主写给董事会和物业。只写 2026-12-16 读过原文的加州 Vehicle Code §22658（leginfo.legislature.ca.gov）：
//   (a) 共管社区协会可以拖车的三种情形：入口处按规格挂了牌（至少 17x22 英寸、字高一英寸、写明禁止公共停车、执法机关电话和合同拖车公司名和电话），
//   或发出违规停车通知后过了 96 小时，或无法行驶的车辆已通知执法机关满 24 小时；
//   (e)(1) 没有遵守 (a)(1)(2)(3)、或被要求而不说明拖车理由的，协会要赔双倍的拖车和保管费；
//   (f) 授权拖车后一小时内要通知当地交通执法机关；车主要求时要说明拖车理由；
//   (b) 拖车司机要立即书面通知车主拖走的事实、理由和存放地点。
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
    '',
    `Please send me, by ${due}:`,
    '1. The reason for the tow, in writing.',
    '2. The sign or notice the association relied on, with the date it was posted or issued.',
    '3. The name of the towing company and the authorization the association gave it.',
    ...(ca ? ['4. When the association notified the local traffic law enforcement agency.'] : []),
    '',
    'Please keep all records of this tow, including photos of the signs and the notice, and any messages with the towing company.',
    ...(ca && amount ? [`If the association did not follow §22658(a), I ask it to refund ${t(amount)} and to pay the additional amount the law requires.`] : []),
    '',
    'Please reply to this email.',
    ...[name, home].filter(Boolean).length ? ['', ...[name, home].filter(Boolean)] : [],
  ].join('\n');
}
