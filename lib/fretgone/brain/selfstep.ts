// 团队测试开关（2026-12-24 jimmy：“自己给自己发这句话都行了”）：第一轮答完没出信，代码在同一次请求里替用户追加一轮。
// 只有带 team 标记、test、bare、selfstep 的请求走这里（route.ts），真用户不变。
import { leftOut } from "./applies";
import { letterDone, type talk } from "./brain";
import { footer, sentences } from "./cited";
import { letterAt, LETTER_STARTS } from "./own-letter";
import { toOpen } from "./open-book";
import { toOffice } from "./own-place";
import { personTurns, SELF_LINE, selfLineFor } from "./own-words";

export { SELF_LINE };

type Reply = NonNullable<Awaited<ReturnType<typeof talk>>>;

/** 全大写标题的联名书（“PETITION TO CALL …”）没有称呼，也算写出来了。 */
const PETITION = /^[ \t>*#]*(?:[A-Z]+ )?PETITION\b/m;

/** 回话里已经是一封成段的信：有称呼、抬头（To: / Re:）、主题行或联名书标题，并且有落款或够长。 */
export const holdsLetter = (text: string) => (LETTER_STARTS.test(text) || PETITION.test(text)) && (/^\s*(?:sincerely|thank you|thanks|regards|best|respectfully)\b[,.]?\s*$/im.test(text) || text.length > 500);

/** 事情还没说清，先问他：以问句收尾，没读过法条，也没认出是哪一类事（一样功能都没递）。
 *  已经递了功能就是认出来了，问句照留，信也照写：不知道的事信里会绕开（no-blanks.ts）。
 *  2026-12-26：他明说“帮我写信给董事会”，8 次里有 1 次只反问一句、没给信。 */
/** 已经答了一大段的，末尾问一句不算“还没说清”（2026-12-26 斧头案：答得很全，只因没递功能、最后问在哪个州，信就没写）。 */
const brief = (t: string) => t.trim().length < (/[\u4e00-\u9fff]/.test(t) ? 160 : 420);
const stillAsking = (r: Reply) => brief(r.text) && !r.offers?.length && /[?？]["'”’）)]*\s*$/.test(r.text.trim()) && !r.steps.some((s) => s.startsWith("read_law:"));

export const needsStep = (r: Reply) => !letterDone(r.steps, r.drafts) && !holdsLetter(r.text) && !stillAsking(r);

// 拼两段回话（2026-12-24 线上 5 帖：固定句出现两遍、开头一句重复、第一段说“信还没写”而第二段就是信）。
// 只删逐字相同的和过时的固定句，一个字不改写。
const NOTES = [true, false].flatMap((zh) => [leftOut(zh), footer(zh, true, false), footer(zh, false, true), footer(zh, true, true)]);
// 信写出来了，“这封信还没写”就过时了；只拿掉这半句，前半句留着（2026-12-26 读帖六号：整句删掉，下面那张清单没了头）。
const NOT_WRITTEN = /(?<="[^"\n]{0,160}" is in your cart below); that letter is not written yet|(?<=「[^」\n]{0,80}」在下面的购物车里)，这封信还没写/g;

// 第一轮说“写之前先问”“告诉我后我再写”，第二轮把信接在下面，这些话就成了假的（读帖六号 51–99 条里 16 条）。
// 问题本身留着（答了能把信改准），只拿掉“还没写”的那层意思。
const NOT_YET: [RegExp, string][] = [
  [/\bShould I (?:write|draft) (?:it|the letter|that)[^.?!\n]*\?[ \t]*/gi, ""],
  [/(?:^|(?<=[.!?] ))(?:Start it there|Tell me [^.\n]*?),? and (?:it|I) will (?:write|draft) [^.\n]*\.[ \t]*/gim, ""],
  [/\b(?:One question )?before I (?:draft|write|finish) (?:it|the letter)\s*[:,]\s*/gi, ""],
  [/(?:在(?:我)?(?:起草|草拟|生成|写)信?之前|在开始之前|开始前)，?(?:我)?(?:需要|要|想)?(?:先)?(?:确认|知道)一件事[:：]/g, "还有一件事要确认："],
  [/我还需要一个信息才能写信[:：]/g, "还有一件事要确认："],
  [/(?<=^|[。！？\n])[^。！？\n]{0,30}(?:告诉我|回答)[^。！？\n]{0,12}(?:后，?我(?:再|就)|，我(?:就|再))[^。！？\n]{0,8}写[^。！？\n]{0,6}。/g, ""],
];
const already = (talk: string) => NOT_YET.reduce((t, [re, to]) => t.replace(re, to), talk).replace(/(^|\n)([ \t]*)([a-z])/g, (_, a: string, b: string, c: string) => a + b + c.toUpperCase());

/** 他问的是中文、信是英文的：说一声（读帖六号 12 条一个字没交代）。 */
export const IN_ENGLISH = "下面这封信是英文的，寄出去就用英文。";
const LIST_ITEM = /^\s*(?:[-•]|\d+[.)])\s+/;
/** 一行里的整句；列表项整条算一个。 */
const units = (line: string) => (LIST_ITEM.test(line) ? [line] : sentences(line));
const tidy = (t: string) => t.replace(/[ \t]+$/gm, "").replace(/\n{3,}/g, "\n\n").trim();

export function joinReplies(first: string, second: string): string {
  const notes = NOTES.filter((n) => first.includes(n) || second.includes(n));
  const bare = (t: string) => tidy(notes.reduce((x, n) => x.replaceAll(n, ""), t));
  const a = bare(holdsLetter(second) ? already(first.replace(NOT_WRITTEN, "")) : first);
  const b = bare(second);
  const said = new Set(a.split("\n").flatMap(units).map((u) => u.trim()).filter(Boolean));
  // 信的正文一个字不动：里面少一句，寄出去就缺一句。只在信前面的话里去重。
  const at = b.match(LETTER_STARTS)?.index ?? b.length;
  const lead = b.slice(0, at).split("\n").map((line) => {
    if (!line.trim()) return line;
    const kept = units(line).filter((u) => !said.has(u.trim()));
    return kept.length ? kept.join("").trimStart() : null;
  }).filter((l) => l !== null).join("\n");
  const zh = /[\u4e00-\u9fff]/;
  const note = holdsLetter(second) && zh.test(a) && !zh.test(b) && !/英文/.test(a) ? IN_ENGLISH : "";
  return tidy([a, note, [tidy(lead), b.slice(at).trim()].filter(Boolean).join("\n\n"), ...notes].filter(Boolean).join("\n\n"));
}

/** 第二轮只取那封信（带抬头和主题行）；认不出信就是空的。 */
export function onlyLetter(text: string): string {
  const at = letterAt(text);
  return at ? text.slice(at[0], at[1]).trim() : "";
}

/** 先答、再写信（2026-12-25 jimmy 截图：他问“怎么确认钱用对了”，开口是“你要的是一封信”）。
 *  那一句跟他的话一起发时，提问被当成要信；所以第一轮只看他自己的话，第二轮才说那一句，而且只取信，它别的话不要。
 *  第二轮没写出信：第一轮的回答照旧，不接半截话。 */
export async function selfstep(first: Reply, again: (state: Reply["state"], line: string, open: string[]) => Promise<Reply | null>): Promise<Reply> {
  if (!needsStep(first)) return first;
  // 会话存一份原样的：没写出信时从同一个地方再来一次（2026-12-26：明说要信，6 次里有 1 次第二轮没写出信）。只多试一次。
  const from = structuredClone(first.state);
  const opened = toOpen(first.offers), line = selfLineFor(String(personTurns(first.state.messages).at(-1)?.content ?? ""));
  let second = await again(first.state, line, opened);
  const missed = (r: Reply | null) => Boolean(r) && !onlyLetter(r!.text) && !letterDone(r!.steps, r!.drafts);
  // 常常到写信这一轮才挑出第二个功能，那时已经来不及翻开（2026-12-26 斧头案线上六次只翻开一次）：挑齐了再写一次，这次翻开。
  const late = opened.length || !second ? [] : toOpen([...new Map([...(first.offers ?? []), ...(second.offers ?? [])].map((o) => [o.id, o])).values()]);
  if (missed(second) || late.length) {
    const had = second?.offers ?? [];
    const more = await again(from, line, late.length ? late : opened);
    // 重写那次没再递的功能，前一次递过的留着。
    if (more && !missed(more)) second = { ...more, offers: [...(more.offers ?? []), ...had.filter((o) => !(more.offers ?? []).some((x) => x.id === o.id))], usd: more.usd + second!.usd, steps: ["selfstep:again", ...more.steps] };
    else if (more) second = { ...second!, usd: second!.usd + more.usd };
  }
  // 第二轮没答上：第一轮照样给人。
  if (!second) return { ...first, steps: [...first.steps, "selfstep:failed"] };
  const wrote = onlyLetter(second.text);
  const court = [...(first.offers ?? []), ...(second.offers ?? [])].some((o) => o.id === "harassment-order");
  const letter = court && !toOffice(wrote) ? "" : wrote;
  if (wrote && !letter) return { ...first, steps: [...first.steps, "selfstep:not-to-him"], usd: first.usd + second.usd };
  if (!letter && !letterDone(second.steps, second.drafts)) return { ...first, steps: [...first.steps, `selfstep:no-letter ${second.text.replace(/\s+/g, " ").slice(0, 160)}`, ...second.steps.filter((x) => !/^size:/.test(x)).map((x) => `selfstep:did ${x.slice(0, 90)}`)], usd: first.usd + second.usd };
  // 会话里也只留信：它那段没给人看过的话留着，下一轮会当自己说过。
  const last = second.state.messages.at(-1);
  if (letter && last?.role === "assistant") second.state.messages[second.state.messages.length - 1] = { ...last, content: letter };
  const offers = [...(first.offers ?? []), ...(second.offers ?? []).filter((o) => !(first.offers ?? []).some((x) => x.id === o.id))];
  // 两轮的读入量加在一起报。
  const timing = first.timing && second.timing ? { ...first.timing, tools: [...first.timing.tools, ...second.timing.tools], cacheRead: (first.timing.cacheRead ?? 0) + (second.timing.cacheRead ?? 0), cacheWrite: (first.timing.cacheWrite ?? 0) + (second.timing.cacheWrite ?? 0), fresh: (first.timing.fresh ?? 0) + (second.timing.fresh ?? 0), out: (first.timing.out ?? 0) + (second.timing.out ?? 0), totalMs: (first.timing.totalMs ?? 0) + (second.timing.totalMs ?? 0) } : (second.timing ?? first.timing);
  return { ...second, text: joinReplies(first.text, letter || second.text), offer: second.offer ?? first.offer, offers, steps: [...first.steps, "selfstep", ...second.steps], usd: first.usd + second.usd, law: [first.law, second.law].filter(Boolean).join("\n"), timing, ...(first.redone || second.redone ? { redone: true } : {}), ...(first.lawPassages || second.lawPassages ? { lawPassages: [...new Map([...(first.lawPassages ?? []), ...(second.lawPassages ?? [])].map((p) => [p.text, p])).values()] } : {}) };
}
