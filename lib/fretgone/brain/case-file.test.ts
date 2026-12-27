import assert from "node:assert/strict";
import { hands as liveHands } from "./hands/connect";
import { shownText } from "./hands/court-packet";
import { run } from "./hands/fill-form";
import { cleanBrainState, talk } from "./brain";
import { waitingLine, caseTurn, cleanCaseFile, doWork, fileFinalLetter, fileOf, FIND_POINT, keepInFile, NEXT_WORK, onlyTheLetter } from "./case-file";
import { ownLetter } from "./own-letter";
import { pageParts } from "./page-parts";

const letter = "Subject: Authority\n\nDear Members of the Board,\n\nWhich provision or resolution authorizes him to keep my children off the common areas? Please answer in writing, and send me a copy of any rule you rely on. If there is none, please confirm that he has no such authority.\n\nSincerely,\n[Your name]";
const slots = (x: object) => ({ message: { role: "assistant", content: null, tool_calls: [{ id: "a", type: "function", function: { name: "put_in_file", arguments: JSON.stringify({ reply: "Ok.", ...x }) } }] }, usd: 0.01 });
const tool = (name: string, x: object) => ({ message: { role: "assistant", content: null, tool_calls: [{ id: "b", type: "function", function: { name, arguments: JSON.stringify(x) } }] }, usd: 0.01 });
type Asked = { messages: { role: string; content: string | null }[]; tools: { function: { name: string } }[] };
/** “还没查过”退回的那一下：原样再交一次，不算进问过的次数（另有专门的考题）。 */
const bounced = (a: { messages: { content?: unknown }[] }) => String(a.messages.at(-1)?.content ?? "").includes("Nothing has been looked up");
const model = (answers: object[]) => { const asked: Asked[] = []; return { asked, call: (async (a: Asked) => { if (bounced(a)) return answers[asked.length - 1] ?? null; asked.push(structuredClone(a)); return answers[asked.length - 1] ?? null; }) as never }; };
const quiet = { channel: "web", pick: async () => [], fill: async () => ({}) } as never;

