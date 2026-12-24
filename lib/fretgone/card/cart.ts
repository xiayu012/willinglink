// 卡 → 购物车（2026-12-24）：只凭卡上的格子，购物车里现在放哪几样、之后那几步放什么。
// 尺子（measure.ts）和以后读卡的购物车都调这一个函数，不许各有一张表。还没接到线上：读卡要让模型填卡，那句说明等 jimmy 批。
import { CARD_CELLS, type Card } from "./card";
import { forksFor } from "./forks";
import { pathFor, type Step } from "./paths";
import { featuresFor, fits, LIVES_THERE, WHEN, type CardWhen } from "./when";

const [R, A, M, G, , D, S, F, P, , , , N, I, O] = CARD_CELLS.matter;

/** 格子到轮子的硬连线（2026-12-24：帖子库里靠相近处境投票猜不出的少见轮子，用明确的格子条件接）。
 * 对上了就排在车的最前，drop 里那几样这一轮不放。网页聊天（brain/linkwheel.ts、urgent.ts）和这里的 cartFor 用同一张表。 */
export const PINS: readonly { when: CardWhen; add: readonly string[]; drop: readonly string[] }[] = [
  // 正在出事：漏水、停暖、停水。
  { when: { clock: ["danger_now"], matter: [R] }, add: ["repair", "emergency"], drop: ["written-answer"] },
  // 好几户一起要换董事、开会表决、反对摊派：要的是签名链接。
  { when: { who: [...LIVES_THERE, "board_member"], matter: [E, B, S], together: ["few_neighbors", "many_owners"], direction: ["i_demand_of_them", "we_decide_together"], decides: CARD_CELLS.decides.filter((d) => d !== "agency") }, add: ["petition"], drop: ["receiver-notice", "who-handles", "ask-owners"] },
  // 董事催欠费。
  { when: { who: ["board_member"], matter: [D], direction: ["i_demand_of_them"] }, add: ["board-dues-notice"], drop: ["ask-owners"] },
];

export function pinsFor(cards: readonly Card[]): { add: string[]; drop: string[] } {
  const hit = PINS.filter((p) => cards.some((c) => fits(c, p.when)));
  const add = [...new Set(hit.flatMap((p) => p.add))];
  return { add, drop: [...new Set(hit.flatMap((p) => p.drop))].filter((id) => !add.includes(id)) };
}

/** 房东、贷款银行、过户公司：卡上“对方”那一格没有这几个选项，从说话人是谁、事由和走到哪一步看出来。 */
function outsider(c: Card): boolean {
  if (c.who === "tenant") return ([R, M, P, N] as Card["matter"][]).includes(c.matter);
  if (c.who === "buyer" || c.who === "seller") return ([G, D, F] as Card["matter"][]).includes(c.matter);
  return c.stage === "lien_or_suit" && (c.matter === D || c.matter === S);
}

/** 董事会以外的另一方，写给他的现成那一样；没有现成的就不放（缺的轮子见 measure.ts 打出来的清单）。 */
function letterTo(party: Card["also"][number], c: Card): string | null {
  if (party === "neighbor") return c.matter === M || c.matter === I ? "neighbor-leak" : ([N, P, A, R, O] as Card["matter"][]).includes(c.matter) ? "neighbor-letter" : null;
  if (party === "vendor") return "contractor";
  if (party === "insurer") return "third-party-note";
  if (party === "developer") return "who-handles";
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
  if (s.id === "take-photos") return [...s.features];
  const fit = s.features.filter((id) => WHEN[id]?.some((w) => fits(c, w)));
  return fit.length ? fit : s.features.slice(0, 1);
}

/** 一辆车最多三样（2026-12-24 总管串：放得多对得就多，不算本事）。先后：最对口的一样、写给另一方的、路上头一步、再其余。 */
export const MOST = 3;

export function cartFor(c: Card): { now: string[]; later: string[] } {
  const paths = forksFor(c).map((f) => stepsFrom(c, f.id));
  const table = featuresFor(c);
  // 头一条路的第一步本来就该在车里；从拍照起的，连紧接着那封信一起放。
  const head = paths.find((p) => p.length) ?? [];
  const first = head.slice(0, head[0]?.id === "take-photos" ? 2 : 1).flatMap((s) => onStep(s, c));
  // 由全体业主决定的事：把数字和后果交到每一户（2026-12-24，读帖 1j4a6df、997zis：征求意见现成没接上）。
  const others = [...[c.other, ...c.also].map((party) => letterTo(party, c)), c.decides === "all_owners" ? "ask-owners" : null, outsider(c) ? "third-party-note" : null].filter((id): id is string => !!id);
  // 向某一户提要求（董事催一户欠费）不是全体业主的事：不放征求每户意见（2026-12-24 线上二十题）。
  const oneHome = c.direction === "i_demand_of_them" && (c.other === "neighbor" || c.other === "other") && !c.also.includes("all_owners");
  const pins = pinsFor([c]);
  const all = [...new Set([...pins.add, ...table.slice(0, 1), ...others, ...first, ...table.slice(1)])].filter((id) => !(oneHome && id === "ask-owners") && !pins.drop.includes(id));
  const now = all.slice(0, MOST);
  const later = [...new Set([...all.slice(MOST), ...paths.flat().flatMap((s) => onStep(s, c))])].filter((id) => !now.includes(id) && !pins.drop.includes(id) && !(oneHome && id === "ask-owners"));
  return { now, later: later.slice(0, MOST - now.length) };
}

/** 卡和路擅长的是信以外的步：发到各户、联名、找第三方、取证、认领。主要那封信不归它挑（2026-12-24 线上抽问：常落到“请书面答复”）。 */
export const ADDS: ReadonlySet<string> = new Set([
  "ask-owners", "group-action", "petition", "board-seats", "set-monthly-dues", "special-assessment-vote", "amendment", "amendment-vote", "owner-contact", "board-snow-plan",
  "third-party-note", "contractor", "contractor-bill", "shop-insurance", "compare-bids", "vendor-refund", "before-you-buy", "bought-before-assessment",
  "neighbor-letter", "neighbor-rules", "neighbor-leak", "two-home-repair", "encroachment",
  "who-handles", "photo-log", "inspection",
]);

/** 分工：主要那一样听挑功能的第一名，卡只往上加它擅长的；挑功能什么都没给时整车听卡。最多 MOST 样。 */
export function splitCart(picked: readonly string[], card: readonly string[]): string[] {
  if (!picked.length) return card.slice(0, MOST);
  return [...new Set([picked[0], ...card.filter((id) => ADDS.has(id))])].slice(0, MOST);
}
