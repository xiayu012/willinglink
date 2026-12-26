// 先回答，再说东西放进购物车了（jimmy 2026-12-25：先答他问的）。他直接问的时候 AI 会先答；只说遭遇、没带问句时，
// 它常常一开口就是“我把某某放进您的购物车了”（2026-12-26 线上 16 次里 7 次，之前存的 30 次里 19 次）。
// 不劝它，代码把那一段挪到答案后面：只挪整段，一个字不改；后面没有像样的答案就原样不动。
import { letterOrHead } from "./letter-gate";

const zh = (t: string) => /[\u4e00-\u9fff]/.test(t);
const LIST = /^\s*(?:[-•*]|\d+[.)、])\s*/;
/** 接着上一段说那封信的：跟着购物车那段一起走，不能单独留在前头。 */
const ABOUT_IT = /^(?:it|its|they|these|those|both|each|this (?:letter|request|one)|the (?:first|second|third|other|two|letters?|main one|request)|(?:before|when|once|after) you (?:send|start|open|sign)|before (?:it|the letter|anything) goes|start (?:it|with)|send (?:it|the)|also|then|next)\b/i;
const ABOUT_IT_ZH = /^(?:它|它们|这封|这两|这份|这项|这几|两封|第[一二三]封|一封|发(?:信|出|送)?之?前|寄出?之?前|在(?:发|写|寄)|写信之?前|点按钮|另外|此外|然后|接着|如果(?:董事会|他们|对方|协会)(?:仍|还))/;
/** 头一句里就提到那封信，读者得先知道有这封信。 */
const NAMES_IT = /\b(?:the|your|that|this) (?:letters?|request)\b|\bbefore you (?:send|start)\b|信里|信中|这封信|写信|生成信|发信/i;
const about = (p: string) => LIST.test(p) || ABOUT_IT.test(p.trim()) || ABOUT_IT_ZH.test(p.trim()) || NAMES_IT.test(p.trim().split(/(?<=[.!?:])\s|(?<=[。！？：])/)[0]);
/** 整段是在问他，问句后面带一句解释的也算。 */
const asks = (p: string) => /[?？]/.test(p) || /请?告诉我|需要(?:先)?(?:确认|知道)|\b(?:tell me|I need to know)\b/i.test(p);
/** 像样的答案：有点长度、不是一句反问。 */
const solid = (p: string) => !about(p) && !asks(p) && p.trim().length >= (zh(p) ? 25 : 60);

/** 开头第一句就是“放进购物车了”。 */
export const opensWithCart = (text: string) => {
  const first = text.trimStart().split(/(?<=[.!?])\s|(?<=[。！？])|\n/)[0] ?? "";
  // 不看是哪种说法（“放进”“里放了”“I put”“I can put”都有）：第一句以“我”或“您的”开头、说到购物车就算。
  return /^(?:I\b|Your\b|我|[您你]的)/.test(first) && /\bcart\b|购物车/i.test(first);
};

export function answerFirst(text: string): string {
  // 信里的字和顺序不碰，只排信前面的话。
  const at = letterOrHead(text)?.start ?? text.length;
  const talk = text.slice(0, at), rest = text.slice(at);
  if (!opensWithCart(talk)) return text;
  const parts = talk.trim().split(/\n\s*\n/);
  let n = 1;
  while (n < parts.length && about(parts[n])) n++;
  if (n >= parts.length || !solid(parts[n])) return text;
  const cart = parts.slice(0, n), left = parts.slice(n);
  // 答案的列表跟着答案；挪到“发信之前……”和最后那个问题前面。
  let to = left.findIndex((p, i) => i > 0 && ((about(p) && !LIST.test(p)) || asks(p)));
  if (to < 0) to = left.length;
  return `${[...left.slice(0, to), ...cart, ...left.slice(to)].join("\n\n")}${rest ? `\n\n${rest}` : ""}`;
}

/** 逐字流出时：开头是购物车那句的，先攒着，这一轮说完排好再给，免得屏幕上的段落跳位置。其它的照旧边写边出。 */
export function heldStream(onText: (piece: string) => void) {
  let held = "", open = false;
  return {
    write(piece: string) {
      if (open) return onText(piece);
      held += piece;
      const start = held.trimStart();
      // 第一句说完才看得出来。
      if (!/[.!?。！？\n]/.test(start.slice(1)) && start.length < 300) return;
      if (opensWithCart(start)) return;
      open = true;
      onText(held);
      held = "";
    },
    end() {
      if (!open && held) onText(answerFirst(held));
      held = "";
      open = true;
    },
  };
}
