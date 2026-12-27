// 查资料的那个人接着回话（只团队测试，body.same）。想的那一步原样不动；说话不另起一次只看得到笔记的调用（tell），
// 而是接着 doWork 那段对话往下说：查到的原文它还看得见，缺什么当场再查，不叫人自己去查。
import { gateway, type GatewayMessage } from "./gateway";
import { ENGINE_MODEL, plain } from "./engine";
import { WHOLE_MATTER } from "./own-words";

type Call = { id: string; type?: string; function: { name: string; arguments: string } };
export type Chat = { messages: GatewayMessage[]; tools: { function: { name: string } }[]; run: (x: { c: Call; args: Record<string, unknown> }) => Promise<unknown> };
const LOOK_UPS = new Set(["read_law", "read_sample_documents", "search_web", "open_page", "read_feature", "state_office"]);
const ROUNDS = 2;

export const speakNow = (o: { changed?: string; hasLetter: boolean; first: boolean; zh: boolean; forms?: string; papers?: boolean }) =>
  [
    o.changed ? `The letter as it now stands:\n\n"""\n${o.changed}\n"""` : "",
    o.forms ? `Court forms ${o.forms} are already filled in and handed to them. Say how to file them first.` : "",
    o.papers ? "The papers they file are written out for them below your words." : "",
    `The file is in. Now turn to the person and talk to them. Answer what they want to know first, from what you read, and say where it stands in the law or the documents. If the answer is still missing, look it up now rather than telling them to. Send them to check only what nobody but they can see.${o.hasLetter ? " Say in one sentence what the letter is for." : ""}${o.first ? "" : " Begin with what the thing that just came in means for them."} Short enough to read on a phone in one go. Talk to them as "you".${o.zh ? " Write in Chinese." : ""}`,
  ].filter(Boolean).join("\n\n");

/** said 为空就是没说成，由外面退回 tell()。found：这一步查到的原文开头，记进卷宗。 */
export async function sameSpeaker(chat: Chat, ask: string, { call = gateway, more = () => true }: { call?: typeof gateway; /** 还有没有时间再查。 */ more?: () => boolean } = {}) {
  const tools = chat.tools.filter((t) => LOOK_UPS.has(t.function.name));
  const messages: GatewayMessage[] = [...chat.messages, { role: "user", content: ask }];
  const found: string[] = [];
  let usd = 0, looks = 0;
  // 最后多出的一次：查够了它还要查，回它一句没有了，让它开口。工具表不能撤（历史里有工具记录）。
  for (let i = 0; i <= ROUNDS + 1; i++) {
    const r = await call({ system: WHOLE_MATTER, note: "", messages, tools: tools as never, model: ENGINE_MODEL, effort: "high", timeout: 60_000, maxTokens: 8000 }).catch(() => null);
    if (!r) break;
    usd += r.usd;
    const calls = (r.message.tool_calls ?? []) as Call[];
    // 带着工具调用写的话是查之前的话，不给人看。
    if (!calls.length) return { said: plain(String(r.message.content ?? "")).trim(), usd, found: found.slice(0, 3), looks };
    messages.push(r.message);
    const may = i < ROUNDS && more();
    const outs = await Promise.all(calls.map(async (c) => {
      let args: Record<string, unknown> = {};
      try { args = JSON.parse(c.function.arguments || "{}"); } catch {}
      if (!may || !LOOK_UPS.has(c.function.name)) return { c, args, out: { error: "no more look-ups: answer now from what you have" }, ran: false };
      return { c, args, out: await chat.run({ c, args }).catch(() => ({ error: "that did not work" })), ran: true };
    }));
    for (const { c, args, out, ran } of outs) {
      const text = (typeof out === "string" ? out : JSON.stringify(out) ?? "").slice(0, 12_000);
      messages.push({ role: "tool", tool_call_id: c.id, content: text });
      if (ran && !(out as { error?: unknown } | undefined)?.error) { looks++; found.push(`Looked up while answering (${c.function.name} ${Object.values(args).join(" ").slice(0, 150)}): ${text.slice(0, 400)}`); }
    }
  }
  return { said: "", usd, found: found.slice(0, 3), looks };
}