(async () => {
  const post = "A board member came out with an axe after telling my kids to leave the common area. ".repeat(3).trim();
  const one = model([slots({ point: "Has he any authority?", facts: ["No rule was cited."], letter, reply: "It turns on his authority." })]);
  const first = (await caseTurn(talk, undefined, post, post, quiet, one.call)).reply!;
  assert.ok(first, "第一次说一件事就立卷宗");
  assert.ok(one.asked[0].messages[0].content!.includes(post) && one.asked[0].messages[0].content!.endsWith(`${FIND_POINT}\n\n${NEXT_WORK}`));
  // 想、写信、说话是同一次调用：回话就是最后那一格。
  assert.equal(one.asked.length, 1);
  assert.match(first.text, /^It turns on his authority\.\n{2,}\u2063{3}\nSubject: Authority/);
  assert.equal(first.state.messages[0].content, post);
  assert.deepEqual([first.state.matter?.point, first.state.matter?.entries.length, first.offers], ["Has he any authority?", 3, []]);

  // 话先给页面，信不在里面；记下每一步花了多久。
  const heard: string[] = [];
  const made = model([slots({ point: "P", facts: [], letter, reply: "Here is what this means for you." })]);
  const shown = (await caseTurn(talk, undefined, post, post, { ...(quiet as object), onText: (p: string) => heard.push(p) } as never, made.call)).reply!;
  assert.equal(heard.join("").trim(), "Here is what this means for you.");
  assert.ok(shown.timing!.ms!.work >= 0);
  // 查完接着写的那一段，页面上说的是在写信。
  const said: string[] = [];
  const looked = model([tool("read_law", { question: "q" }), slots({ point: "P", facts: [], letter: "NONE: x" })]);
  await doWork(undefined, "x", { tools: [{ function: { name: "read_law" } }], use: async () => ({}), known: [], call: looked.call, step: (x) => said.push(x) });
  assert.deepEqual(said, ["writing"]);
  // 同一次要的几样查找一起跑。
  let running = 0, most = 0;
  const call = (id: string) => ({ id, type: "function", function: { name: "read_law", arguments: JSON.stringify({ question: id }) } });
  const both = model([{ message: { role: "assistant", content: null, tool_calls: [call("a"), call("b")] }, usd: 0 }, slots({ point: "P", facts: [], letter })]);
  await doWork(undefined, "x", { tools: [{ function: { name: "read_law" } }], use: async (_n, args) => { most = Math.max(most, ++running); await new Promise((r) => setTimeout(r, 5)); running--; return { got: args.question }; }, known: [], call: both.call });
  assert.equal(most, 2);
  assert.deepEqual(both.asked[1].messages.slice(-2).map((m) => m.content), ['{"got":"a"}', '{"got":"b"}']);

  // 来什么都走同一条路：看得到卷宗和刚来的话，看不到聊天记录。
  const kept = cleanBrainState(JSON.parse(JSON.stringify(first.state)));
  const two = model([slots({ point: "They concede it.", facts: ["The board calls it private."], letter: "NONE: nothing to send yet", reply: "You have what you need." })]);
  const second = (await caseTurn(talk, kept, "They wrote: private dispute.", "They wrote: private dispute.", quiet, two.call)).reply!;
  const seen = two.asked[0].messages.map((m) => m.content).join("\n");
  assert.ok(seen.includes("The turning point: Has he any authority?") && seen.includes("They wrote: private dispute.") && seen.includes("came out with an axe") && !seen.includes("It turns on his authority."));
  assert.equal(two.asked[0].messages.length, 1);
  assert.ok(second.text === "You have what you need." && !ownLetter(second.text), second.text);
  assert.equal(second.state.matter?.point, "They concede it.");
  assert.equal(second.state.messages.length, 4);
  // 第几回合都一样：工具单不变。
  assert.deepEqual(two.asked[0].tools.map((t) => t.function.name), one.asked[0].tools.map((t) => t.function.name));
  // 起好了要发给大家的东西：一定告诉他去邮箱点头。
  const ready = { sent: false, sent_to: "a@example.com", people: 2, signing: true };
  assert.match(waitingLine([{ missing: ["list"] }, ready], false, true), /^We emailed what they will get to a@example\.com, for you to check\. .*YES and it goes to 2 people\. .*Hold the letter below/);
  assert.match(waitingLine([ready], true, false), /a@example\.com.*YES.*2 个人.*结果会回到这里。$/);
  assert.equal(waitingLine([{ error: "x" }], false, true), "");
  // 信里说他有照片、他没说过：退回去改一次；他说过的不退。
  const proof = { point: "P", facts: [], letter: letter.replace("Please answer in writing,", "I have dated photographs and will send them on request. Please answer in writing,") };
  const again = model([slots(proof), slots({ point: "P", facts: [], letter })]);
  await doWork(undefined, "The gate is broken.", { tools: [], use: async () => ({}), known: [], call: again.call });
  assert.equal(again.asked.length, 2);
  assert.ok(again.asked[1].messages.at(-1)!.content!.includes("never said they have"));
  const has = model([slots(proof)]);
  assert.ok((await doWork(undefined, "The gate is broken, I took pictures.", { tools: [], use: async () => ({}), known: [], call: has.call })).work?.letter.includes("dated photographs"));
  assert.equal(has.asked.length, 1);
  // 没交成：退回，不留半截。
  assert.equal((await caseTurn(talk, kept, "x y z", "x y z", quiet, model([]).call)).reply, undefined);
  // 挂一次就重跑一次；回话那一格空着也算没做成。
  for (const answers of [[null, slots({ point: "P", facts: [], letter, reply: "Told." })], [slots({ point: "P", facts: [], letter, reply: "" }), slots({ point: "P", facts: [], letter, reply: "" }), slots({ point: "P", facts: [], letter, reply: "Told." })]]) {
    const redone = await caseTurn(talk, undefined, post, post, quiet, model(answers as object[]).call);
    assert.ok(redone.reply?.steps.includes("case-file") && redone.reply.text.startsWith("Told."), redone.reply?.text);
  }
  // 做事两次都不成：外面直接回答，他说的话照样记进卷宗，下一轮接得上。
  const dead = await caseTurn(talk, undefined, post, post, quiet, model([]).call);
  assert.deepEqual([dead.reply, dead.failed, dead.retried, dead.kept?.point, dead.kept?.entries.length], [undefined, "work", ["work"], "", 1]);
  const direct = keepInFile({ ...first, text: "Plain answer.", steps: [], state: { messages: [], drafts: [] } }, dead.kept!);
  assert.ok(direct.state.matter!.entries[0].includes("came out with an axe") && direct.steps.includes("case-file:kept"));
  const resumedFile = cleanBrainState(JSON.parse(JSON.stringify({ ...direct.state, messages: [{ role: "user", content: post }] })))!;
  const next = model([slots({ point: "Q", facts: [], letter: "NONE: x" })]);
  await caseTurn(talk, resumedFile, "Friday.", "Friday.", quiet, next.call);
  assert.ok(next.asked[0].messages[0].content!.includes("came out with an axe") && !next.asked[0].messages[0].content!.includes("The turning point:"));
  // 老用户以前说过的话，做事那一步看得到，但标明不是这一件，也不进卷宗；意见和许愿的两样在手边。查的是模型真正收到的。
  {
    const heardBack: string[] = [];
    const base = { channel: "web", status: "YOUR RECORD with this person: their dog is called Biscuit.", mayBuild: true, saveFeedback: async (f: { message: string }) => void heardBack.push(f.message) };
    const run = async (extra: object, first?: object) => {
      const m = model([...(first ? [first] : []), slots({ point: "P", facts: [], letter: "NONE: x" })]);
      const got = await caseTurn(talk, undefined, post, post, { ...base, ...extra } as never, m.call);
      return { got, tools: m.asked[0].tools.map((t) => t.function.name), seen: m.asked[0].messages[0].content!, m };
    };
    const full = await run({}, tool("leave_feedback", { message: "I wish this could text me." }));
    assert.ok(full.tools.includes("leave_feedback") && full.tools.includes("hand_to_dev"), full.tools.join());
    assert.match(full.seen, /From before, not part of this matter:\n"""\nYOUR RECORD with this person: their dog is called Biscuit\./);
    assert.ok(!JSON.stringify(full.got.reply!.state.matter).includes("Biscuit"));
    assert.deepEqual(heardBack, ["I wish this could text me."]);
    assert.ok(!(await run({ mayBuild: false })).tools.includes("hand_to_dev"));
    const outsider = (await run({ outsider: true })).tools;
    assert.ok(!outsider.includes("hand_to_dev") && !outsider.includes("leave_feedback"), outsider.join());
    const inbound = (await run({ inbound: true })).tools;
    assert.ok(!inbound.includes("hand_to_dev") && !inbound.includes("leave_feedback"), inbound.join());
    assert.ok(!(await run({ status: "" })).seen.includes("From before"));
  }
  // 只留信本身。
  assert.equal(onlyTheLetter(`${letter}\n[Date]\n\nNotes before sending:\n- Send it by certified mail.`), `${letter}\n[Date]`);
  assert.equal(onlyTheLetter("I cannot write that."), "");
  assert.equal(onlyTheLetter(`Here it is.\n\n${letter}\n\nNotes before sending: check it.`), letter);
  // 信那一格空着退回去一次；卷宗要的手都在，单独写信那只不给。
  const empty = model([slots({ point: "P", facts: [] }), slots({ point: "P", facts: ["a", "b", "c", "d", "e", "f", "g"], letter })]);
  const hands = ["read_law", "write_letter", "invite_person"].map((name) => ({ function: { name } }));
  // 邮件带来的往来给找事做的那一步看，不记进卷宗。
  const mailed = model([slots({ point: "p", facts: [], letter: "NONE" })]);
  const got2 = (await caseTurn(talk, undefined, "Fine", "Fine", { ...(quiet as object), background: "Our emails with them: hearing Friday" } as never, mailed.call)).reply!;
  assert.ok(mailed.asked[0].messages[0].content!.includes("hearing Friday"));
  assert.ok(!got2.state.matter!.entries.join("\n").includes("hearing Friday"));
  const got = await doWork(undefined, "x", { tools: hands, use: async () => ({}), known: [], call: empty.call });
  assert.equal(got.work?.facts.length, 6);
  assert.match(empty.asked[1].messages.at(-1)!.content!, /letter is empty/);
  assert.deepEqual(empty.asked[0].tools.map((t) => t.function.name), ["look_up", "invite_person", "put_in_file"]);
  // 查太久就只留“交回来”。
  let clock = 0;
  const slow = model([tool("read_law", { question: "q" }), slots({ point: "P", facts: [], letter })]);
  await doWork(undefined, "x", { tools: hands, use: async () => { clock += 200_000; return {}; }, known: [], call: slow.call, now: () => clock });
  assert.deepEqual(slow.asked[1].tools, slow.asked[0].tools);
  assert.equal((slow.asked[1] as never as { toolChoice?: string }).toolChoice, "put_in_file");
  // 网页只交有关的几段，整页留着核条号；个人信息不许进网址。
  const known: string[] = [], opened: string[][] = [];
  const page = model([tool("open_page", { url: "https://law.example.com/a" }), slots({ point: "P", facts: [], letter })]);
  await doWork(undefined, "How long?", { tools: hands, use: async () => ({}), known, call: page.call, pages: async (u, q) => { opened.push([u, ...q]); return { whole: "WHOLE", parts: "PART" }; } });
  assert.deepEqual([known, opened, page.asked[1].messages.at(-1)!.content], [["https://law.example.com/a\nWHOLE"], [["https://law.example.com/a", "How long?"]], "PART"]);

  // 以前的对话没有卷宗：从点和最近那封信立一份。改定的信存回卷宗。
  assert.equal(fileOf({ messages: [], drafts: [] }), undefined);
  assert.equal(fileOf({ ...first.state, matter: undefined, point: "P" })?.entries.length, 1);
  const final = fileFinalLetter({ ...first, text: first.text.replace("in writing", "by email") });
  assert.ok(final.state.matter!.entries.at(-1)!.includes("answer by email"));
  assert.equal(cleanCaseFile({ point: "", entries: [] }), undefined);
  assert.deepEqual(cleanCaseFile({ point: "P", entries: [], court: { book: "harassment", other: "Dan" } })!.court, { book: "harassment", other: "Dan" });
  assert.equal(cleanCaseFile({ point: "P", entries: [], court: { book: "nope" } })!.court, undefined);
  // 旧卷宗里的信也换上新标签。
  assert.match(first.state.matter!.entries.at(-1)!, /^Letter written for them\. Whether and how it was sent is only what they say\.\n/);
  assert.match(cleanCaseFile({ point: "P", entries: ["Letter written for them:\nabc"] })!.entries[0], /only what they say\.\nabc$/);
  assert.ok(cleanCaseFile({ point: "P", entries: Array(9).fill("x".repeat(6000)) })!.entries.length <= 4);

  // 太长时丢旧信，原帖和他后来说的话留着。
  const big = cleanCaseFile({ point: "P", entries: ["Came in:\npost", ...[1, 2, 3, 4].flatMap((n) => [`Came in:\nround ${n}`, `Letter ${n} ${"x".repeat(9000)}`])] })!.entries;
  assert.deepEqual(big.map((e) => e.slice(0, 16)), ["Came in:\npost", "Came in:\nround 1", "Came in:\nround 2", "Came in:\nround 3", "Letter 3 xxxxxxx", "Came in:\nround 4", "Letter 4 xxxxxxx"].map((e) => e.slice(0, 16)));

  const long = Array.from({ length: 12 }, (_, i) => `${i} ${"word ".repeat(250)}`).join("\n\n");
  const cut = await pageParts("https://x.example.com", ["seven"], { open: async (_u, from) => (from ? long.slice(12_000) : `${long.slice(0, 12_000)}\n[more: call again with from_char 12000]`), near: async (t) => t.map((x) => (x === "seven" || x.startsWith("7 ") ? [1, 0] : [0, 1])) });
  assert.ok(cut.whole.length === long.length && cut.parts.includes("7 word") && cut.parts.length < long.length / 2);
  // 材料包原样到他眼前（不经模型照抄，talk 的改写也碰不到）。
  {
    const said = "Florida. Sunset HOA refused records and I emailed the board. I am Jane Roe.";
    const form = { form: "binding_order", facts: { state: "Florida", hoaName: "Sunset HOA", issues: ["refused records"], fix: "release them", name: "Jane Roe", tried: "I emailed the board" } };
    let asked = false;
    const model = (async (a: { tools: { function: { name: string } }[] }) => {
      const tc = (name: string, x: object) => ({ message: { role: "assistant", content: null, tool_calls: [{ id: name, type: "function", function: { name, arguments: JSON.stringify(x) } }] }, usd: 0 });
      const names = a.tools.map((t) => t.function.name);
      if (names.includes("put_in_file")) return asked ? tc("put_in_file", { point: "P", facts: ["F"], letter: "NONE: the papers cover it", reply: "Here are your papers." }) : ((asked = true), tc("fill_form", form));
      return { message: { role: "assistant", content: "" }, usd: 0 };
    }) as never;
    const got = (await caseTurn(talk, undefined, said, said, { channel: "web", pick: async () => [], fill: async () => ({}), hands: liveHands({ key: "vid:t", ip: "t", team: true }) } as never, model)).reply!;
    const packet = await run(form, { key: "vid:t", said });
    assert.ok(got.text.includes(String(shownText(packet))), got.text);
    assert.ok(got.steps.includes("papers"));
  }
  // 信写好了、这件事还没查过：退回去一次；查过记进卷宗，以后不退；没有信的直接过。
  {
    const seen: Asked[] = [];
    const fake = (answers: object[]) => (async (a: Asked) => { seen.push(structuredClone(a)); return answers.shift() ?? null; }) as never;
    const full = slots({ point: "P", facts: [], letter });
    const once = (await caseTurn(talk, undefined, post, post, quiet, fake([full, full]))).reply!;
    assert.equal(seen.length, 2);
    assert.ok(seen[1].messages.at(-1)!.content!.includes("Nothing has been looked up") && !once.state.matter!.looked);
    seen.length = 0;
    const tools = [{ function: { name: "read_law" } }, { function: { name: "search_web" } }, { function: { name: "open_page" } }];
    const used: string[] = [];
    const done = await doWork(undefined, "My Ohio HOA fined me.", { tools, use: async (n) => { used.push(n); if (n === "read_law") throw new Error("down"); return {}; }, known: [], call: fake([tool("look_up", { question: "fine notice" }), full]), levers: { find: async () => ({ levers: [], usd: 0 }), clues: [] } });
    assert.deepEqual(seen[0].tools.map((t) => t.function.name), ["look_up", "open_page", "put_in_file"]);
    assert.ok(done.work!.looked && seen.length === 2 && used.includes("read_law") && used.includes("search_web"), used.join());
    assert.match(seen[1].messages.at(-1)!.content!, /## The law in Ohio\nNothing found\./);
    seen.length = 0;
    await doWork({ point: "P", entries: [], looked: true }, "Again.", { tools, use: async () => ({}), known: [], call: fake([full]) });
    await doWork(undefined, "x", { tools, use: async () => ({}), known: [], call: fake([slots({ point: "P", facts: [], letter: "NONE: no" })]) });
    assert.equal(seen.length, 2);
    assert.equal(cleanCaseFile({ point: "P", entries: [], looked: true })!.looked, true);
  }
  console.log("ok: case-file");
})();
