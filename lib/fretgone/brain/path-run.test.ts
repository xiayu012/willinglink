import assert from "node:assert/strict";
import { DUE_NOTICE } from "./due-step";
import { theirLines, turnSteps } from "./path-run";
// @ts-ignore 纯脚本，没有类型
import { line } from "@/scripts/path-runs.mjs";

const letter = "Subject: Snow fee\n\nDear Board,\nYou charged me a snow removal fee under § 47F-3-102. Please take it off.\nThank you.\n\nSincerely,\nJane";
const turn = turnSteps({ channel: "email", said: true, text: letter, steps: ["read_law:", "draft_letter:fine-dispute"] });
assert.deepEqual(turn.map((s) => s.t), ["user_said", "own_letter", "feature_letter"]);
assert.equal(turn[1].subject, "Snow fee");
assert.equal(turn[1].to, "Dear Board,");
assert.equal(turn[2].feature, "fine-dispute");
assert.ok(!JSON.stringify(turn).includes("charged me"), "不记正文");

const [due] = turnSteps({ channel: "web", said: false, due: { case: "abc123" }, text: "Fourteen days passed. § 47F-3-102(12). Want me to follow up?", steps: [], tools: ["read_law at 3 took 9"] });
assert.deepEqual([due.t, due.case, due.new_letter, due.sections, due.looked_up], ["due_step", "abc123", false, ["§ 47F-3-102(12)"], ["read_law"]]);
assert.deepEqual(turnSteps({ channel: "web", said: false, text: "It is ready.", steps: [] }), []);

assert.equal(line({ id: 1, started_at: "2026-12-24T16:00:00Z", conversation: "web:v", cid: "c", situation: null, outcome: null, steps: [{ t: "sent_click", case: "abc123", at: "x" }] }),
  "#1 2026-12-24T16:00 web:v/c 处境=- 结局=- | sent_click case=abc123");
assert.deepEqual(theirLines([
  { role: "user", content: "[Notice from our system, not typed by the person. x]" },
  { role: "user", content: "old mail\n\nWhat they just wrote:\nThey charged me for snow." },
  { role: "assistant", content: "ok" },
  { role: "user", content: `${DUE_NOTICE}\n\nDear Board,` },
  { role: "user", content: "Please write it." },
]), ["They charged me for snow.", "Please write it."]);
console.log("path-run ok");
