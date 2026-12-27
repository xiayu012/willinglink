import assert from "node:assert/strict";
import Module from "node:module";

const load = (Module as unknown as { _load: (...a: unknown[]) => unknown })._load;
(Module as unknown as { _load: unknown })._load = function (name: string, ...rest: unknown[]) { return name === "server-only" ? {} : load.call(this, name, ...rest); };

async function main() {
  const { carried, firstOfRun, letterIn, recordLines, recordText } = await import("./photo-step");
  const { isNotice } = await import("../brain/own-words");
  const { photoWords } = await import("../brain/due-step");
  const letter = "Dear Board,\n\nPlease stop the parking.\n\nSincerely,\nAna";
  assert.equal(letterIn({ messages: [{ role: "user", content: "hi" }, { role: "assistant", content: [{ type: "text", text: letter }] }] }), letter);
  assert.equal(letterIn({ messages: [{ role: "assistant", content: "No letter here." }] }), "");
  assert.equal(recordLines([{ at: "2026-12-24T20:00:00Z", note: "by the gate" }]), "1. Dec 24, 2026, 12:00 PM — by the gate");
  assert.equal(recordText({ ref: "r1", data: { rule: "No trucks." } }, [{ at: "2026-12-24T20:00:00Z" }]).split("\n").at(-2), "The rule they gave: No trucks.");
  // 通知不算他本人说的话。
  assert.ok(isNotice(photoWords(letter, "1. x")));
  // 写过信带信；没写过信带记录是关于什么的，通知不提信；没有底稿不走。
  assert.equal(carried({ messages: [{ role: "assistant", content: letter }] }, "Parking"), letter);
  assert.equal(carried(undefined, "Parking"), undefined);
  const bare = photoWords(carried({ messages: [] }, "Parking")!, "1. x");
  assert.ok(isNotice(bare) && bare.includes("Their photo record is about: Parking") && !bare.includes("letter"));
  assert.ok(photoWords(letter, "1. x").includes("The letter from this conversation"));
  const now = Date.parse("2026-12-24T20:00:00Z");
  const at = (minutesAgo: number) => new Date(now - minutesAgo * 60_000);
  assert.ok(firstOfRun([{ id: "a", at: at(0) }], "a", now));
  assert.ok(firstOfRun([{ id: "a", at: at(31) }, { id: "b", at: at(0) }], "b", now));
  assert.ok(!firstOfRun([{ id: "a", at: at(5) }, { id: "b", at: at(0) }], "b", now));
  // 邮件开的记录：标题是原来那条往来，接着它做，回话寄给开记录的人。
  const { photoMail } = await import("./photo-mail");
  const c = { ref: "r1", data: { observed: "A truck on my lawn" } } as never;
  const asked: { text: string; who: string }[] = [], sent: unknown[][] = [];
  const ask = (async (a: { text: string; who: string }) => { asked.push(a); return { reply: "Got your photo.", letters: ["----- Letter -----"] }; }) as never;
  const send = async (...m: unknown[]) => { sent.push(m); };
  assert.equal(await photoMail(c, "p1", "1. x", { find: async () => ({ email: "ana@example.com", thread: "truck on my lawn" }), ask, send }), true);
  const { mailRelated, mailThread } = await import("../brain/web-path");
  const subject = asked[0].text.split("\n\n")[0];
  assert.ok(mailRelated(subject, true) && mailThread(subject) === "truck on my lawn");
  assert.ok(asked[0].who === "ana@example.com" && asked[0].text.includes("Their photo record is about: A truck on my lawn"));
  assert.deepEqual(sent[0], ["ana@example.com", { subject: "Re: Truck on my lawn", body: "Got your photo.\n\nFretGone AI assistant\n\n----- Letter -----" }]);
  assert.equal(mailThread("Re: Truck on my lawn"), "truck on my lawn");
  // 找不到往来（网页旧页面开的）：不叫模型、不发信。
  assert.equal(await photoMail(c, "p1", "1. x", { find: async () => undefined, ask, send }), false);
  assert.equal(asked.length, 1);
  // 叫网站那一下：带签名的地址、当回信；信另给。
  const { askSite } = await import("./photo-mail");
  let body: Record<string, unknown> = {};
  const got = await askSite({ text: "t", who: "ana@example.com", request: (async (_u: string, init: { body: string }) => { body = JSON.parse(init.body); return new Response('{"t":"text"}\n{"t":"done","text":" Hi ","own":{"subject":"S","body":"B"}}\n'); }) as never });
  assert.deepEqual([body.channel, body.who, body.reply], ["email", "ana@example.com", true]);
  assert.deepEqual(got, { reply: "Hi", letters: ["----- Letter -----\nSubject: S\n\nB"] });
  console.log("photo-step ok");
}
main();
