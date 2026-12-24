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
  "notice", "violat", "fine[sd]?\\b|penalt", "paid|payment|\\bpay\\b", "lien", "hearing", "voted|\\bvote", "approv", "denied|deny|refus|reject", "lawyer|attorney", "police|animal control", "complain", "certified mail|receipt", "photo|video|record(?:ed|ing)", "emailed|e-mail|\\bemail", "wrote|written|letter", "called|phone", "met with|meeting", "insur", "permit", "leak|drip|water (?:is )?coming|damage|injur|bit(?:e|ten)\\b",
].map((s) => new RegExp(`\\b(?:${s})`, "i"));
const IDENTITY = HEAVY.slice(0, 6);
const MINE = /\b(I|I'm|I've|I'd|me|my|we|we've|our|us)\b/i;
/** “已经发生过”或“现在就是这样”的说法。 */
const CLAIMS = /\b(?:I|we)(?:'ve|’ve|'m|’m)?\s+(?:(?:have|had|also|already|then|recently|previously|never|still)\s+)*(?:am|are|was|were|have|had|own|rent|live|keep|sent|paid|got|wrote|told|gave|did|made|spoke|saw|heard|took|left|found|bought|put|came|went|been|[a-z]+ed)\b|\b(?:you|the (?:board|manager|association|company|president|neighbou?r))\s+(?:(?:have|has|had|also|already|never|still)\s+)?(?:are|were|was|sent|told|said|gave|wrote|took|made|came|left|refused|[a-z]+ed)\b|\b(?:my|our)\s+(?:[\w-]+\s+){1,3}?(?:is|are|was|were|has|have|had)\b|\b(?:you sent|you gave|dated (?:yesterday|today|last))\b/i;
/** 请求、打算和假设：不是在断言发生过什么。 */
const ASKING = /^\W*(?:please|kindly|if|could|would|can|will|send|provide|let me know|I (?:am )?(?:ask(?:ing)?\b|request(?:ing)?\b|writing (?:to|about|regarding)\b)|I would like|I want|I will|I look forward|I expect|I hope)/i;
const PAST_PAPER = /\b(?:you sent|you gave|dated\b|your (?:[\w-]+ ){0,2}(?:notice|letter|email|fine))/i;

const STOP = new Set("about after again also because been before being board association could does from have having into just letter receive received receiving impose imposed imposing increasing unit please request should that their them then there these they this those what when where which while will with would your yours writing asking regarding following".split(" "));
const stem = (w: string) => w.replace(/(?:ing|ed|es|s)$/, "").slice(0, 6);
/** 换个说法不算新事：他说 send in，信里写 submitted（2026-12-24 六号轻测）。 */
const SAME = ["send sent submit submitted", "reply replied respond responded response answer answered", "email emailed e-mailed", "approve approved approval", "request requested asked", "got received receive"].map((g) => g.split(" "));
const canon = (w: string) => stem(SAME.find((g) => g.includes(w))?.[0] ?? w);
const contentWords = (s: string) => (s.toLowerCase().match(/[a-z]{4,}/g) ?? []).filter((w) => !STOP.has(w)).map(canon);

