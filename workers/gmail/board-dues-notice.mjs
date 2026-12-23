// 董事会这一侧（2026-12-17，抽检时发现：董事说“有业主一年没交会费发什么信”被当成业主来回答）：
// 董事或物业给逾期业主的一封礼貌提醒：写明数额和期间、怎么交、可以谈分期、认为记录有误请给付款凭证，期限 14 天。
// 不引法条（各州对催缴通知的形式、留置权前的通知期限不同，没读过）、不威胁、不提律师和留置权：
// 只说“在采取治理文件规定的进一步步骤之前，我们更愿意先解决”。信不留 [方括号]，没填的整句省掉。
import { addDays, fineToday } from './fine-dispute.mjs';
import { amountText, greeting, human } from './dates.mjs';
import { duesLawLines, duesRule } from './dues-notice-rules.mjs';

export const DUES_DAYS = 14;
const t = (x) => String(x || '').trim().replace(/[.\s]+$/, '');
const money = (x) => {
  const s = String(x ?? '').replace(/[$,\s]/g, '');
  return /^\d+(\.\d+)?$/.test(s) && Number(s) > 0 ? `$${Number(s).toLocaleString('en-US', Number.isInteger(Number(s)) ? {} : { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : '';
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

// 提醒过了、对方不理（2026-12-23，读帖 14shrmz）。第二封是正式通知：欠多少、由什么组成、三条路任选（付清、分期、说明哪里不对）、哪天为止、过了那天董事会会做什么。
// 站在欠钱那位的位置想：他可能病着、没钱、或者觉得摊派不公，所以三条路都要好走，也允许他找人代为联系；不猜他的原因，不点破他的私事。
// 有的州规定转律师或催收前必须先寄这样一封，写明寄法、天数和固定用语（dues-notice-rules.mjs），照着写进来；没有的州不引法条。
export function duesDeadline({ state = '', kind = 'hoa', today = fineToday() }) {
  return addDays(today, Math.max(30, duesRule(state, kind)?.days ?? 30));
}

export function secondDuesNotice(p) {
  const { owner = '', unit = '', amount = '', period = '', made = '', approved = '', plan = '', howToPay = '', hoaName = '', name = '', role = '', contact = '', state = '', kind = 'hoa', late60 = false, today = fineToday() } = p;
  const by = duesDeadline({ state, kind, today });
  const amt = money(amount);
  const each = amt ? '' : amountText(amount);
  const rule = duesRule(state, kind);
  const law = duesLawLines(state, kind, by, late60);
  const parts = String(made).split(/\s*[;\n]\s*/).map(t).filter(Boolean);
  const from = [name, role].filter(Boolean).join(', ');
  return [
    ...(rule?.mail ? [`Sent by ${rule.mail}`, ''] : []),
    `Second notice: unpaid assessments${unit ? ` for ${t(unit)}` : ''}`,
    human(today),
    '',
    owner ? greeting(t(owner)) : unit ? `To the owner of ${t(unit)},` : 'Dear owner,',
    '',
    `${hoaName ? `The board of ${t(hoaName)}` : 'The board'} wrote to you about unpaid assessments and has no answer. Our records show ${amt || each || 'an amount'} unpaid${period && !parts.length ? ` for ${t(period)}` : ''}${parts.length ? ':' : '.'}`,
    ...parts.map((x) => `- ${x}`),
    ...(approved ? ['', `How the special assessment was approved: ${t(approved)}.`] : []),
    '',
    `Please do one of these by ${human(by)}:`,
    `1. Pay the full amount${howToPay ? `: ${t(howToPay)}` : ''}.`,
    `2. Ask for a payment plan. ${plan ? `We offer this one: ${t(plan)}. If you need different terms, tell us` : 'Tell us'} what you can pay each month.`,
    '3. Tell us in writing what you think is wrong, with any proof of payment. We will answer before we take another step.',
    '',
    'If something makes this hard right now, tell us. A family member or anyone you trust can contact us for you, if you tell us in writing that they may.',
    '',
    `If we hear nothing by then, the board will decide on the next step that our documents and the law allow. That can be a claim in court or handing the account to a lawyer. The cost may be added to what you owe where the documents or the law allow it. We would rather agree on a plan.`,
    ...(law.length ? ['', ...law] : []),
    ...(contact ? ['', `Contact: ${t(contact)}.`] : []),
    ...(from ? ['', from] : []),
  ].join('\n');
}

/** 每期多少、哪天付：按分算，零头放在第一期，加起来一分不差。日期看不懂就只写期数。 @param {string} amount @param {string} payments @param {string} firstDay */
export function planSchedule(amount, payments, firstDay) {
  const cents = Math.round(Number(String(amount).replace(/[$,\s]/g, '')) * 100);
  const n = Number(String(payments).match(/\d+/)?.[0]);
  if (!(cents > 0) || !(n >= 1 && n <= 60)) return [];
  const base = Math.floor(cents / n);
  const text = String(firstDay || '').trim();
  const at = /^\d{4}-\d{2}-\d{2}$/.test(text) ? new Date(`${text}T12:00:00Z`) : /\b20\d\d\b/.test(text) ? new Date(`${text} 12:00:00 UTC`) : null;
  const ok = at && !Number.isNaN(at.getTime());
  return Array.from({ length: n }, (_, i) => {
    const pay = ((base + (i === 0 ? cents - base * n : 0)) / 100).toLocaleString('en-US', { style: 'currency', currency: 'USD' });
    let when = `payment ${i + 1}`;
    if (ok) {
      const y = at.getUTCFullYear(), m = at.getUTCMonth() + i;
      const last = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
      when = human(new Date(Date.UTC(y, m, Math.min(at.getUTCDate(), last))).toISOString().slice(0, 10));
    }
    return `${when}: ${pay}`;
  });
}

// 谈成分期就写下来，两边签字：这才算办完（2026-12-23：本体要求把事情演到结束，不是信发出去就算）。
// 按时付就不再追；晚了先通知、给十天补上，再不补才回到原来的办法。不写利息和费用，那要看文件和州法。
/** @param {{ owner?: string, unit?: string, amount?: string, made?: string, payments?: string, firstDay?: string, howToPay?: string, hoaName?: string, name?: string, role?: string, contact?: string, [k: string]: unknown }} p */
export function paymentAgreement({ owner = '', unit = '', amount = '', made = '', payments = '', firstDay = '', howToPay = '', hoaName = '', name = '', role = '', contact = '' }) {
  const total = money(amount) || amountText(amount);
  const rows = planSchedule(amount, payments, firstDay);
  const parts = String(made).split(/\s*[;\n]\s*/).map(t).filter(Boolean);
  return [
    `Payment agreement${unit ? ` for ${t(unit)}` : ''}`,
    '',
    `Between ${hoaName ? t(hoaName) : 'the association'} and ${owner ? t(owner) : 'the owner'}.`,
    '',
    `1. The amount owed is ${total || 'the balance on the attached ledger'}${parts.length ? `: ${parts.join('; ')}` : ''}. Regular dues that come due later are paid on time as well.`,
    `2. The owner pays it ${rows.length ? 'on these dates:' : `in ${payments ? `${t(payments)} payments` : 'equal monthly payments'}${firstDay ? `, the first on ${t(firstDay)}` : ''}.`}`,
    ...rows.map((r) => `   - ${r}`),
    ...(howToPay ? [`3. How to pay: ${t(howToPay)}.`] : ['3. Payments go to the address or account on the monthly statement.']),
    '4. While payments arrive on time, the association takes no further collection step and adds no new late fee on this balance.',
    '5. If a payment is late, the association writes to the owner first. If it is not paid within 10 days after that, either side may end this agreement and the unpaid balance is due.',
    '6. When the last payment arrives, the association confirms in writing that this balance is paid in full.',
    '',
    'Owner: ____________________   Date: __________',
    '',
    `For the association${name || role ? ` (${[name, role].filter(Boolean).join(', ')})` : ''}: ____________________   Date: __________`,
    ...(contact ? ['', `Questions: ${t(contact)}.`] : []),
  ].join('\n');
}

/** 麻州、罗德岛公寓：欠费满 60 天，还要把数额通知第一抵押权人（麻州只在它把名称地址告诉过协会时）。别的州不主动把欠费告诉外人。 */
export function lenderNotice({ unit = '', amount = '', made = '', hoaName = '', name = '', role = '', contact = '', state = '', kind = 'hoa', late60 = false, today = fineToday() }) {
  const rule = duesRule(state, kind);
  if (!rule?.lender || !late60) return '';
  const amt = money(amount) || amountText(amount);
  const parts = String(made).split(/\s*[;\n]\s*/).map(t).filter(Boolean);
  const from = [name, role].filter(Boolean).join(', ');
  return [
    `Sent by ${rule.mail}`,
    '',
    'To the holder of the first mortgage',
    human(today),
    '',
    `Re: ${unit ? t(unit) : 'a unit'} at ${hoaName ? t(hoaName) : 'our condominium'}`,
    '',
    `Under ${rule.cite}, this is notice that part of this unit's share of the common expenses has been unpaid for at least sixty days. ${amt ? `The amount unpaid is ${amt}${parts.length ? ':' : '.'}` : `The amount unpaid is on the attached statement${parts.length ? ':' : '.'}`}`,
    ...parts.map((x) => `- ${x}`),
    '',
    'If you want a written statement of the account, or want to discuss payment, please contact us.',
    ...(contact ? ['', `Contact: ${t(contact)}.`] : []),
    ...(from ? ['', from] : []),
  ].join('\n');
}

/** 他说过提醒了、对方没回：直接出第二封，不再写一遍客气的提醒。 @param {string} said */
export function reminderIgnored(said) {
  const s = String(said || '').replace(/[’‘]/g, "'");
  return /\b(we|i|the board|the trustees|manager)\b[^.!?]{0,60}\b(offered|asked|reminded|sent|wrote|written|emailed|called|told|contacted|tried|made it clear)\b/i.test(s)
    && /\b(no (response|reply|answer)|(doesn't|does not|didn't|did not|hasn't|has not|won't|will not|never|isn't|not) (even )?(answer\w*|respond\w*|repl(y|ied|ying)|reached out)|ignor(es|ed|ing)|(still )?refus(es|ed|ing) to pay)\b|不(回|理|回复)|没(有)?(回|回复|回音)/i.test(s);
}
