// 信框和替他寄（2026-12-28 第二次复查的七条）：每条用复查时的输入。不叫模型、不寄信、不碰库。
import assert from "node:assert/strict";
import { test } from "node:test";
import type { ModelMessage } from "ai";
import { cleanBrainState, talk, type BrainState } from "./brain";
import { chatTurn } from "./chat-road";
import { chatOf, cleanChat, keepFinal } from "./chat-state";
import { hands, notSent, sendAsk, sendFinal } from "./hands/connect";
import { replaces, run as sendLetter, type Deps, type Draft } from "./hands/send-letter";
import { addBoxes, type Box, boxesOf, boxKey, lettersIn, lettersWritten, withBoxEdits } from "./letter-boxes";
import { letterWatch, MOST_LETTER, ownLetter, ownLetters, sealLetter } from "./own-letter";
import { ANSWER_THEM, CARRY_OUT, BELOW_WORDS } from "./own-words";
import { exitCheck, settler } from "./settle-letter";
import { talkMatchesLetter } from "./talk-letter";
import { mailLetter, mailWatch } from "./web-path";

process.env.AI_GATEWAY_API_KEY = "test";
process.env.FRETGONE_BEYOND_LETTER = "0";
process.env.FRETGONE_HAND_IN = "0";
const ME = "I am Ana Li, ana@example.com. The board is board@oak.org. ";
const POST = `${ME}The gate has been broken since May 2 and nobody answers. The roof leaks too.`;
const letter = (what: string) => `Dear Board,\n\nPlease fix the ${what}. It has been broken since May 2. Please tell me in writing when it will be done.\n\nSincerely,\nAna Li`;
let ids = 0;
type Call = [string, object];
const calls = (content: string | null, ...list: Call[]) => ({ usd: 0, message: { role: "assistant", content, tool_calls: list.map(([name, args]) => ({ id: `k${++ids}`, type: "function", function: { name, arguments: JSON.stringify(args) } })) } });
const words = (content: string) => ({ usd: 0, message: { role: "assistant", content } });
const write = (subject: string, text = letter(subject), to = "Board"): Call => ["write_letter", { to, subject, text, asks_for: "x", about: "x" }];
const send = (more: object = {}): Call => ["send_letter", { to: ["board@oak.org"], their_name: "Ana Li", their_email: "ana@example.com", ...more }];

/** 跟接口一样的一回合：页面带来的状态洗过、想、把关、替他寄、记进来往、分框。judge 全说“他说过”。
 *  answers：叫工具的给写信办事那一步（照先后），说的话给最后跟他说那一步；seen 是办事那一步看到的。 */
