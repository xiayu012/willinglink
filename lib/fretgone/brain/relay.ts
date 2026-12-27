import type { BrainReply, BrainState } from "./brain";
import { ENGINE_MODEL, plain } from "./engine";
import { gateway } from "./gateway";
import { LETTER_STARTS, letterSpan, sealLetter } from "./own-letter";
import { personSaid, WHOLE_MATTER } from "./own-words";
import { FIND_POINT, findPoint } from "./turning-point";

// 第一次说一件事，走接力（jimmy 2026-12-26 同意接上网站）：找点 → 写信 → 说话，每一步只看该看的。
// 说话那一步看不到他的原帖，只看点和信：原帖一到眼前，回话就被最吓人的那件事牵走（斧头案，同一天试过五种摆法）。
// 不背网站的总说明，也不带工具：带着总说明那次，点想对了，写给他时提都没提。哪一步没成，就退回原来的走法。
// 下面两句是他批准的原文，不改。FRETGONE_RELAY=0 可关。
export const WRITE_LETTER = "Write out the message this person should send, built around that point, in English.";
export const SAY_WHY = "In a few sentences, tell them what their matter turns on and why, and what this letter does about it.";
export const relayOn = () => process.env.FRETGONE_RELAY !== "0";

/** 他用中文写的，照试成的那次点明用中文；别的语言跟着点走（点是用他的语言写的）。 */
export const sayWhy = (post: string) => (/[\u4e00-\u9fff]/.test(post) ? SAY_WHY.replace("In a few sentences,", "In a few sentences, in Chinese,") : SAY_WHY);

/** 只留信本身：主题行（或称呼）之前的话、分隔线之后的交代、落款之后的交代都不要。
 *  2026-12-26 线上：“Notes before sending:” 前面没有分隔线，跟着信一起交出去了。 */
export function onlyTheLetter(text: string): string {
  const t = plain(text), from = t.search(LETTER_STARTS);
  if (from < 0) return "";
  const body = t.slice(from).split(/^[ \t]*-{3,}[ \t]*$/m)[0], at = letterSpan(body);
  return (at ? body.slice(0, at.end) : body).trim();
}

type Relayed = { reply?: BrainReply; point: string; usd: number };
/** 一步一问，花费记在一起。 */
function asker(call: typeof gateway) {
  const spent = { usd: 0 };
  const ask = async (content: string) => {
    const got = await call({ system: WHOLE_MATTER, note: "", messages: [{ role: "user", content }], tools: [], model: ENGINE_MODEL, effort: "high", timeout: 80_000, maxTokens: 8000 }).catch(() => null);
    spent.usd += got?.usd ?? 0;
    return String(got?.message.content ?? "").trim();
  };
  return { ask, spent };
}

export async function relay(post: string, call: typeof gateway = gateway): Promise<Relayed> {
  const { ask, spent } = asker(call);
  const found = await findPoint(post, call), point = found.point;
  spent.usd += found.usd;
  if (!point) return { point, usd: spent.usd };
  const letter = onlyTheLetter(await ask(`Someone wrote this:\n\n"""\n${post}\n"""\n\n${FIND_POINT}\n\n${point}\n\n${WRITE_LETTER}`));
  if (letter.length < 200) return { point, usd: spent.usd };
  const said = plain(await ask(`Someone's matter turns on this:\n\n${point}\n\nThis letter was written for them to send:\n\n"""\n${letter}\n"""\n\n${sayWhy(post)}`)).trim();
  const { usd } = spent;
  if (!said) return { point, usd };
  const text = `${said}\n\n${sealLetter(letter)}`;
  return { point, usd, reply: { text, offers: [], drafts: [], state: { messages: [{ role: "user", content: post }, { role: "assistant", content: text }], drafts: [], point }, steps: ["point", "relay"], usd } };
}

/** 对方回信了：看着点、寄出去的信、对方的话，写下一封，再说给他听。每一步都看不到他的原帖。
 *  斧头案：业委会回“私人纠纷，与我们无关”，它接的是“那他对我家就没有任何权力，请书面确认”。
 *  这段对话以前没留下点的（功能信、老对话），先拿他自己的话找一次。theirs 是别人写的，只当材料引用。 */
export async function relayAnswer(before: BrainState, { letter, theirs, notice }: { letter: string; theirs: string; notice: string }, call: typeof gateway = gateway): Promise<Relayed> {
  const { ask, spent } = asker(call);
  const own = personSaid(before.messages).trim();
  let point = before.point ?? "";
  if (!point && own) { const found = await findPoint(own, call); point = found.point; spent.usd += found.usd; }
  if (!point) return { point, usd: spent.usd };
  const answer = theirs.slice(0, 4000);
  const next = onlyTheLetter(await ask(`Someone's matter turns on this:\n\n${point}\n\nThis letter was sent:\n\n"""\n${letter}\n"""\n\nThe answer that came back:\n\n"""\n${answer}\n"""\n\n${WRITE_LETTER}`));
  if (next.length < 200) return { point, usd: spent.usd };
  const said = plain(await ask(`Someone's matter turns on this:\n\n${point}\n\nTheir letter was answered:\n\n"""\n${answer}\n"""\n\nThis letter was written for them to send next:\n\n"""\n${next}\n"""\n\n${sayWhy(own)}`)).trim();
  const { usd } = spent;
  if (!said) return { point, usd };
  const text = `${said}\n\n${sealLetter(next)}`;
  return { point, usd, reply: { text, offers: [], drafts: before.drafts, state: { ...before, messages: [...before.messages, { role: "user", content: notice }, { role: "assistant", content: text }], point }, steps: ["point", "relay:answer"], usd } };
}
