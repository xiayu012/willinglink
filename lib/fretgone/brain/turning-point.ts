import { ENGINE_MODEL } from "./engine";
import { gateway } from "./gateway";
import { WHOLE_MATTER } from "./own-words";

// 答之前，AI 先对自己说一句：整件事的扭转点在哪（jimmy 2026-12-26：“不是去问用户，而是一个提醒 AI 的动作……先做好了这个动作，
// 后面 AI 自己才会去翻找各种东西”）。只有方向，不教规矩。存在这段对话里（state.point），不写进给用户的话。
// 他的话从头到尾当一段别人写的材料，不当对话：一进对话它就跟着他强调的事走，把刚想到的点放到最后一条（斧头案各跑一次比过）。
// 下面两句是他批准的原文，不改。没问成就照旧答。FRETGONE_TURNING_POINT=0 可关。
export const FIND_POINT = "What is the turning point of this whole matter: the one point that, if it flipped, the way one fact proven the other way can flip a court case, would change everything?";
export const TELL_THEM = "Write what the person who wrote it should be told, built around that point, in their language.";
const material = (text: string) => `Someone wrote this:\n\n"""\n${text}\n"""\n\n${FIND_POINT}`;
/** 一两句话的提问没有“整件事”，不用多等这一步。 */
const LONG_ENOUGH = 160;
export const wholeMatter = (text: string) => text.replace(/[\u4e00-\u9fff]/g, "xxx").trim().length >= LONG_ENOUGH;
export const pointsOn = () => process.env.FRETGONE_TURNING_POINT !== "0";

export async function findPoint(text: string, call: typeof gateway = gateway): Promise<{ point: string; usd: number }> {
  const got = await call({ system: WHOLE_MATTER, note: "", messages: [{ role: "user", content: material(text) }], tools: [], model: ENGINE_MODEL, effort: "high", timeout: 45_000, maxTokens: 6000 }).catch(() => null);
  return { point: String(got?.message.content ?? "").trim().slice(0, 1500), usd: got?.usd ?? 0 };
}

/** 交给引擎的那段话：材料、它自己想出的点，接着往下写。 */
export const fromPoint = (text: string, point: string) => `${material(text)}\n\n${point}\n\n${TELL_THEM}`;