async function turn(raw: unknown, said: string, answers: object[], mail: Partial<Deps> = {}) {
  const before = raw ? cleanBrainState(JSON.parse(JSON.stringify(raw))) : undefined, seen: { messages: { role: string; content: string | null; tool_calls?: unknown }[] }[] = [], drafts: Draft[] = [], making = answers.filter((x) => "tool_calls" in (x as ReturnType<typeof words>).message);
  const call = (async (a: { messages: { role: string; content: string | null }[]; tools: { function: { name: string } }[] }) => {
    const asked = a.messages.findLast((m) => m.role === "user")?.content ?? "";
    if (asked.includes(BELOW_WORDS) || asked.endsWith(ANSWER_THEM)) return words(answers.map((x) => (x as ReturnType<typeof words>).message.content).filter(Boolean).at(-1) ?? "Here.");
    if (a.tools.some((t) => t.function.name === "correct_letter")) return words("NOTHING");
    if (!asked.endsWith(CARRY_OUT)) return words("The gate.");
    seen.push(structuredClone({ messages: a.messages }));
    return making[seen.length - 1] ?? words("Nothing.");
  }) as never;
  const real = globalThis.fetch;
  globalThis.fetch = (async (_u: unknown, init: { body: string }) => new Response(JSON.stringify({ answers: JSON.parse(init.body).questions.map((x: { name: string }) => ({ name: x.name, probability: 0.05 })) }))) as never;
  try {
    const typed = lettersWritten(before?.chat?.messages ?? []).flatMap((x) => [x.edited_by_them ?? "", x.typed_address ?? ""]).join("\n");
    const mine = hands({ key: "web:v1", ip: "1", team: true, typed });
    const t = await chatTurn(talk, before, said, said, { channel: "web", settle: settler(before, said), hands: mine } as never, call);
    assert.ok(t.reply, "没答成");
    const from = before?.messages.length ?? 0, out = await exitCheck(t.reply!, from, t.settled);
    const deps: Deps = { save: async (_r, d) => { drafts.push(d); return true; }, drop: async () => {}, mail: async () => true, ...mail };
    const all = [...out.reply.state.messages.filter((m) => m.role === "user").map((m) => String(m.content)), typed].join("\n");
    const sent = await sendFinal(talkMatchesLetter(out.reply, from), { key: "web:v1", ip: "1", team: true, said: all, notice: false, signing: false }, (a, ctx) => sendLetter(a, ctx, deps));
    const reply = keepFinal(sent);
    return { text: reply.text, talk: mailLetter(reply.text).talk, steps: reply.steps, state: reply.state as BrainState, boxes: lettersIn(reply), drafts, seen };
  } finally { globalThis.fetch = real; }
}
const results = (seen: { messages: { role: string; content: string | null }[] }[]) => seen.flatMap((s) => s.messages.filter((m) => m.role === "tool").map((m) => m.content)).join("\n");

test("14：两封信各有各的框；下一回写第三封，前两封还在", async () => {
  const one = await turn(undefined, POST, [calls("Two letters.", write("gate"), write("roof"))]);
  assert.deepEqual(one.boxes.map((b) => b.subject), ["gate", "roof"]);
  assert.ok(one.boxes.every((b) => b.id) && one.boxes[0].id !== one.boxes[1].id);
  for (const b of one.boxes) assert.ok(one.text.slice(...b.at).includes(`fix the ${b.subject}`));
  let page = addBoxes([], one.boxes);
  const two = await turn(one.state, "Now one about the pool.", [calls("Here.", write("pool"))]);
  page = addBoxes(page, two.boxes);
  assert.deepEqual(page.map((b) => b.subject), ["gate", "roof", "pool"]);
  // 重写的那封顶掉旧的，不多出一个框。
  const three = await turn(two.state, "Make the roof one firmer.", [calls("Done.", write("roof", letter("roof").replace("Please fix", "You must fix")))]);
  page = addBoxes(page, three.boxes);
  assert.deepEqual(page.map((b) => b.subject), ["gate", "pool", "roof"]);
  assert.match(page[2].body, /You must fix/);
});

test("14：有几封时说“寄出去”要说清是哪封；说了哪封就寄哪封", async () => {
  const one = await turn(undefined, POST, [calls("Two letters.", write("gate"), write("roof"))]);
  const got = await turn(one.state, "Send the gate one to board@oak.org", [calls(null, send()), calls(null, send({ letter: "gate" })), words("Look in your inbox.")]);
  assert.match(results(got.seen), /more than one letter[\s\S]*gate \(to Board\)[\s\S]*roof \(to Board\)/);
  assert.deepEqual(got.drafts.map((d) => d.subject), ["gate"]);
  assert.match(got.drafts[0].letter, /fix the gate/);
  assert.deepEqual(got.boxes.map((b) => b.id), [one.boxes[0].id], "还是那一封，不多出一封");
  assert.equal(lettersWritten(got.state.chat!.messages).length, 2);
  // 两封一起寄：各发一封确认信，各说各的。
  const both = await turn(one.state, "Send both to board@oak.org", [calls(null, send({ letter: "gate" }), send({ letter: "roof" })), words("Look in your inbox.")]);
  assert.deepEqual(both.drafts.map((d) => d.subject), ["gate", "roof"]);
  assert.match(both.text, /We emailed the letter “gate” to ana@example\.com[\s\S]*We emailed the letter “roof”/);
  // 这一回写两封、寄前一封。
  const now = await turn(undefined, POST, [calls(null, write("gate"), write("roof"), send({ letter: "gate" })), words("Look in your inbox.")]);
  assert.deepEqual(now.drafts.map((d) => d.subject), ["gate"]);
});