// 他说中文、信写英文时，词面对不上：重词和日期换成英文认（2026-12-24 六号轻测：中文摊派信三个空格）。
const ZH_HEAVY: [RegExp, string][] = [
  [/残疾|残障|轮椅/, "disability"], [/情感支持|服务犬/, "emotional support"], [/医生|医疗|诊断/, "doctor medical"], [/退伍/, "veteran"], [/怀孕|孕妇/, "pregnant"], [/老人|高龄|岁/, "elderly years old"],
  [/通知/, "notice"], [/违规|违反/, "violation"], [/罚/, "fine penalty"], [/交|付|缴|款|费/, "paid payment pay"], [/留置|扣押权/, "lien"], [/听证/, "hearing"], [/投.{0,2}票|表决/, "vote voted"], [/批准|同意/, "approved"], [/拒绝|驳回/, "denied refused"], [/律师/, "lawyer attorney"], [/警察|报警/, "police"], [/投诉/, "complaint"], [/挂号|回执|收据/, "certified mail receipt"], [/照片|视频|录像/, "photo video record"], [/邮件/, "email emailed"], [/信|函/, "letter wrote written"], [/电话/, "called phone"], [/开会|会议|见面/, "meeting met with"], [/保险/, "insurance"], [/许可/, "permit"], [/漏|损坏|受伤|咬/, "leak damage injury"],
];
const EN_MONTHS = "January February March April May June July August September October November December".split(" ");
const mostlyChinese = (s: string) => (s.match(/[\u4e00-\u9fff]/g)?.length ?? 0) > (s.match(/[A-Za-z]+/g)?.length ?? 0);
function inEnglish(said: string): string {
  if (!/[\u4e00-\u9fff]/.test(said)) return said;
  const dates = [...said.matchAll(/(\d{1,2})\s*月\s*(\d{1,2})\s*[号日]/g)].map((m) => `${EN_MONTHS[Number(m[1]) - 1] ?? ""} ${Number(m[2])}`);
  return [said, ...ZH_HEAVY.filter(([re]) => re.test(said)).map(([, en]) => en), ...dates].join("\n");
}

// “收到您的来信”“正在查”是回信的套话，不是编经历（2026-12-24 轻测：物业经理的回信主体被整句换成占位）。
// 只放整句就是这句套话的：后面带了别的经过（and we removed…）或重词（罚款、照片）照样换掉。
const INBOUND = "(?:concern|question|e-?mail|message|letter|note|request|complaint)s?";
const ACK = new RegExp(`^\\W*(?:I|We|The (?:board|association))(?:['’]ve| have| has)? (?:received|read) your ${INBOUND}\\b`, "i");
const REVIEWING = new RegExp(`^\\W*(?:I am|I['’]m|We are|We['’]re|The (?:board|association) is) (?:now |currently )?(?:reviewing|looking into|checking)\\b(?: your ${INBOUND}\\b)?`, "i");
/** 他说过对方来过话，才能写“收到了”。 */
const WROTE_IN = /\b(?:e-?mail(?:ed|s)?|wrote|written|letter|sent|texted|message[ds]?|complain\w*)\b/i;
const MORE_EVENTS = /[;:]|\b(?:we|I)\b|\b(?:and|but) (?:(?:already|also|then|\w+ly) )?(?:have|has|found|\w+ed)\b/i;

function routine(sentence: string, said: string): boolean {
  const head = (WROTE_IN.test(said) && ACK.exec(sentence)) || REVIEWING.exec(sentence);
  if (!head) return false;
  const rest = sentence.slice(head[0].length);
  return !MORE_EVENTS.test(rest) && !HEAVY.some((r) => r.test(rest) && !r.test(said));
}

