import assert from "node:assert/strict";
import { keepAdded, LOOK_AGAIN, secondThought, worthAdding } from "./second-thought";
import { sealLetter } from "./own-letter";

const shown = "Ask the board for the rule in writing.";
const reply = () => ({ text: `${shown}\n\n${sealLetter("Subject: Fine\n\nDear Board,\n\nPlease send the rule.\n\nSincerely,\n[Your name]")}`, state: { messages: [{ role: "assistant" as const, content: shown }], drafts: [], matter: { point: "No notice was given.", entries: ["Came in:\n\"\"\"\nfined\n\"\"\""] } } });
const answer = (t: string) => { const asked: string[] = []; return { asked, call: (async (a: { messages: { content: string }[] }) => { asked.push(a.messages[0].content); return { message: { role: "assistant", content: t }, usd: 0.02 }; }) as never }; };

(async () => {
  for (const nothing of ["NOTHING", "Nothing.", "Nothing to add.", "没有要补充的。", "", shown]) assert.equal((await secondThought(reply(), answer(nothing).call)).more, "", nothing);
  const one = answer("Send it by certified mail so you can prove the date.");
  const got = await secondThought(reply(), one.call);
  assert.deepEqual([got.more, got.usd], ["Send it by certified mail so you can prove the date.", 0.02]);
  assert.ok(one.asked[0].includes("No notice was given.") && one.asked[0].includes(shown) && one.asked[0].endsWith(LOOK_AGAIN));
  // 代码接在后面的话（提醒、代寄）不给它看。
  const own = answer("NOTHING");
  await secondThought({ ...reply(), text: `${shown}\n\nYour reminder is set for 2027-01-07.`, speech: shown } as never, own.call);
  assert.ok(own.asked[0].includes(shown) && !own.asked[0].includes("reminder is set"));
  // 没查到过的条号、期限不发；长篇和又一封信也不发。
  assert.equal(worthAdding("You only have 10 days under § 33-1805 to answer.", shown, "nothing read"), "");
  assert.equal(worthAdding("One. Two. Three. Four.", shown, ""), "");
  assert.equal(worthAdding("Subject: Again\nDear Board, hello.", shown, ""), "");
  const r = reply();
  keepAdded(r.state, "Keep the envelope.");
  assert.equal(r.state.messages.at(-1)!.content, "Keep the envelope.");
  assert.ok(r.state.matter.entries.at(-1)!.includes("Keep the envelope."));
  console.log("ok: second-thought");
  process.exit(0);
})();
