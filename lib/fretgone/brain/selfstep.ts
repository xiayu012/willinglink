// 团队测试开关（2026-12-24 jimmy：“自己给自己发这句话都行了”）：第一轮答完没出信，代码在同一次请求里替用户追加一轮。
// 只有带 team 标记、test、bare、selfstep 的请求走这里（route.ts），真用户不变。
import { leftOut } from "./applies";
import { letterDone, type talk } from "./brain";
import { footer, sentences } from "./cited";
import { LETTER_STARTS } from "./own-letter";
import { SELF_LINE } from "./own-words";
import { rowsLetter } from "./rows-letter";

export { SELF_LINE };

type Reply = NonNullable<Awaited<ReturnType<typeof talk>>>;

/** 全大写标题的联名书（“PETITION TO CALL …”）没有称呼，也算写出来了。 */
const PETITION = /^[ \t>*#]*(?:[A-Z]+ )?PETITION\b/m;

/** 回话里已经是一封成段的信：有称呼、抬头（To: / Re:）、主题行或联名书标题，并且有落款或够长。 */
export const holdsLetter = (text: string) => (LETTER_STARTS.test(text) || PETITION.test(text)) && (/^\s*(?:sincerely|thank you|thanks|regards|best|respectfully)\b[,.]?\s*$/im.test(text) || text.length > 500);

/** 缺了就写不了的问题：以问句收尾，而且这一轮没读过法条。 */
const stillAsking = (r: Reply) => /[?？]["'”’）)]*\s*$/.test(r.text.trim()) && !r.steps.some((s) => s.startsWith("read_law:"));

export const needsStep = (r: Reply) => !letterDone(r.steps, r.drafts) && !holdsLetter(r.text) && !stillAsking(r);

// 拼两段回话（2026-12-24 线上 5 帖：固定句出现两遍、开头一句重复、第一段说“信还没写”而第二段就是信）。
// 只删逐字相同的和过时的固定句，一个字不改写。
const NOTES = [true, false].flatMap((zh) => [leftOut(zh), footer(zh, true, false), footer(zh, false, true), footer(zh, true, true)]);
const NOT_WRITTEN = /[ \t]*(?:"[^"\n]*" is in your cart below; that letter is not written yet\.|「[^」\n]*」在下面的购物车里，这封信还没写。)/g;
const LIST_ITEM = /^\s*(?:[-•]|\d+[.)])\s+/;
/** 一行里的整句；列表项整条算一个。 */
const units = (line: string) => (LIST_ITEM.test(line) ? [line] : sentences(line));
const tidy = (t: string) => t.replace(/[ \t]+$/gm, "").replace(/\n{3,}/g, "\n\n").trim();

export function joinReplies(first: string, second: string): string {
  const notes = NOTES.filter((n) => first.includes(n) || second.includes(n));
  const bare = (t: string) => tidy(notes.reduce((x, n) => x.replaceAll(n, ""), t));
  const a = bare(holdsLetter(second) ? first.replace(NOT_WRITTEN, "") : first);
  const b = bare(second);
  const said = new Set(a.split("\n").flatMap(units).map((u) => u.trim()).filter(Boolean));
  // 信的正文一个字不动：里面少一句，寄出去就缺一句。只在信前面的话里去重。
  const at = b.match(LETTER_STARTS)?.index ?? b.length;
  const lead = b.slice(0, at).split("\n").map((line) => {
    if (!line.trim()) return line;
    const kept = units(line).filter((u) => !said.has(u.trim()));
    return kept.length ? kept.join("").trimStart() : null;
  }).filter((l) => l !== null).join("\n");
  return tidy([a, [tidy(lead), b.slice(at).trim()].filter(Boolean).join("\n\n"), ...notes].filter(Boolean).join("\n\n"));
}

/** 同一个时机，换成填表写信（rows-letter.ts）：代码核过的信接在回话后面。 */
export async function rowsStep(first: Reply, words: string, write = rowsLetter): Promise<Reply> {
  if (!needsStep(first)) return first;
  const got = await write(words, (first.lawPassages ?? []).map((p) => p.text).join("\n"));
  const usd = first.usd + got.usd;
  if (!got.block) return { ...first, usd, steps: [...first.steps, "rows:none"] };
  first.state.messages.push({ role: "assistant", content: got.block });
  return { ...first, usd, text: joinReplies(first.text, got.block), steps: [...first.steps, `rows:${got.kept}/${got.dropped}`] };
}

export async function selfstep(first: Reply, again: (state: Reply["state"], line: string) => Promise<Reply | null>): Promise<Reply> {
  if (!needsStep(first)) return first;
  const second = await again(first.state, SELF_LINE);
  // 第二轮没答上：第一轮照样给人。
  if (!second) return { ...first, steps: [...first.steps, "selfstep:failed"] };
  const offers = [...(first.offers ?? []), ...(second.offers ?? []).filter((o) => !(first.offers ?? []).some((x) => x.id === o.id))];
  // 两轮的读入量加在一起报。
  const timing = first.timing && second.timing ? { ...first.timing, tools: [...first.timing.tools, ...second.timing.tools], cacheRead: (first.timing.cacheRead ?? 0) + (second.timing.cacheRead ?? 0), cacheWrite: (first.timing.cacheWrite ?? 0) + (second.timing.cacheWrite ?? 0), fresh: (first.timing.fresh ?? 0) + (second.timing.fresh ?? 0), out: (first.timing.out ?? 0) + (second.timing.out ?? 0), totalMs: (first.timing.totalMs ?? 0) + (second.timing.totalMs ?? 0) } : (second.timing ?? first.timing);
  return { ...second, text: joinReplies(first.text, second.text), offer: second.offer ?? first.offer, offers, steps: [...first.steps, "selfstep", ...second.steps], usd: first.usd + second.usd, law: [first.law, second.law].filter(Boolean).join("\n"), timing, ...(first.redone || second.redone ? { redone: true } : {}), ...(first.lawPassages || second.lawPassages ? { lawPassages: [...new Map([...(first.lawPassages ?? []), ...(second.lawPassages ?? [])].map((p) => [p.text, p])).values()] } : {}) };
}
