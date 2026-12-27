import assert from "node:assert/strict";
import { talk, lawHow } from "./brain";

// “减到底”测试模式：只拿掉东西。引擎换成记录用的空壳。
(async () => {
  // 没给州：read_law 照实说是联邦法，末尾叫它上网查各州通常怎么定。
  const tail = " Their state is not known: for what states commonly require, search the web and name the states.";
  for (const kind of ["reading", "passages", "none"] as const) {
    assert.ok(lawHow(false, kind).includes("federal") && !lawHow(false, kind).includes("this state") && lawHow(false, kind).endsWith(tail), kind);
    assert.ok(lawHow(true, kind).includes("this state") && !lawHow(true, kind).includes("not known"), kind);
  }
  assert.ok(lawHow(false, "lost").endsWith(tail));
  let tools: { function: { name: string; description: string; parameters: { required?: string[]; properties: Record<string, { description?: string }> } } }[] = [];
  let found: unknown;
  await talk(undefined, "My association fined me for a bin.", { channel: "web", engine: (async (a: { tools: typeof tools; use: (n: string, x: object) => Promise<unknown> }) => {
    tools = a.tools;
    found = await a.use("read_law", { question: "fines", legal_wording: "fines" });
    return { text: "ok", usd: 0, timing: { tools: [] } };
  }) as never });
  const tool = (n: string) => tools.find((t) => t.function.name === n)!.function;
  assert.deepEqual(tool("read_law").parameters.required, ["question", "legal_wording"]);
  assert.equal(tool("read_law").parameters.properties.state.description, "US state, if known. Without it you get federal law only: then also search the web for what states commonly require.");
  assert.equal(tool("read_law").description, "Read the statute passages closest to a question, from our own library of state and federal law. The first place to look for any point of law, before the web.");
  assert.equal(tool("read_sample_documents").description, "Read passages from other communities' declarations, CC&Rs, bylaws and rules closest to a question, to see how such documents usually put it. They are never this person's own documents.");
  assert.ok(JSON.stringify(found).includes(tail.trim()), JSON.stringify(found));
  const seen: { system: string; note: string; tools: string[]; bare?: boolean }[] = [];
  const engine = (async (a: { system: string; note: string; tools: { function: { name: string } }[]; bare?: boolean; use: (n: string, x: object) => Promise<unknown> }) => {
    seen.push({ system: a.system, note: a.note, tools: a.tools.map((t) => t.function.name), bare: a.bare });
    await a.use("offer_feature", { id: "records" });
    return { text: "Ask for the records. Is the street public or private? I wrote you a letter.", usd: 0, timing: { tools: [] } };
  }) as never;
  const post = "My HOA in Florida towed my car from the street and fined me. I think it is a public road.";
  const got = await talk(undefined, post, { channel: "web", engine });
  assert.ok(got);
  assert.deepEqual(seen[0].tools.sort(), ["offer_feature", "open_file", "open_page", "read_feature", "read_law", "read_letter", "read_sample_documents", "recall_moves", "search_project", "search_web", "state_office"]);
  assert.ok(!seen[0].system.includes("<features>") && !seen[0].system.includes("<priorities>") && seen[0].system.startsWith("You are FretGone's AI") && seen[0].system.length < 12_000);
  assert.equal(seen[0].bare, true);
  assert.match(seen[0].note, /^Channel: [^.]*[\s\S]*Today: \d{4}-\d\d-\d\d\.$/);
  // 车里只有它自己放的；代码不追加查路那一句；没起草的信不许说写了。
  assert.deepEqual((got.offers ?? []).map((o) => o.id), ["records"]);
  assert.ok(!got.text.includes("parcel map") && !/I wrote you a letter/.test(got.text));
  // 真用户渠道给了反馈和开发单这两样，新路里照旧在。
  await talk(undefined, post, { channel: "web", engine, mayBuild: true, saveFeedback: async () => {} });
  assert.ok(["leave_feedback", "hand_to_dev"].every((t) => seen[1].tools.includes(t)) && seen[1].tools.length === 13);
  // 提醒的轮子：认得出是谁才给它；叫了就记下，记上了才留一步。
  const asked: unknown[] = [];
  const reminded = await talk(undefined, "My hearing is January 12.", { channel: "web", remind: async (x) => { asked.push(x); return { set: true, on: "2027-01-11" }; }, engine: (async (a: { tools: { function: { name: string; description?: string } }[]; use: (n: string, x: object) => Promise<unknown> }) => {
    assert.equal(a.tools.find((t) => t.function.name === "set_reminder")?.function.description, "Set a reminder for this person. On that day we write to them here or by email. Give the date and what to remind them of.");
    await a.use("set_reminder", { on: "2027-01-11", about: "Your hearing is tomorrow." });
    return { text: "I will remind you on January 11.", usd: 0, timing: { tools: [] } };
  }) as never });
  assert.deepEqual(asked, [{ on: "2027-01-11", about: "Your hearing is tomorrow." }]);
  assert.ok(reminded!.steps.includes("reminder:2027-01-11"));
  assert.ok(!seen[0].tools.includes("set_reminder"));
  // 问每一户：说明钉住原句；AI 叫它时把他自己说过的话一起交过去核对邮箱。
  const homes: unknown[] = [];
  const polled = await talk(undefined, "Ask everyone about the fence. I am ana@example.com.", { channel: "web", askEvery: async (x, said) => { homes.push([x.title, said]); return { sent: false, waiting_for: "yes" }; }, engine: (async (a: { tools: { function: { name: string; description?: string } }[]; use: (n: string, x: object) => Promise<unknown> }) => {
    assert.equal(a.tools.find((t) => t.function.name === "ask_people")?.function.description, "Ask people something, or just tell them, on their own private link. Say who, what they read, and whether they choose, sign, write or none. none is a notice: nothing to answer, no reminders, we only count who opened it; what_they_read is the whole note, facts they told you. Otherwise we count, remind, and bring the result back to this matter. Nothing goes out until this person says yes.");
    await a.use("ask_people", { who: "every_home", answer: "choose", title: "Fence?", choices: ["Yes", "No"] });
    return { text: "Check your email and say yes there.", usd: 0, timing: { tools: [] } };
  }) as never });
  assert.deepEqual(homes, [["Fence?", "Ask everyone about the fence. I am ana@example.com."]]);
  assert.ok(polled!.steps.includes("ask_homes:draft") && !seen[0].tools.includes("ask_people"));
  // 天然的 AI 加轮子：说明一个字不给，只有他的话、日期和轮子；写的信接在回话后面。
  const nat: { system: string; note: string; tools: string[]; natural?: boolean }[] = [];
  const free = await talk(undefined, post, { channel: "web", natural: true, remind: async () => ({}), askEvery: async () => ({}), engine: (async (a: { system: string; note: string; natural?: boolean; tools: { function: { name: string; description?: string } }[]; use: (n: string, x: object) => Promise<unknown> }) => {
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
  // 话里引了没读过的条号，被叫重答一次：话换新的，交上来的信还在。
  const redone = await talk(undefined, post, { channel: "web", letterTool: true, call: (async () => ({ message: { role: "assistant", content: "Ask for the records in writing." }, usd: 0 })) as never, engine: (async (a: { use: (n: string, x: Record<string, unknown>) => Promise<unknown> }) => {
    await a.use("write_letter", { to: "the board", subject: "Tow records", text: "Dear Board,\n\nPlease send me the tow records.\n\nSincerely,\n[Your name]" });
    return { text: "Fla. Stat. § 715.999 says they must keep them for 45 days.", usd: 0, timing: { tools: [] } };
  }) as never });
  assert.ok(redone!.steps.some((s) => s.startsWith("redo:")), redone!.steps.join());
  assert.match(redone!.text, /^Ask for the records in writing\.\n{2,}\u2063{3}\nSubject: Tow records\n\nDear Board,/);
  // 请人进来：说明是批准的原句；没接上这个轮子的对话里没有它。
  await talk(undefined, post, { channel: "web", invite: async () => ({ sent: false }), engine: (async (a: { tools: { function: { name: string; description?: string } }[] }) => {
    assert.equal(a.tools.find((t) => t.function.name === "invite_person")?.function.description, "Invite someone into this matter. Give their name, their email and what they are asked to do. They can see what has happened so far and answer by email. Nothing goes out until this person says yes.");
    return { text: "ok", usd: 0, timing: { tools: [] } };
  }) as never });
  assert.ok(!seen[0].tools.includes("invite_person"));
  // 办表决：说明是批准的原句，同样只在接上时才有。
  await talk(undefined, post, { channel: "web", holdVote: async () => ({ sent: false }), engine: (async (a: { tools: { function: { name: string; description?: string } }[] }) => {
    assert.equal(a.tools.find((t) => t.function.name === "hold_owner_vote")?.function.description, "Hold the owners' vote on dues or a one-time charge. Give the amount, the budget, the meeting and the homes. We write the notice, email it to each home, and count the votes by the state's rule. Nothing goes out until a director says yes.");
    return { text: "ok", usd: 0, timing: { tools: [] } };
  }) as never });
  assert.ok(!seen[0].tools.includes("hold_owner_vote"));
  // 我们的功能当轮子：整份目录原样摆上，能读、能放进购物车，别的一句不加。
  await talk(undefined, post, { channel: "web", natural: "features", engine: (async (a: { system: string; note: string; natural?: boolean; tools: { function: { name: string } }[]; use: (n: string, x: object) => Promise<unknown> }) => {
    nat.push({ system: a.system, note: a.note, natural: a.natural, tools: a.tools.map((t) => t.function.name) });
    return { text: "ok", usd: 0, timing: { tools: [] } };
  }) as never });
  assert.match(nat[1].system, /^<features>\n[\s\S]*\nboard-conduct: [\s\S]*\n<\/features>$/);
  assert.ok(nat[1].tools.includes("read_feature") && nat[1].tools.includes("offer_feature") && !nat[1].tools.includes("draft_letter"));
  // 邮件第一步：目录拿掉、工具照新路（邮件本来没有按钮那一样），信同样由 AI 自己写。
  await talk(undefined, post, { channel: "email", engine });
  assert.ok(!seen[2].system.includes("<features>") && !seen[2].tools.includes("draft_letter") && !seen[2].tools.includes("offer_feature") && !seen[2].tools.includes("save_move"));
  console.log("ok: bare");
  process.exit(0);
})();
