// HOA 不让在“公共街道”上停车、还罚款（2026-12-17，语义近邻约 4,500 个帖子，其中“HOA 能不能管公共街道上的停车”本身就有几百个）。
// 2026-12-23（r/fuckHOA 11skltq）：六个州的法律直接写了协会管不管得着公共街道（street-authority.mjs，56 个辖区都查过），信照着引，
// 并要对方拿出只有它手里才有的记录（亚利桑那是 2025-06-30 前的那次业主投票）。其余州不引法条，只要求书面出示依据。
// 同一条街上每一户都是同一个问题，所以信下面能请邻居联署（streetJointItems）。
// 街道是公共还是私人由业主问市或县（页面步骤说明），信里不替他下结论：条文都写“如果是公共街道”。
// 信多半来自协会的律师：收件人里把律师也写上，否则董事会收到了、真正在催的人不知道。
import { addDays, fineToday } from './fine-dispute.mjs';
import { human } from './dates.mjs';
import { notACar, streetRule } from './street-authority.mjs';

export const STREET_DAYS = 14;
const t = (/** @type {unknown} */ x) => String(x || '').trim().replace(/[.\s]+$/, '');
const HEARING = 'The procedure and the date of the hearing the association offers before a fine or a towing.';

/** @param {{ state?: string, condo?: boolean, vehicle?: string, today?: string }} a */
export const streetLaw = ({ state = '', condo = false, vehicle = '', today = fineToday() }) => streetRule(state, { condo, other: notACar(vehicle), today });

export function streetParkingLetter({ state = '', condo = false, vehicle = '', lawyer = false, street = '', noticeOn = '', townSays = '', hoaName = '', name = '', home = '', today = fineToday() }) {
  const due = addDays(today, STREET_DAYS);
  const rule = streetLaw({ state, condo, vehicle, today });
  const asks = rule ? [...rule.asks, HEARING] : [
    'The section of the recorded declaration or the rules that gives the association authority over parking on this street, and the date that rule was adopted.',
    'Whether the association owns this street or holds an easement over it, with the recorded document, or whether the street is a public road maintained by the town or county.',
    'How owners were told about the rule before it was enforced.',
    HEARING,
  ];
  return [
    `To the Board of Directors and the manager${hoaName ? `, ${hoaName}` : ''}${lawyer ? `${hoaName ? ',' : ''} and to the association's attorney` : ''}`,
    '',
    `I received a notice${noticeOn ? ` dated ${t(noticeOn)}` : ''} about parking${vehicle ? ` ${t(vehicle)}` : ''}${street ? ` on ${t(street)}` : ' on the street'}. ${rule ? 'I dispute the association\'s authority over parking on this street.' : 'I would like to understand the basis for the rule that applies to this street.'}`,
    ...(townSays ? [`I understand that ${t(townSays)}.`] : []),
    ...(rule ? ['', rule.law] : []),
    '',
    `Please send me, by ${human(due)}:`,
    ...asks.map((x, i) => `${i + 1}. ${x}`),
    '',
    ...(rule ? [rule.close, ''] : []),
    'Until I have these, I ask the association not to fine me or to have my vehicle towed over this notice. I would also like this letter placed in the records of the next board meeting.',
    '',
    'Please reply to this email.',
    ...([name, home].filter(Boolean).length ? ['', ...[name, home].filter(Boolean)] : []),
  ].join('\n');
}

/** 邻居能一起签的要求：对整条街有效，不是替一个人说情。
 * @param {{ state?: string, condo?: boolean, vehicle?: string, street?: string, today?: string }} a */
export function streetJointItems(a) {
  const rule = streetLaw(a);
  // 邻居一起签的，去掉“我家门前”
  const where = t(a.street).replace(/,? (in front of|outside|near|by) (my|our) .*$/i, '') || 'our public streets';
  return [
    ...(rule ? [`Tell every owner in writing whether the association still claims authority over parking on ${where}, given ${rule.cite}`] : [`Show every owner the recorded provision that gives the association authority over parking on ${where}`]),
    ...(a.state === 'Arizona' && rule ? ['Send owners the date the declaration was recorded and, if it was before January 1, 2015, the vote count and the recorded document from the membership vote on regulating public roadways'] : []),
    `Send no fine and no tow over parking on ${where} until owners have that answer`,
  ];
}
