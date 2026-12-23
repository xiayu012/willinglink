// 还没买房、担心协会不许自己过日子（2026-12-23，r/HOA 1e6mkde：三条狗、规定最多两条，经纪人口头说“不严”）。
// 签字前买方最有分量：想成交的一方也愿意帮着催。所以把每件事列清，请有权批准的人在成交前书面答复。
// 不引法条：各州给买方看文件的权利不一样，条文没有逐州读过，信里不写。不说对方有义务答复，也不说口头答应无效。
import { addDays, fineToday } from './fine-dispute.mjs';
import { human } from './dates.mjs';

export const BEFORE_BUY_DAYS = 7;
export const BUY_STAGES = { looking: 'I have not made an offer yet', offer: 'I made an offer', contract: 'I am under contract' };
const t = (x) => String(x ?? '').trim().replace(/\s+/g, ' ').replace(/[.;,\s]+$/, '');
const items = (x) => String(x ?? '').split(/[;\n]+/).map(t).filter(Boolean).map((s) => s[0].toUpperCase() + s.slice(1));

export function beforeYouBuyLetter({ needs = '', explain = '', stage = '', answerBy = '', builder = false, property = '', hoaName = '', name = '', today = fineToday() }) {
  const due = t(answerBy) || human(addDays(today, BEFORE_BUY_DAYS));
  const asks = items(needs);
  const rules = items(explain);
  const where = t(property);
  const one = asks.length === 1;
  const status = { looking: 'I have not made an offer yet.', offer: 'I have made an offer.', contract: 'I am under contract and have not closed yet.' }[stage];
  return [
    hoaName ? `To the Board of Directors and the manager, ${t(hoaName)}` : 'To the Board of Directors and the manager',
    '',
    `I am considering buying ${where || 'a home in your community'}.${status ? ` ${status}` : ''} I want to follow the association's rules, so I am asking before I buy, not after.`,
    ...(asks.length ? [
      '',
      `Please tell me whether ${one ? 'this is' : 'each of these is'} allowed at this home:`,
      ...asks.map((s, i) => `${i + 1}. ${s}.`),
      '',
      `Please answer${one ? '' : ' each one'} with "allowed", "allowed with approval" or "not allowed", and tell me the section of the documents it comes from.`,
      'Where approval is needed, please decide now, to take effect if I buy the home. Please state any conditions, whether the approval lasts as long as I own the home, and who signs it for the association.',
    ] : []),
    ...(rules.length ? ['', 'Please also tell me how the association applies these rules in practice:', ...rules.map((s) => `- ${s}.`)] : []),
    '',
    'Please also send me the current recorded declaration and amendments, the rules and the fine schedule, and tell me about any change to them now being considered. If these have to be requested another way or for a fee, please tell me how.',
    ...(builder ? ['', 'The home is being sold by the builder. If the builder or developer still controls the association, please pass this to the person there who can give these approvals.'] : []),
    '',
    `Please reply to this email by ${due}. ${stage === 'contract' ? 'I need the answers before I close.' : stage === 'offer' ? 'My decision to go ahead depends on the answers.' : 'Whether I make an offer depends on the answers.'}`,
    ...(t(name) ? ['', t(name)] : []),
  ].join('\n');
}
