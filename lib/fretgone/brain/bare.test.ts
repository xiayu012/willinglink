import assert from "node:assert/strict";
import { talk } from "./brain";

// “减到底”测试模式：只拿掉东西。引擎换成记录用的空壳。
(async () => {
  const seen: { system: string; note: string; tools: string[]; bare?: boolean }[] = [];
  const engine = (async (a: { system: string; note: string; tools: { function: { name: string } }[]; bare?: boolean; use: (n: string, x: object) => Promise<unknown> }) => {
    seen.push({ system: a.system, note: a.note, tools: a.tools.map((t) => t.function.name), bare: a.bare });
    await a.use("offer_feature", { id: "records" });
    return { text: "Ask for the records. Is the street public or private? I wrote you a letter.", usd: 0, timing: { tools: [] } };
  }) as never;
  const never = (async () => { throw new Error("must not run"); }) as never;
  const post = "My HOA in Florida towed my car from the street and fined me. I think it is a public road.";
  const got = await talk(undefined, post, { channel: "web", bare: true, engine, pick: never, fill: never });
  assert.ok(got);
  assert.deepEqual(seen[0].tools.sort(), ["offer_feature", "open_file", "open_page", "read_feature", "read_law", "read_letter", "read_sample_documents", "recall_moves", "search_project", "search_web", "state_office"]);
  assert.ok(!seen[0].system.includes("<features>") && seen[0].system.includes("<priorities>") && seen[0].system.length < 12_000);
  assert.equal(seen[0].bare, true);
  assert.match(seen[0].note, /^Channel: [^.]*[\s\S]*Today: \d{4}-\d\d-\d\d\.$/);
  // 车里只有它自己放的；代码不追加查路那一句；没起草的信不许说写了。
  assert.deepEqual((got.offers ?? []).map((o) => o.id), ["records"]);
  assert.ok(!got.text.includes("parcel map") && !/I wrote you a letter/.test(got.text));
  // 不带开关的那条路读短说明：功能目录随老说明书一起扔掉了（#1825）。
  await talk(undefined, post, { channel: "web", engine, pick: async () => ({ ok: true, ids: [], top: "", usd: 0 }), fill: async () => ({ cards: null, now: [], usd: 0, ms: 0 }) });
  assert.ok(!seen[1].system.includes("<features>"));
  const size = (x: (typeof seen)[number]) => x.system.length + x.note.length;
  // 真用户渠道给了反馈和开发单这两样，新路里照旧在。
  await talk(undefined, post, { channel: "web", bare: true, engine, pick: never, fill: never, mayBuild: true, saveFeedback: async () => {} });
  assert.ok(["leave_feedback", "hand_to_dev"].every((t) => seen[2].tools.includes(t)) && seen[2].tools.length === 13);
  // 提醒的轮子：认得出是谁才给它；叫了就记下，记上了才留一步。
  const asked: unknown[] = [];
  const reminded = await talk(undefined, "My hearing is January 12.", { channel: "web", bare: true, pick: never, fill: never, remind: async (x) => { asked.push(x); return { set: true, on: "2027-01-11" }; }, engine: (async (a: { tools: { function: { name: string; description?: string } }[]; use: (n: string, x: object) => Promise<unknown> }) => {
    assert.equal(a.tools.find((t) => t.function.name === "set_reminder")?.function.description, "Set a reminder for this person. On that day we write to them here or by email. Give the date and what to remind them of.");
    await a.use("set_reminder", { on: "2027-01-11", about: "Your hearing is tomorrow." });
    return { text: "I will remind you on January 11.", usd: 0, timing: { tools: [] } };
  }) as never });
  assert.deepEqual(asked, [{ on: "2027-01-11", about: "Your hearing is tomorrow." }]);
  assert.ok(reminded!.steps.includes("reminder:2027-01-11"));
  assert.ok(!seen[0].tools.includes("set_reminder"));
  // 问每一户：说明钉住原句；AI 叫它时把他自己说过的话一起交过去核对邮箱。
  const homes: unknown[] = [];
  const polled = await talk(undefined, "Ask everyone about the fence. I am ana@example.com.", { channel: "web", bare: true, pick: never, fill: never, askEvery: async (x, said) => { homes.push([x.title, said]); return { sent: false, waiting_for: "yes" }; }, engine: (async (a: { tools: { function: { name: string; description?: string } }[]; use: (n: string, x: object) => Promise<unknown> }) => {
    assert.equal(a.tools.find((t) => t.function.name === "ask_people")?.function.description, "Ask people something, or just tell them, on their own private link. Say who, what they read, and whether they choose, sign, write or none. none is a notice: nothing to answer, no reminders, we only count who opened it; what_they_read is the whole note, facts they told you. Otherwise we count, remind, and bring the result back to this matter. Nothing goes out until this person says yes.");
    await a.use("ask_people", { who: "every_home", answer: "choose", title: "Fence?", choices: ["Yes", "No"] });
    return { text: "Check your email and say yes there.", usd: 0, timing: { tools: [] } };
  }) as never });
  assert.deepEqual(homes, [["Fence?", "Ask everyone about the fence. I am ana@example.com."]]);
  assert.ok(polled!.steps.includes("ask_homes:draft") && !seen[0].tools.includes("ask_people"));
  // 天然的 AI 加轮子：说明一个字不给，只有他的话、日期和轮子；写的信接在回话后面。
  const nat: { system: string; note: string; tools: string[]; natural?: boolean }[] = [];
  const free = await talk(undefined, post, { channel: "web", bare: true, natural: true, pick: never, fill: never, routes: async () => ["x"], nearTools: async () => ["records"], remind: async () => ({}), askEvery: async () => ({}), engine: (async (a: { system: string; note: string; natural?: boolean; tools: { function: { name: string; description?: string } }[]; use: (n: string, x: object) => Promise<unknown> }) => {
    nat.push({ system: a.system, note: a.note, natural: a.natural, tools: a.tools.map((t) => t.function.name) });
    assert.equal(a.tools.find((t) => t.function.name === "write_letter")?.function.description, "Write a letter for this person to check and send. Give who it goes to, the subject and the full text, in English.");
    await a.use("write_letter", { to: "the board", subject: "Tow records", text: "Dear Board,\n\nPlease send me the tow records.\n\nSincerely,\n[Your name]" });
    return { text: "Ask for the tow records first.", usd: 0, timing: { tools: [] } };
  }) as never });
  assert.equal(nat[0].system, "");
  assert.equal(nat[0].natural, true);
  assert.ok(!/<features>|<similar_matters>|Channel/.test(nat[0].note), nat[0].note);
  assert.deepEqual(nat[0].tools.sort(), ["ask_people", "open_page", "read_law", "read_sample_documents", "search_web", "set_reminder", "state_office", "write_letter"]);
  assert.match(free!.text, /^Ask for the tow records first\.\n{2,}\u2063{3}\nSubject: Tow records\n\nDear Board,/);
  assert.ok(!seen[0].tools.includes("write_letter"));
  // 想的那一轮：批准的那段放在最前面，原来的说明一字不少。
  const sys: string[] = [];
  for (const frame of [undefined, "WHOLE"]) await talk(undefined, post, { channel: "web", bare: true, frame, pick: never, fill: never, engine: (async (a: { system: string }) => { sys.push(a.system); return { text: "ok", usd: 0, timing: { tools: [] } }; }) as never });
  assert.equal(sys[1], `WHOLE\n\n${sys[0]}`);
  // 话里引了没读过的条号，被叫重答一次：话换新的，交上来的信还在。
  const redone = await talk(undefined, post, { channel: "web", bare: true, letterTool: true, pick: never, fill: never, call: (async () => ({ message: { role: "assistant", content: "Ask for the records in writing." }, usd: 0 })) as never, engine: (async (a: { use: (n: string, x: Record<string, unknown>) => Promise<unknown> }) => {
    await a.use("write_letter", { to: "the board", subject: "Tow records", text: "Dear Board,\n\nPlease send me the tow records.\n\nSincerely,\n[Your name]" });
    return { text: "Fla. Stat. § 715.999 says they must keep them for 45 days.", usd: 0, timing: { tools: [] } };
  }) as never });
  assert.ok(redone!.steps.some((s) => s.startsWith("redo:")), redone!.steps.join());
  assert.match(redone!.text, /^Ask for the records in writing\.\n{2,}\u2063{3}\nSubject: Tow records\n\nDear Board,/);
  // 写信那一轮翻开挑中的功能：原来只有一行名字，现在连那封信一起摆上；没翻开的照旧一行。
  let laid = "";
  await talk(undefined, post, { channel: "web", bare: true, open: ["board-conduct"], pick: never, fill: never, nearTools: async () => ["records", "board-conduct"], engine: (async (a: { note: string }) => { laid = a.note; return { text: "ok", usd: 0, timing: { tools: [] } }; }) as never });
  assert.match(laid, /<features>\nboard-conduct: [\s\S]*Its letter:\nTo the Board of Directors[\s\S]*\nrecords: [^\n]*\n<\/features>/);
  assert.equal(laid.match(/board-conduct: /g)?.length, 1);
  // 请人进来：说明是批准的原句；没接上这个轮子的对话里没有它。
  await talk(undefined, post, { channel: "web", bare: true, invite: async () => ({ sent: false }), pick: never, fill: never, engine: (async (a: { tools: { function: { name: string; description?: string } }[] }) => {
    assert.equal(a.tools.find((t) => t.function.name === "invite_person")?.function.description, "Invite someone into this matter. Give their name, their email and what they are asked to do. They can see what has happened so far and answer by email. Nothing goes out until this person says yes.");
    return { text: "ok", usd: 0, timing: { tools: [] } };
  }) as never });
  assert.ok(!seen[0].tools.includes("invite_person"));
  // 办表决：说明是批准的原句，同样只在接上时才有。
  await talk(undefined, post, { channel: "web", bare: true, holdVote: async () => ({ sent: false }), pick: never, fill: never, engine: (async (a: { tools: { function: { name: string; description?: string } }[] }) => {
    assert.equal(a.tools.find((t) => t.function.name === "hold_owner_vote")?.function.description, "Hold the owners' vote on dues or a one-time charge. Give the amount, the budget, the meeting and the homes. We write the notice, email it to each home, and count the votes by the state's rule. Nothing goes out until a director says yes.");
    return { text: "ok", usd: 0, timing: { tools: [] } };
  }) as never });
  assert.ok(!seen[0].tools.includes("hold_owner_vote"));
  // 我们的功能当轮子：整份目录原样摆上，能读、能放进购物车，别的一句不加。
  await talk(undefined, post, { channel: "web", bare: true, natural: "features", pick: never, fill: never, routes: async () => [], nearTools: async () => [], engine: (async (a: { system: string; note: string; natural?: boolean; tools: { function: { name: string } }[]; use: (n: string, x: object) => Promise<unknown> }) => {
    nat.push({ system: a.system, note: a.note, natural: a.natural, tools: a.tools.map((t) => t.function.name) });
    return { text: "ok", usd: 0, timing: { tools: [] } };
  }) as never });
  assert.match(nat[1].system, /^<features>\n[\s\S]*\nboard-conduct: [\s\S]*\n<\/features>$/);
  assert.ok(nat[1].tools.includes("read_feature") && nat[1].tools.includes("offer_feature") && !nat[1].tools.includes("draft_letter"));
  // 邮件第一步：目录拿掉、工具照新路（邮件本来没有按钮那一样），信同样由 AI 自己写。
  await talk(undefined, post, { channel: "email", bare: true, engine, pick: never, fill: never });
  assert.ok(!seen[3].system.includes("<features>") && !seen[3].tools.includes("draft_letter") && !seen[3].tools.includes("offer_feature") && !seen[3].tools.includes("save_move"));
  console.log("ok: bare", size(seen[0]), size(seen[1]));
  process.exit(0);
})();
