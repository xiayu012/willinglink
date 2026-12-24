// 跑法：npx tsx lib/fretgone/brain/obtain.test.ts
import "../../../scripts/fresh-feature-index.mjs";
import assert from "node:assert/strict";
import { ALL_FEATURES } from "@/lib/fretgone/features/registry";
import { recordsHandoff } from "./obtain";

const ctx = (theirs: string, earlier: string[] = [], drafted: string[] = []) => ({ theirs, earlier, drafted });
const owner = "Florida HOA: the new management company drives around looking for violations. Do they have to? I would like this on my platform if I ran for the board.";

// 2026-12-24 读帖 stxs1z 的两版原话。
for (const reply of [
  "Whether the board must actively look for violations depends on the enforcement clause in your declaration, which I haven't seen. One question: does your management contract say the company does routine inspections of the streets?",
  "Do you know whether your covenants or the management contract mention inspections?",
]) {
  const got = recordsHandoff(reply, ctx(owner));
  assert.equal(got?.id, "records", reply);
  assert.match(got.line, /management contract/);
  assert.match(got.line, /10 business days/);
}
// 公寓和别的州：只递步骤，不写天数。
assert.doesNotMatch(recordsHandoff("Does your declaration say anything about patrols?", ctx("My condo association in Florida is patrolling."))!.line, /business days/);
assert.doesNotMatch(recordsHandoff("Does your declaration say anything about patrols?", ctx("My HOA in Ohio is patrolling."))!.line, /business days|§/);
assert.match(recordsHandoff("你们的章程里写了巡查吗？", ctx("我们协会的物业天天开车找违规。"))!.line, /书面向协会要/);

// 不该加的。
const ask = "Does your declaration say anything about patrols?";
for (const [reply, theirs] of [
  [ask, "I'm a tenant and the HOA keeps patrolling."],
  [ask, "Recently joined a board and our manager patrols the HOA."],
  [ask, "I'm currently on an NC HOA Condo Board and our books are a mess."],
  [ask, "My HOA patrols. I have read the covenants and nothing is there."],
  [ask, "My neighbor parks on my lawn."],
  ["Your HOA may fine you only after a hearing.", owner],
  ["Do your CC&Rs say anything about nuisance or annoying neighbors?", "My HOA neighbor is loud."],
]) assert.equal(recordsHandoff(reply, ctx(theirs)), null, `${theirs} | ${reply}`);
const first = recordsHandoff(ask, ctx(owner))!;
assert.equal(recordsHandoff(ask, ctx(owner, [first.line])), null);
assert.equal(recordsHandoff(ask, ctx(owner, [], ["records"])), null);

assert.ok(ALL_FEATURES.some((f) => f.id === "records"));
console.log("obtain ok");
