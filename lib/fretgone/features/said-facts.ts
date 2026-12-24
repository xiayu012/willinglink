// 从他自己的话里认事实（只认说得很明白的，宁漏不错）。认出来的事实由 types.ts 在相关的信里统一加一句，不靠模型转述。

const DATE = String.raw`(?:(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.? \d{1,2}(?:st|nd|rd|th)?(?:,? 20\d\d)?|\d{1,2}/\d{1,2}(?:/\d{2,4})?|20\d\d-\d\d-\d\d)`;
// 第一人称、过去时、带金额和日期：“I paid $300 on May 2”“we already paid the $1,200 fine on 3/4/2026”。
const PAID = new RegExp(String.raw`(?:^|[.!?;,]\s+|\b(?:and|but|then|so)\s+)(?:i|we)(?: have| had|'ve)?(?: already| also| just)? paid (?:(?:them|the hoa|the association|it) )?(?:the |a |an )?(\$\d[\d,]*(?:\.\d\d)?)(?: (?!not\b)[a-z-]+){0,4}? (?:on|back on) (${DATE})`, "i");

/** 他说自己哪天付了多少；说不清的返回空。 */
export function paidSaid(said: string): string {
  const m = said.replace(/\u2019/g, "'").match(PAID);
  return m ? `${m[1].replace(/,$/, "")} on ${m[2]}` : "";
}
