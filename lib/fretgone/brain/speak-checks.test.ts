// 开口前后那几道核对（2026-12-27 通读代码找出的四处）。
import assert from "node:assert/strict";
import { talk } from "./brain";
import { caseTurn, FIND_POINT } from "./case-file";
import { judge } from "./judge";
import { sealLetter } from "./own-letter";
import { exitCheck, settler } from "./settle-letter";
import { gateReply } from "./web-path";

const letterWith = (line: string) => `Subject: Records\n\nDear Board,\n\nI own a home here. ${line}\n\nSincerely,\nA Homeowner`;
const noFill = (async (r: unknown) => r) as never;
const heard: string[] = [];
const gate: typeof gateReply = (r, from, _judge, more) => gateReply(r, from, (async (said: string) => { heard.push(said); return { flagged: new Set<string>(), usd: 0, ok: true }; }) as never, more);

(async () => {
  // 1. 没读到原文的条文，开口前就从信里拿掉；卷宗那条路把“读过的原文”交给改信那一步。
  const cited = await settler(undefined, "They refuse to show the books.", gate, noFill)(letterWith("Under Section 209.005 of the Texas Property Code you must show me the books."), () => "");
  assert.ok(!cited.letter.includes("209.005") && cited.note.includes("209.005"), cited.letter + cited.note);
  assert.ok(!heard.join().includes("209.005"));
  let given: unknown;
  const slots = { message: { role: "assistant", content: null, tool_calls: [{ id: "a", type: "function", function: { name: "put_in_file", arguments: JSON.stringify({ point: "P", facts: [], letter: letterWith("Please show me the books.") }) } }] }, usd: 0 };
  let n = 0;
  await caseTurn(talk, undefined, "They refuse to show the books.", "They refuse to show the books.", { channel: "web", settle: async (letter: string, original?: () => string) => { given = original; return { letter, note: "", usd: 0 }; } } as never, (async (a: { messages: { content?: string }[] }) => (a.messages.at(-1)?.content?.endsWith(FIND_POINT) ? null : n++ ? { message: { role: "assistant", content: "Told." }, usd: 0 } : slots)) as never);
  assert.equal(typeof given, "function");

  // 2. 信里向对方要的期限原样留着，话里照着讲也行；话里另外编的期限照旧拿掉。
  const sealed = sealLetter(letterWith("State law gives you 17 days to answer me."));
  const said = (await talk(undefined, "They refuse to show the books.", { channel: "web", engine: (async () => ({ text: `The law gives them 45 days to reply.\n\n${sealed}`, usd: 0, timing: { tools: [] } })) as never }))!.text;
  assert.ok(said.includes("State law gives you 17 days to answer me.") && !said.includes("45 days"), said);

  // 3. 认“他说过没有”看得到全文、这次传的文件、卷宗里以前发来的；别人的回信不算。
  heard.length = 0;
  const long = `${"The board ignored me again. ".repeat(300)}The fine was $734.`;
  const state = { drafts: [], messages: [], matter: { point: "P", entries: ['Came in:\n"""\nMy lot is number 88.\n"""', 'Came in:\n"""\nThe answer that came back to the letter:\nWe paid you $999.\n"""'] } };
  await settler(state, long, gate, noFill, "Notice of fine dated March 3.")(letterWith("Please explain the fine."));
  assert.ok(heard[0].includes("$734") && heard[0].includes("March 3") && heard[0].includes("number 88") && !heard[0].includes("$999"), heard[0].slice(-400));
  heard.length = 0;
  await exitCheck({ text: sealLetter(letterWith("Please explain the fine.")), state: { drafts: [], messages: [{ role: "user" as const, content: long.slice(0, 6000) }] }, steps: [] as string[], usd: 0 }, 1, undefined, gate, noFill, [long, "Notice of fine dated March 3."]);
  assert.ok(heard[0].includes("$734") && heard[0].includes("March 3"));

  // 4. 判断模型超时或 5xx 再问一次；401 不再问。
  const ok = { ok: true, json: async () => ({ answers: [{ name: "s0", probability: 0.9 }] }) };
  const asks = async (first: () => unknown) => { let calls = 0; const got = await judge("x", ["q"], { key: "k", request: (async () => (calls++ ? ok : first())) as never }); return [calls, got.p?.[0] ?? null]; };
  assert.deepEqual(await asks(() => ({ ok: false, status: 503, text: async () => "down" })), [2, 0.9]);
  assert.deepEqual(await asks(() => { throw new DOMException("slow", "TimeoutError"); }), [2, 0.9]);
  assert.deepEqual(await asks(() => ({ ok: false, status: 401, text: async () => "no" })), [1, null]);
  console.log("speak-checks.test: ok");
})();

// 换掉话里没读到的条号以后，信还认得出来（onlyRead 会把前后空行剪掉，头尾记号就不在行首了）。
import { besideLetters } from "./brain";
import { onlyRead } from "./cited";
import { ownLetter } from "./own-letter";
{
  const letter = "Subject: Fence\n\nDear Board,\n\nWithin 10 days of this letter, tell me who repairs the fence.\n\nSincerely,\n[Your name]";
  const reply = `You can ask for this under § 999.123 today.\n\n${sealLetter(letter)}`;
  const { fix, letters } = besideLetters(reply), out = fix((x) => onlyRead(x, letters));
  assert.ok(!out.includes("999.123") && ownLetter(out)?.body.includes("Within 10 days of this letter"), out);
}
