// 卡 → 购物车（2026-12-24）：只凭卡上的格子，购物车里现在放哪几样、之后那几步放什么。
// 尺子（measure.ts）和以后读卡的购物车都调这一个函数，不许各有一张表。还没接到线上：读卡要让模型填卡，那句说明等 jimmy 批。
import { CARD_CELLS, type Card } from "./card";
import { forksFor } from "./forks";
import { pathFor, type Step } from "./paths";
import { featuresFor, fits, WHEN } from "./when";

const [R, A, M, , , , , , P, , , , N, I, O] = CARD_CELLS.matter;

/** 拍照那一步能放的是网页上的实地检查页；它写明不管罚款、漏水、索赔，停车和噪音也没有对口的。 */
const canPhotograph = (c: Card) => c.matter === A || c.matter === M || (c.matter === R && c.money === "none");

/** 董事会以外的另一方，写给他的现成那一样；没有现成的就不放（缺的轮子见 measure.ts 打出来的清单）。 */
function letterTo(party: Card["also"][number], c: Card): string | null {
  if (party === "neighbor") return c.matter === M || c.matter === I ? "neighbor-leak" : ([N, P, A, R, O] as Card["matter"][]).includes(c.matter) ? "neighbor-letter" : null;
  if (party === "vendor") return "contractor";
  if (party === "insurer" || party === "developer") return "who-handles";
  if (party === "government") return "public-records";
  if (party === "collector_or_law_firm") return "account-dispute";
  if (party === "all_owners") return "ask-owners";
  return null;
}

/** 路上从起点走得到的步，按先后。 */
function stepsFrom(c: Card, fork: string): Step[] {
  const path = pathFor(fork);
  if (!path) return [];
  const reached = new Set([path.start(c)]);
  // 步只往后指（paths.test.ts 守着），顺着数一遍就够。
  return path.steps.filter((s) => {
    if (!reached.has(s.id)) return false;
    for (const to of [s.done, s.ignored]) if (to) reached.add(to);
    return true;
  });
}

/** 一步有几样功能时放对得上这张卡的那几样，都对不上放第一样。 */
function onStep(s: Step, c: Card): string[] {
  if (s.id === "take-photos") return canPhotograph(c) ? [...s.features] : [];
  const fit = s.features.filter((id) => WHEN[id]?.some((w) => fits(c, w)));
  return fit.length ? fit : s.features.slice(0, 1);
}

export function cartFor(c: Card): { now: string[]; later: string[] } {
  const paths = forksFor(c).map((f) => stepsFrom(c, f.id));
  const now = new Set(featuresFor(c));
  // 头一条路的第一步本来就该在车里；从拍照起的，连紧接着那封信一起放。
  const head = paths.find((p) => p.length) ?? [];
  for (const s of head.slice(0, head[0]?.id === "take-photos" ? 2 : 1)) for (const id of onStep(s, c)) now.add(id);
  for (const party of [c.other, ...c.also]) {
    const id = letterTo(party, c);
    if (id) now.add(id);
  }
  const later = new Set(paths.flat().flatMap((s) => onStep(s, c)).filter((id) => !now.has(id)));
  return { now: [...now], later: [...later] };
}
