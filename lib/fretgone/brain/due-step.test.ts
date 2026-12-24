import assert from "node:assert/strict";
import { DUE_NOTICE, dueWords, pickState, testLetter } from "./due-step";
import { promptFor } from "./engine";
import { askDueStep } from "@/workers/gmail/due-step-call.mjs";

async function main() {
  // 批准过的原话，改一个字要重新问 jimmy。
  assert.equal(DUE_NOTICE, "This is an automatic notice, not typed by the person: 14 days have passed since they sent the letter below.");
  assert.equal(dueWords("Dear Board,\n\nPlease answer."), `${DUE_NOTICE}\n\nDear Board,\n\nPlease answer.`);

  const reply = "Here is a letter.\n\nDear Board,\n\nPlease send me the records.\n\nSincerely,\nAna";
  assert.equal(testLetter("case letter", [reply]), "case letter");
  assert.match(testLetter(undefined, ["no letter here", reply]), /^Dear Board,[\s\S]*Ana$/);
  assert.equal(testLetter(undefined, ["no letter here"]), "");

  // 重新开始过对话时，挑写过这封信的那段底稿
  const state = (text: string) => JSON.stringify({ messages: [{ role: "assistant", content: text }] });
  const letter = "Dear Board,\n\nPlease send me the records.";
  assert.deepEqual(pickState([state("other talk"), state(`Here.\n\n${letter}`)], letter), JSON.parse(state(`Here.\n\n${letter}`)));
  assert.deepEqual(pickState([state("other talk")], letter), JSON.parse(state("other talk")));
  assert.equal(pickState([], letter), undefined);

  // 叫网站走这一步：带团队标记和浏览器号，只传待办号，不传任何当成用户的话
  let sent: { headers: Record<string, string>; body: string } | undefined;
  const words = await askDueStep({ vid: "vid-12345", id: 7, request: (async (_: string, init: typeof sent) => { sent = init; return new Response('{"t":"text","piece":"a"}\n{"t":"done","text":"Next step."}\n'); }) as typeof fetch });
  assert.equal(words, "Next step.");
  assert.equal(sent?.headers.cookie, "fg_team=1; fg_vid=vid-12345");
  assert.deepEqual(JSON.parse(sent!.body), { due: 7, test: true, bare: true });
  // 到期通知不挂“他刚写的”标签；平常的话照旧
  for (const past of ["", "Them: hi"]) {
    assert.ok(!promptFor("n", past, dueWords("Dear Board"), true).includes("What they just wrote"));
    assert.ok(promptFor("n", past, dueWords("Dear Board"), true).endsWith(`${DUE_NOTICE}\n\nDear Board`));
    assert.ok(promptFor("n", past, "hello").endsWith("What they just wrote:\nhello"));
  }
  console.log("due-step ok");
}
main();
