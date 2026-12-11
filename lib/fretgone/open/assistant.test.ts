// 运行：pnpm exec tsx lib/fretgone/open/assistant.test.ts
import assert from "node:assert/strict";
import { chat, fallbackThink, FEATURES, type Think } from "./assistant";

const saved: { message: string; contact?: string; page?: string }[] = [];
const saveFeedback = async (f: { message: string; contact?: string; page?: string }) => {
  saved.push(f);
};
const noModel: Think = async () => null;

async function main() {
  // 空消息：自我介绍
  const hello = await chat({ text: "" }, { think: noModel });
  assert.match(hello.text, /letter/);

  // 关键词兜底
  assert.equal(fallbackThink("I have a suggestion for your site").intent, "feedback");
  assert.equal(fallbackThink("我有个建议").intent, "feedback");
  assert.equal(fallbackThink("my fence is broken").intent === "feedback", false);
  assert.equal(fallbackThink("I need the HOA financial records").feature, "records");
  assert.equal(fallbackThink("hello").intent, "smalltalk");
  assert.match(fallbackThink("can I just pay myself?").reply ?? "", /don't take individual payments/);
  assert.match(fallbackThink("how much does it cost?").reply ?? "", /first use.*free[\s\S]*\$1 per unit/);

  // 出信：没有模型也能多轮拼齐
  let r = await chat({ text: "I got fined by my HOA and want to dispute it" }, { think: noModel });
  assert.equal(r.intent, "letter");
  r = await chat({ text: "Florida, it's a condo", contextId: r.contextId }, { think: noModel });
  assert.equal(r.intent, "letter");
  assert.deepEqual(r.actions, [], "no buttons for people to click");
  assert.ok(!/mailto:/.test(r.spoken), "spoken text should not read links");
  // 像聊天：短，只问一个问题，信在页面上自动打开
  assert.ok(r.text.length < 300, `too long for chat: ${r.text}`);
  assert.equal((r.text.match(/\?/g) ?? []).length, 1, r.text);
  assert.match(r.text, /board's email/);
  assert.ok(r.go && r.go.href.startsWith("/open/fine-dispute/florida"), JSON.stringify(r.go));
  assert.match(r.text, /lien/, "fine letters tell the owner the worst case");
  // 给了邮箱，下一问换成罚款内容
  r = await chat({ text: "board@example.org", contextId: r.contextId }, { think: async () => ({ intent: "other", facts: { to: "board@example.org" } }) });
  assert.equal(r.intent, "letter", r.text);
  assert.match(r.text, /fine for/);
  assert.match(r.go?.href ?? "", /to=board%40example\.org|board@example/);
  // 说"send"：直接打开邮箱应用，收件人和抄送都在
  const sent = await chat({ text: "ok send it", contextId: r.contextId }, { think: noModel });
  assert.equal(sent.go?.type, "mailto", sent.text);
  assert.match(sent.go?.href ?? "", /board%40example\.org|board@example\.org/);
  assert.match(sent.go?.href ?? "", /cc=contact%40fretgone\.com|cc=contact@fretgone\.com/);
  assert.match(sent.go?.href ?? "", /FG-FN-/);
  const zh = await chat({ text: "发吧", contextId: r.contextId }, { think: noModel });
  assert.equal(zh.go?.type, "mailto");

  // 打开功能：模型说要看检查功能
  const open = await chat(
    { text: "can you show me the paint inspection thing" },
    { think: async () => ({ intent: "open_feature", feature: "inspection", reply: "Here it is.", facts: {} }) },
  );
  assert.deepEqual(open.actions, [{ type: "open", href: "/inspection", label: FEATURES.find((f) => f.id === "inspection")?.title }]);
  assert.equal(open.go?.href, "/inspection", "opening a feature happens on its own");

  // 反馈：存库，没留邮箱就请他留
  const fb = await chat(
    { text: "You should add Spanish", page: "/" },
    { think: async () => ({ intent: "feedback", feedback: "Add Spanish", reply: "Thanks!", facts: {} }), saveFeedback },
  );
  assert.equal(saved.length, 1);
  assert.equal(saved[0].message, "Add Spanish");
  assert.equal(saved[0].page, "/");
  assert.match(fb.text, /add your email address/);

  // 下一句给邮箱：补进反馈
  const em = await chat(
    { text: "sure, it's pat@example.com", history: [{ role: "user", text: "You should add Spanish" }, { role: "assistant", text: fb.text }] },
    { think: async () => ({ intent: "other", reply: "ok", facts: {} }), saveFeedback },
  );
  assert.equal(em.intent, "feedback");
  assert.equal(saved[1].contact, "pat@example.com");

  // 存库失败不影响回复
  const failing = await chat(
    { text: "bug: button broken on your site" },
    { think: noModel, saveFeedback: async () => { throw new Error("db down"); } },
  );
  assert.equal(failing.intent, "feedback");

  // 闲聊/其他问题：模型的回答原样给，不带动作
  const q = await chat({ text: "who are you?" }, { think: async () => ({ intent: "question", reply: "We help homeowners with HOA matters.", facts: {} }) });
  assert.equal(q.text, "We help homeowners with HOA matters.");
  assert.deepEqual(q.actions, []);

  console.log("assistant ok: hello, fallback, letter, open, feedback, contact follow-up");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
