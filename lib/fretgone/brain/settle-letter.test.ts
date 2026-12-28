import assert from "node:assert/strict";
import { doubtKey } from "./letter-gate";
import { judgeSentences } from "./letter-judge";
import { sealLetter } from "./own-letter";
import { exitCheck, settler, type Settled } from "./settle-letter";
import { gateReply } from "./web-path";

const letter = "Subject: Fence\n\nDear Board,\n\nPlease fix the fence by [date].\n\nSincerely,\n[Your name]";
type Reply = { text: string; usd?: number };
const gate = (unchecked = false) => (async (r: Reply) => ({ reply: { ...r, text: r.text.startsWith("I left out") ? r.text : `I left out one thing.\n\n${r.text}`, usd: 0.01 }, blanks: 1, unchecked, check: [], removed: [] })) as never;
const fill = (async (r: Reply) => ({ ...r, text: r.text.replace(" by [date]", " soon") })) as never;

(async () => {
  const got = await settler(undefined, "The fence is broken.", gate(), fill)(letter);
  assert.ok(got.letter.startsWith("Subject: Fence") && got.letter.includes("Please fix the fence soon.") && !got.letter.includes("\u2063"), got.letter);
  assert.equal(got.note, "I left out one thing.");
  // 没核对成、出错：用原来那封。
  assert.equal((await settler(undefined, "x", gate(true), fill)(letter)).letter, letter);
  assert.equal((await settler(undefined, "x", (async () => { throw new Error("down"); }) as never, fill)(letter)).letter, letter);

  // 一封信一共只问一次判断模型；开口前删掉的句子带到出口（代寄确认信拿得到）。
  let calls = 0, ok = true;
  const counted: typeof gateReply = (r, from, judge) => gateReply(r, from, judge ?? (async (_said, list, more) => { calls++; return { flagged: new Set(list.filter((x) => x.startsWith("I have filed"))), unsaid: new Set((more?.doubts ?? []).map(doubtKey)), usd: 0.001, ok }; }) as typeof judgeSentences);
  const long = "Subject: Noise\n\nDear Board,\n\nThe noise next door continues every night. I have filed a complaint with the county. I have photos of it.\n\nSincerely,\n[Your name]";
  const noFill = (async (r: Reply) => r) as never;
  const turn = async (change = "") => {
    const done = (await settler(undefined, "The noise continues. Today I decided to file.", counted, noFill)(long)) as Settled;
    const reply = { text: `Here it is.\n\n${sealLetter(done.letter.replace("every night", `every night${change}`))}`, state: { drafts: [], messages: [{ role: "user" as const, content: "The noise continues. Today I decided to file." }] }, steps: [] as string[] };
    return exitCheck(reply, 1, done, counted, noFill);
  };
  let out = await turn();
  assert.equal(calls, 1);
  assert.ok(out.removed.includes("I have photos of it.") && out.check.includes("I have filed a complaint with the county."), out.removed.join());
  calls = 0;
  await turn(" and weekend");
  assert.equal(calls, 2, "核过以后又变了的信重新核");
  // 填空改写了信：改写的话再问一次，它编的那句要列出来。
  calls = 0;
  const invents = (async (r: Reply) => ({ ...r, text: r.text.replace("continues every night.", "continues every night. I have filed a report with the police.") })) as never;
  const rewritten = (await settler(undefined, "The noise continues.", counted, invents)(long.replace(" I have filed a complaint with the county.", ""))) as Settled;
  assert.equal(calls, 2);
  assert.ok(rewritten.letter.includes("report with the police") && rewritten.check.includes("I have filed a report with the police.") && rewritten.removed.includes("I have photos of it."));
  calls = 0; ok = false;
  out = await turn();
  assert.equal(calls, 1);
  assert.ok(out.unchecked && out.reply.steps.includes("letter-unchecked") && /check|核对/i.test(out.reply.text), out.reply.text);
  // “这条我没核实”没带条号，也在开口前拿掉。
  const doubt = (await settler(undefined, "The fence is broken.", counted, noFill)(letter.replace("Please fix", "I have not confirmed the exact statute. Please fix"), () => "")) as Settled;
  assert.ok(!doubt.letter.includes("not confirmed") && doubt.letter.includes("Please fix") && !doubt.note, doubt.letter);
  console.log("ok: settle-letter");
})();
