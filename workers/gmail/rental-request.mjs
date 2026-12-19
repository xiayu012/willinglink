// 想把房子租出去，HOA 有租赁上限或不让租（2026-12-16，覆盖地图缺口五：约 136 个帖子——租不了、候补名单、规则执行）。
// 业主写给董事会和物业。只写 2026-12-16 读过原文的加州（leginfo.legislature.ca.gov）：
//   Civil Code §4740(a)：规则在业主取得产权之后才生效的，不能用来禁止该业主出租；(c) 出租前业主要向协会提供取得产权的日期和租客的姓名和联系方式。
//   §4741(a)(b)(c)：不得禁止或不合理限制出租；租赁上限不得低于 25%；可以禁止 30 天以内的短租。
// 别的州一律不写条文号（没读过）：信只要书面的租赁规则、目前租赁数和上限、候补名单和程序、困难例外。信不留 [方括号]，没填的整句省掉。
// 读帖 2026-12-19：名额有人占着、顺序对不上（16qel5b 四个名额一人占三个，空了六十天也不轮给排第一的；1bg34dt 从第 11 变成第 35，董事排到前面；
// 1571373 名单根本没人管；1gbmlyy 四年没动过）。要名单本身和规则，名字可以不写；不说谁插队。
import { addDays, fineToday } from './fine-dispute.mjs';

import { RENTAL_FL, RENTAL_TX } from './law-notes.mjs';

export const RENTAL_DAYS = 14;
const t = (x) => String(x || '').trim().replace(/[.\s]+$/, '');

export function rentalRequestLetter({ state = '', acquired = '', tenantName = '', tenantContact = '', reason = '', place = '', hoaName = '', name = '', home = '', today = fineToday() }) {
  const due = addDays(today, RENTAL_DAYS);
  const ca = state === 'California';
  return [
    hoaName ? `To the Board of Directors and the manager, ${hoaName}` : 'To the Board of Directors and the manager',
    '',
    `I want to rent out my home${home ? ` at ${t(home)}` : ''}.${reason ? ` ${t(reason)}.` : ''}`,
    ...(t(place) ? [`About the waiting list: ${t(place)}.`] : []),
    ...(ca ? [
      '',
      `Under California Civil Code §4740(a), an owner is not subject to a rule that prohibits renting unless the rule was effective before the owner acquired title.${acquired ? ` I acquired title on ${t(acquired)}.` : ''} As §4740(c) asks, ${acquired ? 'I am giving you that date' : 'I will send you the date I acquired title'}${tenantName ? ` and the tenant's name and contact information: ${t(tenantName)}${tenantContact ? `, ${t(tenantContact)}` : ''}` : ''}.`,
      'Under §4741, a community may not prohibit or unreasonably restrict rentals, may not limit them to less than 25 percent of the homes, and may prohibit only short-term rentals of 30 days or less.',
    ] : []),
    // 佛州：2021-07-01 之后的出租限制只管之后取得产权或同意的业主（§720.306(1)(h)，2026-12-18 读过原文）。
    ...(state === 'Texas' ? ['', RENTAL_TX] : []),
    ...(state === 'Florida' ? ['', `${RENTAL_FL}${acquired ? ` I acquired title on ${t(acquired)}.` : ''}`] : []),
    '',
    'Please:',
    `1. Send me, by ${due}, the written rule on renting, with the date it took effect.`,
    '2. Tell me how many homes are rented now and what the limit is.',
    '3. If there is a waiting list or an exception for hardship, tell me my place on it and how to apply.',
    ...[
      ...(t(place) ? [
        'Send me the waiting list as it stands now, with the date each home joined it. Names can be left out.',
        'For each home rented now, tell me the date its turn began and when it ends, and whether any one owner holds more than one.',
        'Send me the written rule on how a turn opens, lapses and passes to the next home. If a turn should have come to me under that rule, tell me the date from which I may rent.',
      ] : []),
      ...(ca ? ['Confirm in writing that I may rent my home.'] : []),
    ].map((x, i) => `${i + 4}. ${x}`),
    '',
    'Please reply to this email.',
    ...[name, home].filter(Boolean).length ? ['', ...[name, home].filter(Boolean)] : [],
  ].join('\n');
}
