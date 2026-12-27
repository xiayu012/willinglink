import assert from "node:assert/strict";
import { talk } from "./brain";
import { caseTurn } from "./case-file";

const letter = "Subject: Authority\n\nDear Members of the Board,\n\nWhich provision authorizes him to keep my children off the common areas? Please answer in writing.\n\nSincerely,\nA Homeowner";
const tool = (name: string, x: object, content: string | null = null) => ({ message: { role: "assistant", content, tool_calls: [{ id: `${name}-1`, type: "function", function: { name, arguments: JSON.stringify(x) } }] }, usd: 0.01 });
const slots = tool("put_in_file", { point: "Has he any authority?", facts: ["No rule was cited."], letter });
const words = (t: string) => ({ message: { role: "assistant", content: t }, usd: 0.01 });
type Asked = { system: string; model: string; messages: { role: string; content: string | null }[]; tools: { function: { name: string } }[] };
const model = (answers: (object | null)[]) => { const asked: Asked[] = []; // 挑功能那一下（工具叫 answer）是同时跑的，不占答案。
  return { asked, call: (async (a: Asked) => { if (a.tools[0]?.function.name === "answer") return null; const { onText, ...rest } = a as Asked & { onText?: (p: string) => void }; asked.push(structuredClone(rest)); if (onText && answers[asked.length - 1]) onText((answers[asked.length - 1] as { message: { content?: string } }).message.content ?? ""); return answers[asked.length - 1] ?? null; }) as never }; };
const quiet = { channel: "web", pick: async () => [], fill: async () => ({}) };
const post = "A board member came out with an axe after telling my kids to leave the common area. ".repeat(3).trim();
const turn = async (answers: (object | null)[], same = true) => {
  const m = model(answers), heard: string[] = [];
  const got = await caseTurn(talk, undefined, post, post, { ...quiet, same, onText: (p: string) => heard.push(p) } as never, m.call);
  return { ...got, asked: m.asked, heard: heard.join("") };
};

(async () => {
  const first = tool("state_office", { state: "Iowa" });
  const today = await turn([first, slots, words("Today.")], false);
  const same = await turn([first, slots, words("It turns on his authority.")]);
  // 想的那一步一字不差。
  assert.deepEqual(same.asked.slice(0, 2), today.asked.slice(0, 2));
  // 说话接着那段对话：查到的东西在里面，模型和说明书一样，动手的工具和 put_in_file 没有了。
  const say = same.asked[2];
  assert.ok(say.system === same.asked[0].system && say.model === same.asked[0].model);
  assert.equal(say.messages.filter((x) => x.role === "tool").length, 2);
  assert.ok(say.messages.at(-1)!.content!.includes("turn to the person"));
  assert.ok(!say.tools.some((t) => /put_in_file|write_letter|ask_people/.test(t.function.name)) && say.tools.some((t) => t.function.name === "state_office"));
  assert.ok(same.reply!.text.startsWith("It turns on his authority.") && same.reply!.steps.includes("same:looks:0"));

  // 说话时又查了一次：查之前写的话不给人看，查到的记进卷宗。
  const looked = await turn([slots, tool("state_office", { state: "Iowa" }, "Let me check."), words("Here is the office.")]);
  assert.ok(looked.heard.includes("Here is the office.") && !looked.heard.includes("Let me check") && !looked.reply!.text.includes("Let me check"));
  assert.ok(looked.reply!.steps.includes("same:looks:1"));
  assert.ok(looked.reply!.state.matter!.entries.join("\n").includes("Looked up while answering (state_office Iowa)"));

  // 一直要查：查两轮就不给了；还不开口就退回 tell()。
  const again = tool("state_office", { state: "Iowa" });
  const stuck = await turn([slots, again, again, again, again, words("Told the old way.")]);
  assert.ok(stuck.asked.length === 6 && stuck.asked[5].tools.length === 0 && stuck.reply!.text.startsWith("Told the old way."));
  assert.ok(stuck.reply!.steps.includes("same:fell-back"));

  // 没说成也退回 tell()。
  const failed = await turn([slots, null, words("Told the old way.")]);
  assert.ok(failed.reply!.text.startsWith("Told the old way.") && failed.asked[2].tools.length === 0 && failed.reply!.steps.includes("same:fell-back"));
  console.log("same-speaker.test: ok");
})();
