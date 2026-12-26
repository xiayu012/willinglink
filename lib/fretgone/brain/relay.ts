import type { BrainReply } from "./brain";
import { ENGINE_MODEL, plain } from "./engine";
import { gateway } from "./gateway";
import { LETTER_STARTS, sealLetter } from "./own-letter";
import { WHOLE_MATTER } from "./own-words";
import { FIND_POINT, findPoint } from "./turning-point";

// 第一次说一件事，走接力（jimmy 2026-12-26 同意接上网站）：找点 → 写信 → 说话，每一步只看该看的。
// 说话那一步看不到他的原帖，只看点和信：原帖一到眼前，回话就被最吓人的那件事牵走（斧头案，同一天试过五种摆法）。
// 不背网站的总说明，也不带工具：带着总说明那次，点想对了，写给他时提都没提。哪一步没成，就退回原来的走法。
// 下面两句是他批准的原文，不改。FRETGONE_RELAY=0 可关。
export const WRITE_LETTER = "Write out the message this person should send, built around that point, in English.";
export const SAY_WHY = "In a few sentences, tell them what their matter turns on and why, and what this letter does about it.";
export const relayOn = () => process.env.FRETGONE_RELAY !== "0";

/** 他用中文写的，照试成的那次点明用中文；别的语言跟着点走（点是用他的语言写的）。 */
const say = (post: string) => (/[\u4e00-\u9fff]/.test(post) ? SAY_WHY.replace("In a few sentences,", "In a few sentences, in Chinese,") : SAY_WHY);

/** 只留信本身：主题行（或称呼）之前的话、分隔线之后的交代都不要。 */
export function onlyTheLetter(text: string): string {
  const t = plain(text), from = t.search(LETTER_STARTS);
  return from < 0 ? "" : t.slice(from).split(/^[ \t]*-{3,}[ \t]*$/m)[0].trim();
}

export async function relay(post: string, call: typeof gateway = gateway): Promise<{ reply?: BrainReply; point: string; usd: number }> {
  let usd = 0;
  const ask = async (content: string) => {
    const got = await call({ system: WHOLE_MATTER, note: "", messages: [{ role: "user", content }], tools: [], model: ENGINE_MODEL, effort: "high", timeout: 80_000, maxTokens: 8000 }).catch(() => null);
    usd += got?.usd ?? 0;
    return String(got?.message.content ?? "").trim();
  };
  const found = await findPoint(post, call), point = found.point;
  usd += found.usd;
  if (!point) return { point, usd };
  const letter = onlyTheLetter(await ask(`Someone wrote this:\n\n"""\n${post}\n"""\n\n${FIND_POINT}\n\n${point}\n\n${WRITE_LETTER}`));
  if (letter.length < 200) return { point, usd };
  const said = plain(await ask(`Someone's matter turns on this:\n\n${point}\n\nThis letter was written for them to send:\n\n"""\n${letter}\n"""\n\n${say(post)}`)).trim();
  if (!said) return { point, usd };
  const text = `${said}\n\n${sealLetter(letter)}`;
  return { point, usd, reply: { text, offers: [], drafts: [], state: { messages: [{ role: "user", content: post }, { role: "assistant", content: text }], drafts: [], point }, steps: ["point", "relay"], usd } };
}
