// 正在漏水这类处境，由代码把现成的紧急维修递上（2026-12-24 电脑串派活；新路轻测：屋顶正在漏，车里什么都没有）。
// 是不是此刻在出事，看处境卡（card/cart.ts 的 PINS：clock=danger_now 且事由是维修）。
import { emergency } from "@/lib/fretgone/features/defs/emergency";
import { repair } from "@/lib/fretgone/features/defs/repair";
import type { Card } from "@/lib/fretgone/card/card";
import { pinsFor } from "@/lib/fretgone/card/cart";
import { manifestById } from "@/lib/fretgone/features/registry";
import type { BrainState, CartItem } from "./brain";
import { cardText } from "./card-text";

type Reply = { offers?: CartItem[]; drafts: { id: string }[]; steps: string[]; state: BrainState };

/** 此刻在出事：催维修和紧急维修排到车的最前面；这一轮没重摆车的，上一轮那几样照旧跟在后面。 */
export function urgentHandoff<R extends Reply>(reply: R, cards: readonly Card[] | null): { reply: R; urgent: boolean } {
  if (!pinsFor(cards ?? []).add.includes(repair.id)) return { reply, urgent: false };
  const written = new Set(reply.drafts.map((d) => d.id));
  const kept: CartItem[] = reply.offers ?? (reply.state.shown ?? []).flatMap((id) => {
    const f = manifestById(id);
    return f ? [{ id, ...cardText(id, f.title, f.what) }] : [];
  });
  const first = [repair, emergency].filter((f) => !written.has(f.id)).map((f) => ({ id: f.id, ...cardText(f.id, f.title, f.what) }));
  const offers = [...first, ...kept.filter((x) => !first.some((f) => f.id === x.id))].slice(0, 3);
  reply.state.shown = offers.map((o) => o.id);
  return { reply: { ...reply, offers, steps: [...reply.steps, "urgent-repair"] }, urgent: true };
}
