import assert from "node:assert/strict";
import { mailFiled, ownAddress, smsCaseTurn } from "./sms-case";

(async () => {
  assert.equal(ownAddress("dana@x.com"), "dana@x.com");
  assert.equal(ownAddress("my email is Dana@X.com thanks"), "dana@x.com");
  assert.equal(ownAddress("yes, email it to me at dana@x.com."), "dana@x.com");
  assert.equal(ownAddress("我的邮箱是 dana@x.com"), "dana@x.com");
  for (const t of ["send it to the board at pres@x.com", "email the manager pres@x.com", "my manager is pres@x.com and they ignore me", "hello"]) assert.equal(ownAddress(t), undefined, t);

  const file = { point: "p", entries: ['Came in:\n"""\nmy gate is broken\n"""', 'Letter written for them. Whether and how it was sent is only what they say.\n"""\nSubject: Broken gate\n\nDear Board,\n\nPlease fix it.\n\nDana\n"""'] };
  const sent: unknown[] = [];
  const send = async (to: string, m: { subject: string; body: string }) => (sent.push({ to, ...m }), "sent");
  assert.match(String(await mailFiled("dana@x.com", file, send)), /emailed the letter to dana@x\.com/);
  assert.deepEqual(sent, [{ to: "dana@x.com", subject: "Broken gate", body: "Dear Board,\n\nPlease fix it.\n\nDana" }]);
  assert.equal(await mailFiled("dana@x.com", undefined, send), undefined);
  assert.equal(await mailFiled("send it to pres@x.com", file, send), undefined);

  // 一个回合：一次调用交回卷宗和回话，回话那格按短信字数；整封信不进短信。
  const asked: string[] = [];
  const call = (async (a: { tools?: { function: { name: string } }[] }) => {
    asked.push(JSON.stringify(a.tools ?? []));
    const work = a.tools?.some((t) => t.function.name === "put_in_file");
    const message = work
      ? { role: "assistant", content: "", tool_calls: [{ id: "1", type: "function", function: { name: "put_in_file", arguments: JSON.stringify({ who: "Dana", point: "The gate is the board's to fix.", facts: [], letter: "Subject: Broken gate\n\nDear Board,\n\nPlease fix the gate.\n\nSincerely,\nDana", reply: "The gate is the board's job. Send them a short written request." }) } }] }
      : { role: "assistant", content: "The gate is the board's job. Send them a short written request." };
    return { message, usd: 0.001 };
  }) as never;
  const turn = await smsCaseTurn("my gate is broken and the board ignores me", undefined, {}, call);
  assert.match(turn.words, /board's job/);
  assert.doesNotMatch(turn.words, /Dear Board/);
  assert.ok(asked.some((p) => p.includes("as a text message, under 300 characters")));
  assert.match(String(turn.file?.entries.join("\n")), /Came in:[\s\S]*gate is broken/);
  // 没有网关钥匙时核不了信：不提那封信，也不说“下面这封信”。
  assert.doesNotMatch(turn.words, /letter below/);
  console.log("sms-case ok");
})();
