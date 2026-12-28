// 话里叫他写信给谁、却没把信交出来：同一回合补写一封（jimmy 2026-12-28）。该不该补是意思上的事，问判断模型一句，不用词表。
// 最多多问两次：判断一次、主模型一次。哪一步没成都当没这回事，回话照旧。
import { generateText, type LanguageModel, type ModelMessage, type ToolSet } from "ai";
import { judge } from "./judge";
import { ownLetter } from "./own-letter";

const Q = "The reply tells this person to write, email or send a letter, request or complaint to someone who can receive it, and no text for it is written out above or in the reply. Phoning, police, seeing a lawyer, finding a document, sending something to this website, and filing an official form do not count.";
/** 主模型用的那一代不收“必须叫这个工具”（接口直接退回 400），所以只给这一样工具，再用这一句说明。 */
const WRITE = "Write that letter for me now with write_letter.";

type Watch = { reply: string; /** 以前说过的、写过的信，这一回照表出的材料和他说的话。 */ earlier: string; messages: ModelMessage[]; system: string; model: LanguageModel; tool: ToolSet[string]; /** execute 收下一封信时交回的那个字。 */ ok: string; ask?: typeof judge };

/** 补写出来的信（一次调用配一个结果，直接接进来往）；不用补、没写成，就是空的。它顺带说的话不要。 */
export async function missingLetter({ reply, earlier, messages, system, model, tool, ok, ask = judge }: Watch): Promise<{ messages: ModelMessage[]; usd: number }> {
  // 信直接写在话里的，出口会把它装进信框（hand-in.ts）。
  if (!reply || ownLetter(reply)) return { messages: [], usd: 0 };
  const { p, usd } = await ask(`Earlier:\n${earlier.slice(-12_000) || "(nothing)"}\n\nThe reply:\n${reply}`, [Q]);
  if (!p || p[0] < 0.5) return { messages: [], usd };
  const got = await generateText({ model, system, messages: [...messages, { role: "user", content: WRITE }], tools: { write_letter: tool }, maxRetries: 0 }).catch(() => null);
  const good = new Set((got?.toolResults ?? []).filter((x) => x.output === ok).map((x) => x.toolCallId));
  const mine = (got?.response.messages ?? []).flatMap((m): ModelMessage[] => {
    if (m.role === "tool") return [{ ...m, content: m.content.filter((x) => x.type === "tool-result" && good.has(x.toolCallId)) }];
    return typeof m.content === "string" ? [] : [{ ...m, content: m.content.filter((x) => x.type === "tool-call" && good.has(x.toolCallId)) }];
  });
  return { messages: good.size ? mine : [], usd };
}
