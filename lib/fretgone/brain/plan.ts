import { ALL_FEATURES } from "@/lib/fretgone/features/registry";
import type { gateway, GatewayMessage } from "./gateway";

// 先通盘想一遍，再动手（jimmy 2026-12-20：承包商疑似回扣那一例，“AI 还是没有做到像人一样聪明，去考虑大局”“功能只是可以被调用的选项”“怕你只是往提示词里塞词”）。
// 所以不是加一句提示，而是代码在它第一次翻功能时单独叫一个更强的模型，带着全部功能说明想一遍：目标、各方、手里有什么权力、先后顺序、每步得到什么。
// 同一案例实测：gpt-6.1-sol 约 2 美分，能想到董事配偶自己查账、先固定证据再惊动人、罢免、保险通知；对话用的小模型单独做只会推一封信。
export const PLAN_MODEL = process.env.FRETGONE_PLAN_MODEL?.trim() || "openai/gpt-6.1-sol";

const CATALOG = ALL_FEATURES.filter((f) => !f.hidden).map((f) => `${f.id}: ${f.title}. ${f.what} ${f.pickNote ?? ""}`).join("\n");

const SYSTEM = `You are the best advisor anyone around a homeowners association could have: you know how these disputes actually go, the money, the law and the people. You think the whole situation through before anything is written: what this person really wants to end up with; what each other party wants and fears; who actually holds power here and every lever there is (rights particular to this person or their household, votes, removing people, insurers, regulators, courts, police, the management contract, the other owners), including ones they have not thought of; what order to do things in so that evidence is secured before anyone is alerted and retaliation is hard; what each step gets them and what they do if it is ignored; and which of our letters below serve which step. Think past getting answers to how this person ends up rid of the problem for good: what could be taken away from, or replaced on, the side causing it (a director, a manager, a vendor, a rule, a contract) once the facts are in, and what it takes to get there.
If one plain request is all this needs, reply with exactly SIMPLE.
Otherwise write to the person themselves, in their language, plain words, no headings or bold, no letter ids or feature names, under 500 characters in Chinese or 200 words in English. They have just had their situation said back to them, so do not restate it. Say what you would aim for; then up to four numbered steps in order, each with what it gets them; then what to do today. Say plainly what no letter of ours can do. Do not cite statute numbers; where a step rests on a legal right, say it is worth confirming. End by asking whether to write the first letter for them now.
After that, on a last line of its own, write FIRST: and the id of that first letter (or FIRST: none).

Our letters:
${CATALOG}`;

/** 通盘想一遍，写给本人看的话。想不出、模型不通、或事情很简单，就返回空：对话照常进行。
 *  实测（2026-12-20）：让对话用的小模型转述，它会丢掉整个路线只推一封信，所以这段话原样给人看。 */
export async function planCase(messages: GatewayMessage[], call: typeof gateway, urgent: boolean): Promise<{ plan: string; first: string; usd: number }> {
  const said = messages.filter((m) => m.role === "user").map((m) => String(m.content ?? "")).join("\n\n").slice(0, 12_000);
  const got = await call({ system: SYSTEM, urgent, note: `Today: ${new Date().toISOString().slice(0, 10)}`, messages: [{ role: "user", content: said }], tools: [], model: PLAN_MODEL, maxTokens: 3000 });
  const text = String(got?.message.content ?? "").trim();
  const first = /\n\s*FIRST:\s*([a-z0-9-]+)\s*$/i.exec(text)?.[1] ?? "";
  const plan = text.replace(/\n\s*FIRST:.*$/i, "").trim();
  return { plan: /^SIMPLE\b/.test(plan) ? "" : plan, first, usd: got?.usd ?? 0 };
}
