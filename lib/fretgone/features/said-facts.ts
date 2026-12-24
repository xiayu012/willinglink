// 从他自己的话里认事实（只认说得很明白的，宁漏不错）。认出来的事实由 types.ts 在相关的信里统一加一句，不靠模型转述。

const DATE = String.raw`(?:(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.? \d{1,2}(?:st|nd|rd|th)?(?:,? 20\d\d)?|\d{1,2}/\d{1,2}(?:/\d{2,4})?|20\d\d-\d\d-\d\d)`;
// 第一人称、过去时、带金额和日期：“I paid $300 on May 2”“we already paid the $1,200 fine on 3/4/2026”。
const PAID = new RegExp(String.raw`(?:^|[.!?;,]\s+|\b(?:and|but|then|so)\s+)(?:i|we)(?: have| had|'ve)?(?: already| also| just)? paid (?:(?:them|the hoa|the association|it) )?(?:the |a |an )?(\$\d[\d,]*(?:\.\d\d)?)(?: (?!not\b)[a-z-]+){0,4}? (?:on|back on) (${DATE})`, "i");

/** 他说自己哪天付了多少；说不清的返回空。 */
export function paidSaid(said: string): string {
  const m = said.replace(/\u2019/g, "'").match(PAID);
  return m ? `${m[1].replace(/,$/, "")} on ${m[2]}` : "";
}

// 他在卖房、说了过户日：“I am selling … closing is on May 2”。买房的人也说 closing，所以必须同时说了在卖。
const SELLING = /\b(?:i am|i'm|we are|we're) (?:currently |now |in the middle of |trying to )?sell(?:ing)?\b|\b(?:my|our) (?:home|house|condo|unit|townhouse) is (?:under contract|being sold|in escrow)\b/i;
const CLOSES = new RegExp(String.raw`\b(?:closing(?: date)?(?: is)?(?: (?:set|scheduled))?(?: (?:on|for))?|we close(?: on)?|i close(?: on)?) (${DATE})`, "i");

/** 他正在卖房时说的过户日；说不清返回空。 */
export function closingSaid(said: string): string {
  const s = said.replace(/\u2019/g, "'");
  return SELLING.test(s) ? (s.match(CLOSES)?.[1] ?? "") : "";
}
