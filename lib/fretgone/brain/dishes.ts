// 预制菜（jimmy 2026-12-30：“提前弄好，就好像预制菜一样，最后稍微根据不同人放多点盐少点盐”）。
// 一道菜 = 一种情况 × 一个州：主料（关键点和法条，只用读过原文的）、两三个岔路口，每条路提前写好结论和该做什么。
// 认菜用主模型（2026-12-31：没见过的 9 帖，小模型错两个，主模型错一个；认错比慢糟）。
// 他打一段话：代码认州，模型一次答出哪道菜、每个岔路口走哪条，代码取出那条路，直接交给“跟他说”（chat-road.ts）。
// 先写“这个人想要什么”再认菜，跟门口一样（door.ts）：直接认的时候，主席私开账户那帖被认成查账、议题。
// 他的名字、日期、金额不另抽：说话那一步本来就看得到他的原话。说不准走哪条就两条都给、问一句；菜单里没有就照旧走五步。
// 一道菜一个文件放在 dishes/，写进下面这张单子。没有那个州的菜就一次模型都不多叫。
import { quoted } from "./case-file";
import { flHoaAgenda } from "./dishes/fl-hoa-agenda";
import { flHoaArc } from "./dishes/fl-hoa-arc";
import { flHoaDues } from "./dishes/fl-hoa-dues";
import { flHoaFine } from "./dishes/fl-hoa-fine";
import { flHoaRecords } from "./dishes/fl-hoa-records";
import { ENGINE_MODEL } from "./engine";
import type { gateway } from "./gateway";
import { stateCode } from "./law-search";
import { stateNamed } from "./states";

/** 备好的信：他的名字、日期这些留方括号。只有走定了某条路才上这条路的信：分不清时给一封通用的，会对不上他的事（2026-12-31：问“章程没写能不能罚”的人收到一封要听证的信）。 */
export type Draft = { subject: string; text: string };
export type Branch = { id: string; /** 什么情况走这条。 */ when: string; settled: string; todo: string; letter?: Draft };
export type Dish = {
  id: string;
  /** 两个字母。 */ state: string;
  /** 认菜时看的一句话。 */ matter: string;
  /** 关键点。 */ point: string;
  /** 走哪条路都一样的结论和做法。 */ settled: string;
  todo: string;
  forks: { id: string; /** 分不清时问他的那句。 */ ask: string; branches: Branch[] }[];
  /** 给他看的法条原文和出处。 */ law: string;
};
export type Served = { id: string; point: string; settled: string; plan: string; law: string; letter?: Draft & { to: string }; /** 州是猜的。 */ guessed: boolean };

export const DISHES: Dish[] = [flHoaFine, flHoaArc, flHoaRecords, flHoaDues, flHoaAgenda];

export const DISH_ASK = 'Which of these is their matter, and which way does each fork go for them? Say none if unsure. Answer as JSON: {"wants":"<what they want done, one sentence>","matter":"<id or none>","forks":{"<fork id>":"<branch id or none>"}}';

/** 他自己只点了一个州就照他的；没点才用猜的。点了两个以上分不清，不上菜。 */
export function dishState(own: string, guess?: { state: string }): { code: string; guessed: boolean } {
  const named = stateNamed(own);
  if (named.length) return { code: named.length === 1 ? stateCode(named[0]) : "", guessed: false };
  return { code: guess ? stateCode(guess.state) : "", guessed: Boolean(guess) };
}

const menuOf = (dishes: Dish[]) => dishes.map((d) => [`${d.id}: ${d.matter}`, ...d.forks.map((f) => `  ${f.id}: ${f.branches.map((b) => `${b.id} = ${b.when}`).join("; ")}`)].join("\n")).join("\n");

/** 照答案把一道菜盛出来。 */
export function plate(dish: Dish, chosen: Record<string, unknown>, guessed: boolean): Served {
  const settled = [dish.settled], todo = [dish.todo];
  let letter: Served["letter"];
  for (const fork of dish.forks) {
    const took = fork.branches.find((b) => b.id === chosen[fork.id]);
    if (took) { settled.push(took.settled); todo.push(took.todo); if (took.letter) letter = { ...took.letter, to: "Board of Directors and Community Manager" }; continue; }
    settled.push(...fork.branches.map((b) => `If ${b.when}: ${b.settled}`));
    todo.push(`We cannot tell which of these is theirs, so give each case and ask: ${fork.ask}`, ...fork.branches.map((b) => `If ${b.when}: ${b.todo}`));
  }
  return { id: dish.id, point: dish.point, settled: settled.join("\n"), plan: todo.join("\n"), law: dish.law, letter, guessed };
}

/** 没有这个州的菜、没问成、答得读不懂、说是 none：都交回空的 served，照旧走五步。 */
export async function serve(call: typeof gateway, own: string, guess?: { state: string }, dishes: Dish[] = DISHES): Promise<{ served?: Served; usd: number }> {
  const { code, guessed } = dishState(own, guess), here = code ? dishes.filter((d) => d.state === code) : [];
  if (!here.length) return { usd: 0 };
  const content = `${quoted(own)}\n\n${menuOf(here)}\n\n${DISH_ASK}`;
  const r = await call({ model: ENGINE_MODEL, why: "dish", system: "", note: "", messages: [{ role: "user", content }], tools: [], json: true, effort: "low", timeout: 20_000, maxTokens: 2000 }).catch(() => null);
  const text = r?.message.content ?? "", usd = r?.usd ?? 0;
  try {
    const got = JSON.parse(text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1)) as { matter?: unknown; forks?: Record<string, unknown> };
    const dish = here.find((d) => d.id === got.matter);
    return { ...(dish ? { served: plate(dish, got.forks ?? {}, guessed) } : {}), usd };
  } catch { return { usd }; }
}
