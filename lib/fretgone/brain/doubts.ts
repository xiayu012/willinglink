// 聊天那条路上回话和信写好以后，代码只看、不改（jimmy 2026-12-28）：看着可疑的列出来，交回给同一个 AI、同一段对话，由它自己改一次。
// 原来有二十来步各改各的，删句子的没有一步看过整段对话：他说过的事被删，换的话读不通，还告诉他“您没说过”。
// 改过还可疑的留着，列在信旁边请他核对。判断模型一回合最多问两次：看草稿一次，改出来的新句子一次。
import { misapplied } from "./applies";
import { FROM_US } from "./chat-model";
import { citations, durations, sentences, unreadRefs } from "./cited";
import { type Doubt, doubtKey, letterDoubts, letterSentences, zhNumber } from "./letter-gate";
import { judgeSentences, type Verdict } from "./letter-judge";
import { unsaidDuesStop, unsaidPromise } from "./letter-promises";
import { sigLine } from "./letter-shorten";
import { blanksToFill } from "./no-blanks";
import { type Letter, sameLetter } from "./letter-boxes";
import { MOST_LETTER, ownLetter, sealLetter } from "./own-letter";

export const whole = (x: { subject?: string; text?: string }) => `Subject: ${String(x.subject ?? "").replace(/\s+/g, " ").trim().slice(0, 200)}\n\n${String(x.text ?? "").trim().replace(/^\s*subject:[^\n]*\n+/i, "").slice(0, MOST_LETTER)}`;

type Seen = { reply: string; letters: Letter[]; /** 它写上表、写进法院材料的话（case-file.ts sworn）：本人要签字担保。 */ papers: string[]; /** 整段来往（chat-state.ts exchange）。 */ talk: string; /** 他的话；own 不含对方的回信。 */ words: string; own: string; /** 读到过的法条原文；found 连搜网摘要在内的一切。 */ law: string; found: string; /** 这一回没信可看时，问不问“叫他写信、信却没写”。 */ mayMiss: boolean; now: Date };
export type Look = { /** 交回给它看的。 */ doubts: string[]; /** 信里请他核对的句子。 */ check: string[]; /** 表和材料里的。 */ onPaper: string[]; /** 没读到原文的条号和期限。 */ law: string[]; /** 信里剩下的空。 */ blanks: string[]; /** 判断模型没答上。 */ unchecked: boolean; usd: number; asked: Set<string>; verdict: Verdict };

