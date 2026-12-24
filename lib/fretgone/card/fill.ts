// 填卡这一步（2026-12-24 接线）：网页聊天每轮另调一次小模型填卡，代码校验后走 cartFor，把该有的步放进购物车。
// 模型读到的只有下面那一句（jimmy 2026-12-24 批的原句，一个字不加）、格子名、选项和他本人说的话。不动大脑总说明和别的工具。
import { gateway, type GatewayMessage } from "@/lib/fretgone/brain/gateway";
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

const TOOL = { type: "function" as const, function: { name: "record_matter", description: "Record the facts of this person's matter in the fixed slots. Fill only what they have said. Use unknown for anything they have not said.", parameters: CARD_SCHEMA } };

// 那一句叫它没说到的填 unknown，多数格子的选项里没有 unknown：代码归到 other（“填不进”），不因此整张作废。
// 填了别格的值也一样，只把那一格记 other（2026-12-24：“想把业委会换掉”那句 stage 填错，整张被丢）。
function settle(raw: unknown) {
  const cards = (raw as { cards?: unknown } | null)?.cards;
  if (!Array.isArray(cards)) return raw;
  return { cards: cards.map((c) => {
    if (!c || typeof c !== "object") return c;
    const out = { ...(c as Record<string, unknown>) };
    // 没说自己是谁（“我收到罚款通知”）：来这里的默认是业主；租客、董事会自己会说。归到 other 的话一样都查不出（2026-12-24 线上实测）。
    // 同一种情况小模型也常填 other（2026-12-24 线上十题：罚款、屋顶两题因此一样都没查出来或只剩通用信）。
    if (out.who === "unknown" || out.who === "other") out.who = "owner";
    for (const [cell, values] of Object.entries(CARD_CELLS)) if (out[cell] && !(values as readonly string[]).includes(String(out[cell]))) out[cell] = "other";
    if (typeof out.state === "string" && out.state.toLowerCase() !== "unknown" && !CARD_STATES.includes(out.state.toUpperCase())) out.state = "unknown";
    if (Array.isArray(out.has)) { const has = out.has.filter((h) => (CARD_HAS as readonly unknown[]).includes(h) && (h !== "none" || (out.has as unknown[]).length === 1)); out.has = has.length ? has : ["none"]; }
    if (Array.isArray(out.also)) out.also = out.also.filter((h) => (CARD_CELLS.other as readonly unknown[]).includes(h));
    return out;
  }) };
}

/** said：他本人说过的话，一句一条。调不通、没填或不合格都回空车，聊天照旧。 */
export async function fillCard(said: string[], { call = gateway } = {}): Promise<{ cards: Card[] | null; now: string[]; usd: number; ms: number }> {
  const began = Date.now();
  const messages: GatewayMessage[] = said.filter((s) => s.trim()).map((s) => ({ role: "user", content: s.slice(-6000) }));
  const got = messages.length ? await call({ system: "", note: "", messages, tools: [TOOL], toolChoice: TOOL.function.name, timeout: 8000, maxTokens: 1500 }) : null;
  let raw: unknown = null;
  try { raw = JSON.parse(got?.message.tool_calls?.[0]?.function.arguments ?? "null"); } catch {}
  const read = raw ? cartFromFill(settle(raw)) : null;
  if (read && !read.cards) console.warn("card rejected", read.problems.join("; ").slice(0, 300));
  return { cards: read?.cards ?? null, now: read?.cards ? read.now : [], usd: got?.usd ?? 0, ms: Date.now() - began };
}