test("另一封信的草稿不作废；同一封改过又寄的才顶掉", () => {
  const d = (x: Partial<Draft>): Draft => ({ key: "web:v1", name: "Ana", email: "a@b.co", to: ["board@oak.org"], subject: "gate", letter: "x", outside: false, ...x });
  assert.equal(replaces(d({ lid: "1" }), d({ lid: "2", subject: "roof" })), false);
  assert.equal(replaces(d({ lid: "1" }), d({ lid: "1", subject: "the gate" })), true);
  assert.equal(replaces(d({}), d({ subject: "Gate" })), true);
  assert.equal(replaces(d({ case: "c1" }), d({ case: "c1", subject: "next" })), true);
});

test("15：框里改的字就是寄出去的字，也是 AI 下一回看到的字", async () => {
  const one = await turn(undefined, POST, [calls("Here.", write("gate"))]), box = one.boxes[0];
  const mine = box.body.replace("May 2", "April 9").replace("Ana Li", "Ana M. Li") + "\nUnit 7";
  const state = withBoxEdits(one.state, { [box.id!]: { subject: "The front gate", text: mine, to: "mgr@oak.org" } });
  const got = await turn(state, "Send it to mgr@oak.org", [calls(null, send({ to: ["mgr@oak.org"] })), words("Look in your inbox.")]);
  assert.equal(got.drafts[0].letter, mine);
  assert.equal(got.drafts[0].subject, "The front gate");
  const seen = JSON.stringify(got.seen[0].messages);
  assert.ok(seen.includes("April 9") && !seen.includes("since May 2. Please tell"), seen);
  assert.ok(!got.text.includes("left out"), got.text);
  assert.equal(got.boxes[0].body, mine);
  // 再下一回还是他改的那封。
  const next = await turn(got.state, "Thanks, what now?", [words("Wait for the answer.")]);
  assert.ok(JSON.stringify(next.seen[0].messages).includes("April 9"));
});

// 写成一份记录以后丢了这个记号：信只写着“我们替他写的”，他自己改的字看不出是他的（recordOf）。
test("15：记录里写明哪几句是他在框里自己改的", async () => {
  const one = await turn(undefined, POST, [calls("Here.", write("gate"))]), box = one.boxes[0];
  const got = await turn(withBoxEdits(one.state, { [box.id!]: { text: box.body.replace("May 2", "April 9") } }), "What now?", []);
  assert.match(JSON.stringify(got.seen[0].messages), /(?:edited|changed) by them[\s\S]*April 9/i);
});

test("15：框里填的邮箱算他亲手写的；别的地址照旧不认", () => {
  const args = { to: ["mgr@oak.org"], their_name: "Ana Li", their_email: "ana@example.com" };
  assert.match(String(sendAsk(args, ME, "web:v1").error), /never gave/);
  assert.ok(sendAsk(args, `${ME}\nmgr@oak.org`, "web:v1").ready);
});

