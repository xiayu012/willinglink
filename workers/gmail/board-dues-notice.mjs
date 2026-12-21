// 董事会这一侧（2026-12-17，抽检时发现：董事说“有业主一年没交会费发什么信”被当成业主来回答）：
// 董事或物业给逾期业主的一封礼貌提醒：写明数额和期间、怎么交、可以谈分期、认为记录有误请给付款凭证，期限 14 天。
// 不引法条（各州对催缴通知的形式、留置权前的通知期限不同，没读过）、不威胁、不提律师和留置权：
// 只说“在采取治理文件规定的进一步步骤之前，我们更愿意先解决”。信不留 [方括号]，没填的整句省掉。
import { addDays, fineToday } from './fine-dispute.mjs';
import { amountText, greeting, human } from './dates.mjs';

export const DUES_DAYS = 14;
const t = (x) => String(x || '').trim().replace(/[.\s]+$/, '');
const money = (x) => {
  const s = String(x ?? '').replace(/[$,\s]/g, '');
  return /^\d+(\.\d+)?$/.test(s) && Number(s) > 0 ? `$${Number(s).toLocaleString('en-US')}` : '';
};

export function boardDuesNoticeLetter({ owner = '', unit = '', amount = '', period = '', howToPay = '', hoaName = '', name = '', role = '', contact = '', today = fineToday() }) {
  const due = addDays(today, DUES_DAYS);
  const amt = money(amount);
  const to = owner ? greeting(t(owner)) : unit ? `To the owner of ${t(unit)},` : 'Dear owner,';
  // 不是一个总数（“每月 $180”）时照原话写在后面。
  const each = amt ? '' : amountText(amount);
  const from = [name, role].filter(Boolean).join(', ');
  return [
    to,
    '',
    `This is a courteous reminder from ${hoaName ? `the board of ${t(hoaName)}` : 'the board'}. Our records show ${amt ? `${amt} in ` : ''}unpaid assessments${period ? ` for ${t(period)}` : ''}${each ? `: ${each}` : ''}.`,
    '',
    `Please pay by ${human(due)}${howToPay ? `: ${t(howToPay)}` : ''}, or write to us by then to talk about a payment plan.`,
    'If you think our records are wrong, please send us your proof of payment so we can correct them.',
    '',
    'We would rather settle this together before any further step under the governing documents.',
    ...(contact ? ['', `You can reach us at ${t(contact)}.`] : []),
    '',
    'Thank you.',
    ...(from ? ['', from] : []),
  ].join('\n');
}
