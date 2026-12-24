// 填卡这一步（2026-12-24）：给模型的参数结构、填回来的校验、接到购物车。还没接线：
// 模型读到的那句说明要 jimmy 点头，这里故意不写；接的时候把它和 CARD_SCHEMA 一起做成一个工具，填回来交给 cartFromFill。
import { CARD_CELLS, CARD_HAS, CARD_STATES, checkCards, type Card } from "./card";
import { cartFor, MOST } from "./cart";

const oneOf = (values: readonly string[]) => ({ type: "string" as const, enum: [...values] });
const many = (values: readonly string[]) => ({ type: "array" as const, items: oneOf(values) });

const properties = {
  ...Object.fromEntries(Object.entries(CARD_CELLS).map(([cell, values]) => [cell, oneOf(values)])),
  state: oneOf([...CARD_STATES, "unknown"]),
  has: many(CARD_HAS),
  also: many(CARD_CELLS.other),
};

/** 一件事一张卡；只有格子和选项，没有解释。 */
export const CARD_SCHEMA = {
  type: "object" as const,
  properties: { cards: { type: "array" as const, minItems: 1, items: { type: "object" as const, properties, required: Object.keys(properties), additionalProperties: false } } },
  required: ["cards"],
  additionalProperties: false,
};

/** 模型填回来的东西 → 购物车。不合格就整批不收（不猜、不补），调用方照原来的办法走。最急的那件排前。 */
export function cartFromFill(raw: unknown): { cards: Card[]; now: string[]; later: string[] } | { cards: null; problems: string[] } {
  const read = checkCards((raw as { cards?: unknown } | null)?.cards);
  if (!read.cards) return { cards: null, problems: read.problems };
  const carts = read.cards.map(cartFor);
  // 几件事时轮着各拿一样（急的那件先拿），不让头一件把三个位子占满。
  const takeTurns = (lists: string[][]) => [...new Set(lists[0].concat(...lists.slice(1)).map((_, i) => lists.map((l) => l[i])).flat().filter(Boolean))];
  const now = takeTurns(carts.map((c) => c.now)).slice(0, MOST);
  const later = takeTurns(carts.map((c) => c.later)).filter((id) => !now.includes(id)).slice(0, MOST - now.length);
  return { cards: read.cards, now, later };
}
