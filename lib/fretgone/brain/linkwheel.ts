// 多户的事由代码把“问每一户”或签名链接递上（2026-12-24 电脑串派活；同日试过 4 帖后新路里默认开，FRETGONE_LINKWHEEL=0 关）。
// 依据：读帖记的 5036 条步子里，很多户一起的处境 59% 用到“每户一条链接表态”，一个人办的只有 11%。
import { fillCard } from "@/lib/fretgone/card/fill";
import type { Card } from "@/lib/fretgone/card/card";
import { askOwners } from "@/lib/fretgone/features/defs/ask-owners";
import { petition } from "@/lib/fretgone/features/defs/petition";
import type { BrainState } from "./brain";
import { cardText } from "./card-text";
import { needsRecall } from "./first-step";

/** 现在卡上只有 many_owners 这一个值对得上；另两个是帖子库那边的写法。 */
const MANY = new Set(["many_owners", "neighbors", "need_neighbors"]);
const SIGNING = new Set(["special_assessment_or_reserves", "board_meetings_elections_or_votes"]);

type Reply = { offers?: { id: string; title: string; what: string }[]; drafts: { id: string }[]; steps: string[]; state: BrainState };

/** 出了信的这一轮补填一次处境卡，够多户就把“问每一户”放在车的最后。回的卡给记路那一步接着用，不填第二遍。 */
export async function linkwheel<R extends Reply>(reply: R, said: string[], fill = fillCard) {
  const card = await fill(said);
  const cards = card.cards ?? [];
  const together = cards.map((c) => c.together);
  const many = together.some((t) => MANY.has(t));
  // 联名罢免董事、大家一起反对摊派这类事，要的是签名链接，不是“挨家问情况”（2026-12-24 线上实测递错了）。
  // 罢免本来就得凑签名，他只说了自己也给；摊派和表决只在很多人一起时给。
  const signing = needsRecall(said.join("\n")) || (many && cards.some((c) => SIGNING.has(c.matter)))
    // 反对摊派时他常只说“几个邻居和我”，卡填成 few_neighbors（线上 40 户那帖）：也给。
    || cards.some((c) => c.together === "few_neighbors" && c.matter === "special_assessment_or_reserves");
  const feature = signing ? petition : askOwners;
  const id = feature.id;
  const drop = signing ? askOwners.id : "";
  const kept = (reply.offers ?? []).filter((x) => x.id !== drop);
  const already = [...kept, ...reply.drafts].some((x) => x.id === id) || (reply.state.shown ?? []).includes(id);
  if ((!many && !signing) || already) return { reply: { ...reply, offers: kept, steps: [...reply.steps, `linkwheel:none:${together.join("+") || "empty"}`] }, card };
  reply.state.shown = [id, ...(reply.state.shown ?? []).filter((x) => x !== drop)].slice(0, 3);
  const offers = [...kept, { id, ...cardText(id, feature.title, feature.what) }];
  return { reply: { ...reply, offers, steps: [...reply.steps, `linkwheel:${id}`] }, card };
}
