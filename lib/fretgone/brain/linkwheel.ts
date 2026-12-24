// 多户的事由代码把“问每一户”递上（2026-12-24 电脑串派活；同日试过 4 帖后新路里默认开，FRETGONE_LINKWHEEL=0 关）。
// 依据：读帖记的 5036 条步子里，很多户一起的处境 59% 用到“每户一条链接表态”，一个人办的只有 11%。
import { fillCard } from "@/lib/fretgone/card/fill";
import type { Card } from "@/lib/fretgone/card/card";
import { askOwners } from "@/lib/fretgone/features/defs/ask-owners";
import type { BrainState } from "./brain";
import { cardText } from "./card-text";

/** 现在卡上只有 many_owners 这一个值对得上；另两个是帖子库那边的写法。 */
const MANY = new Set(["many_owners", "neighbors", "need_neighbors"]);

type Reply = { offers?: { id: string; title: string; what: string }[]; drafts: { id: string }[]; steps: string[]; state: BrainState };

/** 出了信的这一轮补填一次处境卡，够多户就把“问每一户”放在车的最后。回的卡给记路那一步接着用，不填第二遍。 */
export async function linkwheel<R extends Reply>(reply: R, said: string[], fill = fillCard) {
  const card = await fill(said);
  const together = card.cards?.map((c: Card) => c.together) ?? [];
  const id = askOwners.id;
  const already = [...(reply.offers ?? []), ...reply.drafts].some((x) => x.id === id) || (reply.state.shown ?? []).includes(id);
  if (!together.some((t) => MANY.has(t)) || already) return { reply: { ...reply, steps: [...reply.steps, `linkwheel:none:${together.join("+") || "empty"}`] }, card };
  reply.state.shown = [id, ...(reply.state.shown ?? [])].slice(0, 3);
  const offers = [...(reply.offers ?? []), { id, ...cardText(id, askOwners.title, askOwners.what) }];
  return { reply: { ...reply, offers, steps: [...reply.steps, `linkwheel:${id}`] }, card };
}
