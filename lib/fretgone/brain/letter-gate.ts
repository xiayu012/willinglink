// AI 自己写的信出口把关（2026-12-24 电脑串派活，f20 读帖）：信会以他的名义寄出去，
// 信里的具体事实只认他自己在对话里说过的话，AI 的话不算证据。没说过的留空让他填。宁可多留空。
// 法条条号和期限不归这里（法条闸管）。
import { sentences } from "./cited";
import { letterSpan } from "./own-letter";

export const HAPPENED = "[Say here what happened and when, if it did]";

const MONTH = "(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|June?|July?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)";
const DATE = new RegExp(`\\b${MONTH}\\.? \\d{1,2}(?:st|nd|rd|th)?\\b(?:,? \\d{4})?|\\b${MONTH}\\.? \\d{4}\\b|\\b\\d{1,2}/\\d{1,2}(?:/\\d{2,4})?\\b|\\b\\d{4}-\\d{2}-\\d{2}\\b`, "g");
const MONEY = /\$ ?\d[\d,]*(?:\.\d+)?|\b\d[\d,]*(?:\.\d+)? dollars\b/g;
const EMAIL = /\b[\w.+-]+@[\w-]+\.[\w.-]*\w/g;
const PHONE = /\(?\b\d{3}\)?[-. ]\d{3}[-. ]\d{4}\b/g;
const UNIT = /\b(Unit|Apt\.?|Apartment|Lot|Suite)( ?#? ?)(\d[\w-]*)/g;
const STREET = /\b\d{1,6} (?:[A-Z][a-z]+ ){1,3}(?:Street|St|Avenue|Ave|Road|Rd|Drive|Dr|Lane|Ln|Court|Ct|Way|Boulevard|Blvd|Circle|Place)\b\.?/g;
const CASE_NO = /\b((?:case|claim|file|reference|account|ticket) (?:no\.?|number|#) ?)([\w-]*\d[\w-]*)/gi;
const CLAUSE = /\b((?:Section|Article|Rule|Paragraph) )(\d+(?:\.\d+)*(?:\([a-z0-9]+\))*|[IVXL]+\b)/g;
const OWN_PAPERS = /CC&Rs?|bylaws?|declaration|covenants?|rules and regulations|governing documents/i;
const OFFICERS = "President|Vice President|Treasurer|Secretary|Chairman|Chairwoman|Chairperson|Director|Manager";
const TITLED = new RegExp(`\\b(?:(${OFFICERS})|Mr\\.|Mrs\\.|Ms\\.|Dr\\.) ((?:[A-Z][a-z'-]+(?: [A-Z][a-z'-]+)?)|\\[[^\\]\\n]*\\])`, "g");
const OFFICER_ALONE = /\b(president|treasurer|chairman|chairwoman|chairperson)\b/gi;
/** 大写但不是人名的词。 */
const NOT_A_NAME = new Set(("Under Fla Mobile Homes Timeshares Division Board Directors Director Association Owners Owner Homeowners Homeowner Manager Management Property Community Condominium Committee Architectural Review Statutes Statute Code Civil Revised Act Fair Housing Department Urban Development Attorney General Court Small Claims United States Postal Service Certified Mail Return Receipt Dear Sir Madam To The Of Re Subject Section Article Rule Declaration Bylaws Rules Regulations Covenants Restrictions Governing Documents Sincerely Thank Thanks Regards Best Kind Warm Respectfully Cordially Hello Hi Please If I We You My Our Your This That Florida California Texas Virginia Washington Arizona Nevada Colorado Carolina North South New York Jersey Illinois Georgia Massachusetts Maryland Oregon Ohio Michigan Pennsylvania Hawaii Utah Tennessee Alabama County City Disabilities Americans Federal Law Annual Special Meeting Email Phone Address Name Date January February March April May June July August September October November December Monday Tuesday Wednesday Thursday Friday Saturday Sunday HOA").split(" "));
const FULL_NAME = /\b([A-Z][a-z'-]+) (?:[A-Z]\. )?([A-Z][a-z'-]+)\b/g;

/** 说错一个就害人的词：他没提过，带着它说“我”“您那份”的句子整句换掉。同一行算一个意思。 */
const HEAVY = [
  "disab|handicap|wheelchair|impairment", "emotional support|service animal|\\besa\\b", "doctor|physician|health care|healthcare|medical|diagnos|therap", "veteran", "pregnan", "elderly|senior|years old",
  "notice", "violat", "fine[sd]?\\b|penalt", "paid|payment|\\bpay\\b", "lien", "hearing", "voted|\\bvote", "approv", "denied|deny|refus|reject", "lawyer|attorney", "police|animal control", "complain", "certified mail|receipt", "photo|video|record(?:ed|ing)", "emailed|e-mail|\\bemail", "wrote|written|letter", "called|phone", "met with|meeting", "insur", "permit", "leak|damage|injur|bit(?:e|ten)\\b",
].map((s) => new RegExp(`\\b(?:${s})`, "i"));
const IDENTITY = HEAVY.slice(0, 6);
const MINE = /\b(I|I'm|I've|I'd|me|my|we|we've|our|us)\b/i;
/** “已经发生过”或“现在就是这样”的说法。 */
const CLAIMS = /\b(?:I|we)(?:'ve|’ve|'m|’m)?\s+(?:(?:have|had|also|already|then|recently|previously|never|still)\s+)*(?:am|are|was|were|have|had|own|rent|live|keep|sent|paid|got|wrote|told|gave|did|made|spoke|saw|heard|took|left|found|bought|put|came|went|been|[a-z]+ed)\b|\b(?:you|the (?:board|manager|association|company|president|neighbou?r))\s+(?:(?:have|has|had|also|already)\s+)?(?:are|were|was|sent|told|said|gave|wrote|took|made|came|left|refused|[a-z]+ed)\b|\b(?:my|our)\s+(?:[\w-]+\s+){1,3}?(?:is|are|was|were|has|have|had)\b|\b(?:you sent|you gave|dated (?:yesterday|today|last))\b/i;
/** 请求、打算和假设：不是在断言发生过什么。 */
const ASKING = /^\W*(?:please|kindly|if|could|would|can|will|send|provide|let me know|I (?:am )?(?:ask(?:ing)?\b|request(?:ing)?\b|writing (?:to|about|regarding)\b)|I would like|I want|I will|I look forward|I expect|I hope)/i;
const PAST_PAPER = /\b(?:you sent|you gave|dated\b|your (?:[\w-]+ ){0,2}(?:notice|letter|email|fine))/i;

const STOP = new Set("about after again also because been before being board association could does from have having into just letter please request should that their them then there these they this those what when where which while will with would your yours writing asking regarding following".split(" "));
const stem = (w: string) => w.replace(/(?:ing|ed|es|s)$/, "").slice(0, 6);
const contentWords = (s: string) => (s.toLowerCase().match(/[a-z]{4,}/g) ?? []).filter((w) => !STOP.has(w)).map(stem);

function unsaidEvent(sentence: string, said: string, theirs: Set<string>): boolean {
  const heavy = (list: RegExp[]) => list.some((r) => r.test(sentence) && !r.test(said));
  if (MINE.test(sentence) && heavy(IDENTITY)) return true;
  if (ASKING.test(sentence.trim()) && !PAST_PAPER.test(sentence)) return false;
  if (PAST_PAPER.test(sentence) && heavy(HEAVY)) return true;
  // “我依法享有的权利”是主张，不是经过。
  if (!CLAIMS.test(sentence) || /\brights? (?:that )?(?:I|we) (?:have|may have)\b|\b(?:I|we) have (?:a|the) right\b/i.test(sentence)) return false;
  if (heavy(HEAVY)) return true;
  const words = contentWords(sentence);
  return words.length > 0 && words.filter((w) => !theirs.has(w)).length / words.length > 1 / 3;
}

const digits = (s: string) => s.replace(/[^\d]/g, "");

/** 一段信：逐行逐句查。返回改过的文字和留空的处数。 */
function gateText(text: string, said: string): { text: string; blanks: number } {
  const low = said.toLowerCase();
  const theirs = new Set(contentWords(said));
  const theyWrote = (x: string) => low.includes(x.toLowerCase());
  const numbers = new Set((said.match(/\d[\d,]*/g) ?? []).map(digits));
  // 钱按数值比：他贴的通知写 $100.00、他说 $100，是同一笔。
  const amounts = new Set((said.match(/\d[\d,]*(?:\.\d+)?/g) ?? []).map((x) => Number(x.replace(/,/g, ""))));
  let blanks = 0;
  const blank = (mark: string) => { blanks++; return mark; };
  const facts = (s: string) => s
    .replace(DATE, (m) => (theyWrote(m) || theyWrote(m.replace(/,? \d{4}$/, "")) ? m : blank("[date]")))
    .replace(MONEY, (m) => (amounts.has(Number(m.replace(/[^\d.]/g, ""))) ? m : blank("[amount]")))
    .replace(EMAIL, (m) => (theyWrote(m) ? m : blank("[email]")))
    .replace(PHONE, (m) => (digits(said).includes(digits(m)) ? m : blank("[phone]")))
    .replace(STREET, (m) => (theyWrote(m.replace(/\.$/, "")) ? m : blank("[address]")))
    .replace(UNIT, (m, a, b, n) => (numbers.has(digits(n)) ? m : `${a}${b}${blank("[number]")}`))
    .replace(CASE_NO, (m, a, n) => (theyWrote(n) ? m : `${a}${blank("[number]")}`))
    .replace(CLAUSE, (m, a, n) => (!OWN_PAPERS.test(s) || theyWrote(n) ? m : `${a}${blank("[number]")}`))
    .replace(TITLED, (m, title, name) => (!name.startsWith("[") && theyWrote(name) ? m : name.startsWith("[") && title && theyWrote(title) ? m : NOT_A_NAME.has(name.split(" ")[0]) ? m : blank("[name]")))
    .replace(OFFICER_ALONE, (m) => (theyWrote(m) ? m : blank("[title]")))
    .replace(FULL_NAME, (m, a, b) => (NOT_A_NAME.has(a) || NOT_A_NAME.has(b) || theyWrote(a) || theyWrote(b) ? m : blank("[name]")));
  const lines = text.split("\n").map((line) => {
    // 引用符号、列表号原样留着。主题行只查事实。固定脚注是我们自己的话。
    const lead = line.match(/^[ \t>]*(?:(?:[-•]|\d+[.)])[ \t]+)?/)![0];
    const rest = line.slice(lead.length);
    if (!rest.trim() || /^(?:```|I left out )/.test(rest) || /^\*{0,2}subject\b/i.test(rest)) return /^I left out /.test(rest) ? line : lead + facts(rest);
    return lead + sentences(rest).map((s) => {
      if (unsaidEvent(s, said, theirs)) return `${s.match(/^\s*/)![0]}${blank(HAPPENED)}${s.match(/\s*$/)![0]}`;
      return facts(s);
    }).join("");
  });
  // 挨着的两句都换掉时只留一行提示。
  const out = lines.join("\n").replace(/(\[Say here[^\]]*\])(?:[ \t]*\[Say here[^\]]*\])+/g, () => { blanks--; return HAPPENED; });
  return { text: out, blanks };
}

/** 没落款时只认明确的信头，免得把聊天话当信。 */
const UNSIGNED = /^[ \t>*]*(?:subject\*{0,2}[ \t]*:|dear\b|hello\b[^\n]{0,40},|hi [^\n]{0,40},)/im;

/** 回话里自己写的每封信过一遍；信外面的话不动。said 只放他自己说过的话。 */
export function gateLetters(reply: string, said: string): { text: string; blanks: number } {
  const at = letterSpan(reply);
  if (!at) {
    // 认不出落款的信也照查，从称呼一直查到末尾。
    const start = UNSIGNED.exec(reply)?.index;
    if (start === undefined) return { text: reply, blanks: 0 };
    const got = gateText(reply.slice(start), said);
    return { text: reply.slice(0, start) + got.text, blanks: got.blanks };
  }
  const before = gateLetters(reply.slice(0, at.start), said);
  const got = gateText(reply.slice(at.start, at.end), said);
  return { text: before.text + got.text + reply.slice(at.end), blanks: before.blanks + got.blanks };
}