test("15：页面带来的改动要洗：太长截掉，记号去掉，不认得的信和别的工具不动", async () => {
  const one = await turn(undefined, POST, [calls("Here.", write("gate"))]), id = one.boxes[0].id!, chat = one.state.chat!;
  const clean = (edits: unknown) => cleanChat({ ...chat, edits })!;
  const text = `\u2063\u2063\u2063\nSubject: x\n\u2063\u2063${"a".repeat(20_000)}`, got = lettersWritten(clean({ [id]: { text, subject: 5, to: "x".repeat(9000) } }).messages)[0];
  assert.ok(got.text.length <= MOST_LETTER && !got.text.includes("\u2063") && got.subject === "gate" && !got.typed_address);
  assert.ok((got.edited_by_them ?? "").length <= 2000);
  assert.deepEqual(clean({ nope: { text: "x" }, [id]: 7 }).messages, clean(undefined).messages);
  assert.deepEqual(clean("junk").messages, clean(undefined).messages);
  assert.ok(!("edits" in clean({ [id]: { text: "x" } })));
});

test("15：等回话时又改的字不会丢，也不会被旧的盖掉", () => {
  const old: Box = { id: "a", subject: "gate", body: "one" }, edits = { a: { text: "mine" } };
  assert.equal(addBoxes([old], [{ ...old, body: "from the server" }], edits)[0].body, "one", "框不重画，改动另记着");
  assert.equal(addBoxes([old], [{ ...old, body: "from the server" }])[0].body, "from the server");
});

test("7：没寄成的每一种都说一句，跟着他的语言", async () => {
  const one = await turn(undefined, POST, [calls("Here.", write("gate"))]);
  const go = (deps: Partial<Deps>) => turn(one.state, "Send it to board@oak.org", [calls(null, send()), words("Look in your inbox.")], deps);
  assert.match((await go({ save: async () => false })).text, /We have not sent this letter: that is the most we can send in one day/);
  assert.match((await go({ mail: async () => false })).text, /our email to ana@example\.com did not go through/);
  assert.match((await go({ save: async () => { throw new Error("down"); } })).text, /something went wrong on our side/);
  for (const error of ["too many letters today; try again tomorrow", "could not send the confirmation email to a@b.co", "could not save it just now", "that is their own address", "that is our own address", "they never gave this address: x@y.z", "the letter is too long to send", "one letter goes to at most five addresses", "that form link only works when they send it from their own email, on the emergency repairs page", "we do not send court papers", undefined]) {
    assert.match(notSent({ error }, false), /^We have not sent this letter: [^.]+\..*\.$/);
    assert.match(notSent({ error }, true), /^这封信没有寄出去：.*。$/);
  }
});

test("7：6,000 字的信写得出就寄得出；超过上限的退回去改短", async () => {
  const long = letter("gate").replace("Sincerely", `${"The gate is still broken today. ".repeat(190)}\n\nSincerely`);
  assert.ok(long.length > 6000 && long.length < MOST_LETTER);
  const got = await turn(undefined, POST, [calls(null, write("gate", long), send()), words("Look in your inbox.")]);
  assert.equal(got.drafts.length, 1);
  assert.ok(got.drafts[0].letter.endsWith("Ana Li"));
  const over = await turn(undefined, POST, [calls(null, write("gate", long + "x".repeat(3000))), calls("Shorter.", write("gate"))]);
  assert.match(results(over.seen), /not kept: the letter is \d+ characters, the most is 8000/);
  assert.equal(over.boxes.length, 1);
});

test("7：对话里一封信都没有时，工具当场退回", async () => {
  const got = await turn(undefined, `${ME}Send it to board@oak.org`, [calls(null, send()), words("Tell me what it should say.")]);
  assert.match(results(got.seen), /there is no letter yet/);
  assert.equal(got.drafts.length, 0);
});

