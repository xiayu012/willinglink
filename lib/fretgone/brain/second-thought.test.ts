import assert from "node:assert/strict";
import { keepAdded, LOOK_AGAIN, secondThought, worthAdding } from "./second-thought";
import { sealLetter } from "./own-letter";

const shown = "Ask the board for the rule in writing.";
const reply = () => ({ text: `${shown}\n\n${sealLetter("Subject: Fine\n\nDear Board,\n\nPlease send the rule.\n\nSincerely,\n[Your name]")}`, state: { messages: [{ role: "assistant" as const, content: shown }], drafts: [], matter: { point: "No notice was given.", entries: ["Came in:\n\"\"\"\nfined\n\"\"\""] } } });
const answer = (t: string) => { const asked: string[] = []; return { asked, call: (async (a: { messages: { content: string }[] }) => { asked.push(a.messages[0].content); return { message: { role: "assistant", content: t }, usd: 0.02 }; }) as never }; };

(async () => {
  for (const nothing of ["NOTHING", "Nothing.", "Nothing to add.", "没有要补充的。", "", shown]) assert.equal((await secondThought(reply(), [], answer(nothing).call)).more, "", nothing);
  const one = answer("Send it by certified mail so you can prove the date.");
  const got = await secondThought(reply(), [], one.call);
  assert.deepEqual([got.more, got.usd], ["Send it by certified mail so you can prove the date.", 0.02]);
  assert.ok(one.asked[0].includes("No notice was given.") && one.asked[0].includes(shown) && one.asked[0].endsWith(LOOK_AGAIN));
  // 整段回话和手都给它看。
  const own = answer("NOTHING");
  await secondThought({ ...reply(), text: `${shown}\n\nWe can ask the directors for you and bring the answers back.` }, ["Ask a few named people on a private link."], own.call);
  assert.ok(own.asked[0].includes("We can ask the directors") && own.asked[0].includes("- Ask a few named people") && !own.asked[0].includes("Dear Board,\n\nPlease send the rule.\n\nSincerely,\n[Your name]\n\nYour reply"));
  // 把手里有的说成办不到、叫他别理回话的，不发（线上考试第 7 个原话）。
  for (const no of ["我做不到联系董事和邻居，请忽略上面那个提议。", "刚才的话我没有依据，请不要依赖。", "I can't contact your directors, so please disregard the offer above.", "Correction: we are not able to ask your neighbors."]) assert.equal(worthAdding(no, shown, ""), "", no);
  assert.ok(worthAdding("别忽略听证期限，收到通知就马上书面申请。", shown, ""));
  assert.ok(worthAdding("Don't ignore the notice while you wait.", shown, ""));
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
