// 回话里讲信的那几句要和信框里的成品对得上（2026-12-26 读 99 条存下的回话）。
// 信里的 [date] 由代码填（遇周末顺延），回话里的日子是模型自己写的，常差几天。

import { citations, durations, sentences } from "./cited";
import { letters } from "./letter-gate";
import { toFill } from "./no-blanks";
import { letterSpan, ownLetter } from "./own-letter";

type Reply = { text: string; steps: string[]; drafts?: { body?: string }[]; state: { messages: { role: string; content?: unknown }[] } };

const MONTHS = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
const EN_DATE = `(?:${MONTHS.map((m) => m[0].toUpperCase() + m.slice(1)).join("|")}) \\d{1,2}(?:, \\d{4})?`;
/** 他要对方答复、办完的那一天。 */
const LETTER_BY = new RegExp(`\\bby (${EN_DATE})`, "g");
const TALK_BY = new RegExp(`(\\bby )(${EN_DATE})|()(\\d{1,2} ?月 ?\\d{1,2} ?[日号])(?= ?(?:之前|以前|前))`, "g");
/** 这一句是在讲那封信。别的日子（法律哪天生效、哪天开会）不动。 */
const ABOUT_LETTER = /\b(?:it|the letter|this letter|the (?:first|second) (?:one|is))\b[^.!?\n]{0,40}\b(?:asks?|says?|gives?|tells?|requests?|sets?|demands?|wants?)\b|信(?:里|中|上)|这封信|它会|信会/i;
const DAY = 86_400_000;

function dayOf(said: string, like: number): number {
  const en = /^([A-Za-z]+) (\d{1,2})(?:, (\d{4}))?$/.exec(said), zh = /(\d{1,2}) ?月 ?(\d{1,2})/.exec(said);
  const month = en ? MONTHS.indexOf(en[1].toLowerCase()) : Number(zh?.[1]) - 1, day = Number(en ? en[2] : zh?.[2]);
  if (en?.[3]) return Date.UTC(Number(en[3]), month, day);
  // 没写年份：取离信里那天最近的一年。
  const year = new Date(like).getUTCFullYear();
  return [year - 1, year, year + 1].map((y) => Date.UTC(y, month, day)).sort((a, b) => Math.abs(a - like) - Math.abs(b - like))[0];
}

/** 把回话里说的同一个答复期限换成信里那一天。认不准是不是同一个（信里不止一个日子、相差超过两周、那句不是在讲信）就不动。 */
export function sameDate(text: string): string {
  const at = letterSpan(text), own = ownLetter(text);
  if (!at || !own) return text;
  const dates = [...new Set([...own.body.matchAll(LETTER_BY)].map((m) => m[1]))];
  if (dates.length !== 1) return text;
  const due = dayOf(dates[0], Date.now()), zhDay = `${new Date(due).getUTCMonth() + 1} 月 ${new Date(due).getUTCDate()} 日`;
  const fix = (part: string) => part.split(/(?<=[.!?。！？\n])/).map((s) => (ABOUT_LETTER.test(s)
    ? s.replace(TALK_BY, (m, by: string | undefined, en: string | undefined, _e, zh: string | undefined) => {
        const said = dayOf((en ?? zh)!, due);
        return said === due || Math.abs(said - due) > 14 * DAY ? m : en ? `${by}${dates[0]}` : zhDay;
      })
    : s)).join("");
  const before = text.slice(0, at.start), after = text.slice(at.end);
  const [head, tail] = [fix(before), fix(after)];
  return head === before && tail === after ? text : `${head}${text.slice(at.start, at.end)}${tail}`;
}

/** 主语明说是那封信。 */
const THE_LETTER = /^\W*(?:and |also,? )?(?:the|this|your) (?:letter|message|draft|email)\b(?! (?:you (?:got|received)|from|they)\b)|^\W*(?:这封信|信里|信中|信上|它会|信会)/i;
/** “It asks …”：法律不会“ask”。 */
const IT_ASKS = /^\W*it (?:also |then )?(?:asks|requests|demands)\b/i;
/** 别的“It …”只有前面在讲信才算。 */
const IT_MORE = /^\W*it (?:also |then )?(?:says|cites|quotes|gives|states|relies|notes|includes|points|mentions|offers|sets|tells|puts|reminds|lists)\b/i;
const LETTERISH = /\b(?:letter|message|draft|email|cart)\b|信/i;
const LAWISH = /\b(?:law|statute|rule|act|code)\b|§|法/i;
const ITEM = /^[ \t]*(?:[-*•]|\d+[.)、])[ \t]+/;
const NUMBERED_PART = /\b(?:title|article|chapter|section)\s+(\d+[\w.\-]*)/gi;
const DATE = new RegExp(`${EN_DATE}|\\d{1,2} ?月 ?\\d{1,2} ?[日号]`, "g");

