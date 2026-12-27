// 信里引条文要读到过原文（2026-12-27 读帖 live-10 第 6 个）：回话自己说新州 46:8B-15(e) 的 9 倍上限来自没核实的网页，
// 信里照样写给了对方。cited.ts 认这一轮读到的一切（搜网摘要也算），寄给对方的信要严一层：
// 条号不在原文里、或回话里说它没核实过的，信里那一整句拿掉（只摘号的话，“上限是 9 倍”那半句还在），并告诉他。
import { citations, sentences, unreadRefs, without } from "./cited";
import { letters } from "./letter-gate";

// 回话里认了没核实。
const DOUBT = /(?:没|未)(?:有|经|能)?(?:去)?(?:核实|核对|查证|确认|读到|读过)|(?:还|尚)待(?:核实|确认)|\bunverified\b|\b(?:not|never)(?: yet| been)* (?:verified|confirmed|checked)\b|\b(?:haven['’]t|have not|couldn['’]t|could not|didn['’]t|did not) (?:yet )?(?:verif|confirm|check|read)/i;
// 回话里常只写号不带 § 或法典名：46:8B-15、47F-3-102。
const SECTION_NUMBER = /\b\d+[A-Z]?:\d+[A-Z]?-\d+(?:\.\d+)?|\b\d+[A-Z]-\d+-\d+/g;
const OWN_PAPERS = /CC&Rs?|bylaws?|declaration|covenants?/i;
// 紧接着还在讲上一句那条法的话，跟着走。
const STILL_ON_IT = /^\s*(?:That|This) (?:section|statute|cap|limit|provision|law)\b/i;

/** 卷宗里能当原文的几段：打开过的网页、写过的信、别人发来的话。要点和“查到的事实”是 AI 的归纳，不算。 */
export const originalEntries = (entries: string[]) => entries.filter((e) => /^(?:https?:\/\/|Letter written for them|Came in:)/.test(e));

const doubtedIn = (talk: string) => new Set(sentences(talk).filter((s) => DOUBT.test(s)).flatMap((s) => [...citations(s).map((r) => r.num), ...(s.match(SECTION_NUMBER) ?? [])]));

/** original：只含原文的材料（要用到才备）。dropped：从信里拿掉的条号。 */
export function dropUnreadLaw(reply: string, original: () => string): { text: string; dropped: string[] } {
  const found = letters(reply);
  if (!found.some((at) => citations(reply.slice(at.start, at.end)).length)) return { text: reply, dropped: [] };
  let talk = reply;
  for (const at of [...found].reverse()) talk = talk.slice(0, at.start) + "\n" + talk.slice(at.end);
  const doubted = doubtedIn(talk);
  const read = original();
  const dropped: string[] = [];
  const bad = (s: string) => {
    const refs = citations(s).filter((r) => !(OWN_PAPERS.test(s) && /^(?:Section|Sec\.)/i.test(r.said)));
    const missing = new Set(unreadRefs(s, read).map((r) => r.num));
    return refs.filter((r) => missing.has(r.num) || doubted.has(r.num));
  };
  const clean = (letter: string) => {
    let last = false;
    return letter.split("\n").flatMap((line) => {
      // 主题行只摘掉号，行留着。
      if (/^[ \t>*]*\*{0,2}subject\b/i.test(line)) {
        const hit = bad(line);
        dropped.push(...hit.map((r) => r.num));
        return [hit.reduce((out, r) => without(out, r.said), line)];
      }
      const lead = line.match(/^[ \t>]*(?:(?:[-•]|\d+[.)])[ \t]+)?/)![0];
      const rest = line.slice(lead.length);
      if (!rest.trim()) return [line];
      const all = sentences(rest);
      const kept = all.filter((s) => {
        const hit = bad(s);
        dropped.push(...hit.map((r) => r.num));
        last = hit.length > 0 || (last && STILL_ON_IT.test(s));
        return !last;
      });
      if (kept.length === all.length) return [line];
      return kept.join("").trim() ? [lead + kept.join("").trim()] : [];
    }).join("\n").replace(/\n{3,}/g, "\n\n");
  };
  let text = reply;
  for (const at of [...found].reverse()) {
    const before = reply.slice(at.start, at.end), had = dropped.length;
    const after = clean(before);
    if (dropped.length > had) text = text.slice(0, at.start) + after + text.slice(at.end);
  }
  return { text, dropped: [...new Set(dropped)] };
}

/** “信里拿掉了什么”那几句挨着信放，不抢在答案前头；前面没有话就放最前。 */
export const besideLetter = (text: string, note: string) => { const at = text.indexOf("\u2063\u2063\u2063"), talk = text.slice(0, Math.max(at, 0)).trim(); return talk ? `${talk}\n\n${note}\n\n${text.slice(at)}` : `${note}\n\n${text}`; };
/** 开头的 “I left out ” 让把关认得这行不是信。 */
export const leftOutNote = (dropped: string[], zh: boolean) => zh
  ? `信里引 ${dropped.join("、")} 的句子我拿掉了：这条的原文还没读到、没核实。要写进信里，我先去读原文。`
  : `I left out of the letter what relied on ${dropped.join(", ")}: I have not read and verified the text of that provision. Ask me to read it first if you want it in the letter.`;