test("22：给书记官要一份规约的信有框；答辩、动议、带案头的没有", () => {
  const seal = (t: string) => sealLetter(`Subject: x\n\n${t}`);
  for (const ok of ["Dear Clerk,\n\nPlease send me a copy of the recorded declaration for Oak HOA.\n\nThank you,\nAna Li", "Dear County Clerk,\n\nPlease tell me the fee for a certified copy of the bylaws.\n\nThank you,\nAna Li", "Dear Clerk of Court,\n\nPlease send me copies of the motion and the order in case 24-100.\n\nThank you,\nAna Li"]) {
    assert.ok(ownLetter(seal(ok)), ok);
    assert.ok(ownLetter(ok), ok);
  }
  for (const no of ["Dear Clerk of Court,\nThis is my response.\n\nSincerely,\nAna Li", "Dear Clerk,\n\nPlease file my answer to the complaint.\n\nThank you,\nAna Li", "Dear Judge Lee,\n\nI deny the claims in the complaint.\n\nSincerely,\nAna Li", "To the Court:\n\nI ask the court to dismiss this case.\n\nSincerely,\nAna Li", "MOTION TO DISMISS\n\nThe claim is late.\n\nSincerely,\nAna Li", "Oak HOA, Plaintiff v. Ana Li, Defendant\n\nAnswer\n\nSincerely,\nAna Li"]) assert.equal(ownLetter(seal(no)), undefined, no);
  assert.equal(ownLetter(sealLetter("Subject: Motion to dismiss\n\nTo whom it may concern,\n\nPlease dismiss it.\n\nSincerely,\nAna Li")), undefined);
  // 回话里附了法院材料，旁边那封普通信照样有框。
  assert.equal(ownLetters(`IN THE COUNTY COURT\n\nWHEREFORE, plaintiff asks.\n\n${seal(letter("gate"))}`).length, 1);
});

test("29：只有明明白白是自己小区的才抄送我们", () => {
  const watch = (line: string, to = "") => letterWatch(`${line}\n\nPlease answer.`, undefined, "", to);
  for (const out of ["Dear Village Board,", "Dear City Manager,", "Dear Claims Manager,", "Dear Water District Board,", "Dear School Board,", "Dear Board of Supervisors,", "Dear Zoning Board,", "Dear Branch Manager,", "Dear Board of Education,", "Dear Village President,", "Dear Library Director,", "Dear Clerk,"]) assert.equal(watch(out), "remind", out);
  for (const mine of ["Dear Board,", "Dear Board of Directors,", "To the Board of Directors:", "Dear Members of the Board,", "Dear Property Manager,", "Dear Oak Hills HOA Board,", "Dear Oak Hills Homeowners Association,", "Dear Board President Lee,", "Dear Oak Property Management,", "Dear Board of Directors and Property Manager,", "To the Board of Directors, [HOA name]"]) assert.equal(watch(mine), true, mine);
  // 称呼只写了 Board，收信人写的是外面的。
  for (const to of ["Village Board of Trustees", "Springfield School Board", "Claims manager, Acme Insurance", "City Manager's office"]) assert.equal(watch("Dear Board,", to), "remind", to);
  for (const to of ["Board of Directors, Oak HOA", "The board", "Board", "board@oak.org", "Property manager"]) assert.equal(watch("Dear Board,", to), true, to);
  assert.equal(watch("Hello,", "The board"), true);
  assert.equal(watch("Hello,", "Village Board"), "remind");
  assert.equal(mailWatch("The gate is broken.", "Send this to your claims manager today."), "remind");
  assert.equal(mailWatch("The gate is broken.", "Send this to your manager today."), true);
});

test("31：紧急维修给董事会的那封由 AI 自己写：手里只给事实，信照常进框、下一回寄得出", async () => {
  const letter = { to: "The board", asks_for: "Set up emergency repairs", subject: "Emergency repairs", text: "Dear Board,\n\nPlease let our AI send Harbor Plumbing when an owner reports an emergency.\n\nSincerely,\n[Your name]" };
  const one = await turn(undefined, `${ME}A pipe burst at Pinecrest Condominiums. Our plumber is Harbor Plumbing.`, [calls(null, ["read_about", { which: "emergency_repairs" }]), calls(null, ["write_letter", letter]), words("The letter for your board is ready below.")]);
  assert.equal(one.boxes.length, 1);
  assert.equal(one.boxes[0].subject, "Emergency repairs");
  const two = await turn(one.state, "Send it to board@oak.org", [calls(null, send()), words("Look in your inbox.")]);
  assert.match(two.drafts[0]?.letter ?? "", /send Harbor Plumbing/);
});

