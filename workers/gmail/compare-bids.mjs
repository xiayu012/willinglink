// 董事会手里几份报价没法比（2026-12-23，r/HOA jgzp9m：24 户公寓换电梯，三份报价各做各的，一位前董事要求花钱请顾问；同类 1xj6r74、17fkjmn、1qh5jk5、1k6z6b0）。
// 决定性的事实是每家报的不是同一件活。所以给每一家发同一份问题：同样的项目分开报价，拆开以后才知道的部分写明触发条件和上限。
// 第三家说别家漏了法规要求的东西，可它自己也是投标人：这句话不能当结论，要让每家都答，再问验收的检查员。
// 投标人是小区以外的人：信里不出现 FretGone，也不抄送我们。不告诉他们别家是谁、报多少。
// 另一份给其他董事：同一天发、谁都不单独谈价、先说明有没有关系、在会上投票记下理由。不引法条，不替董事会选。
import { human } from './dates.mjs';
import { addDays, fineToday } from './fine-dispute.mjs';

export const BID_DAYS = 14;
const t = (x) => String(x ?? '').trim().replace(/\s+/g, ' ').replace(/[.;,\s]+$/, '');
const signed = (name, role, hoaName) => {
  const s = [[t(name), t(role)].filter(Boolean).join(', '), t(hoaName)].filter(Boolean);
  return s.length ? ['', ...s] : [];
};

export function sameQuestionsLetter({ work = '', items = '', outage = '', hoaName = '', name = '', role = '', today = fineToday() }) {
  const asks = [
    'Your total price, with each part of the work on its own line, and a list of what is not included.',
    ...(t(items) ? [`For each of these, your price, or why you think it is not needed: ${t(items)}.`] : []),
    'Anything else the code or the inspector will require once this work starts. Name the code section and give the price.',
    'What you cannot know until the work is opened up. For each one, say what would trigger an extra charge and the most it could cost.',
    `When you can start and how many days it takes.${t(outage) ? ` During the work, ${t(outage)}: how long will that last, and what can you do to shorten it?` : ''}`,
    'Which permits and inspections are needed, and who arranges them.',
    'Your payment schedule, with the last payment due only after the work passes its final inspection.',
    'Your warranty on parts and labor, and whether other companies can service what you install.',
    'Your license number, proof of insurance, and two customers with similar work in the last three years.',
  ];
  return [
    'Hello,',
    '',
    `The board${t(hoaName) ? ` of ${t(hoaName)}` : ''} is choosing a contractor for ${t(work) || 'a project at our community'}. The bids we have do not all cover the same work, so we are sending every bidder the same questions. If you have already sent us a bid, please update it to match.`,
    '',
    `Please answer in writing by ${human(addDays(today, BID_DAYS))}, using the same numbers:`,
    ...asks.map((x, i) => `${i + 1}. ${x}`),
    '',
    'No extra work may start without the board\'s written approval of the price. If you need to see the site before you answer, tell me and I will arrange it.',
    ...signed(name, role, hoaName),
  ].join('\n');
}

export function boardBidNote({ work = '', bidders = '', review = '', hoaName = '', name = '', role = '', today = fineToday() }) {
  return [
    'To the other directors and the manager',
    '',
    `Our bids for ${t(work) || 'this project'} do not cover the same work, so we cannot compare the prices yet. I propose that we send every bidder the same questions on the same day${t(bidders) ? ` (${t(bidders)})` : ''}, with answers due ${human(addDays(today, BID_DAYS))}.`,
    '',
    'Until we vote, I ask each of us to do four things:',
    '1. Send any bidder question or offer to everyone on the board. No one negotiates alone.',
    '2. Say in writing if you, a relative or your company has any tie to a bidder or adviser, including a referral fee. I will do the same.',
    '3. Treat what one bidder says about another as a question for all of them, not as a fact.',
    '4. Put the answers side by side before the meeting: price, what is left out, the most it could grow, days of work, warranty and references.',
    ...(t(review) ? ['', `On ${t(review)}: let us decide after the answers are in. If they still conflict, we can pay an independent expert for a written answer to one question: is this scope complete, and what does the code require? The expert should see the site and have no tie to any bidder.`] : []),
    '',
    'Then we vote at a board meeting, and the minutes record the bids, our reasons and how each of us voted.',
    ...signed(name, role, hoaName),
  ].join('\n');
}
