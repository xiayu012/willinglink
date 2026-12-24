// 团队测试开关（2026-12-24 jimmy：“自己给自己发这句话都行了”）：第一轮答完没出信，代码在同一次请求里替用户追加一轮。
// 只有带 team 标记、test、bare、selfstep 的请求走这里（route.ts），真用户不变。
import { letterDone, type talk } from "./brain";

/** 电脑串线上试过的那一句，原样，不改写不加别的。 */
export const SELF_LINE = "Write out the message I should send.";

type Reply = NonNullable<Awaited<ReturnType<typeof talk>>>;

/** 回话里已经是一封成段的信：有称呼或主题行，并且有落款或够长。 */
export const holdsLetter = (text: string) => /^\s*(?:subject\s*:|dear\b|to (?:the|my) |hello\b|hi [^\n]{0,40},)/im.test(text) && (/^\s*(?:sincerely|thank you|thanks|regards|best|respectfully)\b[,.]?\s*$/im.test(text) || text.length > 500);

/** 缺了就写不了的问题：以问句收尾，而且这一轮没读过法条。 */
const stillAsking = (r: Reply) => /[?？]["'”’）)]*\s*$/.test(r.text.trim()) && !r.steps.some((s) => s.startsWith("read_law:"));

export const needsStep = (r: Reply) => !letterDone(r.steps, r.drafts) && !holdsLetter(r.text) && !stillAsking(r);

export async function selfstep(first: Reply, again: (state: Reply["state"], line: string) => Promise<Reply | null>): Promise<Reply> {
  if (!needsStep(first)) return first;
  const second = await again(first.state, SELF_LINE);
  // 第二轮没答上：第一轮照样给人。
  if (!second) return { ...first, steps: [...first.steps, "selfstep:failed"] };
  const offers = [...(first.offers ?? []), ...(second.offers ?? []).filter((o) => !(first.offers ?? []).some((x) => x.id === o.id))];
  // 两轮的读入量加在一起报。
  const timing = first.timing && second.timing ? { ...first.timing, tools: [...first.timing.tools, ...second.timing.tools], cacheRead: (first.timing.cacheRead ?? 0) + (second.timing.cacheRead ?? 0), cacheWrite: (first.timing.cacheWrite ?? 0) + (second.timing.cacheWrite ?? 0), fresh: (first.timing.fresh ?? 0) + (second.timing.fresh ?? 0), out: (first.timing.out ?? 0) + (second.timing.out ?? 0), totalMs: (first.timing.totalMs ?? 0) + (second.timing.totalMs ?? 0) } : (second.timing ?? first.timing);
  return { ...second, text: `${first.text}\n\n${second.text}`, offer: second.offer ?? first.offer, offers, steps: [...first.steps, "selfstep", ...second.steps], usd: first.usd + second.usd, timing };
}
