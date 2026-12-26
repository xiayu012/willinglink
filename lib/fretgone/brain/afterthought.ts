// 说完再想，有要紧的才补一句（jimmy 2026-12-20：“慢慢想，查资料，回头挑毛病”；2026-12-26：“说完一次消息，然后思考，然后再补充一句消息。
// 如果觉得没问题，就不用补充”）。不是另找一个模型来挑错（12-22 试过，效果不好，他让舍弃了），是它自己说完再想一遍。
// 现在只有团队测试带 secondThought 才走，看过原话再定上不上线。

import type { BrainReply } from "./brain";
import { onlyLetter } from "./selfstep";
import { THOUGHT_LINE } from "./own-words";

type Reply = BrainReply;

/** 说“没有了”也算不出声：它有时不肯交白卷。只认整条就是这么一句的，后面跟着正事的照样给人看。 */
const NOTHING = /^[\s"'“”*().（）\[\]]*(?:nothing(?: (?:else|more|further|important))?(?: to add)?|none|no|n\/a|no reply|empty|没有(?:了|别的了?|其他的?了?|要补充的了?)?|无)[\s"'“”*().。!！（）\[\]]*$/i;

const sentences = (t: string) => t.split(/(?<=[.!?。！？])\s*|\n+/).map((s) => s.trim()).filter(Boolean);
const same = (s: string) => s.replace(/[\s*#\-•\d.、,，]+/g, "").toLowerCase();

/** 真要给人看的那几句：没话说是空的；又写一封信的不要信；前面一字不差说过的句子不再说。 */
export function worthSaying(second: string, first: string): string {
  if (NOTHING.test(second)) return "";
  const letter = onlyLetter(second);
  const said = new Set(sentences(first).map(same));
  const lines = (letter ? second.replace(letter, "") : second).split("\n").map((line) => {
    const all = sentences(line), kept = all.filter((s) => !said.has(same(s)));
    return kept.length === all.length ? line : kept.join(" ");
  });
  const text = lines.join("\n").replace(/\n{3,}/g, "\n\n").trim();
  return NOTHING.test(text) ? "" : text;
}

/** more：要补的那几句，没有就是空的。raw：它原样说了什么，测试时看它是真不出声还是被代码挡下的。 */
export async function afterthought(reply: Reply, again: (state: Reply["state"], line: string) => Promise<Reply | null>): Promise<{ more: string; raw: string; usd: number; steps: string[] }> {
  const r = await again(structuredClone(reply.state), THOUGHT_LINE);
  if (!r) return { more: "", raw: "", usd: 0, steps: ["afterthought:failed"] };
  return { more: worthSaying(r.text, reply.text), raw: r.text, usd: r.usd, steps: r.steps };
}