test("35：聊得再长，写过的信也不丢，“寄出去”照样寄得出", async () => {
  let state: unknown = (await turn(undefined, POST, [calls("Here.", write("gate"), write("roof"))])).state;
  const chat = (state as BrainState).chat!, long: ModelMessage[] = Array.from({ length: 14 }, (_, i) => [{ role: "user" as const, content: `${i} ${"More about it. ".repeat(300)}` }, { role: "assistant" as const, content: [{ type: "text" as const, text: `${i} ${"I see. ".repeat(600)}` }] }]).flat();
  state = { ...(state as BrainState), chat: { ...chat, messages: [...chat.messages, ...long] } };
  const kept = cleanBrainState(JSON.parse(JSON.stringify(state)))!;
  assert.ok(JSON.stringify(kept.chat!.messages).length < 100_000);
  assert.deepEqual(lettersWritten(kept.chat!.messages).map((x) => x.subject), ["gate", "roof"]);
  assert.equal(kept.chat!.messages[0].role, "user");
  const got = await turn(state, "Send the gate letter to board@oak.org", [calls(null, send({ letter: "gate" })), words("Look in your inbox.")]);
  assert.equal(got.drafts[0].subject, "gate");
  // 只剩最近一回合还太长：信也留着。
  const huge = cleanChat({ seen: 0, messages: [...chat.messages, { role: "user", content: "x" }, ...Array.from({ length: 12 }, (_, i) => [{ role: "assistant", content: [{ type: "tool-call", toolCallId: `z${i}`, toolName: "read_law", input: {} }] }, { role: "tool", content: [{ type: "tool-result", toolCallId: `z${i}`, toolName: "read_law", output: { type: "text", value: "y".repeat(11_000) } }] }]).flat()] })!;
  assert.equal(lettersWritten(huge.messages).length, 2);
});

test("以前存下的对话照样打得开", async () => {
  // 只有一个框的旧样子：认回来往里最后那封，他改的字寄得出去。
  const one = await turn(undefined, POST, [calls("Here.", write("gate"))]), { id, at: _at, to: _to, ...own } = one.boxes[0];
  const [box] = boxesOf({ own, state: one.state });
  assert.equal(boxKey(box), id);
  // 更早的：没有来往，只有说过的话。
  const older = cleanBrainState({ messages: [{ role: "user", content: POST }, { role: "assistant", content: `Here.\n\n${sealLetter(`Subject: gate\n\n${letter("gate")}`)}` }], drafts: [] })!;
  assert.deepEqual(lettersWritten(chatOf(older)).map((x) => x.subject), ["gate"]);
  assert.equal(boxesOf({ own, state: older }).length, 1);
  assert.deepEqual(boxesOf({}), []);
});

test("邮件：两封信都单独列出来，话里不留信的原文", () => {
  const text = `Send both.\n\n${sealLetter(`Subject: gate\n\n${letter("gate")}`)}\n\n${sealLetter(`Subject: roof\n\n${letter("roof")}`)}`, got = mailLetter(text);
  assert.equal(got.talk, "Send both.");
  assert.deepEqual([...(got.others ?? []), got.own!].map((x) => x.subject), ["gate", "roof"]);
});

test("以前那封改了标题：只剩改过的那封，只改一半、大小写不同也认", async () => {
  const one = await turn(undefined, POST, [calls("Here.", write("gate"))]), old = one.boxes[0].subject;
  const got = await turn(one.state, "Change its title.", [calls(null, ["change_letter", { letter: old, old_words: `Subject: ${old.toUpperCase()}`, new_words: "A new title" }]), words("Done.")]);
  assert.deepEqual(got.boxes.map((b) => b.subject), ["A new title"]);
  assert.ok(!JSON.stringify(got.state!.chat!.messages).includes(`"subject":"${old}"`));
});
