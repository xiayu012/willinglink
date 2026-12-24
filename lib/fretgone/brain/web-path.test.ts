import assert from "node:assert/strict";
import { SELF_LINE } from "./selfstep";
import { gateReply, hisWords, UNCHECKED, mailBare, maySelfstep, webBare } from "./web-path";

// 真用户默认走新路；回退开关和 old 各管各的；邮件短信不动。
assert.ok(webBare("web", false, {}, undefined));
assert.ok(!webBare("web", false, {}, "0"));
assert.ok(!webBare("web", true, { old: true }, undefined));
assert.ok(webBare("web", false, { old: true, test: true }, undefined), "访客带 old 没用");
assert.ok(webBare("web", true, { test: true, bare: true }, "0"));
assert.ok(!webBare("web", true, { test: true, lite: true }, undefined));
assert.ok(!webBare("email", false, {}, undefined) && !webBare("sms", true, { test: true, bare: true }, undefined));

assert.ok(mailBare("email", false, {}, undefined));
assert.ok(mailBare("email", false, { old: true }, undefined) && !mailBare("email", true, { old: true }, undefined), "访客带 old 没用");
assert.ok(!mailBare("email", false, { outsider: true }, undefined) && !mailBare("email", false, {}, "0") && !mailBare("web", false, {}, undefined));

const post = "My HOA turned off my gate fob and nobody answers my emails.";
assert.ok(maySelfstep(undefined, post, 5_000));
assert.ok(!maySelfstep(undefined, "thanks!", 5_000));
assert.ok(maySelfstep(undefined, "物业三个月不修屋顶漏水，帮我给董事会写封信", 5_000));
assert.ok(!maySelfstep(undefined, "好的，谢谢你！", 5_000));
assert.ok(!maySelfstep(undefined, post, 150_000));
assert.ok(!maySelfstep({ drafts: [], messages: [{ role: "assistant", content: "Dear Board,\nPlease.\n\nThank you," }] }, post, 1));

const state = { drafts: [], messages: [{ role: "user" as const, content: post }, { role: "user" as const, content: SELF_LINE }, { role: "assistant" as const, content: "Dear Board,\nYou sent me a violation notice.\n\nThank you," }] };
assert.equal(hisWords(state), post);
const flag = async (said: string, list: string[]) => { assert.equal(said, post); return { flagged: new Set(list.filter((x) => x.includes("violation"))), usd: 0.001, ok: true }; };
const fail = async () => ({ flagged: new Set<string>(), usd: 0, ok: false });
const quiet = async (_: string, qs: string[]) => ({ p: qs.map(() => 0), usd: 0 });
(async () => {
  const unsure = await gateReply({ text: state.messages[2].content, state: structuredClone(state), steps: [] }, 1, fail, quiet);
  assert.ok(unsure.unchecked && unsure.reply.text.startsWith(UNCHECKED.en) && unsure.reply.text.endsWith(state.messages[2].content));
  const got = await gateReply({ text: state.messages[2].content, state, steps: [], usd: 0.01 }, 1, flag, quiet);
  assert.ok(!got.reply.text.includes("violation") && !String(got.reply.state.messages[2].content).includes("violation"));
  assert.ok(!got.unchecked && Math.abs(got.reply.usd! - 0.011) < 1e-9);
  // 聊天里说过头、打回重答的痕迹、法院文书；法条说法只记不改。
  const asks: string[] = [];
  const ask = async (input: string, qs: string[]) => {
    asks.push(input.slice(0, 12));
    const yes = (q: string) => (q.includes("correcting, confirming") ? /correct my last/.test(q) : q.includes("placed in the cart") ? /put a letter/.test(q) : q.includes("has itself already sent") ? false : q.includes("statute text above") ? /1 week/.test(q) : /WHEREFORE/.test(input));
    return { p: qs.map((q) => (yes(q) ? 0.9 : 0.1)), usd: 0 };
  };
  const none = async () => ({ flagged: new Set<string>(), usd: 0, ok: true });
  const text = "I need to correct my last message. I've put a letter in your cart. The law requires a reply within 1 week.";
  const talk = { drafts: [], messages: [{ role: "user" as const, content: post }, { role: "assistant" as const, content: text }] };
  const out = await gateReply({ text, state: talk, steps: [] as string[], redone: true, law: "Statute text.", offers: [{ id: "records", title: "Ask for records" }] }, 1, none, ask);
  assert.equal(out.reply.text, '"Ask for records" is in your cart below; that letter is not written yet. The law requires a reply within 1 week.');
  assert.equal(String(talk.messages[1].content), out.reply.text);
  assert.ok(out.reply.steps.includes("redo-talk:1") && out.reply.steps.includes("overclaimed") && out.reply.steps.some((s) => s.startsWith("lawq:0.90:The law requires")));
  assert.ok(!out.court);
  const paper = "Here it is.\n\nDear Clerk,\n1. Denied.\nWHEREFORE, Defendant asks for dismissal.\n\nSincerely,\n[Your name]";
  assert.ok((await gateReply({ text: paper, state: { drafts: [], messages: [] }, steps: [] }, 0, none, ask)).court);
  console.log("ok: web-path");
  process.exit(0);
})();
