// 信写好以后再过一遍：除了签名，不用他填什么就能寄（2026-12-26 jimmy 批的一句）。
// 用代码一条条补填空补不完，AI 每次换个写法就漏。拿 15 封线上真信试过：平均 5.9 处降到 0.4 处，没见它编事实，每封 4 到 11 秒。
// 改出来的不对劲（多了没人说过的数字、太短太长、认不出是信）就用原来那封。FRETGONE_NO_BLANKS=0 关掉。
import { HELPER_MODEL } from "./engine";
import { gateway } from "./gateway";
import { blanksIn, NAME_BLANK } from "./letter-blanks";
import { isPleading, letterAt, ownLetter, sealed, sealLetter } from "./own-letter";

/** jimmy 2026-12-26 批过的原句，改动要先问他。 */
export const NO_BLANKS = "Rewrite this letter so it can be sent without filling anything in, except the signature. Where a fact in brackets is not in what they said, say it another way or leave it out. Add no facts. Return only the letter.";

type Ask = (prompt: string) => Promise<{ text: string; usd: number } | null>;
const ask: Ask = async (prompt) => {
  const got = await gateway({ why: "no blanks", system: "", note: "", messages: [{ role: "user", content: prompt }], tools: [], model: HELPER_MODEL, timeout: 25_000, maxTokens: 3000 }).catch(() => null);
  return got ? { text: String(got.message.content ?? ""), usd: got.usd } : null;
};

const SIGN = "[Your name and unit]";
/** 签名那一格：姓名、单元、署名用的身份。 */
const SIGNING = /^\[(?:(?:your|printed|full) )*(?:name|signature|unit|lot|title|role)(?: (?:number|#))?(?:(?:,| and|, and) (?:your )?(?:unit|title|role|date)(?: number)?)*(?:, e\.g\.[^\]]*)?\]$/i;
/** 除签名外还要他填几格。 */
export const blanksToFill = (subject: string, body: string) => blanksIn(subject, body).filter((b) => !SIGNING.test(b.blank));
export const toFill = (subject: string, body: string) => blanksToFill(subject, body).length;
/** 请对方几天内答复：是我们提的期限，不是编的事实（原信的期限是代码填的日期，它常换成天数）。法定的工作日天数不在内。 */
const ASKS = /\bwithin (?:7|10|14|15|20|30) days\b/gi;
const numbers = (t: string) => new Set((t.match(/\d+(?:[.,]\d+)*/g) ?? []).map((n) => n.replace(/,/g, "")));

/** 它留的签名线（“______”“Signature:”“[Signature]”）换成我们认得的那一格；一格就够。 */
export function signHere(letter: string): string {
  const lines = letter.replace(/\*\*/g, "").split("\n");
  const line = (l: string) => /^[ \t]*(?:signature[ \t]*:?[ \t]*)?_{4,}[ \t]*$/i.test(l) || /^[ \t]*(?:signature[ \t]*:?|\[(?:your )?signature\])[ \t]*$/i.test(l);
  const named = lines.some((l) => !line(l) && (l.match(NAME_BLANK) || /\[your name[^\]]*\]/i.test(l)));
  let done = named;
  const out = lines.flatMap((l) => (line(l) ? (done ? [] : ((done = true), [SIGN])) : [l]));
  const last = out.findLastIndex((l) => l.trim());
  if (!done && /^[ \t]*(?:sincerely|thank you|thanks|regards|respectfully)[,.]?[ \t]*$/i.test(out[last] ?? "")) out.splice(last + 1, 0, "", SIGN);
  return out.join("\n").replace(/\n{3,}/g, "\n\n").trim();
}

const MONEY_BLANK = /\$[ \t]*\[|\[[^\]\n]*(?:amount|\$|total|cost)[^\]\n]*\]/i;
/** 讨钱的信不能没有数：原信留着金额的空、改完一个钱数都没有时，只留金额这一格（jimmy 2026-12-26 同意）。 */
export function keepAmount(before: string, after: string): string {
  if (!MONEY_BLANK.test(before) || /\$[ \t]*[\d[]/.test(after)) return after;
  return after.replace(/\b(pay|send) (me )?your share\b/i, (m) => `${m} of $[amount]`) !== after
    ? after.replace(/\b(pay|send) (me )?your share\b(?: of (?:the|these|those) (?:costs?|bills?|invoices?))?/i, (_m, v: string, me = "") => `${v} ${me ?? ""}your share, $[amount],`).replace(/,([.;,])/g, "$1")
    : after.replace(/\b(reimburse|repay|refund|pay) (me|us)\b(?! back)/i, "$1 $2 $[amount]");
}

/** 回话里那封信去掉要填的空。said 是他自己说过的话。会话里这一轮存的同一封也换掉。 */
export async function noBlanks<R extends { text: string; state: { messages: { role: string; content?: unknown }[] }; steps: string[]; usd?: number }>(reply: R, from: number, said: string, model: Ask = ask): Promise<R> {
  if (process.env.FRETGONE_NO_BLANKS === "0" || isPleading(reply.text)) return reply;
  const mine = ownLetter(reply.text);
  if (!mine || !toFill(mine.subject, mine.body)) return reply;
  const letter = `Subject: ${mine.subject}\n\n${mine.body}`;
  const got = await model(`What they said:\n${said}\n\nLetter:\n${letter}\n\n${NO_BLANKS}`);
  const note = (step: string) => ({ ...reply, steps: [...reply.steps, step], usd: (reply.usd ?? 0) + (got?.usd ?? 0) });
  if (!got?.text.trim()) return note("no-blanks:failed");
  let next = signHere(got.text.replace(/^[ \t]*```.*$/gm, "").trim());
  if (!/^[ \t]*subject[ \t]*:/im.test(next)) next = `Subject: ${mine.subject}\n\n${next}`;
  next = keepAmount(mine.body, next);
  // 标了头尾的信和没标的，代码认到的“信到哪儿为止”不一样（没标的到落款就停）：要拿同一种写法来比。
  // 2026-12-27 线上：卷宗的信全是标了头尾的，每次改好都放不回去，白等十秒。
  const form = (t: string) => (sealed(t) ? sealLetter(next) : next);
  const seen = ownLetter(form(reply.text)), known = numbers(`${said}\n${letter}`);
  const odd = !seen ? "no-letter" : [...numbers(next.replace(ASKS, ""))].some((n) => !known.has(n)) ? "new-number" : seen.body.length < mine.body.length * 0.4 || seen.body.length > mine.body.length * 2.5 ? "length" : toFill(seen.subject, seen.body) >= toFill(mine.subject, mine.body) ? "no-better" : "";
  if (odd) return note(`no-blanks:${odd}`);
  const swap = (t: string) => {
    const at = letterAt(t);
    if (!at || ownLetter(t)?.body !== mine.body) return t;
    const out = `${t.slice(0, at[0]).trimEnd()}\n\n${form(t)}\n\n${t.slice(at[1]).trimStart()}`.trim();
    return ownLetter(out)?.body === ownLetter(form(t))?.body ? out : t;
  };
  const text = swap(reply.text);
  if (text === reply.text) return note("no-blanks:not-placed");
  reply.state.messages = reply.state.messages.map((m, i) => (i >= from && m.role === "assistant" && typeof m.content === "string" ? { ...m, content: swap(m.content) } : m));
  return { ...note("no-blanks"), text };
}
