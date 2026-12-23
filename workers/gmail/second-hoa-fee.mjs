// 过户以后才知道还有第二个协会、还有一笔一直要交的费（读帖 2026-12-23，r/HOA 1pp8jm1，佛州：说好每月 100 美元，过户几天后产权公司写邮件说“忘了告诉你”，第二个协会每月 1,200；
//  1x12jud 加州公寓、1644274 联排、1fchqho 都是同一类：卖方、经纪人、结算公司说只有一个协会）。
// 站几边想：第二个协会多半没做错，房子若真在它登记的章程里，费用就跟着房子走，拒交只会添留置权。错在过户那一环：有人知道没说，或该查没查。
// 所以主信写给结算公司、卖方和两边经纪人，一起问同一件事，谁也推不到别人头上；第二封写给第二个协会，先弄清是不是真该交、交多少、过户时有没有人问过它。
// 证据：结算公司的档案、协会给出的欠费说明、产权报告里列的登记文件、卖方自己以前的付款。买方自己也要看产权报告：列着第二份章程的话，对方会说他看得到，步骤里照实写。
// 能赔钱的是过失保险和产权保险，要对方自己报给保险公司，所以单列一条。
// 不引法条：各州卖方该不该主动说有协会、买方过户后还能不能退，条文多不在协会法里，56 个辖区没有逐个读过。佛州 720.401 读过：没给披露单的可以解约，但这个权利到过户为止，帮不上这位业主。
import { human } from './dates.mjs';
import { addDays, fineToday } from './fine-dispute.mjs';

const DAYS = 14;
const t = (/** @type {unknown} */ x) => String(x ?? '').trim().replace(/\s+/g, ' ').replace(/[.\s]+$/, '');
const sentence = (/** @type {unknown} */ x) => { const s = t(x); return s ? `${s[0].toUpperCase()}${s.slice(1)}${/[!?]$/.test(s) ? '' : '.'}` : ''; };
const TIMES = { month: 12, quarter: 4, year: 1 };

/** 一年多少钱；看不出周期就返回 0，不猜。 @param {string} fee */
export function yearly(fee) {
  const m = String(fee || '').match(/\$\s?([\d,]+(?:\.\d{1,2})?)\s*(?:a|an|per|each|every|\/)?\s*(month|quarter|year|annual)/i);
  if (!m) return 0;
  const every = /annual/i.test(m[2]) ? 'year' : /** @type {'month' | 'quarter' | 'year'} */ (m[2].toLowerCase());
  return Math.round(Number(m[1].replace(/,/g, '')) * TIMES[every]);
}

/** @typedef {{ fee?: string, told?: string, closingDate?: string, how?: string, hoaName?: string, name?: string, home?: string, today?: string }} Fee */
const sign = (/** @type {Fee} */ { name, home }) => { const x = [name, home].map(t).filter(Boolean); return x.length ? ['', ...x] : []; };
const closed = (/** @type {Fee} */ { home, closingDate }) => `I ${t(closingDate) ? `closed on my home${t(home) ? ` at ${t(home)}` : ''} ${/\b\d{1,2}(st|nd|rd|th)?\b/.test(t(closingDate)) ? 'on' : 'in'} ${t(closingDate)}` : `recently bought my home${t(home) ? ` at ${t(home)}` : ''}`}.`;

/** 结算公司、卖方、两边经纪人，同一封。 @param {Fee} a */
export function closingLetter(a) {
  const year = yearly(t(a.fee));
  return [
    'To the title or closing company, the seller, and both real estate agents',
    '',
    `${closed(a)} After the closing I learned that a second association charges this home: ${t(a.fee)}${t(a.hoaName) ? `, to ${t(a.hoaName)}` : ''}.`,
    `Nobody told me about it before I closed.${t(a.told) ? ` What I was told was: ${t(a.told)}.` : ''}`,
    ...(sentence(a.how) ? [sentence(a.how)] : []),
    ...(year ? [`That is $${year.toLocaleString('en-US')} a year, for as long as I own the home. I decided what I could afford without it.`] : ['I decided what I could afford without it.']),
    '',
    'This may have been a mistake and not a decision. I want to find out where it happened and settle it.',
    '',
    `Please send me by ${human(addDays(a.today || fineToday(), DAYS))}:`,
    '1. Closing company: the pages of your file about associations. That means who you asked, what each association answered, and the recorded declarations your title search found.',
    '2. Closing company: the claim number after you report this letter to your errors and omissions insurer, and how I make a claim under my owner\'s title policy and any closing protection letter.',
    '3. Seller: whether you paid this fee while you owned the home, how much and how often, and a copy of every association disclosure you signed for the sale.',
    '4. Agents: what you knew about a second association and when, and what the listing said. Please give this letter to your broker.',
    '5. Each of you: what you will do about the cost. I am open to settling this without a court case.',
    '',
    'Please keep every email, text and document about this sale.',
    ...sign(a),
  ].join('\n');
}

/** 第二个协会：先弄清该不该交、交多少，不说拒交。 @param {Fee} a */
export function secondHoaLetter(a) {
  return [
    `To the Board of Directors and the manager${t(a.hoaName) ? `, ${t(a.hoaName)}` : ''}`,
    '',
    `${closed(a)} I first heard of your association after the closing. I am told I owe: ${t(a.fee)}.`,
    'I am not refusing to pay. I need to see what I owe and why.',
    '',
    `Please send me by ${human(addDays(a.today || fineToday(), DAYS))}:`,
    '1. The recorded declaration that makes my home part of your association, with its recording number, and the page that includes my home.',
    '2. The amount, how often it is due, what it pays for, and the current budget. If any part is for an optional membership or service, tell me which part and how to end it.',
    '3. What anyone asked you for the sale of my home, who asked, and every statement or certificate you gave them.',
    '4. The date and amount of the last payment from the previous owner, and any balance from before my closing.',
    '',
    'Please do not add late fees or start collection while I wait for these papers. Please reply to this email.',
    ...sign(a),
  ].join('\n');
}
