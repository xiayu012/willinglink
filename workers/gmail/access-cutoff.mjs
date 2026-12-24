/* 欠费（或有争议）后 HOA 停了我的门禁、车库遥控、停车位或设施使用权（2026-12-17，语义近邻聚类“恢复门禁”约 200 个帖子）。
 * 进楼门或车库先要一个今天能进门的办法，再要依据、通知和明细；为钱停的顺手要分期（2026-12-24）。
 * 只引“不能把人挡在自己房子外面”这一类读过原句的条文，别的不下结论，不替业主说“不用交”。信不留 [方括号]，没填的整句省掉。 */
import { onWhen } from './dates.mjs';
import { addDays, fineToday } from './fine-dispute.mjs';
import { human } from './dates.mjs';
import { accountLaw } from './account-dispute.mjs';

/* 协会不能把人挡在自己房子外面的条文（2026-12-24 读原文或官方页面，原句和其他辖区见 law-sweeps/home-access.mjs）。
 * 只收读到原句的州；大多数州的条文只管某一类小区或某一部法管的小区，所以都带“如果”。 */
const ifUnder = (/** @type {string} */ what, /** @type {string} */ rest) => `If this community is ${what}, ${rest}`;
export const ACCESS_LAW = {
  Alabama: ifUnder('a homeowners association under Alabama\'s Homeowners\u2019 Association Act', 'Ala. Code §35-20-11 lets the board suspend use of facilities for unpaid assessments only to the extent that access to my lot is not denied.'),
  California: 'California Civil Code §4510 says an association may not deny a member or occupant physical access to their separate interest, unless a law, a court order or a binding arbitration decision allows it.',
  Connecticut: ifUnder('governed by the Common Interest Ownership Act', 'Conn. Gen. Stat. §47-244(a)(19) says that when the association suspends privileges for unpaid assessments, it may not deny an owner access to the unit.'),
  Florida: 'Florida law limits these suspensions: under §720.305(2)(a) and (3) (homeowners associations) a suspension may not prohibit vehicle and pedestrian access to and from the parcel, including parking, and under §718.303(3)(a) and (4) (condominiums) it does not reach common elements needed to access the unit.',
  Georgia: ifUnder('a condominium', 'O.C.G.A. §44-3-76 says no suspension may deny an owner or occupant access to the unit.'),
  Kansas: ifUnder('governed by the Common Interest Owners Bill of Rights Act', 'K.S.A. §58-4608(a)(6) says that when the association suspends privileges for unpaid assessments, it may not deny an owner access to the unit.'),
  Louisiana: ifUnder('governed by the Planned Community Act', 'La. R.S. §9:1141.20 says the association may not deny a lot owner access to the lot.'),
  Maine: ifUnder('a condominium under the Maine Condominium Act', '33 M.R.S. §1603-102(1) says a suspension for unpaid assessments may not deny an owner or occupant access to the unit.'),
  Nevada: ifUnder('governed by NRS chapter 116', 'NRS §116.31031(1)(a) says a ban on using common elements does not stop an owner, tenant or guest from using any road or walkway to reach the unit, including parking areas.'),
  'North Carolina': ifUnder('governed by the Planned Community Act or the Condominium Act', 'N.C. Gen. Stat. §47F-3-102(11) and §47C-3-102(a)(11) let the association suspend privileges or services for unpaid amounts except rights of access to lots.'),
  Vermont: ifUnder('governed by the Vermont Common Interest Ownership Act', '27A V.S.A. §3-102(a)(18) says a suspension for unpaid assessments may not deny an owner access to the unit, except as §3-116(q) of that title provides.'),
  Virginia: ifUnder('governed by the Virginia Property Owners\' Association Act or Condominium Act', 'Va. Code §55.1-1819(B) and §55.1-1959(B) allow a suspension for unpaid assessments only to the extent that access to the lot or unit is not precluded.'),
  Washington: ifUnder('governed by the Washington Uniform Common Interest Ownership Act', 'RCW §64.90.405 says a suspension for unpaid assessments may not deny an owner access to the unit or to common elements needed to reach it.'),
};

/* 看起来是为钱停的：这时顺手把欠的那部分也接上（明细、分期）。 */
const MONEY = /\b(balance|dues|assessments?|owe[ds]?|owing|behind|late|delinquen\w*|unpaid|past[- ]due|arrears|fees?|fines?|payment|pay(ing)?|paid)\b|\$\s?\d/i;
/* 分期的州法句子沿用账单异议那里核对过的；德州那一条只管协会法下的小区。 */
const planLaw = (/** @type {string} */ state) => {
  const line = accountLaw(state)?.plan;
  return !line ? '' : state === 'Texas' ? `If this is a homeowners' association and not a condominium: ${line}` : line;
};

export const ACCESS_DAYS = 7;
export const ACCESS_WHAT = {
  door: 'The building or gate entry',
  garage: 'The garage or parking space',
  mail: 'The mailbox or package room',
  amenities: 'The pool, gym or other shared facilities',
  permit: 'A parking permit or sticker',
};
const t = (x) => String(x || '').trim().replace(/[.\s]+$/, '');