const inDays = (key: string) => { const [n, unit] = key.split(" "); return unit === "year" ? `${Number(n) * 12} month` : unit === "week" ? `${Number(n) * 7} day` : key; };

/** 这一句里有没有成品信里找不到的天数、日期、条号、年限。 */
function notInLetter(sentence: string, letters: string, now: number): boolean {
  const has = new Set(durations(letters).map((d) => inDays(d.key)));
  const dates = [...letters.matchAll(DATE)].map((m) => dayOf(m[0], now));
  // 信里写的是哪一天、回话里说的是几天后：对得上就算有。
  const away = dates.map((d) => Math.round((d - now) / DAY));
  const late = (key: string) => { const [n, unit] = inDays(key).split(" "); return unit === "day" && away.some((a) => a >= Number(n) - 1 && a <= Number(n) + 3); };
  if (durations(sentence).some((d) => !has.has(inDays(d.key)) && !late(d.key))) return true;
  if ([...sentence.matchAll(DATE)].some((m) => !dates.includes(dayOf(m[0], dates[0] ?? now)))) return true;
  const nums = [...citations(sentence).map((c) => c.num), ...[...sentence.matchAll(NUMBERED_PART)].map((m) => m[1].replace(/[.\-]+$/, ""))];
  return nums.some((n) => !letters.includes(n));
}

/** 删掉讲信的句子里信上没有的那几句；领着清单的连清单一起删。不讲信的句子不动。 */
function prune(part: string, letters: string, now: number): string {
  const out: string[] = [];
  // about：眼下是不是在讲信；dropping：正在跟着删清单；listed：在“讲信”的句子领着的清单里。
  let about = false, law = false, dropping = false, listed = false;
  for (const line of part.split("\n")) {
    const item = ITEM.test(line);
    if (dropping && (item || !line.trim())) continue;
    dropping = false;
    if (!line.trim()) { out.push(line); listed = listed && item; continue; }
    if (!item) listed = false;
    if (item && listed) { if (!notInLetter(line.replace(ITEM, ""), letters, now)) out.push(line); continue; }
    let cut = false;
    const kept = sentences(line.replace(ITEM, "")).filter((s) => {
      const telling = THE_LETTER.test(s) || IT_ASKS.test(s) || (IT_MORE.test(s) && about && !law);
      if (!/^\W*it\b/i.test(s)) { about = telling || LETTERISH.test(s); law = !telling && LAWISH.test(s); }
      else if (telling) about = true;
      const leads = /[:：]\s*$/.test(s);
      if (telling && leads) listed = true;
      if (!telling || !notInLetter(s, letters, now)) return true;
      cut = true;
      if (leads) { dropping = true; listed = false; }
      return false;
    });
    if (!cut) out.push(line);
    else if (kept.join("").trim()) out.push(`${ITEM.exec(line)?.[0] ?? ""}${kept.join("").trim()}`);
  }
  const next = out.join("\n");
  return next === part ? part : next.replace(/\n{3,}/g, "\n\n");
}

/** 成品信：信框里那封、回话里跟着的第二封、这一轮起好的功能信。 */
function finished(text: string, drafts: { body?: string }[]): string {
  const all: string[] = [];
  const own = ownLetter(text);
  if (own) all.push(own.subject, own.body);
  for (let rest = text, at = letterSpan(rest); at; rest = rest.slice(at.end), at = letterSpan(rest)) all.push(rest.slice(at.start, at.end));
  return [...all, ...drafts.map((d) => d.body ?? "")].join("\n");
}

