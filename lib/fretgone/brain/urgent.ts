// 正在漏水这类处境，由代码把现成的紧急维修递上（2026-12-24 电脑串派活；新路轻测：屋顶正在漏，车里什么都没有）。
// 只认“此刻还在发生”：过去漏过、理赔里提过漏水的不算（那种词 isHappening 也会认，这里要更窄）。
import { emergency } from "@/lib/fretgone/features/defs/emergency";
import { repair } from "@/lib/fretgone/features/defs/repair";
import { manifestById } from "@/lib/fretgone/features/registry";
import type { BrainState, CartItem } from "./brain";
import { cardText } from "./card-text";

const NOW = [
  /\b(water|sewage|rain)\b[^.!?\n]{0,40}\b(is |keeps )?(coming|dripping|pouring|leaking|gushing|flooding|backing up)\b/i,
  /\b(is|it'?s|still|keeps|actively|currently)\s+(dripping|leaking|pouring|flooding|gushing)\b/i,
  /\b(leak(ing)?|flood(ing)?)\b[^.!?\n]{0,30}\b(right now|tonight|as we speak|this (morning|afternoon|evening))\b/i,
  /\b(active|burst)\s+(roof |water |pipe )?(leak|pipe)\b|\bpipe (has )?(just )?burst\b|\bsewage (backup|is backing)\b/i,
  /\b(we|i) (have|'ve had|'ve got|got) no (heat|water|power|hot water|electricity)\b|\bno (heat|water|power|hot water|electricity) (since|right now|tonight|today)\b/i,
  /\bsmell(s|ing)? (of |like )?gas\b|\bgas (smell|leak)\b/i,
  /(正在|还在|一直在|现在|今晚)[^。！？\n]{0,8}(漏|渗水|滴水|淹|冒水)|(漏水|渗水|滴水)[^。！？\n]{0,6}(不停|停不下来|现在)|水[^。！？\n]{0,6}(往下滴|往下流|灌进)|(停暖|停水|停电)了/,
];

export const activeNow = (said: string[]) => said.some((t) => NOW.some((p) => p.test(t)));

type Reply = { offers?: CartItem[]; drafts: { id: string }[]; steps: string[]; state: BrainState };

/** 此刻在出事：催维修和紧急维修排到车的最前面；这一轮没重摆车的，上一轮那几样照旧跟在后面。 */
export function urgentHandoff<R extends Reply>(reply: R, said: string[]): { reply: R; urgent: boolean } {
  if (!activeNow(said)) return { reply, urgent: false };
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
