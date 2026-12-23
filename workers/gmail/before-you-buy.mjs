// 还没买房、担心协会不许自己过日子（2026-12-23，r/HOA 1e6mkde：三条狗、规定最多两条，经纪人口头说“不严”）。
// 签字前买方最有分量：想成交的一方也愿意帮着催。所以把每件事列清，请有权批准的人在成交前书面答复。
// 不引法条：各州给买方看文件的权利不一样，条文没有逐州读过，信里不写。不说对方有义务答复，也不说口头答应无效。
// 2026-12-23，r/HOA 1dvnhi5：科州买家明天就过了可退定金的日子，储备金从 200 万掉到 28.6 万，董事却说“状况良好”。网站替他写了两封“我是业主”的查账信，两周后才要答复。
// 买家不是业主，查账的法条不归他用；能替他问的是卖方（业主）、经纪人和贷款行。所以：财务问题列清、抄送卖方请他以业主身份要，
// 另给经纪人一封：先把可取消的日期延后，再拿贷款行收到的协会问卷。没读过各州买家能要什么，不写法条、不说协会必须答。
import { addDays, fineToday } from './fine-dispute.mjs';
import { human } from './dates.mjs';

export const BEFORE_BUY_DAYS = 7;
export const BUY_STAGES = { looking: 'I have not made an offer yet', offer: 'I made an offer', contract: 'I am under contract' };
const t = (x) => String(x ?? '').trim().replace(/\s+/g, ' ').replace(/[.;,\s]+$/, '');
const items = (x) => String(x ?? '').split(/[;\n]+/).map(t).filter(Boolean).map((s) => s[0].toUpperCase() + s.slice(1));

const sentence = (x) => { const s = String(x ?? '').trim().replace(/\s+/g, ' '); return s ? (/[.!?]$/.test(s) ? s : `${s}.`) : ''; };
export const MONEY_ASKS = [
  'What is in the reserve fund today, and what percent of the fully funded amount is that? What is the date of the latest reserve study? If there is a newer one than the one I have, please send it.',
  'How much goes into the reserve each year in the current budget, and what were the largest amounts taken out in the last five years, for what work?',
  'Each special assessment in the last five years: the amount for each home, what it paid for, and whether the work is finished and paid.',
  'The major work expected in the next five years (roofs, siding, paving, elevators, plumbing), the estimated cost, and how it will be paid for.',
  'Any special assessment, loan or increase in dues that the board is now discussing, even if nothing is decided.',
  'Any lawsuit or large insurance claim, how many homes are more than 60 days behind on dues, and the deductible on the association\'s insurance.',
];

/** 给自己经纪人的那封：日期先延后，问卷去找贷款行，延不了就把取消通知备好，由本人决定。 */
export function buyerAgentLetter({ answerBy = '', property = '', name = '' }) {
  return [
    'Hello,', '',
    `I have questions about the association's money${t(property) ? ` at ${t(property)}` : ''} and I do not want to lose my right to cancel while I wait for answers. My time to cancel over the association documents ends ${t(answerBy) || '____________'}.`, '',
    'Please do these today:',
    '1. Ask the seller to sign a written extension of that date, to at least five business days after the association answers. A verbal yes is not enough.',
    '2. Send my questions to the seller and the association\'s manager, and ask the seller to request the answers as an owner.',
    '3. Ask my lender whether it has the association\'s completed condominium questionnaire, what it says about reserves, special assessments and lawsuits, and whether the loan can still be approved.',
    '4. Tell me exactly how and by what hour I would have to cancel, and prepare that notice. I will decide before the deadline if there is no signed extension.', '',
    'Please confirm by reply when each one is done.',
    ...(t(name) ? ['', t(name)] : []),
  ].join('\n');
}

export function beforeYouBuyLetter({ needs = '', explain = '', stage = '', answerBy = '', builder = false, property = '', hoaName = '', name = '', money = false, seen = '', today = fineToday() }) {
  const due = t(answerBy) || human(addDays(today, BEFORE_BUY_DAYS));
  const asks = items(needs);
  const rules = items(explain);
  const where = t(property);
  const one = asks.length === 1;
  const status = { looking: 'I have not made an offer yet.', offer: 'I have made an offer.', contract: 'I am under contract and have not closed yet.' }[stage];
  return [
    hoaName ? `To the Board of Directors and the manager, ${t(hoaName)}` : 'To the Board of Directors and the manager',
    '',
    `I am considering buying ${where || 'a home in your community'}.${status ? ` ${status}` : ''} ${money && !asks.length ? 'I am asking before I buy, not after.' : "I want to follow the association's rules, so I am asking before I buy, not after."}`,
    ...(asks.length ? [
      '',
      `Please tell me whether ${one ? 'this is' : 'each of these is'} allowed at this home:`,
      ...asks.map((s, i) => `${i + 1}. ${s}.`),
      '',
      `Please answer${one ? '' : ' each one'} with "allowed", "allowed with approval" or "not allowed", and tell me the section of the documents it comes from.`,
      'Where approval is needed, please decide now, to take effect if I buy the home. Please state any conditions, whether the approval lasts as long as I own the home, and who signs it for the association.',
    ] : []),
    ...(money ? [
      '',
      ...(t(seen) ? [`I read the papers I was given. ${sentence(seen)}`, ''] : []),
      'Before I decide, please answer these about the association\'s money:',
      ...MONEY_ASKS.map((x, i) => `${i + 1}. ${x}`),
      '',
      'If an answer is already in a document, sending the document is enough.',
      'To the seller, copied: if the association answers only owners, please ask it for these yourself, or authorize me in writing to receive them.',
    ] : []),
    ...(rules.length ? ['', 'Please also tell me how the association applies these rules in practice:', ...rules.map((s) => `- ${s}.`)] : []),
    '',
    ...(money && !asks.length && !rules.length ? [] : ['Please also send me the current recorded declaration and amendments, the rules and the fine schedule, and tell me about any change to them now being considered. If these have to be requested another way or for a fee, please tell me how.']),
    ...(builder ? ['', 'The home is being sold by the builder. If the builder or developer still controls the association, please pass this to the person there who can give these approvals.'] : []),
    '',
    `Please reply to this email by ${due}. ${stage === 'contract' ? 'I need the answers before I close.' : stage === 'offer' ? 'My decision to go ahead depends on the answers.' : 'Whether I make an offer depends on the answers.'}`,
    ...(t(name) ? ['', t(name)] : []),
  ].join('\n').replace(/\n{3,}/g, '\n\n');
}
