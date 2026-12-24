// 想事情的顺序写成一张表（2026-12-24 四轮纸面盲判：不给任何指示、只给这张表，好的帖数接近自由发挥，远好于现做法；
// jimmy 在电脑串点赞批准接进网站验证，只对我们自己的测试开）。
// 给模型的只有：这张表的格子名和可选项、一句 jimmy 批过的 “Fill this form.”、这个人自己的话。没有系统提示，格子不加说明。
// 这里多一个字都要他批。填完之后装车、问话、记缺口都由代码做。
import { CARD_CELLS } from "@/lib/fretgone/card/card";

export const FORM_SAYS = "Fill this form.";
const FORM_TOOL = "form";
/** 不是功能的动作，名字照纸面测试用的节点清单（功能之外的 N1–N13）。 */
const ACTIONS = ["send an email or message", "mail a paper letter (certified if a law needs it)", "fill in a court form", "report to a government department", "take dated photos as evidence", "a phone call", "give every home its own link to state a position", "each party claims the items that are theirs", "read the file the other side sent back", "look up the law", "set a date and follow up", "raise it in person or at a meeting", "write to an outside third party who has a stake or a record"].map((name, i) => `N${i + 1}: ${name}`);

export type Node = { id: string; title: string };
export type Matter = { other: string; wants: string; done_when: string; who_can_end_it: string; they_need_first: { what: string; from_whom: string; node: string }[]; if_ignored: { who: string; node: string }[]; first_step_today: string; unknown_that_changes_path: string[]; say_to_user: string };

const text = { type: "string" };
const object = (properties: Record<string, unknown>) => ({ type: "object", properties, required: Object.keys(properties) });
const list = (items: unknown, max?: number) => ({ type: "array", items, ...(max ? { maxItems: max } : {}) });

/** 格子的先后就是顺序，别调。node 的可选项是“编号: 本来就有的名字”。 */
export function formTool(features: readonly Node[]) {
  const node = { type: "string", enum: [...ACTIONS, ...features.map((f) => `${f.id}: ${f.title}`), "missing"] };
  return { type: "function" as const, function: { name: FORM_TOOL, description: FORM_SAYS, parameters: object({ matters: list(object({
    other: { type: "string", enum: [...CARD_CELLS.other] },
    wants: text,
    done_when: text,
    who_can_end_it: { type: "string", enum: [...CARD_CELLS.decides] },
    they_need_first: list(object({ what: text, from_whom: text, node })),
    if_ignored: list(object({ who: text, node })),
    first_step_today: node,
    unknown_that_changes_path: list(text, 2),
    say_to_user: text,
  })) }) } };
}

const str = (x: unknown) => (typeof x === "string" ? x.trim() : "");
const arr = (x: unknown): Record<string, unknown>[] => (Array.isArray(x) ? x.filter((y) => y && typeof y === "object") : []);
/** “编号: 名字” 只取编号。 */
const idOf = (x: unknown) => str(x).split(":")[0].trim();

/** 模型交回来的东西读成几件事；读不出一件就当没填。 */
export function readForm(args: string): Matter[] {
  let raw: unknown;
  try { raw = JSON.parse(args); } catch { return []; }
  return arr((raw as { matters?: unknown } | null)?.matters).map((m) => ({
    other: str(m.other), wants: str(m.wants), done_when: str(m.done_when), who_can_end_it: str(m.who_can_end_it),
    they_need_first: arr(m.they_need_first).map((e) => ({ what: str(e.what), from_whom: str(e.from_whom), node: idOf(e.node) })),
    if_ignored: arr(m.if_ignored).map((e) => ({ who: str(e.who), node: idOf(e.node) })),
    first_step_today: idOf(m.first_step_today),
    unknown_that_changes_path: (Array.isArray(m.unknown_that_changes_path) ? m.unknown_that_changes_path.map(str).filter(Boolean) : []).slice(0, 2),
    say_to_user: str(m.say_to_user),
  })).filter((m) => m.say_to_user || m.first_step_today);
}

/**
 * 代码接手：车里要放的功能按“每件事的第一步、再是对方先要收到的、再是不理时用的”排，不是功能的（动作、编的编号）不放；
 * missing 的记成开发清单；问话最多两个、原样。
 */
export function takeOver(matters: readonly Matter[], usable: (id: string) => boolean) {
  const order = [...matters.map((m) => m.first_step_today), ...matters.flatMap((m) => m.they_need_first.map((e) => e.node)), ...matters.flatMap((m) => m.if_ignored.map((e) => e.node))];
  const ids = [...new Set(order)].filter(usable);
  const missing = matters.flatMap((m) => [
    ...(m.first_step_today === "missing" ? [{ where: "first_step_today", what: m.wants }] : []),
    ...m.they_need_first.filter((e) => e.node === "missing").map((e) => ({ where: "they_need_first", what: `${e.what} / ${e.from_whom}` })),
    ...m.if_ignored.filter((e) => e.node === "missing").map((e) => ({ where: "if_ignored", what: `${m.wants} / ${e.who}` })),
  ]);
  const ask = [...new Set(matters.flatMap((m) => m.unknown_that_changes_path))].slice(0, 2);
  return { ids, missing, ask, say: matters.map((m) => m.say_to_user).filter(Boolean).join("\n\n") };
}
