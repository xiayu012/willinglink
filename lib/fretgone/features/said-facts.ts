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

// 通知是怎么到他手里的：只认贴门上、放车上、短信、电子邮件这几种说得明白的。
const NOTE = String.raw`\b(?:the |a |this |that )?(?:violation |fine )?(?:notice|letter|warning)\b`;
const PLACED = new RegExp(String.raw`${NOTE}(?: was| came)? (taped|left|posted|stuck) (on|to|at) (?:my|our) (door|car|windshield|garage)`, "i");
const SENT = new RegExp(String.raw`(?:${NOTE}(?: was| came| arrived)(?: only)?(?: sent)? (?:to (?:me|us) )?(?:only )?(?:by|via) (text|email)\b|\b(?:they|the hoa|the association|the manager) (?:only )?(texted|emailed) (?:me|us) (?:the |a )(?:violation |fine )?(?:notice|warning)\b)`, "i");

/** 返回能接在 “This is how it reached me: ” 后面的话；说不清返回空。 */
export function reachedSaid(said: string): string {
  const s = said.replace(/\u2019/g, "'");
  const put = s.match(PLACED);
  if (put) return `it was ${put[1].toLowerCase()} ${put[2].toLowerCase()} my ${put[3].toLowerCase()}`;
  const by = s.match(SENT);
  const how = (by?.[1] || by?.[2] || "").toLowerCase();
  return how.startsWith("text") ? "by text message" : how.startsWith("email") ? "by email" : "";
}

// 他手里有批准：要他本人说拿到了书面批准，或说董事会、委员会、开发商批过他这件事。比挑功能用的 holdsApproval 严，因为这句话会写“附上一份”。
const HELD = /\b(?:i|we)(?: have| got|'ve got| received| was given| were given) (?:a |the |our |my )?(?:written approval|approval letter|approval in writing|certificate of compliance)\b|\b(?:the )?(?:board|arc|acc|architectural committee|committee|developer|association) (?:had |has |already )?approved (?:it|this|them|my|our)\b/i;
const NOT = /\b(?:never|not|no|without|n't)\b[^.!?\n]{0,30}\bapprov/i;

export function approvalSaid(said: string): string {
  const s = said.replace(/\u2019/g, "'");
  return HELD.test(s) && !NOT.test(s) ? "yes" : "";
}

// 之前问过、对方没回：要同时说了哪天问的、和没有回音。
const ASKED = new RegExp(String.raw`\b(?:i|we)(?: have| had)?(?: already| first)? (?:asked|emailed|wrote(?: to)?|messaged|sent (?:a |an )?(?:letter|email|request)(?: to)?)(?: (?:the )?(?:board|hoa|association|manager|management(?: company)?|them|him|her))?(?: about (?:this|it))? (?:on|back on) (${DATE})`, "i");
const SILENT = /\b(?:no (?:answer|reply|response)|never (?:answered|replied|responded|got back)|(?:have not|haven't|has not|hasn't) (?:answered|replied|responded|heard|got(?:ten)? back)|heard nothing)\b/i;

/** 返回问的那一天；没说对方没回、或说不清哪天的返回空。 */
export function askedSaid(said: string): string {
  const s = said.replace(/\u2019/g, "'");
  return SILENT.test(s) ? (s.match(ASKED)?.[1] ?? "") : "";
}

// 手里有照片、邮件、收据这类东西：只认“我有……”。
const HAVE = /\b(?:i|we)(?: still| also| do)? have (?:(?:the|some|a few|dated|my|our|all the) )*(photos?|pictures?|video|emails?|text messages|receipts?|bank records)\b/i;

export function evidenceSaid(said: string): string {
  const m = said.replace(/\u2019/g, "'").match(HAVE);
  if (!m) return "";
  const what = m[1].toLowerCase();
  return /^(?:photo|picture)/.test(what) ? "photos" : what === "video" ? "video" : /^email/.test(what) ? "the emails" : /^receipt/.test(what) ? "the receipts" : what === "text messages" ? "the text messages" : "the bank records";
}

// 账已经到了催收公司或律师手里。
const COLLECTOR = /\b(?:(?:sent|turned|referred|handed)(?: (?:it|this|me|my account))?(?: over)? to (?:a |an |their |the )?(collection agency|collections?|attorney|lawyer)|(?:got|received) a (?:letter|call|notice) from (?:a |an |their |the )?(collection agency|debt collector|hoa'?s? (?:attorney|lawyer)))\b/i;

export function collectorSaid(said: string): string {
  const s = said.replace(/\u2019/g, "'");
  const m = s.match(COLLECTOR);
  if (!m || /\b(?:will|going to|threaten\w*|might|may|would|unless|if)\b[^.!?\n]{0,40}\b(?:send|sent|turn|refer|hand)/i.test(s)) return "";
  return /attorney|lawyer/i.test(m[1] || m[2]) ? "The association's attorney" : "A collection agency";
}
