import assert from "node:assert/strict";
import { draftLetter, type BrainState } from "./brain";

const draft = (post: string, facts: Record<string, unknown>) => {
  const state: BrainState = { messages: [{ role: "user", content: post }], drafts: [] };
  draftLetter(state, "written-answer", facts, "web");
  return state.drafts.find((d) => d.id === "written-answer")!;
};

// 他问网站的话原样当问题填进来：不进信，问题栏算缺。没说过写过信：不许印“写过信没回音”。
const asked = "In Ohio, what practical steps or legal arguments do I have?";
const a = draft(`The committee rejected my composite deck. ${asked}`, { question: asked, silent: true });
assert.ok(a.missing.length, "question is missing");
assert.doesNotMatch(a.body ?? "", /legal arguments|have not had an answer/);

// 问董事会的问题照进信；他说过发邮件没人回，那一句照写。
const real = "Does the restriction on wood decks also cover a composite deck?";
const b = draft(`I emailed the board twice and they never answered. ${real}`, { question: real, silent: true });
assert.match(b.body, /composite deck/);
assert.match(b.body, /have not had an answer/);
console.log("ok: questions to us stay out of the letter");
