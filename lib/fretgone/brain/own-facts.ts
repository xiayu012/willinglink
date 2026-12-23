// 他讲了一大段，信里却一句事实都没有（2026-12-23，读帖 1jlftp9：俄州公寓业主说清了被起诉、从 3,900 涨到 6,000、三次罚款、要儿子的病历，
// 四封信都只剩“我来信谈我的账户”）。AI 归纳的话和原话对不上会被拦掉，空栏位就由这里用他自己的原话补上。
// 只挑和这封信有关的句子；家人的病情、警察上门、问句都不替他说出去。

const PRIVATE = /\b(mental|medical|health|crisis|PTSD|TBI|diagnos\w*|disab\w*|illness|hospital|police|arrest\w*|domestic|divorc\w*|ex[- ](?:wife|husband)|suicid\w*|drugs?|alcohol)\b/i;
const HELP = /\b(what (?:do|should|can) I|help me|handle (?:it|all|this)|write (?:it|whatever|me|the|a)|any advice|don['’]?t know what to do|I(?: am|['’]m) (?:scared|worried|afraid)|leave blanks)\b/i;
const FOREIGN = /[\u0400-\u04ff\u0600-\u06ff\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/;

/** 信是写给协会的：句首的“They”写成“The association”，同一句里的动词跟着改。 */
const toThem = (x: string) => !/^They\b/.test(x) ? x : x.replace(/^They/, "The association").replace(/\band (are|were|have) (?=\w+(?:ing|ed)\b)/g, (_m, v: string) => `and ${{ are: "is", were: "was", have: "has" }[v]} `).replace(/^The association (are|were|have)\b/, (_m, v: string) => `The association ${{ are: "is", were: "was", have: "has" }[v]}`).replace(/\btheir\b/g, "its");

function pick(said: string, about: RegExp, not?: RegExp): string {
  if (FOREIGN.test(said)) return "";
  const all = said.replace(/\s+/g, " ").match(/[^.!?]+(?:\.\d[^.!?]*)*(?:[.!?]+["”']?|$)/g) ?? [];
  const kept = all.map((x) => x.trim()).filter((x) => x.split(" ").length >= 4 && about.test(x) && !PRIVATE.test(x) && !HELP.test(x) && !not?.test(x) && !/\?["”']?$/.test(x));
  return [...new Set(kept)].slice(0, 7).map(toThem).join(" ").slice(0, 900).replace(/(?<=[.!])[^.!]*$/, "").trim();
}

/** 账单那封信的经过：钱、留置权、起诉、交过什么。罚款另有一封信。 */
export const moneyStory = (said: string) => pick(said, /\$\s?\d|\b(lien|suing|sued|lawsuit|foreclos\w*|dues|late (?:fee|charge)s?|legal fees?|attorney['’]?s? fees?|returned check|credit report\w*|(?:in|to) collections?|collection (?:agency|company|costs?)|balance|autopay)\b/i, /\b(fined|fines?)\b/i);
/** 回应违规那封信里他自己的说法：为什么被罚、他说不对在哪。 */
export const fineStory = (said: string) => pick(said, /\b(fined|fines?|violations?|not? (?:rule|of these)|none of (?:these|this|them)|in the (?:bylaws|covenants|rules))\b/i, /\b(budget|refused?|minutes)\b/i);

/** 已经收到法院文书，或说协会在告他。只是担心、威胁、或他想告别人的不算。 */
export const isSued = (said: string) =>
  /\b(?:are|is|they['’]re) (?:now )?suing (?:me|us)\b|\b(?:sued|have sued|has sued|filed (?:a )?(?:law)?suit against|filed suit on|served) (?:me|us)\b|\b(?:I|we)(?:['’]ve| have| was| were| got| am| are)?(?: been| just| being)* (?:sued|served)\b(?! (?:on|as|for \w+ years|with an? (?:\w+ )?(?:violation|notice|fine|warning)))|\bgot (?:a )?(?:summons|court papers)\b/i.test(said)
  && !/\b(?:if|before|unless) (?:they|we|I)(?:['’]re| are| get| got)? (?:sued?|suing|served)\b/i.test(said);

const KIN = "son|daughter|wife|husband|spouse|partner|mother|father|mom|dad|child|brother|sister|grandson|granddaughter|roommate|tenant";
/** 协会要的是谁的病历：“my son”；要的是本人的就是 “me”；没提要病历就是空。 */
export function recordsWanted(said: string): string {
  const m = said.match(new RegExp(`\\b(?:want|wants|wanted|demand\\w*|ask\\w*|requir\\w*|request\\w*|insist\\w*|need|needs)\\b[^.!?\\n]{0,60}?\\b(?:(my) (?:(${KIN})['’]s )?|(his|her|their) )(?:full |complete |private )?(?:medical (?:records?|history|files?|information)|diagnosis)`, "i"));
  if (!m) return "";
  if (m[2]) return `my ${m[2].toLowerCase()}`;
  if (m[1]) return "me";
  const kin = said.slice(0, m.index).match(new RegExp(`\\bmy (${KIN})\\b`, "gi"));
  return kin ? kin[kin.length - 1].toLowerCase() : "";
}