const OWN_PAPERS = /CC&Rs?|bylaws?|declaration|covenants?|章程|公约/i, LAW = /\b(?:laws?|statutes?|act|code)\b|§|法律|法规|法条|条文|依法/i;
/** 请求和称呼不是在说一件事，判断模型有时也当成他没说过。 */
const ASKS = /^\W*(?:please|dear|to the|thank)\b/i;
/** “这部法不管您”这种话，提的正是别人那部法。 */
const DENIES = /(?:\bnot\b|n['’]t\b)[^.]{0,40}\b(?:appl|cover|govern)|不适用|不管|管不/i;
/** “提前五天”和“5 days”、“two weeks”和“14 天”是同一个长短。 */
const plainSpans = (t: string) => t.replace(/[一二两三四五六七八九十]{1,3}(?=\s*(?:个?(?:工作日|星期|月)|天|周|小时))/g, (x) => ` ${zhNumber(x)}`).replace(/\ban? (?=(?:day|week|month|year)\b)/gi, "1 ").replace(/\b(\d{1,3})(?:st|nd|rd|th)(?= (?:business |calendar )?(?:day|week|month|year)\b)/gi, "$1");
const spansIn = (t: string) => durations(plainSpans(t)).map(({ said, key }) => { const [n, unit] = key.split(" "); return { said, key: unit === "week" ? `${Number(n) * 7} day` : unit === "year" ? `${Number(n) * 12} month` : key }; });
/** 这一句里讲法律、又没读到过的条号和期限。 */
function unreadIn(s: string, read: string, spans: Set<string>): string[] {
  const own = OWN_PAPERS.test(s), refs = unreadRefs(s, read).filter((r) => !(own && /^(?:Section|Sec\.)/i.test(r.said))).map((r) => r.said);
  return [...refs, ...(LAW.test(s) || citations(s).length ? spansIn(s).filter((d) => !spans.has(d.key)).map((d) => d.said) : [])];
}

const MISSING = "The reply tells this person to write, email or send a letter, request or complaint to someone who can receive it, and the conversation does not show a letter written for that. Phoning, police, seeing a lawyer, finding a document, sending something to this website, and filing an official form do not count.";
const OFFERS = "The reply offers to write a letter, or asks whether to write it, and that same letter is already written below the reply.";
const FILLS = (blanks: string[]) => `The reply asks the person to fill in something in the letter other than their own name, unit and signature${blanks.length ? ` and these: ${blanks.join(", ")}` : ""}.`;
const NOT_READ = (s: string) => `Sentence in the reply: "${s}"\nThis sentence only says that the text of a law was not found, not read or not checked.`;

/** 看一遍，一个字不改。before：看草稿那一遍的结果，它问过的句子不再问。 */
export async function look({ reply, letters, papers, talk, words, own, law, found, mayMiss, now }: Seen, before?: Look, judge = judgeSentences): Promise<Look> {
  const sealed = letters.map((x) => sealLetter(whole(x), x.to)), sheet = papers.length ? [sealLetter(`Subject: form\n\n${papers.join("\n")}`)] : [];
  const body = new Set(letterSentences(sealed.join("\n\n"))), lines = [...new Set([...body, ...letterSentences(sheet.join("\n"))])];
  // 对方机关的地址、电话是查来的，法条里写的数目是读来的，不用他说过。
  const inText = (text: string, what: string) => { const at = text.indexOf(what); return at >= 0 && !/^[,.]?\d/.test(text.slice(at + what.length)); };
  const places = letterDoubts([...sealed, ...sheet], words, "", own, now).filter((d) => !(/address|phone/.test(d.kind) ? found.includes(d.what) : /amount|date/.test(d.kind) && inText(law, d.what) && (citations(d.sentence).length || !/\b(?:I|me|my|we|us|our)\b/i.test(d.sentence))));
  const facts: Doubt[] = [...places, ...lines.filter((s) => unsaidDuesStop(s, words)).map((sentence) => ({ kind: "dues" as const, what: "", sentence }))];
  const blanks = [...new Set(letters.flatMap((x) => blanksToFill(x.subject, x.text.split("\n").filter((l) => !sigLine(l)).join("\n")).map((b) => b.blank)))];
  const spans = new Set(spansIn(`${found}\n${words}`).map((d) => d.key));
  const unread = (list: string[], read: string) => list.map((s) => ({ s: s.trim(), what: unreadIn(s, read, spans) })).filter((x) => x.what.length);
  const inLetter = unread(lines.filter((s) => !ASKS.test(s) || citations(s).length), law), inReply = unread(sentences(reply), found);

  const asked = before?.asked ?? new Set<string>(), fresh = lines.filter((s) => !asked.has(s)), open = facts.filter((d) => !asked.has(doubtKey(d)));
  const about = before ? [] : letters.length ? [OFFERS, FILLS(blanks)] : mayMiss ? [MISSING] : [], also = [...about, ...inReply.map((x) => NOT_READ(x.s))];
  const v = await judge(`${talk}${also.length ? `\n\nWhat our AI is about to say:\n${reply}${letters.map((x) => `\n\nA letter shown below that reply: to ${x.to}, subject "${x.subject}".`).join("")}` : ""}`, fresh, { doubts: open, now, both: true, also });
  const verdict: Verdict = { ...v, flagged: new Set([...(before?.verdict.flagged ?? []), ...v.flagged]), unsaid: new Set([...(before?.verdict.unsaid ?? []), ...(v.unsaid ?? [])]) };
  const told = inReply.filter((_, i) => !v.also?.[about.length + i]);

  const lies = lines.filter((s) => verdict.flagged.has(s) && !ASKS.test(s)), missing = facts.filter((d) => verdict.unsaid!.has(doubtKey(d)));
  const others = [...lines, ...sentences(reply).map((s) => s.trim())].filter((s) => misapplied(s, words) && !DENIES.test(s));
  const quote = (s: string) => `"${s.slice(0, 300)}"`, what = (d: Doubt) => (d.kind === "dues" ? "that they stop paying dues" : d.kind === "evidence" ? `that they have ${d.what}` : `the ${d.kind} ${d.what}`);
  const where = (s: string) => (body.has(s) ? "The letter" : "The form"), onSheet = lines.some((s) => !body.has(s) && (lies.includes(s) || missing.some((d) => d.sentence === s) || inLetter.some((x) => x.s === s)));
  const doubts = [
    ...[...new Set([...lies, ...missing.map((d) => d.sentence)])].map((s) => { const parts = missing.filter((d) => d.sentence === s).map(what); return `${where(s)} says ${quote(s)} ${parts.length ? `I did not find that they told you ${parts.join(", or ")}.` : "I did not find that they told you this."}`; }),
    ...inLetter.map((x) => `${where(x.s)} says ${quote(x.s)} You have not read the law text for ${x.what.join(", ")} in this conversation.`),
    ...told.map((x) => `Your reply says ${quote(x.s)} You have not read the law text for ${x.what.join(", ")} in this conversation.`),
    ...others.map((s) => `${quote(s)} This may be a law for another kind of home than theirs.`),
    ...(v.also?.[0] && about[0] === MISSING ? ["Your reply tells them to write to someone, and no letter for it is written."] : []),
    ...(v.also?.[0] && about[0] === OFFERS ? ["Your reply offers to write a letter that is already written and shown below it."] : []),
    ...(v.also?.[1] && about[1] ? ["Your reply asks them to fill in something that is not blank in the letter."] : []),
    ...(onSheet ? ["The person signs the form as true. To correct it, call fill_form again with that fact whole, as it should read: here it replaces what the fact says now, and an empty one takes it out."] : []),
    ...(blanks.length ? [`The letter still has these blanks: ${blanks.join(", ")}. What they already told you belongs in the letter; for what only they know, leave the blank. A line under your reply names the blanks that stay.`] : []),
  ];
  const listed = lines.filter((s) => lies.includes(s) || missing.some((d) => d.sentence === s) || inLetter.some((x) => x.s === s) || others.includes(s) || (body.has(s) && unsaidPromise(s, words)));
  return { doubts, check: listed.filter((s) => body.has(s)), onPaper: listed.filter((s) => !body.has(s)), law: [...new Set([...inLetter, ...told].flatMap((x) => x.what))], blanks, unchecked: lines.length > 0 && !v.ok, usd: v.usd, asked: v.ok ? new Set([...asked, ...lines, ...facts.map(doubtKey)]) : asked, verdict };
}

/** 交回给它的那一条。 */
export const correction = (doubts: string[], beside: string[] = []) => `${FROM_US} What you give now replaces your last reply and letter on the person's screen. First check these doubts against the conversation:\n${[...new Set(doubts)].slice(0, 14).map((x) => `- ${x}`).join("\n")}\nThey are only doubts: keep what the person said in any words and what follows from it, and correct the rest. Do not ask the person to confirm these points. Then give your whole reply again, and every letter again with write_letter, the way the person should read them. They keep only that, so do not mention this check or the earlier version.${beside.length ? ` Next to your reply they already see ${beside.join("; ")}: no need to repeat those.` : ""}`;

/** 还没读到原文的、信里还空着的，由代码照实说；它自己已经说了哪几格的不重复。 */
export function plainly({ law, blanks, onPaper }: Pick<Look, "law" | "blanks" | "onPaper">, reply: string, zh: boolean): string[] {
  // 它自己讲空着什么的那几句里，每一格都点到了，就不再说一遍。
  const names = blanks.map((b) => b.slice(1, -1)), told = sentences(reply).filter((s) => /\bblanks?\b|\bfill|\bbracket|空|填/i.test(s)).join(" ").toLowerCase();
  const left = names.every((b) => (b.toLowerCase().match(/[\p{L}\p{N}]{3,}/gu) ?? []).every((w) => w === "your" || told.includes(w))) ? [] : names;
  return [
    ...(onPaper.length ? [`${zh ? "表和材料里这几句您没有跟我们说过，签字前请核对，不对的请改掉：" : "You did not tell us these lines on the form. Check them before you sign, and change any that are not true:"}\n${onPaper.map((s) => `- ${s}`).join("\n")}`] : []),
    ...(law.length ? [zh ? `${law.join("、")}：这里的法条原文我没有读到，用之前请先核对。` : `I have not read the law text behind ${law.join(", ")}. Check it before you rely on it.`] : []),
    ...(left.length ? [zh ? `信里还有只有您知道的几处空着：${left.join("、")}。` : `Still blank in the letter, for you to fill in: ${left.join(", ")}.`] : []),
  ];
}

/** 改过的信顶掉草稿里的那一封：先照主题和收信人认，再照收信人，再照主题里的字。它没再交的那封照旧留着，不许丢。moved：草稿那封换成了哪封。 */
export function swapIn(drafts: Letter[], now: Letter[]): { letters: Letter[]; moved: Map<string, string> } {
  const words = (t: string) => new Set(t.toLowerCase().match(/[\p{L}\p{N}]{4,}/gu) ?? []), share = (a: string, b: string, most: number) => { const [x, y] = [words(a), words(b)], n = [...x].filter((w) => y.has(w)).length; return n > 0 && n >= Math.min(x.size, y.size) * most; };
  const moved = new Map<string, string>(), free = [...now];
  for (const same of [sameLetter, (a: Letter, b: Letter) => share(a.to, b.to, 0.5), (a: Letter, b: Letter) => share(a.subject, b.subject, 0.5)]) for (const d of drafts) {
    const at = moved.has(d.id) ? -1 : free.findIndex((n) => same(d, n));
    if (at >= 0) moved.set(d.id, free.splice(at, 1)[0].id);
  }
  return { letters: [...drafts.filter((d) => !moved.has(d.id)), ...now], moved };
}
/** 信直接写在话里、没交上来。 */
export const inWords = (reply: string) => Boolean(ownLetter(reply));
