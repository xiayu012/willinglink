// 法条管哪种房子、哪种身份（2026-12-24 二十帖测试：佛州独栋小区题，回话说“挂号信起算佛州 30 天答复”，那是只管公寓业主的 §718.112(2)(a)2）。
// 条号和期限读到过还不够：读到的是别人那部法，一样不能说。对不上的整句不发。宁漏不错：认不出他住哪种时，只拦下面“必须先确认”的那几条。
import { chineseLine, isChinese } from "@/workers/gmail/talk-language.mjs";
import { sentences } from "./cited";
import { homeKind, isBuyer, isRenter } from "@/lib/fretgone/features/home-kind";
import { stateNamed } from "./states";

type Rule = {
  /** 这一句在说这条法 */
  says: RegExp;
  /** 只管哪种房子 */
  only: "condo" | "hoa";
  /** 他住哪种没说清时也拦：说错了会让人花钱、干等 */
  mustKnow?: boolean;
  state?: string;
  /** 只给业主的权利：租客、买家不能说 */
  ownersOnly?: boolean;
};

const RULES: Rule[] = [
  // 只管一种房子的章节。
  { says: /§\s*718\.|\bchapter 718\b|\b718\.\d{3}\b/i, only: "condo" },
  { says: /§\s*720\.|\bchapter 720\b|\b720\.\d{3}\b/i, only: "hoa" },
  // 没写条号、直接说“公寓法”的（2026-12-24 二十帖 997zis：独栋小区题回话说 Florida condo law）。
  { says: /\bcondo(minium)? (law|act|statute)s?\b/i, only: "condo" },
  { says: /§\s*47C-|\bchapter 47C\b/i, only: "condo" },
  { says: /§\s*47F-|\bchapter 47F\b/i, only: "hoa" },
  { says: /§\s*(5311\.|515A\.|339-|55\.1-19)/i, only: "condo" },
  { says: /§\s*(5312\.|55\.1-18)/i, only: "hoa" },
  // 佛州“挂号信起 30 天内必须书面答复”只在公寓法里。
  { says: /(?=[\s\S]*certified mail)(?=[\s\S]*30[- ]day|[\s\S]*30 days)/i, only: "condo", mustKnow: true, state: "florida", ownersOnly: true },
];

// 引错法的三处（2026-12-24 新路轻测）：条号和期限的闸只查“读到过没有”，不查“说的是不是这回事”。原文核过的才写在这里。
// 麻省 G.L. c.183B 标题是 Real Estate Time-Shares（分时度假），回话拿它当 HOA 法。
const timeShareOnly = (sentence: string, said: string) =>
  /\b(chapter|ch\.|c\.)\s*183B\b|\b183B\s*,?\s*§/i.test(sentence) &&
  (stateNamed(said).some((s) => /massachusetts/i.test(s)) || /massachusetts|M\.?G\.?L/i.test(sentence)) &&
  !/time[- ]?shar|分时/i.test(`${sentence}\n${said}`);

/**
 * 德州 §209.0056 是选举和成员表决的通知（NOTICE OF ELECTION OR ASSOCIATION VOTE）；董事会开会是 §209.0051（OPEN BOARD MEETINGS）。
 * 拿 0056 讲董事会开会的，换成 0051；同一句在讲表决、成员会议或两条都提到的不动。
 */
