// “已经放了一封信”必须真有那封信（2026-12-24 二十帖第 57 条：997zis、1j4a6df、1nhrp7g、1n5voi1
// 回话说“I've put a letter in your cart / put in a request”，车里只有功能卡，信一个字没写）。
// 用代码认这种句子：没有对应草稿就换成实话，不靠提示词劝。
import { letterOrHead } from "./letter-gate";
import { ownLetter } from "./own-letter";

export type Card = { id: string; title: string; zh?: { title: string } };
export type Written = { id: string; body?: string; missing: string[] };

// 哪句在说“写好了、放进车了”“我发出去了”由判断模型认（outlet.ts 的两句问话，2026-12-24 jimmy：全面换掉认句子的正则）。
export type Claim = "written" | "sent";
/** 判断模型认出的句子（去掉首尾空白）。own：这一轮回话里有自写信。 */
export type Claims = { sent: ReadonlySet<string>; written: ReadonlySet<string>; own?: boolean };
const NONE: Claims = { sent: new Set(), written: new Set() };
export function claimOf(sentence: string, judged: Claims = NONE): Claim | undefined {
  if (judged.sent.has(sentence.trim())) return "sent";
  if (judged.written.has(sentence.trim())) return "written";
}

const LINK_PAGES = new Set(["petition", "ask-owners"]);

export const split = (text: string) => text.split(/(?<=[.!?])(?=\s)|(?<=[。！？\n])/);
const COMMON = new Set(["letter", "request", "your", "board", "association", "written", "owner", "owners", "that", "with", "from", "about", "before"]);
const wordsOf = (s: string) => new Set((s.toLowerCase().replace(/polic(?:y|ies)\b/g, "insurance").match(/[a-z]{4,}/g) ?? []).map((w) => w.replace(/(?:ies)$/, "y").replace(/s$/, "")).filter((w) => !COMMON.has(w)));

/** 这一句说的是车里哪一样：按标题和编号里的词认，认不出就是泛指。 */
function meant(sentence: string, cards: Card[]) {
  const said = wordsOf(sentence);
  let best: Card | undefined, most = 0;
  for (const c of cards) {
    const zh = c.zh?.title && sentence.includes(c.zh.title) ? 5 : 0;
    const n = zh + [...wordsOf(`${c.title} ${c.id.replace(/-/g, " ")}`)].filter((w) => said.has(w)).length;
    if (n > most) [best, most] = [c, n];
  }
  return best;
}

/** 和 letterDone 同一个标准：屏幕上出得来信就算。 */
const complete = (d: Written) => Boolean(d.body) || !d.missing.length;

/** 没有草稿撑着的那些句子。 */
export function unbacked(reply: string, cards: Card[], drafts: Written[], passedOn = false, judged: Claims = NONE) {
  // 回话里自己写的信也是真信。
  const own = judged.own ?? Boolean(ownLetter(reply));
  return split(reply).flatMap((s) => {
    const claim = claimOf(s, judged);
    if (!claim || (claim === "sent" && passedOn)) return [];
    const card = meant(s, cards);
    const backed = claim === "written" && (own || (card ? drafts.some((d) => d.id === card.id && complete(d)) : drafts.some(complete)));
    return backed ? [] : [{ sentence: s, claim, card: card ?? cards[0] }];
  });
}

/** 发出去之前：说过头的句子换成实话。 */
export function honest(reply: string, cards: Card[], drafts: Written[], passedOn = false, keepLetter = false, judged: Claims = NONE): string {
  judged = { ...judged, own: judged.own ?? Boolean(ownLetter(reply)) };
  // 没有要换的句子就一个字不动。
  if (!unbacked(reply, cards, drafts, passedOn, judged).length) return reply;
  // keepLetter 只在瘦身测试里开，真用户照旧。
  // 回话里自己写的信原样留着：信里“我发过邮件”是业主在说话（2026-12-24 二号笔记）。只查信外面的。
  const at = keepLetter ? letterOrHead(reply) : undefined;
  if (at) {
    const outside = (t: string) => (t.trim() ? honest(t, cards, drafts, passedOn, false, judged) : "");
    return [outside(reply.slice(0, at.start)), reply.slice(at.start, at.end).trim(), outside(reply.slice(at.end))].filter(Boolean).join("\n\n");
  }
  const bad = new Map(unbacked(reply, cards, drafts, passedOn, judged).map((x) => [x.sentence, x]));
  if (!bad.size) return reply;
  const zh = /[\u4e00-\u9fff]/.test(reply);
  const used = new Set<string>();
  return split(reply).map((s) => {
    const x = bad.get(s);
    if (!x) return s;
    const lead = s.match(/^\s*/)![0];
    let line = "";
    if (x.claim === "sent") line = zh ? "现在还什么都没有发出去，发不发由你点。" : "Nothing has been sent yet; you send it yourself.";
    else if (x.card) {
      const title = (zh && x.card.zh?.title) || x.card.title;
      // 签名链接和问卷是一页链接，不是信，不说“这封信还没写”。
      line = LINK_PAGES.has(x.card.id) ? (zh ? `「${title}」在下面的购物车里。` : `"${title}" is in your cart below.`)
        : drafts.some((d) => d.id === x.card!.id && complete(d))
        ? (zh ? `「${title}」这封信已经写好。` : `The "${title}" letter is written.`)
        : (zh ? `「${title}」在下面的购物车里，这封信还没写。` : `"${title}" is in your cart below; that letter is not written yet.`);
    }
    if (!line || used.has(line)) return /\n$/.test(s) ? "\n" : "";
    used.add(line);
    return `${lead}${line}${/\n$/.test(s) ? "\n" : ""}`;
  }).join("").replace(/\n{3,}/g, "\n\n").trim();
}
