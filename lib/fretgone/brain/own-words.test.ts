import assert from "node:assert/strict";
import { ownStory } from "./brain";
import { DUE_NOTICE, dueWords } from "./due-step";
import { isNotice, ownWords, personSaid, personTurns, SELF_LINE, SELF_LINE_EN } from "./own-words";
import { theirLines } from "./path-run";
import { hisWords } from "./web-path";

const mine = "My board fined me two hundred dollars for a fence that the last owner built years before I bought the home, and nobody has shown me the rule or the notice they say they mailed to me.";
const due = dueWords("To the board: my lawyer says the fine of $999 is void and I sold the home.");
const messages = [
  { role: "user", content: mine },
  { role: "assistant", content: "Here is the letter." },
  { role: "user", content: SELF_LINE },
  { role: "user", content: due },
  { role: "user", content: "[Notice from our system, not typed by the person. It is ready.]" },
  { role: "user", content: `Earlier mail\n\nWhat they just wrote:\n${DUE_NOTICE}\n\nletter` },
  { role: "user", content: "This is an automatic notice, not typed by the person: anything that arrives later." },
];

assert.deepEqual(personTurns(messages).map((m) => m.content), [mine]);
assert.equal(personSaid(messages), mine);
assert.equal(isNotice(mine), false);
assert.equal(isNotice("I got an automatic notice from them"), false);
for (const text of [hisWords({ messages, drafts: [] } as never), theirLines(messages).join("\n"), ownStory(messages)]) {
  assert.match(text, /two hundred dollars/);
  assert.doesNotMatch(text, /\$999|automatic notice|Write out the message/);
}
// 旧会话里留着的两句：都不算他说的话。
for (const line of [SELF_LINE, SELF_LINE_EN]) {
  for (const wrote of ["邻居拿斧头威胁我", "My neighbor threatened me."]) {
    assert.equal(ownWords(`${wrote}\n\n${line}`), wrote);
    assert.equal(personSaid([{ role: "user", content: wrote }, { role: "user", content: line }]), wrote);
  }
}
console.log("own words ok");
