// 同一条规则只罚我、别的邻居一样违反却没事（选择性执法）（2026-12-17，jimmy 待办里的功能点子；语义近邻里这类帖子数以百计）。
// 弃权、禁止反言各州口径不同，没读过，不引。2026-12-23 起引一样：有的州写明董事会执行规矩不许任意（enforcement-standard.mjs，56 个辖区查过）。信只要求董事会书面说明规则依据、这条规则第一次是什么时候执行的、
// 最近 12 个月同类违规收到过哪些投诉和怎么处理的（可以隐去门牌），并在答复前暂缓处罚。信不指控个人，不留 [方括号]，没填的整句省掉。
import { enforcementLines } from './enforcement-standard.mjs';
import { addDays, fineToday } from './fine-dispute.mjs';
import { human } from './dates.mjs';

export const EQUAL_DAYS = 14;
const t = (x) => String(x || '').trim().replace(/[.\s]+$/, '');

export function equalEnforcementLetter({ cited = '', citedOn = '', others = '', uncited = false, state = '', condo = false, hoaName = '', name = '', home = '', today = fineToday() }) {
  const due = addDays(today, EQUAL_DAYS);
  // cited 有时是一整句（“I was ordered to take down …”），套进 “the rule about …” 就不成话（2026-12-23，u3i6ah）。整句另起一句照原样写。
  const whole = /^(i|we|they|he|she)\b/i.test(t(cited)) || /^(my|our|the|a|an)\b.*\b(was|were|sent|told|ordered|said|says)\b/i.test(t(cited));
  return [
    hoaName ? `To the Board of Directors and the manager, ${hoaName}` : 'To the Board of Directors and the manager',
    '',
    // 没收到过通知的人也会来问（2026-12-23，1q6wn3x：她只说规矩有的人管、有的人不管，信里却写成“我收到一份通知”）。
    uncited
      ? `${whole ? `This is what happened: ${t(cited)}. ` : ''}I would like to understand how the association enforces ${t(cited) && !whole ? `the rule about ${t(cited)}` : 'its rules'}. As far as I can see, it is enforced for some homes and not for others.`
      : `I received a notice${citedOn ? ` dated ${t(citedOn)}` : ''}${cited && !whole ? ` about ${t(cited)}` : ''}. ${whole ? `This is what happened: ${t(cited)}. ` : ''}I would like to understand how this rule is being enforced across the community.`,
    ...(others ? [`I have seen the same thing at other homes${others ? `: ${t(others)}` : ''}. I am not asking you to act against anyone in particular.`] : []),
    '',
    `Please send me, by ${human(due)}:`,
    uncited ? '1. The rule and the section of the governing documents it comes from.' : '1. The rule and the section of the governing documents that the notice relies on.',
    '2. The date this rule was first enforced in the community.',
    '3. The complaints or notices about the same kind of issue in the last 12 months, with the home numbers left out if you prefer, and what was done about each.',
    '4. Confirmation that the board will enforce this rule the same way for every owner.',
    ...enforcementLines(state, condo, `${cited}. ${others}`),
    '',
    uncited ? 'I would also like this letter placed in the records of the next board meeting.' : 'Until I have your reply, I ask the board to hold any fine or further action on this notice. I would also like this letter placed in the records of the next board meeting.',
    '',
    'Please reply to this email.',
    ...([name, home].filter(Boolean).length ? ['', ...[name, home].filter(Boolean)] : []),
  ].join('\n');
}
