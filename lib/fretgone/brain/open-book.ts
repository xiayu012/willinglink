// 功能不当表格填，当翻开的书给 AI 看（jimmy 2026-12-26：“怎么找到一个介于功能和轮子之间的一个运转的一个架构……让这个功能变得灵活起来”）。
// 一个功能绑死一封信，一件事里有好几件的装不下。所以它挑中两个以上功能时，写信那一轮把这几个功能翻开：写给谁、问什么、那封信原样摆上，它自己写一封说全。
// 斧头案同一个模型：只给功能名字，三次里两次把信写给拿斧头的人；翻开以后三次都写给整个董事会。只挑中一个功能的平常事，比过，没有更好，照旧。
// 摆的全是功能自己原有的字，没有新写的话。
import { ALL_FEATURES, manifestById } from "@/lib/fretgone/features/registry";

const MOST = 3, LONG = 5_000;

export function openPage(id: string): string {
  const f = manifestById(id);
  // 有几个功能只有自己的页面，没有步骤和信：给名字和简介。
  const short = (ALL_FEATURES as { id: string; title: string; what: string }[]).find((x) => x.id === id);
  if (!f) return short ? `${short.id}: ${short.title}\n${short.what}` : "";
  let letter = "";
  // 没填任何一格的样子；有的功能缺了必填就写不出来，那就只给步骤。
  try { letter = (f as { letter?: (a: object) => string }).letter?.({}) ?? ""; } catch { letter = ""; }
  let steps: { title: string; text: string }[] = [];
  try { steps = typeof f.steps === "function" ? f.steps({}) : f.steps; } catch { steps = []; }
  return [`${f.id}: ${f.title}`, f.what, ...steps.map((s) => `- ${s.title}. ${s.text}`), ...(letter ? ["Its letter:", letter] : [])].join("\n").slice(0, LONG);
}

/** 这一轮挑中的功能里要翻开哪几个：两个以上才翻。FRETGONE_OPEN_BOOK=0 可关。 */
export const toOpen = (offers: readonly { id: string }[] | undefined): string[] =>
  process.env.FRETGONE_OPEN_BOOK !== "0" && (offers?.length ?? 0) > 1 ? offers!.slice(0, MOST).map((o) => o.id) : [];