export const rightSection = (sentence: string) =>
  /209\.0056/.test(sentence) && /\bboard meetings?\b|董事会(会议|开会)/i.test(sentence) &&
  !/209\.0051|\belection|\bvot(e|es|ing)\b|\b(member|owner)s?['’]?\s+meetings?\b|meetings? of (the )?(members|owners)|选举|表决|成员大?会/i.test(sentence)
    ? sentence.replace(/209\.0056/g, "209.0051")
    : sentence;

// 北卡 47F-3-107.1、47C-3-107.1 开头都是 “Unless a specific procedure … is provided for in the declaration”，然后才是要开听证。
const SAYS_HEARING = /\b(requires?|required|must|entitled to|right to|gets?)\b[^.]{0,80}\bhearing\b|\bhearing\b[^.]{0,40}\b(is required|must|before)\b|(必须|应当|要求|有权)[^。]{0,30}听证/i;
const HAS_EXCEPTION = /\b(declaration|CC&Rs?)\b[^.]{0,100}\bprocedure|\bprocedure\b[^.]{0,100}\b(declaration|CC&Rs?)\b|章程[^。]{0,20}程序/i;

/** 回话说北卡要开听证、整段没提“章程另有程序的除外”，就在那一句后面补上。只补一次。 */
export function withException(text: string, said: string): string {
  if (HAS_EXCEPTION.test(text) || !/\bfin(e|es|ed|ing)\b|suspen|罚/i.test(text)) return text;
  const inState = stateNamed(said).some((s) => /north carolina/i.test(s));
  let done = false;
  return sentences(text).map((s) => {
    if (done || !SAYS_HEARING.test(s) || /\b(no|not|without)\b[^.]{0,30}hearing|n['’]t\b[^.]{0,30}hearing/i.test(s)) return s;
    if (!inState && !/north carolina|47[CF]-|北卡/i.test(s)) return s;
    done = true;
    const zh = chineseLine(s);
    const note = zh ? "（章程另外写了罚款程序的，按章程）" : " (unless the declaration sets out its own procedure for this, which then applies)";
    return s.replace(/([.!?。！？:;]?["”]?\s*)$/, (end) => `${note}${end}`);
  }).join("");
}

/** 这一句说的法管不管他。他的话里认房子和身份；句子自己写明“如果是公寓/小区”的照放。 */
export function misapplied(sentence: string, said: string): boolean {
  const kind = homeKind(said);
  const states = stateNamed(said).map((s) => s.toLowerCase());
  if (timeShareOnly(sentence, said)) return true;
  return RULES.some((r) => {
    if (!r.says.test(sentence)) return false;
    if (r.state && !states.includes(r.state) && !new RegExp(r.state, "i").test(sentence)) return false;
    if (r.state && states.length && !states.includes(r.state)) return false;
    if (r.ownersOnly && (isRenter(said) || isBuyer(said))) return true;
    if (/\bif\b[^.]{0,60}\b(condo(minium)?|planned community|homeowners)/i.test(sentence)) return false;
    if (kind) return kind !== r.only;
    // 房子种类没认出来：他说过“公寓”的认得出；只说 HOA 的不算。
    return Boolean(r.mustKnow);
  });
}

// 删一句不能留半截话（2026-12-24 二十帖 1irklhx：麻州公寓法那句删掉了，留下没头的 “Section 7 says…”，
// 信里凭空冒出 “It also says…”，照寄对方一看就是拼的）。靠着被删那句才读得通的话一起拿掉，末尾用固定的话交代一次。
/** 紧跟在被删句子后面、回指它的话。 */
export const LEANS = /^\W*(it|that|this|these|those|which|also|and|so)\b|\b(out of|from|under) (it|them|that)\b|\bconfirm (that|this)\b/i;
/** 不管隔多远，指着那部已经删掉的法的话。 */
export const POINTS_BACK = /\b(that|this|the same) (law|act|statute|section|exception)\b|\bthe (law|act|statute) (says|requires|lets|gives|makes)\b|\bthe (one|only) exception\b/i;
const BARE_SECTION = /(\bsection \d+\b(?! of\b)|§\s*\d+[A-Za-z]?\b)/i;
const NAMES_LAW = /\b(c\.|ch\.|chapter|G\.L\.|Code|Stat|Act|Title|U\.S\.C)|\d+[.\-:]\d/;
/** 只为引出下一句的话。 */
const LEAD_IN = /:\s*$|^\W*(there is|there's|here is|here's) (a|one) (catch|point|thing)\b[^.]{0,20}\.\s*$/i;

export const leftOut = (zh: boolean) => (zh
  ? "（有一处我拿掉了：那条规矩不一定管您这种房子或身份。您让我查管您的是哪条，查到我再告诉您。）"
  : "I left out part of this because the rule behind it may not cover your kind of home or your situation. Ask me to check which law covers yours and I will.");

/** 去掉说错对象的句子和靠它才读得通的句子，别的原样留着。 */
export function onlyHis(input: string, said: string, cut?: string[]): string {
  const text = withException(sentences(input).map(rightSection).join(""), said);
  const kept: string[] = [];
  let dropped = false;
  let justDropped = false; // 同一段里上一句刚删掉
  for (const s of sentences(text)) {
    const orphan = dropped && (POINTS_BACK.test(s) || (BARE_SECTION.test(s) && !NAMES_LAW.test(s)));
    const wrong = misapplied(s, said);
    const paragraphEnds = /\n\s*$/.test(s);
    if (wrong || orphan || (justDropped && LEANS.test(s))) {
      const last = kept[kept.length - 1];
      if (last && !/\n\s*$/.test(last) && LEAD_IN.test(last)) kept.pop();
      // 换行留着，段落和信的版式不塌。
      if (paragraphEnds) kept.push(s.match(/\n\s*$/)![0]);
      cut?.push(s.trim());
      dropped = true;
      justDropped = !paragraphEnds;
      continue;
    }
    kept.push(s);
    // 空行不算一句话。
    if (s.trim()) justDropped = false;
  }
  if (!dropped) return text;
  const rest = kept.join("").replace(/(^|\n) (?=\S)/g, "$1").replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
  return `${rest}${rest ? "\n\n" : ""}${leftOut(isChinese(text))}`;
}