export function onlyWhatLetterHas(text: string, drafts: { body?: string }[] = [], now = Date.now()): string {
  const letters = finished(text, drafts);
  if (!letters.trim()) return text;
  const spans: { start: number; end: number }[] = [];
  for (let from = 0, at = letterSpan(text); at; from += at.end, at = letterSpan(text.slice(from))) spans.push({ start: from + at.start, end: from + at.end });
  let out = "", last = 0, changed = false;
  for (const span of [...spans, { start: text.length, end: text.length }]) {
    const talk = text.slice(last, span.start), next = prune(talk, letters, now);
    changed ||= next !== talk;
    // 剪掉末尾几句后，信前面还得空一行。
    out += next === talk ? talk : next && span.start < text.length ? `${next.trimEnd()}\n\n` : next;
    out += text.slice(span.start, span.end);
    last = span.end;
  }
  return changed ? out.trim() : text;
}

const EN_BLANK = "(?:fill(?:ing|ed)?(?: in| out)?|complet(?:e|ed|ing)|replac(?:e|ed|ing)) (?:in )?(?:(?:the|any|all|every|each|your|remaining|empty|details|information|parts|items|in|of|with|square|own) )*(?:brackets?|blanks?|placeholders?|bracketed \\w+)";
const ZH_BLANK = "(?:填|补)[^，。！？；（）()\\n]{0,8}(?:空白|空格|空处|括号)(?:[里中内]?的?(?:信息|内容|部分))?|(?:空白|空格|空处|括号)[^，。！？；（）()\\n]{0,8}(?:填|补)(?:好|上|完|写|齐)?";
const ANY_BLANK = new RegExp(`${EN_BLANK}|${ZH_BLANK}`, "i");
/** 话是在信改定之前说的，信里的空后来都填好了：叫他去填空的那半句去掉，同一句里别的交代留着；去不干净的整句不要。 */
export function noFillAsk(text: string): string {
  const spans = letters(text);
  if (!spans.length || !ANY_BLANK.test(text)) return text;
  if (spans.some((at) => { const own = ownLetter(text.slice(at.start, at.end)); return !own || toFill(own.subject, own.body) > 0; })) return text;
  const cut = (s: string) => s
    .replace(new RegExp(`[，,] ?(?:你|您)?(?:需要|请|还要|要)?(?:${ZH_BLANK})(?=[）)])`), "")
    .replace(new RegExp(`(?:先|把)?(?:${ZH_BLANK})(?:(?:以后|之后|后)，?|，再|，然后|再|，(?=用|寄|发))`), "")
    .replace(new RegExp(`,? (?:after|once|when) you(?:['’]ve| have)? ${EN_BLANK}`, "i"), "")
    .replace(new RegExp(`^(\\W*(?:\\d+[.)] )?)(?:please )?${EN_BLANK}(?:,? (?:and|then)(?: then)?) (\\w)`, "i"), (_, head: string, c: string) => head + c.toUpperCase());
  const fix = (part: string) => part.split("\n").flatMap((line) => {
    if (!ANY_BLANK.test(line)) return [line];
    const item = ITEM.exec(line)?.[0] ?? "", rest = sentences(line.slice(item.length)).map((s) => (ANY_BLANK.test(s) ? cut(s) : s)).filter((s) => !ANY_BLANK.test(s)).join("").trimEnd();
    return rest.trim() ? [item + rest] : [];
  }).join("\n");
  let out = "", from = 0;
  for (const at of spans) { out += fix(text.slice(from, at.start)) + text.slice(at.start, at.end); from = at.end; }
  return out + fix(text.slice(from));
}

/** 整条回话和会话里这一轮的回话一起改。from 是这一轮开始前会话里的条数。 */
export function talkMatchesLetter<R extends Reply>(reply: R, from: number): R {
  const drafts = reply.drafts ?? [];
  const dated = noFillAsk(sameDate(reply.text)), text = onlyWhatLetterHas(dated, drafts);
  if (text === reply.text) return reply;
  const fix = (t: string) => onlyWhatLetterHas(noFillAsk(sameDate(t)), drafts);
  reply.state.messages = reply.state.messages.map((m, i) => (i >= from && m.role === "assistant" && typeof m.content === "string" ? { ...m, content: fix(m.content) } : m));
  return { ...reply, text, steps: [...reply.steps, ...(dated !== reply.text ? ["same-date"] : []), ...(text !== dated ? ["not-in-letter"] : [])] };
}
