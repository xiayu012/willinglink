import assert from "node:assert/strict";
import { BEYOND, beyondLetter, DOING, given, need, NEEDS, wholeLine } from "./beyond-letter";
import { talk } from "./brain";
import { caseTurn } from "./case-file";

const answer = (x: object) => ({ message: { role: "assistant", content: null, tool_calls: [{ id: "a", type: "function", function: { name: "answer", arguments: JSON.stringify(x) } }] }, usd: 0.02 });
type Asked = { messages: { content: string }[]; tools: { function: { name: string; parameters: unknown } }[] };
const base = { point: "Is the extension real?", facts: ["Fines need a hearing."], letter: "Dear Board,", had: [] as string[], canRemind: true, today: "2026-12-26" };

(async () => {
  const ids = DOING.map((f) => f.id);
  // 能办事的都在；一封信就办完的、纯目录的不在。
  for (const id of ["emergency"]) assert.ok(ids.includes(id), id);
  // 几只手已经能办的旧页面也不在。
  for (const id of ["letters", "fine-dispute", "violation-response", "records", "petition", "ask-owners", "photo-log", "idr", "adr", "neighbor-rules", "court-records", "hoa-audit", "reject-budget", "every-home-note", "inspection", "binding-order", "tow-notice", "injunctive-relief", "harassment-order", "urgent-stop"]) assert.ok(!ids.includes(id), id);

  const used: [string, unknown][] = [];
  const use = async (name: string, args: Record<string, unknown>) => { used.push([name, args]); return name === "set_reminder" ? { set: true } : { shown: true }; };
  let seen: Asked | undefined;
  const call = (x: object) => (async (a: Asked) => { seen = a; return answer(x); }) as never;
  const zh = "one_sentence_to_this_person_in_chinese";
  const got = await beyondLetter({ ...base, zh: true, use, call: call({ features: [{ id: "emergency", [zh]: "拍照能证明草坪每天的样子。" }, { id: "urgent-stop", [zh]: "找州里机构。" }], reminder: { on: "2027-01-05", about: "Ask the board again", [zh]: "业委会还不回就催。" } }) });
  assert.deepEqual(got.lines, ["拍照能证明草坪每天的样子。", "提醒已经设好，2027-01-05 会来找您：业委会还不回就催。"]);
  assert.deepEqual(used.map((u) => u[0]), ["offer_feature", "set_reminder"]);
  assert.ok(seen!.messages[0].content.endsWith(BEYOND) && seen!.messages[0].content.includes("- emergency: ") && seen!.messages[0].content.includes("- ask_people: "));

  // 递过的不再摆；过去的日子不设；没存下就不说；什么都不挑就是空的。
  used.length = 0;
  const en = "one_sentence_to_this_person";
  const again = await beyondLetter({ ...base, zh: false, had: ["emergency", "ask_people"], use, call: call({ features: [{ id: "emergency", [en]: "x" }, { id: "ask_people", [en]: "x" }], reminder: { on: "2026-12-01", about: "x", [en]: "x" } }) });
  assert.deepEqual([again.lines, used], [[], []]);
  assert.ok(!seen!.messages[0].content.includes("- emergency: "));
  // 那边挡下来的（州不对），话也不说。
  assert.deepEqual((await beyondLetter({ ...base, zh: false, use: async () => ({ error: "wrong state" }), call: call({ features: [{ id: "emergency", [en]: "x" }] }) })).lines, []);
  // 手：不递页面，说一句，再由代码问缺什么。
  used.length = 0;
  const hand = await beyondLetter({ ...base, zh: false, use, call: call({ features: [{ id: "photo_record", [en]: "Photos show progress." }] }) });
  assert.deepEqual([hand.lines, used], [[`Photos show progress. ${need("photo_record", given(""), false)}`], []]);
  // 这一步看得到他这一轮写的话，放在笔记前面，最多八千字。
  const wrote = `[IL] They asked my state again. ${"x".repeat(9000)}`;
  const told = await beyondLetter({ ...base, zh: false, use, wrote, earlier: ["I am me@example.com"], call: call({ features: [{ id: "photo_record", [en]: "Photos show progress." }] }) });
  const sent = seen!.messages[0].content;
  assert.ok(sent.indexOf(wrote.slice(0, 8000)) >= 0 && sent.indexOf(wrote.slice(0, 8000)) < sent.indexOf("Someone's matter") && !sent.includes(wrote.slice(0, 8001)));
  // 给过的不再问。
  assert.deepEqual(told.lines, ["Photos show progress. To start it, just say so, and we email you the camera link. Add your name."]);
  const all = given("My name is Ann, ann@x.com, I live in Florida.");
  assert.equal(need("photo_record", all, false), "To start it, just say so, and we email you the camera link.");
  assert.equal(need("open_claim", all, false), "To open the claim file, just say so. The association hears nothing until you approve it.");
  assert.ok(!given("The HOA board is in NO hurry.").state && given("在德州").state);
  // 认出问过没有的那一截，哪种说法里都在。
  for (const id of Object.keys(NEEDS) as (keyof typeof NEEDS)[]) for (const who of [all, given("")]) for (const z of [true, false]) assert.ok(need(id, who, z).includes(NEEDS[id][z ? "zh" : "en"]), `${id} ${z}`);
  const lost = await beyondLetter({ ...base, zh: false, use: async () => ({ error: "x" }), call: call({ features: [], reminder: { on: "2027-01-05", about: "x", [en]: "x" } }) });
  assert.deepEqual(lost.lines, []);
  assert.deepEqual((await beyondLetter({ ...base, zh: false, use, call: (async () => null) as never })).lines, []);

  // 整条路走一遍：话在前、挑的在后、信在最后，按钮真的递上了。
  const post = "The board wants my lawn fixed and I do not know how long I have to do it. ".repeat(3).trim();
  const slots = { message: { role: "assistant", content: null, tool_calls: [{ id: "s", type: "function", function: { name: "put_in_file", arguments: JSON.stringify({ point: "P", facts: ["F"], letter: "Subject: Lawn\n\nDear Members of the Board,\n\nPlease tell me in writing the date by which the lawn must be compliant, and what the association counts as compliant. I will send you photos as the work goes on.\n\nSincerely,\n[Your name]" }) } }] }, usd: 0.01 };
  const model = (async (a: Asked) => { const names = a.tools.map((t) => t.function.name); return names.includes("put_in_file") ? slots : names.includes("answer") ? answer({ features: [{ id: "emergency", [en]: "Dated photos show progress." }] }) : { message: { role: "assistant", content: "It turns on the date." }, usd: 0.01 }; }) as never;
  const turn = (await caseTurn(talk, undefined, post, post, { channel: "web", pick: async () => [], fill: async () => ({}) } as never, model)).reply!;
  assert.match(turn.text, /^It turns on the date\.\n\nDated photos show progress\.\n{2,}\u2063{3}\nSubject: Lawn/);
  assert.deepEqual([turn.offers?.map((o) => o.id), turn.state.cart], [["emergency"], ["emergency"]]);
  // 太长的推荐句不拦腰截断。
assert.equal(wholeLine(`Keep a dated record. ${"x".repeat(400)}`), "Keep a dated record.");
assert.equal(wholeLine("y".repeat(400)), "");
assert.equal(wholeLine("Short and whole"), "Short and whole");
console.log("ok: beyond-letter");
})();
