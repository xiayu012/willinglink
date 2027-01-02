// “已经放了一封信”必须真有那封信（2026-12-24 二十帖第 57 条：997zis、1j4a6df、1nhrp7g、1n5voi1
// 回话说“I've put a letter in your cart / put in a request”，车里只有功能卡，信一个字没写）。
// 用代码认这种句子：没有对应草稿就换成实话，不靠提示词劝。
import { isChinese } from "@/workers/gmail/talk-language.mjs";
import { letterOrHead } from "./letter-gate";
import { ownLetter } from "./own-letter";

export type Card = { id: string; title: string; zh?: { title: string } };
export type Written = { id: string; body?: string; missing: string[] };

// 工具说明 2027-01-02 起说“放在回答下面”，它照着那样说时一样认。
export const UNDER = "under (?:your|this|my|the) answer";
const DONE = /\bI(?:'ve|’ve| have)?\s+(?:also\s+|now\s+|already\s+|just\s+)?(?:put|added|placed|written|wrote|drafted|prepared|filed|submitted|requested|started|kept|saved)\b[^.!?\n]*\b(?:letters?|requests?|demand|notice|dispute|reply|complaint|memo|inquiry|cart|under (?:your|this|my|the) answer)\b/i;
// “The note to every home is ready on your screen”（2026-12-24 线上抽问）：中间隔着几个词、说的是 note 也算。
const READY = /\b(?:your|the)\s+(?:[\w-]+\s+){0,2}?(?:letter|request|draft|reply|notice|note)(?:\s+to\s+(?:every|all|each|the)\s+[\w-]+)?\s+(?:is|has been)\s+(?:now\s+)?(?:ready|written|drafted|on your screen)\b/i;
// “the street-parking letter is in your cart”（线上 g70lg0）：没用“我”，一样是在说信有了。
const THERE = /\bletters?\s+(?:(?:is|are)\s+(?:now\s+|already\s+)?)?in (?:your|the) cart\b/i;
// 聊天里从来不会把东西发出去（发送要他自己点），有没有草稿都不能这么说。
const SENT = /\bI(?:'ve|’ve| have)?\s+(?:also\s+|now\s+|already\s+|just\s+)?(?:sent|emailed|mailed|delivered)\b/i;
const DONE_ZH = /我(?:也|还)?(?:已经?|刚刚?)[^。！？\n]{0,20}(?:放进|放到|加进|加到|写好|写了|起草|提出|提交)[^。！？\n]{0,20}|(?:信|函|申请|通知)[^。！？\n]{0,8}(?:已经?)(?:写好|准备好|放进|加进)/;
const DONE_ZH_WHAT = /信|函|申请|通知|异议|购物车/;
const SENT_ZH = /我(?:已经?|刚刚?)[^。！？\n]{0,12}(?:发出|发给|发送|寄出|寄给)/;

export type Claim = "written" | "sent";
export function claimOf(sentence: string): Claim | undefined {
  if (SENT.test(sentence) || SENT_ZH.test(sentence)) return "sent";
  if (DONE.test(sentence) || READY.test(sentence) || THERE.test(sentence) || (DONE_ZH.test(sentence) && DONE_ZH_WHAT.test(sentence))) return "written";
}

const LINK_PAGES = new Set(["petition", "ask-owners"]);

const split = (text: string) => text.split(/(?<=[.!?])(?=\s)|(?<=[。！？\n])/);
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

/** 屏幕上出得来信就算。 */
const complete = (d: Written) => Boolean(d.body) || !d.missing.length;

/** 没有草稿撑着的那些句子。 */
/** 说“放进购物车了”的句子（不含说发出去了的）。 */
export const cartSaid = (reply: string) => split(reply).filter((s) => new RegExp(`\\bcart\\b|购物车|\\b${UNDER}\\b`, "i").test(s) && claimOf(s) === "written");

export function unbacked(reply: string, cards: Card[], drafts: Written[], passedOn = false, own = false, /** 真放进车里了的那几句（brain.ts 已经递上）。 */ carted: ReadonlySet<string> = new Set()) {
  return split(reply).flatMap((s) => {
    const claim = claimOf(s);
    if (!claim || (claim === "sent" && passedOn) || (claim === "written" && carted.has(s.trim()))) return [];
    const card = meant(s, cards);
    const backed = claim === "written" && (own || (card ? drafts.some((d) => d.id === card.id && complete(d)) : drafts.some(complete)));
    return backed ? [] : [{ sentence: s, claim, card: card ?? cards[0] }];
  });
}

/** 接着讲刚才那封信、那个功能的句子。只认“它会做什么”，“It is …”“They must …”这种可能在讲别的，不动。 */
const ABOUT_GONE = /^(?:It|They)\s+(?:also\s+|then\s+|both\s+)?(?:asks?|sends?|goes|go|writes?|tells?|quotes?|cites?|demands?|requests?|names?|notes?|sets?|gives? (?:them|the board)|makes? no)\b|^(?:Until then|Before then|After that),|^(?:它|这封信|这两封信)(?:还|也|们)*(?:会|要求|请|写|以书面(?:形式)?|只(?:提问|问|陈述)|不指控)|^(?:这封|该)?信函(?:只|会|要求|请|不指控)/;

/** 发出去之前：说过头的句子换成实话。 */
export function honest(reply: string, cards: Card[], drafts: Written[], passedOn = false, keepLetter = false, /** 删掉或换掉的原句。 */ cut: string[] = [], own = keepLetter && Boolean(ownLetter(reply)), carted: ReadonlySet<string> = new Set()): string {
  // keepLetter 只在瘦身测试里开，真用户照旧。
  // 回话里自己写的信原样留着：信里“我发过邮件”是业主在说话（2026-12-24 二号笔记）。只查信外面的。
  const at = keepLetter ? letterOrHead(reply) : undefined;
  if (at) {
    const outside = (t: string) => (t.trim() ? honest(t, cards, drafts, passedOn, false, cut, own, carted) : "");
    return [outside(reply.slice(0, at.start)), reply.slice(at.start, at.end).trim(), outside(reply.slice(at.end))].filter(Boolean).join("\n\n");
  }
  // own：这一轮回话里就写着一封信，说“信写好了”是真的（2026-12-24 德州帖开头一句被删，剩下没头的半截话）。
  const bad = new Map(unbacked(reply, cards, drafts, passedOn, own, carted).map((x) => [x.sentence, x]));
  if (!bad.size) return reply;
  const zh = isChinese(reply);
  const used = new Set<string>();
  // 整句删掉、没有换上别的话时，后面接着讲它的“It asks …”也一起删，不然没头没尾（2026-12-26 线上：开头第一句就是“It sends a second written demand”）。
  let gone = false;
  return split(reply).map((s) => {
    const x = bad.get(s);
    if (!x) {
      if (gone && !s.trim()) return s;
      // 领着一张清单的（“It asks for:”）留着，不然清单没了头。
      gone &&= ABOUT_GONE.test(s.trim()) && !/[:：]$/.test(s.trim());
      if (gone) cut.push(s.trim());
      return gone ? (/\n$/.test(s) ? "\n" : "") : s;
    }
    cut.push(s.trim());
    const lead = s.match(/^\s*/)![0];
    let line = "";
    if (x.claim === "sent") line = zh ? "现在还什么都没有发出去，发不发由你点。" : "Nothing has been sent yet; you send it yourself.";
    else if (x.card) {
      const title = (zh && x.card.zh?.title) || x.card.title;
      // 签名链接和问卷是一页链接，不是信，不说“这封信还没写”。
      line = LINK_PAGES.has(x.card.id) ? (zh ? `「${title}」在下面。` : `"${title}" is below.`)
        : drafts.some((d) => d.id === x.card!.id && complete(d))
        ? (zh ? `「${title}」这封信已经写好。` : `The "${title}" letter is written.`)
        : (zh ? `「${title}」在下面，这封信还没写。` : `"${title}" is below; that letter is not written yet.`);
    }
    gone = !line;
    if (!line || used.has(line)) return /\n$/.test(s) ? "\n" : "";
    used.add(line);
    return `${lead}${line}${/\n$/.test(s) ? "\n" : ""}`;
  }).join("").replace(/\n{3,}/g, "\n\n").trim();
}
