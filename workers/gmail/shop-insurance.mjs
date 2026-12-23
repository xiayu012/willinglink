// 董事会想给协会的总保险比价，前董事说把保单给别的经纪看“极不道德”，还怕现在的经纪报复（2026-12-23，r/HOA 1ix8fun：麻州 20 户自管公寓，
// 保险占会费三分之一，去年无故涨 16%，经纪说明年更多；董事会对现在的经纪没有不满，只想知道价钱合不合理）。
//
// 比价是董事会的本分，保单也是协会自己的合同。但反对的人有一点没说错：保险比价和找施工队不一样，乱比会把自己比坏。
// 1. 同一家保险公司往往只给最先来的那个经纪报价。两个经纪都去找它，后一个可能被挡，保险公司也可能觉得这楼到处问价。所以先收两边的名单，由董事会分好哪家归谁问。
// 2. “经纪委托书”（broker of record letter）签了就是换经纪，不是“让我去问个价”。
// 3. 保额、赔法、自付额不一样，价钱没法比。便宜的那份常常是折旧价或把风灾自付额提得很高，以后业主卖房贷款都受影响。
// 所以信分两步：第一步谁都先别去找保险公司，只交名单和要准备的材料；董事会回信分好以后才去问。
// 现在的经纪收同样的信，说明继续欢迎他，不背着他做。第二封给业主（包括反对的人）：为什么比、不会做什么、你有哪条规定请拿出来。不点名、不争对错。
// 不引法条：没有逐州查董事会比价的规定。经纪是小区以外的人，信里不出现 FretGone，也不抄送我们。
import { human } from './dates.mjs';
import { addDays, fineToday } from './fine-dispute.mjs';

export const LIST_DAYS = 10;
const t = (/** @type {unknown} */ x) => String(x ?? '').trim().replace(/\s+/g, ' ').replace(/[.;,\s]+$/, '');
const signed = (/** @type {string} */ name, /** @type {string} */ role, /** @type {string} */ hoaName) => {
  const s = [[t(name), t(role)].filter(Boolean).join(', '), t(hoaName)].filter(Boolean);
  return s.length ? ['', ...s] : [];
};

/** 每个经纪收到的同一封信，现在的经纪也收。 @param {any} a */
export function agentsLetter({ renewal = '', homes = '', hoaName = '', name = '', role = '', today = fineToday() }) {
  return [
    'Hello,', '',
    `The board${t(hoaName) ? ` of ${t(hoaName)}` : ''} is comparing prices for the association's master insurance${t(renewal) ? `, which renews ${/^(in|on|at|next)\b/i.test(t(renewal)) ? '' : 'on '}${t(renewal)}` : ' before it renews'}.${t(homes) ? ` We have ${t(homes)}.` : ''} We are sending the same letter to each agent, including our current one, who is welcome to keep the account.`,
    '', 'Please do not contact any insurance company for us yet. Two agents asking the same company can block each other. The board will first write back and tell each agent which companies to approach.',
    '', `Step 1. By ${human(addDays(today, LIST_DAYS))}, please send us:`,
    '1. The insurance companies you would approach for us, in order, and which of them already insure buildings like ours.',
    '2. The documents you need from us, and the last day you need them to have quotes ready 30 days before the renewal.',
    '3. How you are paid: the commission rate, any fee, and any bonus tied to placing us with a certain company.',
    '4. What you think drives our price, and up to three things we could do this year that would lower it.',
    'If you are our current agent, please also send the full current policies and a claims history (loss runs) for the last five years from each insurer, dated within the last 60 days.',
    '', 'Step 2. After we confirm your companies, please quote:',
    '5. The same coverage we have now: the same limits, the same way of paying (replacement cost), and the same deductibles, including any separate one for wind, water or ice.',
    '6. Then, each on its own line, what changes if we raise or lower the deductible.',
    '7. Everything in the quote that is less than our current policy, in a list. Include roof payments, water damage, building code upgrades and crime coverage.',
    '8. Which companies declined, and the reason each one gave.',
    '', 'Please do not ask us to sign a broker of record letter to get a quote. We will sign one only if the board votes to change agents.',
    ...signed(name, role, hoaName),
  ].join('\n');
}

/** 给业主的说明，反对的人也收同一封。 @param {any} a */
export function ownersNote({ renewal = '', cost = '', objection = '', hoaName = '', name = '', role = '' }) {
  return [
    `To the owners${t(hoaName) ? ` of ${t(hoaName)}` : ''}`, '',
    `${t(cost) ? `Our master insurance is one of our largest costs: ${t(cost)}. ` : ''}Before it renews${t(renewal) ? ` (${t(renewal)})` : ''}, the board is asking more than one insurance agent for a price.`,
    '', 'What we are doing:',
    '- Our current agent is included, gets the same questions and can keep the account.',
    '- Every agent quotes the same coverage first, so that a lower price does not hide less protection.',
    '- Each agent is given different insurance companies to ask, so that they do not get in each other\'s way.',
    '- No agent or policy changes without a vote at a board meeting, with the prices and reasons in the minutes. The current policy stays in force until a new one starts.',
    ...(t(objection) ? ['', `We have heard this concern: ${t(objection)}.`] : ['', 'Some owners may ask whether we may show our policy to another agent.']),
    "The policy is the association's own contract, and the board knows of no rule against asking another agent to price it. If you know of one, please send us the section or the page. If you have seen a problem with a past change of insurer, tell us what happened, so that we can avoid it.",
    '', 'If you or a relative work with an insurance agent or company, please tell the board before we choose.',
    '', 'We will share the comparison with owners before the vote.',
    ...signed(name, role, hoaName),
  ].join('\n');
}
