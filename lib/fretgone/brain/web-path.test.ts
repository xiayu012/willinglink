import assert from "node:assert/strict";
import { SELF_LINE } from "./selfstep";
import { gateReply, hisWords, mailBare, maySelfstep, webBare } from "./web-path";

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
const got = gateReply({ text: state.messages[2].content, state, steps: [] }, 1);
assert.equal(got.blanks, 1);
assert.ok(!got.reply.text.includes("violation") && !String(got.reply.state.messages[2].content).includes("violation"));
assert.deepEqual(got.reply.steps, ["letter-gate:1"]);
console.log("ok: web-path");
process.exit(0);
