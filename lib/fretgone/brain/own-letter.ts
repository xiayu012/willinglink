// AI 自己在回话里写的信（2026-12-24 电脑串派活，二号笔记）：不是功能信，没有说明书，只能从文字里认。
// 认得出头尾才算信：头是主题行或称呼，尾是落款。认不出落款就当没有信，免得把聊天话寄出去。

export const LETTER_STARTS = /^[ \t]*(?:subject[ \t]*:|dear\b|to (?:the|my) |hello\b|hi [^\n]{0,40},)/im;
const SUBJECT = /^[ \t]*subject[ \t]*:[ \t]*(.*)$/im;
const SIGN_OFF = /^[ \t]*(?:sincerely(?: yours)?|(?:best|kind|warm) regards|regards|best|respectfully(?: submitted)?|cordially|thank you|thanks)[,.]?(?:[ \t]*\[[^\]\n]*\])?[ \t]*$/gim;
/** 落款下面的署名行：短、不像一句话（名字、房号、电话、[Your name]）。 */
const signature = (line: string) => line.trim().length <= 60 && (!/[.!?。！？:：]$/.test(line.trim()) || /^\[[^\]]*\]\.?$/.test(line.trim()));

/** 信在回话里的起止位置。 */
export function letterSpan(text: string): { start: number; end: number } | undefined {
  const start = (SUBJECT.exec(text) ?? LETTER_STARTS.exec(text))?.index;
  if (start === undefined) return;
  const off = [...text.slice(start).matchAll(SIGN_OFF)].pop();
  if (!off) return;
  let end = start + off.index + off[0].length;
  let blank = 0, names = 0;
  for (const line of text.slice(end).split("\n").slice(1)) {
    if (!line.trim()) { if (names || ++blank > 1) break; continue; }
    if (names >= 6 || !signature(line)) break;
    end = text.indexOf(line, end) + line.length;
    names++;
  }
  return { start, end };
}

export type OwnLetter = { subject: string; body: string };

/** 回话里的信：主题和正文。落款后的聊天话、法条闸脚注不进信。 */
export function ownLetter(text: string): OwnLetter | undefined {
  const at = letterSpan(text);
  if (!at) return;
  const letter = text.slice(at.start, at.end);
  const subject = SUBJECT.exec(letter)?.[1].trim();
  const body = letter.replace(SUBJECT, "").trim();
  return body ? { subject: subject || "A written request", body } : undefined;
}
