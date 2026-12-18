// HOA 不让在“公共街道”上停车、还罚款（2026-12-17，语义近邻约 4,500 个帖子，其中“HOA 能不能管公共街道上的停车”本身就有几百个）。
// 不引法条（各州、各镇对公共街道上私人协会能不能管停车的口径不同，没读过）。信只要求 HOA 书面出示：
// 管这条街停车的已登记依据（声明里的条款、道路是否在协会名下、是否有地役权）、这条规则什么时候通过、通知过谁，并在出示前暂缓罚款。
// 同时提醒业主自己去问镇或县：这条街是公共的还是私人的、谁在维护（卡片说明，不在信里替业主下结论）。信不留 [方括号]，没填的整句省掉。
import { addDays, fineToday } from './fine-dispute.mjs';
import { human } from './dates.mjs';

export const STREET_DAYS = 14;
const t = (x) => String(x || '').trim().replace(/[.\s]+$/, '');

export function streetParkingLetter({ street = '', noticeOn = '', townSays = '', hoaName = '', name = '', home = '', today = fineToday() }) {
  const due = addDays(today, STREET_DAYS);
  return [
    hoaName ? `To the Board of Directors and the manager, ${hoaName}` : 'To the Board of Directors and the manager',
    '',
    `I received a notice${noticeOn ? ` dated ${t(noticeOn)}` : ''} about parking${street ? ` on ${t(street)}` : ' on the street'}. I would like to understand the basis for the rule that applies to this street.`,
    ...(townSays ? [`I understand that ${t(townSays)}.`] : []),
    '',
    `Please send me, by ${human(due)}:`,
    '1. The section of the recorded declaration or the rules that gives the association authority over parking on this street, and the date that rule was adopted.',
    '2. Whether the association owns this street or holds an easement over it, with the recorded document, or whether the street is a public road maintained by the town or county.',
    '3. How owners were told about the rule before it was enforced.',
    '4. The procedure and the date of the hearing the association offers before a fine or a towing.',
    '',
    'Until I have these, I ask the association not to fine me or to have my vehicle towed over this notice. I would also like this letter placed in the records of the next board meeting.',
    '',
    'Please reply to this email.',
    ...([name, home].filter(Boolean).length ? ['', ...[name, home].filter(Boolean)] : []),
  ].join('\n');
}
