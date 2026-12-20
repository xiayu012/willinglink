// 董事会要进业主家里（或要钥匙、要上他的阳台/屋顶通道）而业主不理：发一封正式的进门通知。
// 读帖 2026-12-19：1b7mvi1 紧急情况不让进、别的五户都受影响；1cp6dxv 不交应急钥匙；1e1v4un 阳台法定维修两户不回应；2yuu31 不让进去估价。
// 进门权来自小区文件和各州法，各州条文没读过：信里不引法条、不说业主违法，只说协会会用文件和法律给它的手段，费用以文件允许为限。
// 对方也得公道：给两个时间让他选，说清做什么、多久、谁来，只有真紧急才不等约定。
import { addDays, fineToday } from './fine-dispute.mjs';
import { human } from './dates.mjs';

export const ENTRY_DAYS = 7;
const t = (x) => String(x || '').trim().replace(/\s+/g, ' ').replace(/[.\s]+$/, '');

export function entryRequestLetter({ home = '', reason = '', times = '', who = '', rule = '', tried = '', affects = '', hoaName = '', name = '', role = '', today = fineToday() }) {
  const due = human(addDays(today, ENTRY_DAYS));
  return [
    t(home) ? `To the owner of ${t(home)}` : 'To the owner',
    '',
    `The association needs access to your home.${t(reason) ? ` Reason: ${t(reason)}.` : ''}`,
    ...(t(affects) ? [`This affects more than your home: ${t(affects)}.`] : []),
    ...(t(tried) ? [`What we have tried so far: ${t(tried)}.`] : []),
    ...(t(rule) ? [`The provision of our governing documents that provides for access: ${t(rule)}.`] : []),
    '',
    `Please reply by ${due}:`,
    t(times) ? `1. Choose a time: ${t(times)}, or give us two other times within the following week.` : '1. Give us two times within the following week when we can come.',
    '2. Tell us who will let us in, or how we get the key.',
    '3. Tell us of anything we should know: pets, a disability or health need, or a tenant who lives there.',
    '',
    `${t(who) ? `${t(who)} will come.` : 'We will tell you who is coming before the visit.'} Apart from a real emergency, we will enter only at an agreed time, with you or someone you name present if you wish.`,
    '',
    `If we have no reply by ${due}, the board will use the access rights our governing documents and state law give the association, which may include asking a court for an order. Where the documents allow, the added cost of the delay, including damage to other homes and legal fees, may be charged to your account.`,
    '',
    'Please reply to this email.',
    '',
    ...[t(name), [t(role), t(hoaName)].filter(Boolean).join(', ')].filter(Boolean),
  ].join('\n').trimEnd();
}