/** 讲法条的说理句（法律要求什么、可以什么）不是编经历；带着“我”或一件发生过的事的不算。 */
const LAW_SAYS = /§|\bstatutes?\b|\blaw (?:requires?|says|provides)\b/i;
const RULE_VERB = /\b(?:requires?|required|may|must|shall|provides?)\b/i;
const HAPPENING = /\b(?:never|did not|didn['’]t|has not|have not|hasn['’]t|haven['’]t|failed|sent|gave|told|refused|held|which the)\b/i;
const lawTalk = (s: string) => LAW_SAYS.test(s) && RULE_VERB.test(s) && !MINE.test(s) && !HAPPENING.test(s);

function unsaidEvent(sentence: string, said: string, theirs: Set<string>): boolean {
  const heavy = (list: RegExp[]) => list.some((r) => r.test(sentence) && !r.test(said));
  if (MINE.test(sentence) && heavy(IDENTITY)) return true;
  if (routine(sentence, said) || (lawTalk(sentence) && !PAST_PAPER.test(sentence))) return false;
  if (ASKING.test(sentence.trim()) && !PAST_PAPER.test(sentence)) return false;
  if (PAST_PAPER.test(sentence) && heavy(HEAVY)) return true;
  // “我依法享有的权利”是主张，不是经过。
  if (!CLAIMS.test(sentence) || /\brights? (?:that )?(?:I|we) (?:have|may have)\b|\b(?:I|we) have (?:a|the) right\b/i.test(sentence)) return false;
  if (heavy(HEAVY)) return true;
  // 中文说的事没法按英文词面比，只靠上面的重词。
  if (mostlyChinese(said)) return false;
  const words = contentWords(sentence);
  // 句子里带着他说过的日期或钱数：认得出是他那件事，容得下一半换过的说法。
  const anchored = [...sentence.matchAll(DATE), ...sentence.matchAll(MONEY), ...sentence.matchAll(/\b(?:19|20)\d\d\b/g)].some((m) => said.includes(m[0]));
  return words.length > 0 && words.filter((w) => !theirs.has(w)).length / words.length > (anchored ? 1 / 2 : 1 / 3);
}

const digits = (s: string) => s.replace(/[^\d]/g, "");

/** 讲规矩的金额（法定上限之类）：这一轮读到的材料里有这个数就留（2026-12-24 轻测：佛州“每次最多 $100”被挖掉）。 */
const CAP = /\b(?:(?:may|shall|can|must) ?not exceed|cannot exceed|not to exceed|no more than|not more than|up to|maximum|capped)\b/i;

/** 一段信：逐行逐句查。返回改过的文字和留空的处数。 */
function gateText(text: string, said: string, law: string): { text: string; blanks: number } {
  const low = said.toLowerCase();
  const theirs = new Set(contentWords(said));
  const theyWrote = (x: string) => low.includes(x.toLowerCase());
  const numbers = new Set((said.match(/\d[\d,]*/g) ?? []).map(digits));
  const value = (x: string) => Number(x.replace(/[^\d.]/g, ""));
  const lawSums = new Set((law.match(MONEY) ?? []).map(value));
  const fromLaw = (s: string, m: string) => CAP.test(s) && !MINE.test(s) && lawSums.has(value(m));
  // 钱按数值比：他贴的通知写 $100.00、他说 $100，是同一笔。
  const amounts = new Set((said.match(/\d[\d,]*(?:\.\d+)?/g) ?? []).map((x) => Number(x.replace(/,/g, ""))));
  let blanks = 0;
  const blank = (mark: string) => { blanks++; return mark; };
  const facts = (s: string) => s
    .replace(DATE, (m) => (theyWrote(m) || theyWrote(m.replace(/,? \d{4}$/, "")) ? m : blank("[date]")))
    .replace(MONEY, (m) => (amounts.has(value(m)) || fromLaw(s, m) ? m : blank("[amount]")))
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
const UNSIGNED = /^[ \t>*]*(?:subject\*{0,2}[ \t]*:|dear\b|hello\b[^\n]{0,40},|hi [^\n]{0,40},|to (?:the )?(?:board|management|association|hoa)\b[^\n]{0,60}[,:][ \t*]*$)/im;

/** 回话里自己写的每封信过一遍；信外面的话不动。said 只放他自己说过的话。 */
export function gateLetters(reply: string, words: string, law = ""): { text: string; blanks: number } {
  const said = inEnglish(words);
  const at = letterSpan(reply);
  if (!at) {
    // 认不出落款的信也照查，从称呼一直查到末尾。
    const start = UNSIGNED.exec(reply)?.index;
    if (start === undefined) return { text: reply, blanks: 0 };
    const got = gateText(reply.slice(start), said, law);
    return { text: reply.slice(0, start) + got.text, blanks: got.blanks };
  }
  const before = gateLetters(reply.slice(0, at.start), words, law);
  const got = gateText(reply.slice(at.start, at.end), said, law);
  return { text: before.text + got.text + reply.slice(at.end), blanks: before.blanks + got.blanks };
}

/** 信从哪儿到哪儿；没落款的信认信头，到末尾为止。给别的出口代码用，别改到信里去。 */
export function letterOrHead(text: string): { start: number; end: number } | undefined {
  const at = letterSpan(text);
  if (at) return at;
  const start = UNSIGNED.exec(text)?.index;
  return start === undefined ? undefined : { start, end: text.length };
}
