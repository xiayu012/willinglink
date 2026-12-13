import { geminiThink, SCHEMA, SYSTEM, toBrain, type Think } from "./assistant";
import { think } from "@/workers/gmail/brain.mjs";

// 网页聊天用能看代码、能上网的那一个（2026-12-13 jimmy）。到了每天上限或出错，退回原来的小模型。
const EXTRA = `
You can look things up before answering: search_code shows how each feature really works and what it needs; web_search gets current facts. Use them when the person asks how something works, what they need, or reports something not working. Ask for the one missing piece that matters.
If something urgent is happening now (a leak, no heat, locked out), tell them to call or text (650) 686-2424 to get a repair sent, since this chat cannot dispatch yet; if they are only asking how it works or following up, just answer.
If this conversation shows a bug, a confusing step or an idea worth a closer look, set look_deeper to true.`;

export type SmartThink = { think: Think; deeper: () => string | null; answered: () => boolean };

export function smartThink(sql: unknown): SmartThink {
  let deeper: string | null = null;
  let answered = false;
  return {
    deeper: () => deeper,
    answered: () => answered,
    think: async (text, history, known) => {
      const out = await think({
        sql, purpose: "web_chat", tools: ["search_code", "read_file", "web_search", "open_page", "report_to_team"],
        system: SYSTEM + EXTRA,
        user: JSON.stringify({ known, earlier: history.slice(-8), message: text.slice(0, 2000) }),
        answer: { ...SCHEMA.properties, look_deeper: { type: "boolean" } }, required: SCHEMA.required,
      });
      if (out?.look_deeper) deeper = JSON.stringify({ earlier: history.slice(-8), message: text.slice(0, 2000), answered: out.reply });
      if (out) answered = true;
      return toBrain(out) ?? geminiThink(text, history, known);
    },
  };
}

/** 对话结束后慢慢翻代码找毛病，结果只报给我们。 */
export async function reviewConversation(sql: unknown, conversation: string) {
  await think({
    sql, purpose: "review", tools: ["search_code", "read_file", "web_search", "open_page", "report_to_team"], maxSteps: 7, budgetMs: 100_000, timeout: 40_000,
    system: "Read this conversation from our website, then read the relevant code. Find a real bug, a confusing step or a worthwhile improvement, and report it with report_to_team, saying which file. If there is nothing real, report nothing.",
    user: conversation.slice(0, 6000),
    answer: { done: { type: "boolean" } },
  });
}
