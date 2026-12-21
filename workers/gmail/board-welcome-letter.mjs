// 董事会这一侧：新业主入住时的欢迎信（2026-12-20，网页访客请求 #11：董事说每次有新业主搬进来都想用）。
// 和 new-owner（业主找协会要入户资料）、board-dues-notice（逾期催缴）都不是一回事：这是董事或物业主动写给新业主的。
// 设计取舍：
// - 语气是欢迎，不是催缴：不提滞纳金、留置权、逾期后果，只说会费多少、多久交一次、哪天到期、怎么交。
// - 不编造：会费、规矩、联系人全部只用发信人填的原话；没填的整句省掉，信里不留 [方括号]，也不写“请参考规定”之类的空话。
// - 规矩只列董事自己写的“几条要紧的”，并说完整的治理文件以协会给的为准，不替协会总结它没写的条款。
// - 不引法条（各州对新业主告知的要求不同，没读过），也不代替转售文件或州法要求的正式披露。
// - 协会通用的内容（会费、规矩、日常联系人、怎么找董事会）每次都一样，收在前面；新业主的名字、门牌、入住日期放在后面，每次只改这几项。
// - 发信人从自己的邮箱发，发前在页面上能看、能改。
import { greeting } from './dates.mjs';

const t = (x) => String(x || '').trim().replace(/[.\s]+$/, '');
const money = (x) => {
  const s = String(x ?? '').replace(/[$,\s]/g, '');
  return /^\d+(\.\d+)?$/.test(s) && Number(s) > 0 ? `$${Number(s).toLocaleString('en-US', { minimumFractionDigits: s.includes('.') ? 2 : 0 })}` : t(x);
};

// 交费频率的选项文字只写在这里一处。
export const DUES_FREQUENCY = {
  monthly: 'monthly',
  quarterly: 'quarterly',
  semiannual: 'twice a year',
  annual: 'once a year',
};

// 董事写的规矩：一行一条，或用分号隔开；去掉开头的项目符号。
export const ruleLines = (rules) =>
  String(rules || '')
    .split(/\n|;/)
    .map((r) => r.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, '').trim())
    .filter(Boolean)
    .map((r) => (/[.!?]$/.test(r) ? r : `${r}.`));

export function boardWelcomeLetter({
  owner = '', unit = '', moveIn = '',
  duesAmount = '', duesFrequency = '', duesDue = '', howToPay = '',
  rules = '', documents = '', routineContact = '', boardContact = '', meetings = '',
  hoaName = '', name = '', role = '',
}) {
  const hoa = t(hoaName);
  const to = owner ? greeting(t(owner)) : 'Dear new neighbor,';
  const from = [name, role].filter(Boolean).join(', ');
  const freq = DUES_FREQUENCY[duesFrequency] || '';
  const amt = duesAmount ? money(duesAmount) : '';
  const rulesList = ruleLines(rules);

  const duesLine = amt
    ? `Dues are ${amt}${freq ? `, paid ${freq}` : ''}.`
    : freq ? `Dues are paid ${freq}.` : '';
  const dues = [
    duesLine,
    duesDue ? `They are due ${t(duesDue)}.` : '',
    howToPay ? `To pay: ${t(howToPay)}.` : '',
  ].filter(Boolean);

  return [
    to,
    '',
    `Welcome to ${hoa || 'the community'}${unit ? `, and congratulations on your new home at ${t(unit)}` : ''}! ${moveIn ? `We are glad you are moving in on ${t(moveIn)}.` : 'We are glad to have you.'}`,
    'Here are a few things that will help you settle in.',
    ...(dues.length ? ['', 'Dues', ...dues] : []),
    ...(rulesList.length ? ['', 'A few rules to know', ...rulesList.map((r) => `- ${r}`), 'The full governing documents always control.'] : []),
    ...(documents ? ['', `You can find the governing documents here: ${t(documents)}.`] : []),
    ...(routineContact ? ['', 'Everyday questions', `For routine matters, contact ${t(routineContact)}.`] : []),
    ...(boardContact || meetings ? ['', 'Reaching the board', ...(boardContact ? [`You can reach the board at ${t(boardContact)}.`] : []), ...(meetings ? [`Board meetings: ${t(meetings)}. Owners are welcome.`] : [])] : []),
    '',
    'If anything here is unclear, just reply to this email.',
    '',
    'Welcome home.',
    ...(from || hoa ? ['', [from, hoa].filter(Boolean).join(', ')] : []),
  ].join('\n');
}
