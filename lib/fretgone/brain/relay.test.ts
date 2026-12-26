import assert from "node:assert/strict";
import { cleanBrainState } from "./brain";
import { letterAt, ownLetter } from "./own-letter";
import { onlyTheLetter, relay, relayAnswer, SAY_WHY, WRITE_LETTER } from "./relay";

const post = "A board member came out with an axe after telling my kids to leave the common area. ".repeat(4).trim();
const letter = "Dear Members of the Board,\n\nWhich provision or resolution authorizes him to keep my children off the common areas? Please answer in writing within 14 days, and send me a copy of any rule you rely on.\n\nIf there is none, please confirm that he has no such authority.\n\nSincerely,\n[Your name]";
(async () => {
  assert.equal(onlyTheLetter(`Here it is.\n\n**Subject: Authority**\n\n${letter}\n\n---\n\n**Notes before sending:**\n- Have a lawyer review it.`), `Subject: Authority\n\n${letter}`);
  assert.equal(onlyTheLetter(`Subject: Authority\n\n${letter}\n[Date]\n\nNotes before sending:\n- Send it by certified mail.\n- If the Board refuses, that is useful for a lawyer.`), `Subject: Authority\n\n${letter}\n[Date]`);
  assert.equal(onlyTheLetter("I cannot write that."), "");

  const run = (answers: string[], p = post) => {
    const asked: string[] = [];
    return relay(p, (async (a: { messages: { content: string }[]; tools: unknown[] }) => {
      assert.equal(a.tools.length, 0);
      asked.push(a.messages[0].content);
      const content = answers[asked.length - 1];
      return content ? { message: { role: "assistant", content }, usd: 0.01 } : null;
    }) as never).then((r) => ({ ...r, asked }));
  };
  const whole = `**Subject: Authority**\n\n${letter}\n\n---\n\nNotes`;
  const ok = await run(["Whether he has any authority.", whole, "It turns on whether he has any authority."]);
  assert.ok(ok.asked[1].includes(post) && ok.asked[1].endsWith(WRITE_LETTER));
  // 说话那一步看不到原帖，只看点和信。
  assert.ok(!ok.asked[2].includes("axe") && ok.asked[2].includes("Whether he has any authority.") && ok.asked[2].endsWith(SAY_WHY));
  const reply = ok.reply!;
  assert.match(reply.text, /^It turns on whether he has any authority\.\n\n\u2063{3}\nSubject: Authority/);
  assert.equal(ownLetter(reply.text)?.subject, "Authority");
  assert.ok(letterAt(reply.text) && !reply.text.includes("Notes"));
  assert.equal(Math.round(reply.usd * 100), 3);
  const kept = cleanBrainState(JSON.parse(JSON.stringify(reply.state)));
  assert.equal(kept?.point, "Whether he has any authority.");
  assert.equal(kept?.messages[0].content, post);
  assert.match((await run(["点", whole, "关键"], `${post} 业委会成员赶我的孩子`)).asked[2], /in Chinese, tell them/);
  // 哪一步没成都退回原来的走法；想好的点还给出去，不白想。
  assert.deepEqual([(await run([])).reply, (await run(["P"])).reply, (await run(["P", "No letter."])).reply, (await run(["P", whole])).reply], [undefined, undefined, undefined, undefined]);
  assert.equal((await run(["P"])).point, "P");
  // 对方回信了：下一封信看得到点、寄出去的信、对方的话，看不到原帖。
  const back = async (before: object, answers: string[]) => {
    const asked: string[] = [];
    const r = await relayAnswer(before as never, { letter, theirs: "This is a private dispute.", notice: "NOTICE" }, (async (a: { messages: { content: string }[] }) => { asked.push(a.messages[0].content); const content = answers[asked.length - 1]; return content ? { message: { role: "assistant", content }, usd: 0.01 } : null; }) as never);
    return { ...r, asked };
  };
  const old = { ...reply.state, cid: "abcdefabcdef" };
  const turned = await back(old, [whole, "If it is private, he has no authority."]);
  assert.equal(turned.asked.length, 2);
  assert.ok(turned.asked.every((x) => !x.includes("came out with an axe") && x.includes("This is a private dispute.")));
  assert.ok(turned.asked[0].includes(letter) && turned.asked[0].endsWith(WRITE_LETTER));
  assert.match(turned.reply!.text, /^If it is private, he has no authority\.\n\n\u2063{3}\nSubject/);
  assert.deepEqual(turned.reply!.state.messages.map((m) => m.role), ["user", "assistant", "user", "assistant"]);
  assert.deepEqual([turned.reply!.state.messages[2].content, turned.reply!.state.cid], ["NOTICE", "abcdefabcdef"]);
  // 以前没留下点的，先拿他自己的话找一次。
  const fresh = await back({ messages: old.messages, drafts: [] }, ["Found point", whole, "Said"]);
  assert.ok(fresh.asked[0].includes(post) && fresh.reply!.state.point === "Found point");
  assert.equal((await back(old, [])).reply, undefined);
  console.log("ok: relay");
})();
