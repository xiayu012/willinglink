// 回话里讲信的那几句要和信框里的成品对得上（2026-12-26 读 99 条存下的回话）。
// 信里的 [date] 由代码填（遇周末顺延），回话里的日子是模型自己写的，常差几天。

import { letterSpan, ownLetter } from "./own-letter";

type Reply = { text: string; steps: string[]; state: { messages: { role: string; content?: unknown }[] } };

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

/** 整条回话和会话里这一轮的回话一起改。from 是这一轮开始前会话里的条数。 */
export function talkMatchesLetter<R extends Reply>(reply: R, from: number): R {
  const text = sameDate(reply.text);
  if (text === reply.text) return reply;
  reply.state.messages = reply.state.messages.map((m, i) => (i >= from && m.role === "assistant" && typeof m.content === "string" ? { ...m, content: sameDate(m.content) } : m));
  return { ...reply, text, steps: [...reply.steps, "same-date"] };
}
