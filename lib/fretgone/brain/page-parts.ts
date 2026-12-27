import { openPageFast } from "./pages";
import { cutText, MOST } from "./fit";
import { chunk, embed } from "./shelf";

// 翻开的网页不整页交给主模型（jimmy 2026-12-26：“会不会塞太多东西了”）：佛州那一回合 12.8 美分里，整页的法条占 4.5。
// 整页拿下来切成小段，只把和它正在查的问题意思最近的几段原文交出去，一个字不改写。同一句问话降到 6.8 美分，查到的一样。
const MOST_STEPS = 8, PARTS = 5;
/** 一次给不完时，页尾写着从哪接着读（workers/gmail/brain.mjs openPage）。 */
const MORE = /\n\[more: call again with from_char (\d+)\]$/;
type Deps = { open?: (url: string, from: number) => Promise<string>; near?: (texts: string[]) => Promise<number[][]> };

/** whole：整页原文，核对条号用；parts：交给主模型的那几段。 */
export async function pageParts(url: string, questions: string[], { open = openPageFast, near = embed }: Deps = {}): Promise<{ whole: string; parts: string }> {
  let whole = "";
  for (let i = 0, from = 0; i < MOST_STEPS; i++) {
    const got = String(await open(url, from)), more = MORE.exec(got);
    whole += got.replace(MORE, "");
    if (!more || Number(more[1]) <= from) break;
    from = Number(more[1]);
  }
  const all = [...new Set(chunk(whole))];
  const asked = questions.map((q) => q.trim().slice(0, 800)).filter(Boolean).slice(-4);
  if (all.length <= PARTS || !asked.length) return { whole, parts: cutText(whole, MOST) };
  const v = await near([...asked, ...all]).catch(() => [] as number[][]);
  if (v.length !== asked.length + all.length) return { whole, parts: cutText(whole, MOST) };
  const dot = (a: number[], b: number[]) => a.reduce((n, x, i) => n + x * b[i], 0);
  const best = all.map((_, i) => [i, Math.max(...asked.map((_, k) => dot(v[k], v[asked.length + i])))] as const).sort((a, b) => b[1] - a[1]).slice(0, PARTS).map(([i]) => i).sort((a, b) => a - b);
  return { whole, parts: best.map((i) => all[i]).join("\n[...]\n") };
}
