// 多户的事由代码把“问每一户”或签名链接递上（2026-12-24 电脑串派活；同日试过 4 帖后新路里默认开，FRETGONE_LINKWHEEL=0 关）。
// 依据：读帖记的 5036 条步子里，很多户一起的处境 59% 用到“每户一条链接表态”，一个人办的只有 11%。
import { fillCard } from "@/lib/fretgone/card/fill";
import { pinsFor } from "@/lib/fretgone/card/cart";
import { askOwners } from "@/lib/fretgone/features/defs/ask-owners";
import { manifestById } from "@/lib/fretgone/features/registry";
import type { BrainState } from "./brain";
import { cardText } from "./card-text";

/** 现在卡上只有 many_owners 这一个值对得上；另两个是帖子库那边的写法。 */
const MANY = new Set(["many_owners", "neighbors", "need_neighbors"]);

type Reply = { offers?: { id: string; title: string; what: string }[]; drafts: { id: string }[]; steps: string[]; state: BrainState };

/** 按这一轮的处境卡补按钮：硬连线那几样（card/cart.ts 的 PINS）哪一轮都放；“问每一户”只在出了信的这一轮放。
 * 漏水那一行归 urgent.ts 排最前。回的卡给记路那一步接着用，不填第二遍。 */
export async function linkwheel<R extends Reply>(reply: R, said: string[], fill = fillCard, letter = true) {
  const card = await fill(said);
  const cards = card.cards ?? [];
  const together = cards.map((c) => c.together);
  const pins = pinsFor(cards);
  const many = letter && together.some((t) => MANY.has(t));
  const drafted = new Set(reply.drafts.map((d) => d.id));
  const shown = new Set(reply.state.shown ?? []);
  let kept = (reply.offers ?? []).filter((x) => !pins.drop.includes(x.id));
  const wanted = [...pins.add.filter((id) => id !== "repair" && id !== "emergency"), ...(many && !pins.drop.includes(askOwners.id) ? [askOwners.id] : [])];
  const added = wanted.filter((id) => !drafted.has(id) && !shown.has(id) && !kept.some((x) => x.id === id));
  const offers = [...kept, ...added.flatMap((id) => { const f = manifestById(id); return f ? [{ id, ...cardText(id, f.title, f.what) }] : []; })];
  if (!added.length) return { reply: { ...reply, offers: kept, steps: [...reply.steps, `linkwheel:none:${together.join("+") || "empty"}`] }, card };
  reply.state.shown = [...added, ...[...shown].filter((x) => !added.includes(x) && !pins.drop.includes(x))].slice(0, 3);
  return { reply: { ...reply, offers, steps: [...reply.steps, ...added.map((id) => `linkwheel:${id}`)] }, card };
}
