import assert from "node:assert/strict";
import { leftOut } from "./applies";
import { ALL_FEATURES } from "@/lib/fretgone/features/registry";
import { ownPlace } from "./own-place";
import { holdsLetter, joinReplies, needsStep, SELF_LINE, selfstep } from "./selfstep";

type R = Parameters<typeof needsStep>[0];
const reply = (text: string, more: Partial<R> = {}) => ({ text, steps: [], drafts: [], offers: [], state: { messages: [], drafts: [] }, usd: 0, ...more }) as unknown as R;

(async () => {
  const letter = "Here is the message.\n\nDear Board,\nMy gate fob was turned off. Please turn it back on.\n\nThank you,";
  assert.ok(holdsLetter(letter));
  assert.ok(!holdsLetter("Write to the board and ask for the rule. Thank you."));
  assert.ok(needsStep(reply("Ask the board in writing for the rule.")));
  assert.ok(!needsStep(reply("What made you think something is wrong?")), "事情没说清，先问");
  assert.ok(needsStep(reply("I've put the leak letters in your cart. Has a plumber found the source?", { offers: [{ id: "neighbor-leak" }] as never })), "认出是什么事了，边问边写");
  // 线上实测（2026-12-24）：这三种开头的信以前认不出，又追了一封。
  const long = "We ask the board to send the minutes of that meeting and to pause collection. ".repeat(8);
  for (const head of ["To: Board of Directors, [HOA name]\nRe: the assessment", "> To: Saguaro Ridge HOA\n> Re: Second Notice", "> Re: Second Notice of Violation", "PETITION TO CALL A SPECIAL MEETING OF MEMBERS"]) {
    assert.ok(!needsStep(reply(`Here it is.\n\n${head}\n\n${long}`)), head);
  }
  assert.ok(!needsStep(reply(letter)));
  assert.ok(!needsStep(reply("Which state is the home in?")));
  assert.ok(needsStep(reply(`${"The board has to show you the written rule before it can keep your children off the common area. ".repeat(6)}\n\nWhich state is the home in?`)), "答了一大段再问一句，信照写");
  // 读过法条之后的问句不算缺了就写不了。
  assert.ok(needsStep(reply("Florida law bars this. Do you want it in writing?", { steps: ["read_law:"] })));
  assert.ok(!needsStep(reply("It is ready.", { steps: ["draft_letter:records"], drafts: [{ id: "records", body: "x", missing: [] }] as never })));
  // 这里只看两轮怎么拼；写信那一轮才挑齐功能、再翻开写一次的，看文件最后那一段。
  process.env.FRETGONE_OPEN_BOOK = "0";
  const said: string[] = [];
  const got = await selfstep(reply("Ask for the rule.", { offers: [{ id: "a" }] as never, usd: 1 }), async (_s, line) => { said.push(line); return reply(letter, { offers: [{ id: "a" }, { id: "b" }] as never, usd: 2, steps: ["bare:6"] }); });
  process.env.FRETGONE_OPEN_BOOK = "1";
  assert.deepEqual(said, [SELF_LINE]);
  assert.equal(SELF_LINE, "Write out the message I should send.");
  // 第二轮只取信：它前后说的话不接上去，会话里也不留。
  assert.ok(got.text.startsWith("Ask for the rule.\n\nDear Board,") && !got.text.includes("Here is the message."), got.text);
  const none = await selfstep(reply("Ask for the rule."), async () => reply("Which date was it?"));
  assert.deepEqual([none.text, none.steps], ["Ask for the rule.", ["selfstep:no-letter Which date was it?"]]);
  // 第二轮没写出信：从原来的地方再来一次，只一次，花费都算上。
  let tries = 0;
  const later = await selfstep(reply("Ask for the rule."), async () => (++tries === 1 ? reply("Which date was it?", { usd: 1 }) : reply(letter, { usd: 2 })));
  assert.deepEqual([tries, later.steps.slice(0, 2), later.usd, later.text.includes("Dear Board,")], [2, ["selfstep", "selfstep:again"], 3, true]);
  tries = 0;
  await selfstep(reply("Ask for the rule."), async () => { tries++; return reply("Which date was it?"); });
  assert.equal(tries, 2);
  assert.deepEqual([got.offers?.map((o) => o.id), got.steps, got.usd], [["a", "b"], ["selfstep", "bare:6"], 3]);
  const note = leftOut(false);
  const one = `I'm sorry about your president. Ask for the rule.\n\n- Keep the photos.\n\n"Get HOA records" is in your cart below; that letter is not written yet.\n\n${note}`;
  const two = `I'm sorry about your president. Here it is, citing Fla. Stat. §720.303.\n- Keep the photos.\n\nDear Board,\nAsk for the rule.\n- Keep the photos.\nThank you,\n\n${note}`;
  const joined = joinReplies(one, two);
  const count = (x: string) => joined.split(x).length - 1;
  assert.deepEqual([count(note), count("I'm sorry about your president."), count("not written yet")], [1, 1, 0]);
  assert.ok(joined.endsWith(note) && joined.includes("Here it is, citing Fla. Stat. §720.303."));
  // 信里的句子和列表项原样留着。
  assert.ok(joined.includes("Dear Board,\nAsk for the rule.\n- Keep the photos.\nThank you,"));
  assert.equal(count("- Keep the photos."), 2);
  // 第二段没有信：那句“信还没写”是真话，留着。
  assert.ok(joinReplies(one, "Which date was the meeting?").includes("not written yet"));
  assert.deepEqual([["petition"], ["harassment-order"], ["report-hazard"], ["records", "petition"], ["records"], ["neighbor-leak"], []].map((ids) => ownPlace(ids.map((id) => ({ id })))), [true, true, true, true, false, false, false]);
  for (const id of ["petition", "ask-owners", "photo-log", "inspection", "court-records", "harassment-order", "report-hazard", "emergency"]) assert.ok(ALL_FEATURES.some((f) => f.id === id), id);
  // 到写信那一轮才挑出第二个功能：翻开两个再写一次，用翻开后写的那封；第一轮就挑齐的，一次写成。
(async () => {
  const letter = (x: string) => `Subject: ${x}\n\nTo the Board of Directors,\n\nPlease tell me in writing whether he acted for the board.\n\nSincerely,\n[Your name]`;
  const r = (text: string, ids: string[]) => ({ text, offers: ids.map((id) => ({ id })), steps: [], drafts: [], usd: 0.01, state: { messages: [{ role: "assistant", content: text }], drafts: [] } }) as unknown as Parameters<typeof selfstep>[0];
  const asked: string[][] = [];
  const late = await selfstep(r("Go to court first. The board must answer too.", ["harassment-order"]), async (_s, _l, open) => { asked.push(open); return asked.length === 1 ? r(letter("One"), ["board-conduct"]) : r(letter("Two"), []); });
  assert.deepEqual(asked, [[], ["harassment-order", "board-conduct"]]);
  assert.match(late.text, /Subject: Two/);
  assert.ok(!/Subject: One/.test(late.text));
  assert.deepEqual(late.offers?.map((o) => o.id), ["harassment-order", "board-conduct"]);
  let times = 0;
  await selfstep(r("Go to court first. The board must answer too.", ["harassment-order", "board-conduct"]), async (_s, _l, open) => { times++; assert.deepEqual(open, ["harassment-order", "board-conduct"]); return r(letter("One"), []); });
  assert.equal(times, 1);
  // 翻开后那次没写成：用前一封。
  let k = 0;
  const kept = await selfstep(r("Go to court first. The board must answer too.", ["harassment-order"]), async () => (++k === 1 ? r(letter("One"), ["board-conduct"]) : null));
  assert.match(kept.text, /Subject: One/);
})();
console.log("ok: selfstep");
  process.exit(0);
})();
