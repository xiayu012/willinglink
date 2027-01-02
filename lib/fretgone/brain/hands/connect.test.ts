import assert from "node:assert/strict";
import { talk } from "../brain";
import { FIND_POINT, caseTurn } from "../case-file";
import { sealLetter } from "../own-letter";
import { byPost, hands, type Hand, photoLine, sendAsk, sendFinal } from "./connect";

const said = "I am Ana Ruiz, ana@example.com. The board is board@example.com.";
const letter = "Dear Members of the Board,\n\nPlease tell me in writing the date by which the lawn must be compliant, and what the association counts as compliant. I will send you photos as the work goes on.\n\nSincerely,\n[Your name and unit]";
type Asked = { messages: { content: string }[]; tools: { function: { name: string } }[] };
const tool = (name: string, x: object) => ({ message: { role: "assistant", content: null, tool_calls: [{ id: name, type: "function", function: { name, arguments: JSON.stringify(x) } }] }, usd: 0.01 });

(async () => {
  // 地址只认他自己打过的；邮件渠道的寄件人就是他。
  assert.deepEqual(sendAsk({ to: ["board@example.com"], their_name: "Ana Ruiz", their_email: "ana@example.com" }, said, "web:x").ready, { to: ["board@example.com"], name: "Ana Ruiz", email: "ana@example.com" });
  assert.match(String(sendAsk({ to: ["made@up.com"], their_name: "Ana", their_email: "ana@example.com" }, said, "web:x").error), /made@up\.com/);
  assert.deepEqual(sendAsk({}, "", "web:x").missing, ["to", "their_name", "their_email"]);
  assert.equal((sendAsk({ to: ["board@example.com"], their_name: "Ana" }, "board@example.com", "email:ana@example.com").ready as { email: string }).email, "ana@example.com");
  // 网页和邮件同样三只手（邮件里表格由收信程序填成附件）。
  for (const key of ["web:x", "email:x"]) assert.deepEqual(Object.keys(hands({ key, ip: "", team: true })), ["send_letter", "read_about", "photo_record", "call_board_meeting", "fill_form", "open_claim"]);

  // 信头写着挂号寄出的才算；信里只是提到挂号信的不算。
  assert.ok(byPost("SENT BY CERTIFIED MAIL\n\nDecember 29, 2026") && byPost("December 29, 2026\nVia certified mail, return receipt") && !byPost("Dear Board,\n\nI got your certified mail on May 2."));
  // 一口气里又改一处又补一样：改过的那处还在。
  {
    const told = "In Ohio. I got five demand letters. Their lawyer told me to call new lawyers. They say my mother owed $14,000.", h = hands({ key: "", ip: "", team: true }).fill_form;
    await h.use({ form: "small_claims", facts: { state: "Ohio", events: ["I sent five demand letters."] } }, told);
    const [, last] = (await Promise.all([h.use({ form: "small_claims", change: { was: "I sent five", now: "I got five" } }, told), h.use({ form: "small_claims", facts: { events: ["They say my mother owed $14,000."] } }, told)])) as { given: { events: string[] } }[];
    assert.deepEqual(last.given.events, ["I got five demand letters.", "They say my mother owed $14,000."]);
  }

  // 整条路：AI 在格子里写寄给谁 → 信用格子里的那一封 → 改定以后才起草。
  const slots = tool("put_in_file", { send_to: ["board@example.com"], their_name: "Ana Ruiz", their_email: "ana@example.com", who: "Ana, the owner; she signs", point: "P", facts: ["F"], letter: `Subject: Lawn\n\n${letter}` });
  let step = 0;
  const seen: Asked[] = [];
  const model = (async (a: Asked) => {
    if (a.messages.at(-1)?.content?.endsWith(FIND_POINT)) return null;
    seen.push(structuredClone(a));
    const names = a.tools.map((t) => t.function.name);
    if (names.includes("put_in_file")) return [tool("fill_form", { form: "x", facts: {} }), tool("call_board_meeting", {}), slots][step++];
    if (names.includes("answer")) return tool("answer", { features: [] });
    return { message: { role: "assistant", content: "It turns on the date." }, usd: 0.01 };
  }) as never;
  const mine: Record<string, Hand> = { ...hands({ key: "web:x", ip: "", team: true }), fill_form: { tool: { type: "function", function: { name: "fill_form", description: "", parameters: {} } }, use: async () => ({ filled: true, forms: [{ file: "sc100.pdf", name: "SC100.pdf", title: "SC-100", values: { zzprivate: "x" }, todo: "Sign." }] }) }, call_board_meeting: { tool: { type: "function", function: { name: "call_board_meeting", description: "", parameters: {} } }, use: async () => ({ sent: true, sent_to: "ana@example.com", directors: 2, meeting: "Saturday, March 6" }) } };
  const post = `The board wants my lawn fixed and I do not know how long I have. ${said} ${"Please help me with it. ".repeat(6)}`;
  const turn = (await caseTurn(talk, undefined, post, post, { channel: "web", pick: async () => [], fill: async () => ({}), hands: mine } as never, model)).reply!;
  assert.deepEqual([turn.send, turn.forms?.length], [{ to: ["board@example.com"], name: "Ana Ruiz", email: "ana@example.com" }, 1]);
  // 工具真的摆到了它面前（2026-12-27 线上：接是接了，先被另一份保留名单筛掉，它说“我不能发邮件”）。
  assert.ok(JSON.stringify(seen[0].tools).includes("send_to") && !seen[0].tools.some((t) => t.function.name === "send_letter"));
  for (const n of ["photo_record", "call_board_meeting", "fill_form"]) assert.ok(seen[0].tools.some((t) => t.function.name === n), n);
  // 填了表：回话开头由代码点出来，说话那一步也知道。
  assert.match(turn.text, /\n\nWhat you told us is written into your court forms \(SC-100\); they are right below\. Check every box/);
  assert.ok(seen.some((a) => a.messages[0].content.includes("Court forms SC-100 are handed to them")));
  // 董事会会议开好了：确认信在哪由代码说。
  assert.match(turn.text, /The board meeting is ready for Saturday, March 6\. We emailed you at ana@example\.com: reply YES/);
  // 表里填的内容不给模型看，只给表名；说话那一步知道对面是谁。
  const all = JSON.stringify(seen);
  assert.ok(!all.includes("zzprivate") && all.includes("SC-100"));
  assert.ok(seen.some((a) => a.messages[0].content.includes("\n\nWho you are talking to: Ana, the owner; she signs")));

  const got: Record<string, unknown>[] = [];
  const at = { key: "web:x", ip: "", team: true, said, notice: false, signing: false };
  const sent = await sendFinal(turn, at, async (a) => { got.push(a); return { sent: false, sent_to: "ana@example.com" }; });
  assert.ok(String(got[0].letter).includes("Sincerely,\nAna Ruiz") && !String(got[0].letter).includes("["));
  assert.match(sent.text, /We emailed this letter to ana@example\.com .*YES and we send it to board@example\.com.*\n\n\u2063{3}/s);
  assert.ok(sent.steps.includes("send:draft") && String(sent.state.messages.at(-1)!.content).includes("single word YES"));
  // 空格下面已经写着他的名字：不写两遍。
  const twice = { ...turn, text: turn.text.replace("[Your name and unit]", "[Your name and unit]\nAna Ruiz\n1 Test Lane") };
  await sendFinal(twice, at, async (a) => { got.push(a); return { sent: false, sent_to: "ana@example.com" }; });
  assert.equal(String(got[1].letter).split("Ana Ruiz").length, 2);
  // 信里还有空：告诉他差什么。
  assert.match((await sendFinal(turn, at, async () => ({ sent: false, error: "the letter still has a blank: [date]" }))).text, /One thing is missing before we can send it for you: \[date\]/);
  // 没叫寄：只问一次；等签名的、到期通知那种不问；不是卷宗那条路的不动。
  const plain = { ...turn, send: undefined };
  const asked = await sendFinal(plain, at);
  assert.match(asked.text, /We can send this letter for you and watch for the answer\. If you want that, say so/);
  assert.equal((await sendFinal({ ...plain, state: asked.state }, at)).text, plain.text);
  // 邮件的会话每封都是空的，问过没有看整段来往（2026-12-28：每封信都又问一遍）。
  assert.equal((await sendFinal({ ...plain, state: { ...plain.state, chat: { seen: 0, messages: [{ role: "assistant", content: [{ type: "text", text: "We can send this letter for you and watch for the answer. If you want that, say so." }] }] } } } as never, at)).text, plain.text);
  assert.equal((await sendFinal(plain, { ...at, signing: true })).text, plain.text);
  assert.equal((await sendFinal(plain, { ...at, notice: true })).text, plain.text);
  assert.equal((await sendFinal({ ...plain, steps: [] }, at)).text, plain.text);
  assert.equal(photoLine([{ sent: false, missing: ["state"] }], false), "");
  assert.match(photoLine([{ sent: true, sent_to: "a@b.co" }], true), /a@b\.co/);
  assert.ok(sealLetter("x").startsWith("\u2063\u2063\u2063") || sealLetter("x").includes("\u2063\u2063\u2063"));
  console.log("ok: connect");
})();

// 说到替他寄信的那一回合，别的提议收起来；提醒那种已经办好的话留着。
(async () => {
  const { sendFinal } = await import("./connect");
  const ask = "A dated photo record would help. To start it, just say so.";
  const text = `Here is where you stand.\n\nYour reminder is set.\n\n${ask}\n\n\u2063\u2063\u2063\nSubject: Gate\n\nDear Board,\n\nPlease fix the gate within 14 days.\n\nSincerely,\nAna Li\n\u2063\u2063`;
  const got = await sendFinal({ text, asks: [ask], steps: ["case-file"], offers: [], drafts: [], usd: 0, state: { messages: [{ role: "assistant", content: text }], drafts: [] } } as never, { key: "web:v1", ip: "1", team: true, said: "The gate is broken.", notice: false, signing: false });
  for (const t of [got.text, String(got.state.messages[0].content)]) assert.ok(!t.includes("photo record") && t.includes("reminder is set") && t.includes("We can send this letter") && t.includes("Dear Board"));
  console.log("ok: one next step");
})();