export function accessCutoffLetter({ what = /** @type {string[]} */ ([]), cutOn = '', reason = '', never = false, item = '', asked = '', fee = '', car = '', needBy = '', state = '', hoaName = '', name = '', home = '', today = fineToday() }) {
  const due = addDays(today, ACCESS_DAYS);
  const has = (k) => what.includes(k);
  const cut = [
    has('door') && 'the entry to my building or gate',
    has('garage') && 'my garage or parking space',
    has('mail') && 'my mailbox or package access',
    has('amenities') && 'the shared facilities',
    has('permit') && 'my parking permit',
  ].filter(Boolean);
  // 读帖 2026-12-19：从来没发给我（12zo4xz 门禁贴一直要不到；15s8kud 说好第一把泳池钥匙免费又要 75 美元；16qiwlm 没有门卡，人困在小区里出不去；
  // 157i70h 刚搬来，没有停车证会被拖，没人回；10oqisx 申请寄错部门拖了两个月，证没下来车先被拖，341 美元）。
  // 信里要东西、要一次说清缺什么、要收费的依据；停车证没下来之前请对方书面确认不拖车。不说收费不对，很多小区确实可以收。
  if (never) {
    const said = t(item);
    const thing = (said && !/^(a|an|the|my|our|one|two|three|\d+) /i.test(said) ? `my ${said}` : said) || (has('permit') ? 'my parking permit' : has('mail') ? 'my mailbox key' : has('amenities') && !has('door') && !has('garage') ? 'the key for the shared facilities' : 'what I need to get in and out of my home');
    const permit = has('permit') || /permit|sticker|decal|tag/i.test(thing);
    const asks = [
      `Send me ${thing}, or tell me when and where I can pick it up.${t(needBy) ? ` I need it by ${t(needBy).replace(/^by /i, '')}.` : ''}`,
      'If anything is missing from my request, list all of it in one reply so I can send everything at once.',
      ...(t(fee) ? [`I was told it costs ${t(fee)}. Tell me the rule that sets this fee, and whether the first one is included for each home.`] : []),
      ...(permit ? [`Until I have it, confirm in writing that my car${t(car) ? ` (${t(car)})` : ''} will not be ticketed or towed for not having it, and tell the towing company.`] : []),
      'Tell me who handles this and how to reach them.',
    ];
    return [
      hoaName ? `To the Board of Directors and the manager, ${hoaName}` : 'To the Board of Directors and the manager',
      '',
      `I live in the community and have not been given ${thing}.${t(asked) ? ` I asked before: ${t(asked)}.` : ''}`,
      '',
      // 他自己有急用的日子就以那天为准，不再写一个更晚的期限。
      t(needBy) ? 'Please:' : `Please, by ${human(due)}:`,
      ...asks.map((x, i) => `${i + 1}. ${x}`),
      '',
      'Please reply to this email.',
      ...([name, home].filter(Boolean).length ? ['', ...[name, home].filter(Boolean)] : []),
    ].join('\n');
  }
  /* 进楼门或车库被停就回不了家：先要一个今天能进门的办法，别等账说清楚（2026-12-23 读帖 1y32fsf：周四停卡，周末还进不去）。 */
  const entry = has('door') || has('garage');
  const money = MONEY.test(reason);
  const asks = [
    'The rule or the section of the governing documents that allows the association to turn this access off.',
    'The notice I was given, the board decision that approved turning it off, and any hearing I was offered.',
    'An itemized statement of what the association says I owe, showing each charge and payment with its date, with any amount I dispute shown separately.',
    ...(money ? ['A written payment plan for any part that is correct, with the monthly amount and the number of months, and confirmation that my access stays on while I keep to it.'] : []),
    'The name of the person I should contact to restore access.',
  ];
  const law = entry && Object.hasOwn(ACCESS_LAW, state) ? ACCESS_LAW[/** @type {keyof typeof ACCESS_LAW} */ (state)] : '';
  return [
    hoaName ? `To the Board of Directors and the manager, ${hoaName}` : 'To the Board of Directors and the manager',
    '',
    `My access to ${cut.length ? cut.join(', ') : 'parts of the community'} has been shut off${onWhen(cutOn)}${reason ? `, which I understand is because ${t(reason)}` : ''}.`,
    '',
    ...(entry ? ['I need a way to get in today. Please turn the access back on, give me a temporary key, fob or code, or have someone let me in, while we sort out the rest. Please reply today and tell me which.', ''] : has('mail') ? [`I ask you to restore the access I need to my mail, by ${human(due)} at the latest, while we sort out the rest.`, ''] : []),
    ...(law ? [law, ''] : []),
    `Please send me, by ${human(due)}:`,
    ...asks.map((x, i) => `${i + 1}. ${x}`),
    ...(money && planLaw(state) ? ['', planLaw(state)] : []),
    ...(money ? ['', 'Asking about a payment plan does not mean I agree with any amount I dispute.'] : []),
    '',
    'Please reply to this email.',
    ...([name, home].filter(Boolean).length ? ['', ...[name, home].filter(Boolean)] : []),
  ].join('\n');
}
