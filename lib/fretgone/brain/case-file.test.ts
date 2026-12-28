import assert from "node:assert/strict";
import { gateway } from "./gateway";
import { hands as liveHands } from "./hands/connect";
import { shownText } from "./hands/court-packet";
import { run } from "./hands/fill-form";
import { cleanBrainState, talk } from "./brain";
import { waitingLine, caseTurn, cleanCaseFile, doWork, fileFinalLetter, fileOf, FIND_POINT, keepInFile, NEXT_WORK, onlyTheLetter, saidBefore, SAY_WHY, tell } from "./case-file";
import { HELPER_MODEL } from "./engine";
import { ownLetter } from "./own-letter";
import { pageParts } from "./page-parts";

const letter = "Subject: Authority\n\nDear Members of the Board,\n\nWhich provision or resolution authorizes him to keep my children off the common areas? Please answer in writing, and send me a copy of any rule you rely on. If there is none, please confirm that he has no such authority.\n\nSincerely,\n[Your name]";
const slots = (x: object) => ({ message: { role: "assistant", content: null, tool_calls: [{ id: "a", type: "function", function: { name: "put_in_file", arguments: JSON.stringify(x) } }] }, usd: 0.01 });
const tool = (name: string, x: object) => ({ message: { role: "assistant", content: null, tool_calls: [{ id: "b", type: "function", function: { name, arguments: JSON.stringify(x) } }] }, usd: 0.01 });
const words = (t: string) => ({ message: { role: "assistant", content: t }, usd: 0.01 });
type Asked = { messages: { role: string; content: string | null }[]; tools: { function: { name: string } }[] };
// 先想关键点那一问：这里当没想成，照旧和下一步一起问；新的先后顺序在 case-file.test.ts 里单独考。
const pointStep = (a: { messages: { content?: string | null }[] }) => Boolean(a.messages.at(-1)?.content?.endsWith(FIND_POINT));
const model = (answers: object[]) => { const asked: Asked[] = []; return { asked, call: (async (a: Asked) => { if (pointStep(a)) return null; asked.push(structuredClone(a)); return answers[asked.length - 1] ?? null; }) as never }; };
const quiet = { channel: "web", pick: async () => [], fill: async () => ({}) } as never;

