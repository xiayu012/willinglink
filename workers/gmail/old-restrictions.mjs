// 没有协会，但地上登记着一份老限制（2026-12-23，r/HOA 1hykg9f 加州；同类 yidxf8、uh4znt、1842cox 密歇根）。
// 文件要“建筑委员会”批准，可委员会早没人了；改限制要过半地块业主签字。原来网站拿“这个协会凭什么管我”写给一个不存在的董事会，还谈会费。
// 两封都写给邻居，因为没有协会时，能反对的和能签字的都是他们：
//   一、要动工：先给挨着的几家看方案，问有没有人在委员会里，有没有意见，没意见就签一句。只写“看过，不反对”，不说等于批准。
//   二、想改限制：先问够不够人数，只删点名的几条，写明不成立协会、不收费。正式文件等人数够了再请律师或产权公司做，这一步不签。
// 不引法条，也不说老限制已经失效：各州对老限制的年限规定不一样，还没有逐州查。
import { human } from './dates.mjs';
import { addDays, fineToday } from './fine-dispute.mjs';

export const REPLY_DAYS = 14;
const t = (x) => String(x ?? '').trim().replace(/\s+/g, ' ').replace(/[.;,\s]+$/, '');
const paper = (recorded) => `a recorded declaration of restrictions${t(recorded) ? ` from ${t(recorded).replace(/^from\s+/i, '')}` : ''}`;
const sign = (name, home) => { const s = [t(name), t(home)].filter(Boolean); return s.length ? ['', ...s] : []; };

export function planToNeighborsLetter({ plan = '', recorded = '', committee = false, name = '', home = '', today = fineToday() }) {
  return [
    'Dear neighbor,',
    '',
    `I own ${t(home) || 'a home near yours'}, and I want to show you what I plan before I start.`,
    ...(t(plan) ? ['', `My plan: ${t(plan)}. A drawing with the size and the distance to the property line is attached.`] : []),
    '',
    `Our lots share ${paper(recorded)}. ${committee ? 'It asks for approval from an architectural committee before work like this. We have no homeowners association, and I have not found anyone who serves on that committee, so I am asking you directly.' : 'We have no homeowners association, so I am asking you directly.'}`,
    '',
    `Please tell me by ${human(addDays(today, REPLY_DAYS))}:`,
    ...[
      ...(committee ? ['Do you know of anyone who serves on that committee, or who was ever appointed to it?'] : []),
      'Does anything in the plan worry you? If so, what change would settle it?',
      'If you have no objection, would you sign below?',
    ].map((x, i) => `${i + 1}. ${x}`),
    '',
    'Signing only says that you have seen the plan and do not object to it. It does not change the restrictions, and it commits you to nothing else.',
    '',
    'I have seen the plan and I do not object to it.',
    'Name: ____________________  Address: ____________________',
    'Signature: ____________________  Date: ____________________',
    ...sign(name, home),
  ].join('\n');
}

export function changeRestrictionsLetter({ clauses = '', recorded = '', homes = '', share = '', name = '', home = '', today = fineToday() }) {
  if (!t(clauses)) return '';
  return [
    'Dear neighbor,',
    '',
    `Our lots${t(homes) ? ` (${t(homes)})` : ''} share ${paper(recorded)}. We have no homeowners association, but the declaration is still on record. Among other things, it says that ${t(clauses).replace(/^that\s+/i, '')}.`,
    ...(t(share) ? ['', `As I read it, it can be changed if ${t(share)} agree.`] : []),
    '',
    'I would like us to remove only that part. Everything else would stay as it is. This would not create a homeowners association, dues or any new rule.',
    '',
    `Before anyone spends money on it, I want to know whether enough of us agree. Please reply by ${human(addDays(today, REPLY_DAYS))} with one of these:`,
    '1. Yes, I would sign.',
    '2. I would sign if something were different. Tell me what.',
    '3. No, I would keep it as it is.',
    '',
    'You are not signing anything now. If enough of us say yes, a lawyer or title company can put it in the form the county records, and every owner will see the exact words first.',
    ...sign(name, home),
  ].join('\n');
}
