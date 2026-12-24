// 答案卡在一样他自己拿得到的东西上时，回话里不能只反问他，要把拿它的那一步递出来（2026-12-24 读帖 stxs1z：
// 两版回答都问“管理合同里有没有写定期巡查”，没告诉他业主凭书面要求就能看到合同）。做法同 nuisanceAsk：
// 固定句子由代码接在回话后面，对应的功能放进车；认不出就什么都不加。
//
// 佛州的十个营业日读的是 Fla. Stat. §720.303(5)(a) 原文（法条库 flsenate 2024）：
// "made available to a parcel owner for inspection or photocopying ... within 10 business days after receipt by
// the board or its designee of a written request from the parcel owner"；合同在同条记录清单里
// （"any management agreement, lease, or other contract"）。公寓归 §718.111(12)，这里不写天数。
import { isRenter, homeKind } from "@/lib/fretgone/features/home-kind";
import { sitsOnBoard } from "@/workers/gmail/resident-notice.mjs";
import { stateNamed } from "./states";

export type HandOff = { id: "records"; line: string; inCart: string };

const ASSOCIATION = /\b(hoa|h\.o\.a|poa|coa|association|condo(minium)?|board|townho\w+|subdivision|management company|property manager)\b|协会|董事会|业委会|物业|公寓/i;
/** 他自己就是董事或物业：记录本来就在手里。 */
const INSIDER = /\b(?:i am|i'?m|as) (?:an? |the )?(?:board member|director|(?:hoa |board )?president|treasurer|secretary|property manager|community manager)\b|我是(董事|会长|主席|物业|经理)|\bI(?:['’]m| am)?\s*(?:currently |also |now )?on (?:an?|the|my|our) [\w ]{0,24}board\b|\bjoined (?:a|the) board\b|\b(?:I(?:['’]m| am)) (?:on the ARC|an? ARC member)\b/i;

const CONTRACT = /\bmanagement (?:company(?:['’]s)? )?(?:contract|agreement)\b|\bcontract (?:with|for) (?:the |your )?(?:management|manager)\b|\bmanager(?:['’]s)? contract\b|(物业|管理公司)(的)?合同/i;
const GOVERNING = /\b(?:declaration|cc&rs?|covenants|bylaws|governing documents)\b|章程|细则/i;
/** 这句话是在向他要那份文件里的内容，或者说结论取决于它。 */
const HINGES = /\bdepends? (?:on|upon)\b|\b(?:i )?(?:have not|haven'?t|hasn'?t been) (?:seen|read|checked)\b|\bcheck (?:the|your)\b|\blook at (?:the|your|that)\b|\bdo (?:you|your)\b[^?]*\?|\bdoes (?:the|your)\b[^?]*\?|\bwhat (?:do|does) (?:the|your)\b[^?]*\?|\byou(?:'ll)? need to (?:see|read|check)\b|取决于|要看|看一下|我没看过|[吗么呢][？?]/i;
/** 他说自己读过、手上有。 */
const HAVE_GOVERNING = /\bI(?:'ve| have)? (?:actually )?(?:read|have|got|checked|looked (?:at|through))\b[^.?!\n]{0,40}\b(?:declaration|cc&rs?|covenants|bylaws|governing documents|them|it)\b|我(看过|读过|有)(章程|细则)/i;
const HAVE_CONTRACT = /\bI(?:'ve| have)? (?:read|have|got|seen|checked)\b[^.?!\n]{0,40}\b(?:management )?contract\b|我(看过|读过|有)(物业|管理公司)?合同/i;

const sentences = (s: string) => s.split(/(?<=[.!?。！？])\s*|\n+/);
const MARK = /ask for it in writing|书面向协会要/;

export function recordsHandoff(reply: string, o: { theirs: string; earlier: string[]; drafted: string[]; readThem?: string }): HandOff | null {
  const said = o.theirs;
  if (!ASSOCIATION.test(said) || isRenter(said) || INSIDER.test(said) || sitsOnBoard(said) || o.drafted.includes("records")) return null;
  if ([reply, ...o.earlier].some((t) => MARK.test(t))) return null;
  const about = sentences(reply).filter((s) => HINGES.test(s));
  const contract = about.some((s) => CONTRACT.test(s)) && !HAVE_CONTRACT.test(said);
  const governing = about.some((s) => GOVERNING.test(s)) && !HAVE_GOVERNING.test(said) && !/nuisance|annoy|滋扰|妨害/i.test(about.join(" "));
  if (!contract && !governing) return null;
  const zh = /[\u4e00-\u9fff]/.test(said);
  const states = stateNamed(said).map((s) => s.toLowerCase());
  const florida = states.length === 1 && states[0] === "florida" && homeKind(said) !== "condo";
  const what = contract ? (zh ? "物业合同" : "the management contract") : zh ? "章程和细则" : "the declaration and rules";
  const line = zh
    ? `手上没有${what}也不用猜：业主可以书面向协会要。${florida ? "佛州的业主协会收到书面要求后，十个营业日内要让业主看到记录（Fla. Stat. §720.303(5)）。" : ""}`
    : `If you don't have ${what} in front of you, you don't have to guess: ask for it in writing.${florida ? " In Florida a homeowners association must make its records available within 10 business days after it receives an owner's written request (Fla. Stat. §720.303(5))." : ""}`;
  return { id: "records", line, inCart: zh ? "车里那张要记录的卡替你写这封信。" : "The records request in your cart writes it for you." };
}
