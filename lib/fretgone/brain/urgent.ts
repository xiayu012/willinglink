// 正在漏水这类处境，由代码把现成的紧急维修递上（2026-12-24 电脑串派活；新路轻测：屋顶正在漏，车里什么都没有）。
// 词只是头一道便宜的筛子，从不单独作数（2026-12-28：“We have no power over the board”被当成停电）：筛中了，再拿他最新这一句问判断模型一句。
// 只管热线那行、车里摆什么、头一句话快不快；走哪条路不由它定，它也从不打电话、发短信。
import { emergency } from "@/lib/fretgone/features/defs/emergency";
import { repair } from "@/lib/fretgone/features/defs/repair";
import { manifestById } from "@/lib/fretgone/features/registry";
import { HOTLINE, isHappening } from "@/workers/gmail/emergency-intake.mjs";
import type { BrainState, CartItem } from "./brain";
import { cardText } from "./card-text";
import { judge } from "./judge";

const NOW = [
  /\b(water|sewage|rain)\b[^.!?\n]{0,40}\b(is |keeps )?(coming|dripping|pouring|leaking|gushing|flooding|backing up)\b/i,
  /\b(is|it'?s|still|keeps|actively|currently)\s+(dripping|leaking|pouring|flooding|gushing)\b/i,
  /\b(leak(ing)?|flood(ing)?)\b[^.!?\n]{0,30}\b(right now|tonight|as we speak|this (morning|afternoon|evening))\b/i,
  /\b(active|burst)\s+(roof |water |pipe )?(leak|pipe)\b|\bpipe (has )?(just )?burst\b|\bsewage (backup|is backing)\b/i,
  /\b(we|i) (have|'ve had|'ve got|got) no (heat|water|power|hot water|electricity)\b|\bno (heat|water|power|hot water|electricity) (since|right now|tonight|today)\b/i,
  /\bsmell(s|ing)? (of |like )?gas\b|\bgas (smell|leak)\b/i,
  /(正在|还在|一直在|现在|今晚)[^。！？\n]{0,8}(漏|渗水|滴水|淹|冒水)|(漏水|渗水|滴水)[^。！？\n]{0,6}(不停|停不下来|现在)|水[^。！？\n]{0,6}(往下滴|往下流|灌进)|(停暖|停水|停电)了/,
];
/** 短信那条老路（sms-ai.ts）还只按词认，照旧要窄。 */
export const activeNow = (said: string[]) => said.some((t) => NOW.some((p) => p.test(t)));

/** 后面有判断模型把关，筛子可以宽。 */
const WIDER = [
  /\b(trapped|stuck|locked)\b[^.!?\n]{0,30}\b(elevator|lift)\b|\b(elevator|lift)\b[^.!?\n]{0,30}\b(trapped|stuck|locked)\b/i,
  /\b(heat|heating|heater|furnace|boiler|power|electricity|water)\b[^.!?\n]{0,20}\b(is|are|went|has been|been) (out|off|down)\b|\bsparks?\b|\bsparking\b|\bcarbon monoxide\b/i,
  /煤气|燃气|天然气|一氧化碳|着火|起火|失火|冒烟|触电|漏电|漏水|渗水|滴水|淹|倒灌|冒水|污水/,
  /(没有?|停|断)了?(暖气|供暖|热水|水|电|暖)|水管[^。！？\n]{0,4}(爆|破|裂)|爆管|(困|关|卡)[^。！？\n]{0,8}电梯|电梯[^。！？\n]{0,10}(困|关着|卡)/,
];
export const mayBeUrgent = (t: string) => activeNow([t]) || isHappening(t) || WIDER.some((p) => p.test(t));

export const NOW_Q = "This message says that something is putting the person's home or building, or someone in it, in danger or damaging it right now, such as water coming in, fire, smoke, a gas smell, no heat, water or power, or someone trapped in a lift. It does not count if it is over or fixed, if it happened before, or if the words mean something else.";
export const OVER_Q = "This message says that the danger or damage at the person's home is over or fixed.";

/** on：此刻在出事。hotline：给热线（没问成也给）。 */
export type Happening = { on: boolean; hotline: boolean; usd: number };
const QUIET: Happening = { on: false, hotline: false, usd: 0 };

/** 只看他最新这一句。open：上一轮还在出事，这回只问“过去了没有”。一回合最多问一句。 */
export async function happeningNow(fresh: string, open: boolean, ask: typeof judge = judge): Promise<Happening> {
  if (!fresh.trim() || (!open && !mayBeUrgent(fresh))) return open ? { on: true, hotline: true, usd: 0 } : QUIET;
  const { p, usd } = await ask(`What this person just wrote:\n${fresh.slice(0, 6000)}`, [open ? OVER_Q : NOW_Q]).catch(() => ({ p: null, usd: 0 }));
  if (!p) return { on: open, hotline: true, usd };
  const on = open ? p[0] < 0.5 : p[0] >= 0.5;
  return { on, hotline: on, usd };
}

/** 真出事时的头一句，由代码先说，不等 AI。 */
export const FIRST_WORDS = {
  en: `If anyone is in danger, call 911 first. To reach us about an emergency repair, call or text ${HOTLINE}.`,
  zh: `有人有危险，先打 911。要紧急维修，打电话或发短信到 ${HOTLINE} 找我们。`,
};
/** 刚出事的那一回合，头一句也留在定稿最前面。 */
export function withFirstWords<R extends { text: string; state: BrainState }>(reply: R, words: string): R {
  const last = reply.state.messages.at(-1);
  if (last?.role === "assistant") reply.state.messages = [...reply.state.messages.slice(0, -1), { ...last, content: `${words}\n\n${String(last.content ?? "")}` }];
  return { ...reply, text: `${words}\n\n${reply.text}` };
}

type Reply = { offers?: CartItem[]; drafts: { id: string }[]; steps: string[]; state: BrainState };

/** 此刻在出事：催维修和紧急维修排到车的最前面；这一轮没重摆车的，上一轮那几样照旧跟在后面。 */
export function urgentHandoff<R extends Reply>(reply: R, on: boolean): R {
  reply.state.urgent = on || undefined;
  if (!on) return reply;
  const written = new Set(reply.drafts.map((d) => d.id));
  const kept: CartItem[] = reply.offers ?? (reply.state.shown ?? []).flatMap((id) => {
    const f = manifestById(id);
    return f ? [{ id, ...cardText(id, f.title, f.what) }] : [];
  });
  const first = [repair, emergency].filter((f) => !written.has(f.id)).map((f) => ({ id: f.id, ...cardText(f.id, f.title, f.what) }));
  const offers = [...first, ...kept.filter((x) => !first.some((f) => f.id === x.id))].slice(0, 3);
  reply.state.shown = offers.map((o) => o.id);
  return { ...reply, offers, steps: [...reply.steps, "urgent-repair"] };
}
