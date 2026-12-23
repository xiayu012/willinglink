// 董事会这一侧：对一位业主的第一封书面违规通知（2026-12-22，研究发现董事会“怎么合法公平地执行规矩”的帖子几乎没有功能接）。
// 通知写明：规则和出处条文、看到了什么和日期、整改期限；该州已核对的法律要求罚款前通知并听证的，信里按记录的原话、用条件句写出，并提出听证。
// 法条和听证文字全部来自 fine-dispute-states.mjs（各州已核对，law-sweeps.mjs 里“罚款前…”两条记录），这里不抄、不新增引用。
// 不写罚款金额（除非董事会给了）、不威胁、不提律师和留置权、不提 FretGone；对业主中立，业主读了应当觉得合理。
import { fineRule, hasSeparateCondoRule } from './fine-dispute-states.mjs';
import { addDays, fineToday } from './fine-dispute.mjs';
import { greeting, human } from './dates.mjs';
import { hearingRule } from './violation-rules.mjs';

export const DEFAULT_CURE_DAYS = 14;
const t = (x) => String(x || '').trim().replace(/[.\s]+$/, '');
const sentence = (x) => { const s = String(x || '').trim(); return !s ? '' : /[.!?]$/.test(s) ? s : `${s}.`; };
const money = (x) => {
  const s = String(x ?? '').replace(/[$,\s]/g, '');
  return /^\d+(\.\d+)?$/.test(s) && Number(s) > 0 ? `$${Number(s).toLocaleString('en-US')}` : '';
};

/** 这个州（和公寓/HOA）有没有已记录的“罚款前通知与听证”法：有就返回记录，没有返回 null。 */
export function recordedFineLaw(state, condo = false) {
  const kind = condo && hasSeparateCondoRule(state) ? 'condo' : 'hoa';
  const rule = fineRule(state, kind);
  return rule && !rule.none && rule.law && rule.hearing ? rule : null;
}

/** 整改期限的默认天数：州记录里有“多少天内答复”就用它，没有就 14 天；董事会自己填了就用自己的（1–180）。 */
export function cureDaysFor(rule, given) {
  const n = Number.parseInt(String(given ?? '').match(/\d+/)?.[0] ?? '', 10);
  if (n >= 1 && n <= 180) return n;
  // 州记录里的 windowDays 是业主申辩期，不是整改期，不能拿来当整改天数。
  return DEFAULT_CURE_DAYS;
}

/** 信上写的整改天数：州法有最少天数的（马里兰 15 天、科罗拉多 30 天），少于它就按它写。
 * 2026-12-23 读 1ld1tsa（马里兰公寓）发现：网页上这封信一直写 14 天，照寄出去第一步就不合规；代寄的违规案（violation-case.mjs）早就按最少天数算。 */
export function noticeCureDays(/** @type {string} */ state, condo = false, /** @type {unknown} */ given = '') {
  return Math.max(cureDaysFor(null, given), state ? hearingRule(state, condo ? 'condo' : 'hoa').minCure : 0);
}

/** @param {{ state?: string, condo?: boolean, owner?: string, unit?: string, rule?: string, section?: string, observed?: string, observedOn?: string, cureDays?: string, adopted?: boolean, fineAmount?: string, hoaName?: string, name?: string, role?: string, manager?: string, contact?: string, today?: string }} p */
export function boardViolationNoticeLetter({ state = '', condo = false, owner = '', unit = '', rule = '', section = '', observed = '', observedOn = '', cureDays = '', adopted = false, fineAmount = '', hoaName = '', name = '', role = '', manager = '', contact = '', today = fineToday() }) {
  const law = state ? recordedFineLaw(state, condo) : null;
  const days = noticeCureDays(state, condo, cureDays);
  const due = human(addDays(today, days));
  const fine = adopted ? money(fineAmount) : '';
  const to = owner ? greeting(t(owner)) : unit ? `To the owner of ${t(unit)},` : 'Dear owner,';
  const from = [name, role].filter(Boolean).join(', ');
  const board = hoaName ? `the board of ${t(hoaName)}` : 'the board';
  const when = t(observedOn);
  const ruleText = t(rule);
  const where = unit && owner ? ` (${t(unit)})` : '';
  const hearing = String(law?.hearing || '').replace(/^Yes\.\s*/, '');
  return [
    to,
    '',
    `This is a written notice from ${board}${where} about a possible violation of a community rule. It is a first notice. No fine has been decided.`,
    '',
    `The rule${section ? `, ${t(section)}` : ''}${ruleText ? `: ${ruleText}.` : '.'}`,
    ...(adopted ? ['This rule was adopted by the board and notified to owners.'] : []),
    '',
    `What was observed${when ? `, on ${when}` : ''}: ${sentence(observed) || 'the condition described to us.'}`,
    '',
    `Please correct this by ${due} (${days} days from the date of this notice). If it is corrected by then, we will close the matter and take no further step.${law ? ' If it is not, the board may take the next step that the governing documents and the law allow, which can include a hearing and, where the adopted schedule provides, a fine.' : ' If it is not, the board may take the next step that the governing documents allow, which can include a fine where the adopted schedule provides.'}`,
    'If you believe we have this wrong, if the condition is not yours, or if you need more time or have a reason it cannot be corrected, please tell us in writing before that date and we will consider it. You may also ask to meet with the board.',
    ...(law ? [
      '',
      `If this community is governed by ${law.law}: ${hearing}`,
      `Before any fine is decided, the board will offer you notice and the chance to be heard, and nothing will be charged before then.${fine ? ` The adopted schedule sets a fine of ${fine} for this rule; no fine has been imposed.` : ''}`,
    ] : fine ? ['', `The adopted schedule sets a fine of ${fine} for this rule. No fine has been imposed by this notice.`] : []),
    ...(contact ? ['', `You can reach us at ${t(contact)}.`] : []),
    '',
    'Thank you for your attention to this.',
    ...(from ? ['', from] : []),
    `cc: ${manager ? `${t(manager)}, community manager` : 'Community manager'}`,
  ].join('\n');
}
