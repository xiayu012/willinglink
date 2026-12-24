// 他写了州（[MN]、“an NC HOA Condo Board”），回话里还问在哪个州：代码把那一问拿掉（2026-12-24 读帖 1li6f3n、uz6do5，缺口第 3 条）。
// 只改要发出去的话，不给模型加任何字。认出不止一个州、或他说自己从别的州搬来的，问得有理，不动。
import { sentences } from "./cited";
import { stateNamed } from "./states";

const WHICH = "(?:which|what) (?:U\\.?S\\.? )?state";
const HOME = "(?:home|house|property|unit|condo|hoa|community|association|building|town(?:home|house)|co-?op|you)";
const LEAD = "^\\s*(?:(?:also|and|so|first|one (?:quick )?question|quick question)[,:]?\\s+)?";
const ASK = new RegExp(`${LEAD}${WHICH}(?:\\?| (?:is|are|do|does) (?:(?:your|the|this|that) )?${HOME}\\b[^?]*\\?| (?:is|are) (?:it|this) (?:located )?in\\b[^?]*\\?| (?:you(?:'re| are| live)) in\\?)\\s*$`, "i");
/** “Which state is your HOA in, and is it a condo?” 只拿掉问州的那半句。 */
const AND_MORE = new RegExp(`${LEAD}${WHICH}\\b[^?,]*,\\s*(?:and\\s+)([^?]+\\?)\\s*$`, "i");
const TELL = new RegExp(`${LEAD}(?:(?:can|could) you )?(?:please )?(?:tell me|let me know)\\s+(?:${WHICH}\\b|your state\\b)[^.?!]*[.?!]\\s*$`, "i");
const ASK_ZH = /^\s*(?:另外|还有|先问一下|请问)?[，,：:\s]*(?:(?:你|您)(?:的)?(?:房子|小区|公寓|协会|家)?(?:是)?(?:在|位于)|(?:房子|小区|公寓|协会)在)哪(?:一)?个州[呢啊]?[？?]\s*$/;
const MOVED = /\b(?:moved|relocat\w+)\b[^.!?\n]{0,30}\bfrom\b|\b(?:used to live|previously lived)\b|搬(?:过)?来/i;

/** 这个人的州认得准不准：认得出正好一个，没说是从外州搬来的。noted 是写过的信里记下的州。 */
export function stateKnownFor(said: string, noted: unknown[] = []): boolean {
  if (MOVED.test(said)) return false;
  const all = new Set([...stateNamed(said), ...noted.flatMap((x) => (typeof x === "string" && x.trim() ? [x.trim().toLowerCase()] : []))]);
  return all.size === 1;
}

/** 一句话里问州的部分拿掉后剩下的；整句都是问州就返回空串。不是问州的原样返回。 */
function without(sentence: string): string {
  const [, lead, body, tail] = /^(\s*)([\s\S]*?)(\s*)$/.exec(sentence)!;
  const more = AND_MORE.exec(body);
  if (more) return `${lead}${more[1][0].toUpperCase()}${more[1].slice(1)}${tail}`;
  return ASK.test(body) || TELL.test(body) || ASK_ZH.test(body) ? "" : sentence;
}

export const asksState = (sentence: string) => without(sentence) !== sentence;

/** 整段回话里拿掉问州的话。拿完什么都不剩就原样留着：宁可多问一句，不能给人空白。 */
export function dropStateAsk(text: string): string {
  const all = sentences(text);
  const kept = all.map(without);
  if (kept.every((s, i) => s === all[i])) return text;
  return kept.join("").replace(/\n{3,}/g, "\n\n").trim() || text;
}