(async () => {
  const post = "A board member came out with an axe after telling my kids to leave the common area. ".repeat(3).trim();
  const one = model([slots({ point: "Has he any authority?", facts: ["No rule was cited."], letter }), words("It turns on his authority.")]);
  const first = (await caseTurn(talk, undefined, post, post, quiet, one.call)).reply!;
  assert.ok(first, "第一次说一件事就立卷宗");
  assert.ok(one.asked[0].messages[0].content!.includes(post) && one.asked[0].messages[0].content!.endsWith(NEXT_WORK) && !one.asked[0].messages[0].content!.includes(FIND_POINT));
  // 转过身说话那一步，他的原话整段摆着。
  assert.ok(one.asked[1].messages[0].content!.includes(post) && one.asked[1].messages[0].content!.includes(SAY_WHY) && !one.asked[1].messages[0].content!.includes("Begin with") && one.asked[1].tools.length === 0);
  assert.match(first.text, /^It turns on his authority\.\n{2,}\u2063{3}\nSubject: Authority/);
  assert.equal(first.state.messages[0].content, post);
  assert.deepEqual([first.state.matter?.point, first.state.matter?.entries.length, first.offers], ["Has he any authority?", 3, []]);

  // 话一好就先给页面，信不在里面；记下每一步花了多久。
  const heard: string[] = [];
  // 话是一小段一小段流出来的，假模型照样分两段给。
  const made = model([slots({ point: "P", facts: [], letter }), words("Here is what this means for you.")]);
  const early = { call: (async (a: Asked & { onText?: (p: string) => void }) => { const { onText, ...rest } = a; const r = await (made.call as (x: Asked) => Promise<ReturnType<typeof words> | null>)(rest as Asked); if (r?.message.content) { onText?.(r.message.content.slice(0, 9)); onText?.(r.message.content.slice(9)); } return r; }) as never };
  const shown = (await caseTurn(talk, undefined, post, post, { ...(quiet as object), onText: (p: string) => heard.push(p) } as never, early.call)).reply!;
  assert.equal(heard.join("").trim(), "Here is what this means for you.");
  assert.ok(shown.timing!.ms!.work >= 0 && shown.timing!.ms!.tell >= 0);
  // 查完接着写的那一段，页面上说的是在写信。
  const said: string[] = [];
  const looked = model([tool("read_law", { question: "q" }), slots({ point: "P", facts: [], letter })]);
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
  const two = model([slots({ point: "They concede it.", facts: ["The board calls it private."], letter: "NONE: nothing to send yet" }), words("You have what you need.")]);
  const second = (await caseTurn(talk, kept, "They wrote: private dispute.", "They wrote: private dispute.", quiet, two.call)).reply!;
  const seen = two.asked[0].messages.map((m) => m.content).join("\n");
  assert.ok(seen.includes("The turning point: Has he any authority?") && seen.includes("They wrote: private dispute.") && !seen.includes("It turns on his authority."));
  assert.equal(two.asked[0].messages.length, 1);
  assert.ok(second.text === "You have what you need." && !ownLetter(second.text), second.text);
  assert.match(two.asked[1].messages[0].content!, /what this work is for\. Begin with what the thing that just came in means/);
  assert.equal(second.state.matter?.point, "They concede it.");
  assert.equal(second.state.messages.length, 4);

  // 说话那一步看得到他说过的所有话，原帖在内。
  const three = model([slots({ point: "P", facts: [], letter: "NONE: x" }), words("Told.")]);
  await caseTurn(talk, cleanBrainState(JSON.parse(JSON.stringify(second.state))), "Friday is the deadline.", "Friday is the deadline.", quiet, three.call);
  const told = three.asked.find((a) => !a.tools.length)!.messages[0].content!;
  assert.ok(told.includes("They wrote: private dispute.") && told.includes("Friday is the deadline.") && told.includes("came out with an axe"), told);
  // 先改定信，再开口：说话那一步看到的、交出去的，都是改定的那封；拿掉了什么也告诉他。
  const four = model([slots({ point: "P", facts: [], letter }), words("Told.")]);
  const fixed = letter.replace("Please answer in writing", "Please answer in writing within 14 days");
  const settled = (await caseTurn(talk, undefined, post, post, { ...(quiet as object), settle: async (x) => { assert.ok(x.includes("Please answer in writing")); return { letter: fixed, note: "I left out of the letter one thing.", usd: 0 }; } }, four.call)).reply!;
  assert.ok(four.asked[1].messages[0].content!.includes("within 14 days") && settled.text.includes("within 14 days"));
  assert.ok(settled.text.indexOf("Told.") < settled.text.indexOf("I left out of the letter one thing."));
  assert.equal(saidBefore(undefined), "");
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
  // 引了没读过的条号：退回去一次叫它读；读到了、没引的不退；第二次照收。
  {
    const cited = { point: "P", facts: [], letter: `${letter}\nUnder Property Code § 209.006 you must give notice.` };
    const law = [{ function: { name: "read_law" } }], steps: string[] = [];
    const back = model([slots(cited), tool("read_law", {}), slots(cited)]);
    const got = await doWork(undefined, "x", { tools: law, use: async () => ({ reading: "§ 209.006 requires notice." }), known: [], call: back.call, steps });
    assert.ok(got.work && back.asked.length === 3 && steps.includes("work:unread-law:209.006"));
    assert.ok(back.asked[1].messages.at(-1)!.content!.includes("§ 209.006, which you have not read"));
    for (const [known, one] of [[["https://example.org/x\nSec. 209.006. Notice."], cited], [[], { point: "P", facts: [], letter }]] as const) {
      const ok = model([slots(one)]);
      await doWork(undefined, "x", { tools: law, use: async () => ({}), known: [...known], call: ok.call });
      assert.equal(ok.asked.length, 1);
    }
    const twice = model([slots(cited), slots(cited)]);
    assert.ok((await doWork(undefined, "x", { tools: law, use: async () => ({}), known: [], call: twice.call })).work);
    assert.equal(twice.asked.length, 2);
  }
  // 交卷被截断：告诉它断了、短一点再交；断掉的参数不带回下一次请求。
  {
    const broken = { finish: "length", usd: 0, message: { role: "assistant", content: null, tool_calls: [{ id: "a", type: "function", function: { name: "put_in_file", arguments: '{"point":"P","letter":"Dear' } }] } };
    const m = model([broken, slots({ point: "P", facts: [], letter })]);
    assert.ok((await doWork(undefined, "x", { tools: [], use: async () => ({}), known: [], call: m.call })).work);
    assert.ok(m.asked[1].messages.at(-1)!.content!.includes("cut off"));
    assert.equal((m.asked[1].messages.at(-2) as unknown as { tool_calls: { function: { arguments: string } }[] }).tool_calls[0].function.arguments, "{}");
  }
  // 参数一个字都没写出来就到了上限：接口层留下结束原因，这里认得出。
  {
    const real = globalThis.fetch, key = process.env.AI_GATEWAY_API_KEY;
    process.env.AI_GATEWAY_API_KEY = "test";
    globalThis.fetch = (async () => new Response(`data: ${JSON.stringify({ choices: [{ delta: { tool_calls: [{ index: 0, id: "a", function: { name: "put_in_file" } }] }, finish_reason: "length" }] })}\n`)) as never;
    const got = await gateway({ system: "", note: "", messages: [], tools: [] });
    globalThis.fetch = real;
    if (key === undefined) delete process.env.AI_GATEWAY_API_KEY; else process.env.AI_GATEWAY_API_KEY = key;
    assert.equal(got?.finish, "length");
    const m = model([got!, slots({ point: "P", facts: [], letter })]);
    await doWork(undefined, "x", { tools: [], use: async () => ({}), known: [], call: m.call });
    assert.ok(m.asked[1].messages.at(-1)!.content!.includes("cut off"));
  }
  // 又查又交：先把查到的给它，让它再交，只这一回。
  {
    const both = () => { const b = slots({ point: "P", facts: [], letter }); b.message.tool_calls.push(tool("read_law", {}).message.tool_calls[0]); return b; };
    const m = model([both(), both()]);
    assert.ok((await doWork(undefined, "x", { tools: [{ function: { name: "read_law" } }], use: async () => ({ reading: "FOUND" }), known: [], call: m.call })).work);
    assert.equal(m.asked.length, 2);
    assert.ok(m.asked[1].messages.some((x) => x.content?.includes("FOUND")) && m.asked[1].messages.some((x) => x.content?.includes("not filed yet")));
  }
  // 自己记的 “Found:” 不算读过。
  {
    const cited = { point: "P", facts: [], letter: `${letter}\nUnder Property Code § 209.006 you must give notice.` };
    const m = model([slots(cited), slots(cited)]);
    await doWork(undefined, "x", { tools: [{ function: { name: "read_law" } }], use: async () => ({}), known: ["Found:\n§ 209.006 requires notice."], call: m.call });
    assert.equal(m.asked.length, 2);
  }
  // 听来的法条：退回一次，还在就由代码删掉；老实写的未知留着。
  {
    const heard = { point: "P", facts: ["The law reportedly requires 30 days notice.", "Unknown: whether the law requires a hearing; a secondary source was not opened."], letter: `${letter}\n2. A web summary says the statute requires a hearing.` };
    const m = model([slots(heard), slots(heard)]);
    const got = await doWork(undefined, "x", { tools: [], use: async () => ({}), known: [], call: m.call });
    assert.ok(m.asked[1].messages.at(-1)!.content!.includes("open the page and read it, or leave it out"));
    assert.deepEqual(got.work!.facts, [heard.facts[1]]);
    assert.ok(!got.work!.letter.includes("web summary") && !/^2\./m.test(got.work!.letter) && got.work!.letter.startsWith(letter.slice(0, 40)));
  }
  // 先想定关键点（没有工具，只有他的话），再带着它去查、去写。
  {
    const seen: { system: string; tools: number; names: string[]; roles: string[]; last: string }[] = [];
    const got = await doWork(undefined, "He came out with an axe.", { tools: [{ function: { name: "read_law" } }], use: async () => ({}), known: [], call: (async (a: Asked & { system: string }) => {
      seen.push({ system: a.system, tools: a.tools.length, names: a.tools.map((t) => t.function.name), roles: a.messages.map((m) => m.role), last: String(a.messages.at(-1)!.content) });
      return seen.length === 1 ? words("Has he any authority over the children?") : seen.length === 2 ? tool("read_law", { question: "q" }) : slots({ point: "P", facts: [], letter });
    }) as never });
    assert.ok(got.work && seen.length === 3);
    // 交卷那一格从头就摆着（收起来那次，它一句话没查就被催着交了）。
    assert.deepEqual([seen[1].names, seen[2].names], [["read_law", "put_in_file"], ["read_law", "put_in_file"]]);
    assert.ok(seen[0].tools === 0 && seen[0].last.endsWith(FIND_POINT) && seen[0].system === "");
    // 想定的点写在同一段话里，不当成它答过的一句。
    assert.deepEqual(seen[1].roles, ["user"]);
    assert.ok(seen[1].last.startsWith("Today: ") && seen[1].last.includes("He came out with an axe.") && seen[1].last.endsWith(`What it turns on: Has he any authority over the children?\n\n${NEXT_WORK}`) && !seen[1].last.includes(FIND_POINT), seen[1].last);
    assert.ok(Math.abs(got.usd - 0.03) < 1e-9);
  }
  // 只是随口一问：小工具答 NONE 或没叫通，就不写点；交卷那格空着也照收。
  for (const answer of [words("NONE."), null]) {
    const sent: string[] = [], models: unknown[] = [];
    const got = await doWork(undefined, "hi", { tools: [], use: async () => ({}), known: [], call: (async (a: Asked & { model: string }) => {
      sent.push(String(a.messages.at(-1)!.content)); models.push(a.model);
      return sent.length === 1 ? answer : slots({ point: "", facts: [], letter: "NONE: just a chat" });
    }) as never });
    assert.ok(got.work && got.work.point === "" && sent.length === 2 && !sent[1].includes("What it turns on") && sent[1].endsWith(NEXT_WORK));
    assert.equal(models[0], HELPER_MODEL);
  }
  // 没有点：说话那一步不留那两行。
  {
    let said = "";
    await tell({ point: "", facts: [], letter: "NONE" }, "", "hi", true, "", "en", (async (a: Asked) => { said = String(a.messages[0].content); return words("Hello."); }) as never);
    assert.ok(said.includes("hi") && !said.includes("turns on this"));
  }
  // 没交成：退回，不留半截。
  assert.equal((await caseTurn(talk, kept, "x y z", "x y z", quiet, model([]).call)).reply, undefined);
  // 哪一步挂一次就只重跑那一步。按问的是什么分别回：做事、说话，别的（挑功能）不理。
  const flaky = (bad: "work" | "tell") => {
    const n = { work: 0, tell: 0 };
    return { n, call: (async (a: Asked) => {
      const step = a.tools.some((t) => t.function.name === "put_in_file") ? "work" : a.messages[0].content?.includes("tell them what to do now") ? "tell" : undefined;
      if (!step || (++n[step] === 1 && step === bad)) return null;
      return step === "work" ? slots({ point: "P", facts: [], letter }) : words("Told.");
    }) as never };
  };
  for (const [bad, work, tell] of [["work", 2, 1], ["tell", 1, 2]] as const) {
    const f = flaky(bad);
    const redone = await caseTurn(talk, undefined, post, post, quiet, f.call);
    assert.ok(redone.reply?.steps.includes("case-file") && redone.reply.text.startsWith("Told."), bad);
    assert.deepEqual([redone.retried, redone.failed, f.n], [[bad], undefined, { work, tell }]);
  }
  // 做事两次都不成：外面直接回答，他说的话照样记进卷宗，下一轮接得上。
  const dead = await caseTurn(talk, undefined, post, post, quiet, model([]).call);
  assert.deepEqual([dead.reply, dead.failed, dead.retried, dead.kept?.point, dead.kept?.entries.length], [undefined, "work", ["work"], "", 1]);
  const direct = keepInFile({ ...first, text: "Plain answer.", steps: [], state: { messages: [], drafts: [] } }, dead.kept!);
  assert.ok(direct.state.matter!.entries[0].includes("came out with an axe") && direct.steps.includes("case-file:kept"));
  const resumedFile = cleanBrainState(JSON.parse(JSON.stringify({ ...direct.state, messages: [{ role: "user", content: post }] })))!;
  const next = model([slots({ point: "Q", facts: [], letter: "NONE: x" }), words("Ok.")]);
  await caseTurn(talk, resumedFile, "Friday.", "Friday.", quiet, next.call);
  assert.ok(next.asked[0].messages[0].content!.includes("came out with an axe") && !next.asked[0].messages[0].content!.includes("The turning point:"));
  // 说话两次都不成：做出来的点和查到的也留着。
  const half = await caseTurn(talk, undefined, post, post, quiet, model([slots({ point: "P", facts: ["Seen."], letter })]).call);
  assert.deepEqual([half.failed, half.kept?.point, half.kept?.entries.length], ["tell", "P", 2]);
  // 老用户以前说过的话，做事那一步看得到，但标明不是这一件，也不进卷宗；意见和许愿的两样在手边。查的是模型真正收到的。
  {
    const heardBack: string[] = [];
    const base = { channel: "web", status: "YOUR RECORD with this person: their dog is called Biscuit.", mayBuild: true, saveFeedback: async (f: { message: string }) => void heardBack.push(f.message) };
    const run = async (extra: object, first?: object) => {
      const m = model([...(first ? [first] : []), slots({ point: "P", facts: [], letter: "NONE: x" }), words("Ok.")]);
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
  const mailed = model([slots({ point: "p", facts: [], letter: "NONE" }), words("ok")]);
  const got2 = (await caseTurn(talk, undefined, "Fine", "Fine", { ...(quiet as object), background: "Our emails with them: hearing Friday" } as never, mailed.call)).reply!;
  assert.ok(mailed.asked[0].messages[0].content!.includes("hearing Friday"));
  assert.ok(!got2.state.matter!.entries.join("\n").includes("hearing Friday"));
  const got = await doWork(undefined, "x", { tools: hands, use: async () => ({}), known: [], call: empty.call });
  assert.equal(got.work?.facts.length, 7);
  assert.match(empty.asked[1].messages.at(-1)!.content!, /letter is empty/);
  assert.deepEqual(empty.asked[0].tools.map((t) => t.function.name), ["read_law", "invite_person", "put_in_file"]);
  // 查太久就只留“交回来”。
  let clock = 0;
  const slow = model([tool("read_law", { question: "q" }), slots({ point: "P", facts: [], letter })]);
  await doWork(undefined, "x", { tools: hands, use: async () => { clock += 200_000; return {}; }, known: [], call: slow.call, now: () => clock });
  assert.deepEqual(slow.asked[1].tools.map((t) => t.function.name), ["put_in_file"]);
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
      if (names.includes("put_in_file")) return asked ? tc("put_in_file", { point: "P", facts: ["F"], letter: "NONE: the papers cover it" }) : ((asked = true), tc("fill_form", form));
      return names.includes("answer") ? tc("answer", { features: [] }) : { message: { role: "assistant", content: "Here are your papers." }, usd: 0 };
    }) as never;
    const got = (await caseTurn(talk, undefined, said, said, { channel: "web", pick: async () => [], fill: async () => ({}), hands: liveHands({ key: "vid:t", ip: "t", team: true }) } as never, model)).reply!;
    const packet = await run(form, { key: "vid:t", said });
    assert.ok(got.text.includes(String(shownText(packet))), got.text);
    assert.ok(got.steps.includes("papers"));
  }
  console.log("ok: case-file");
})();
