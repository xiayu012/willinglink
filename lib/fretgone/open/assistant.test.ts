// 运行：pnpm exec tsx lib/fretgone/open/assistant.test.ts
import { decodeForm, formById } from "./form-chat";
import assert from "node:assert/strict";
import { chat, fallbackThink, FEATURES, stated, tidy, type Think } from "./assistant";

const saved: { message: string; contact?: string; page?: string }[] = [];
const saveFeedback = async (f: { message: string; contact?: string; page?: string }) => {
  saved.push(f);
};
const noModel: Think = async () => null;

async function main() {
  // 空消息：自我介绍
  const chatOnly = await chat({ text: "The HOA wants to fine me for my trash cans but I did not get a warning" }, { think: async () => ({ intent: "other", reply: "Usually a warning is needed.", facts: {} }) });
  assert.equal(chatOnly.intent, "letter");
  const foreclose = await chat({ text: "The HOA lawyer says they will foreclose if I do not pay in 30 days" }, { think: async () => ({ intent: "other", reply: "That sounds serious.", facts: {} }) });
  assert.equal(foreclose.intent, "letter");
  const budget = await chat({ text: "I asked for the budget three times and nobody replied" }, { think: async () => ({ intent: "other", reply: "You can send a request.", facts: {} }) });
  assert.equal(budget.intent, "open_feature");
  assert.equal(budget.actions[0]?.type, "open");
  const dmg = await chat({ text: "A contractor hired by the HOA damaged my car" }, { think: async () => ({ intent: "open_feature", feature: "contractor", facts: {} }) });
  assert.notEqual(dmg.intent, "open_feature");
  const charged = await chat({ text: "My HOA charges me for a landscaper I never asked for" }, { think: async () => ({ intent: "letter", facts: {} }) });
  assert.notEqual(charged.contextId && decodeForm(charged.contextId)?.id, "unauthorized-work");
  const boardSide = await chat({ text: "The board needs to tell an owner their fence request was denied" }, { think: async () => ({ intent: "open_feature", feature: "change-request", facts: {} }) });
  assert.equal(decodeForm(boardSide.contextId)?.id, "free-letter");
  const boardTreasurer = await chat({ text: "I am the HOA treasurer and I need a letter asking the management company for the bank statements" }, { think: async () => ({ intent: "letter", facts: {} }) });
  assert.equal(decodeForm(boardTreasurer.contextId)?.id, "free-letter");
  const ownerSide = await chat({ text: "The board denied my fence request" }, { think: async () => ({ intent: "open_feature", feature: "change-request", facts: {} }) });
  assert.equal(decodeForm(ownerSide.contextId)?.id, "change-request");
  const fees = await chat({ text: "My hoa is adding fees for anything without responding to my appeals" }, { think: async () => ({ intent: "question", reply: "You can dispute.", facts: {} }) });
  assert.equal(fees.intent, "letter");
  const collector = await chat({ text: "My HOA sent my bill to a debt collector but I never received notice" }, { think: async () => ({ intent: "other", reply: "That sounds like a dispute.", facts: {} }) });
  assert.equal(collector.intent, "letter");
  const removal = await chat({ text: "How to remove board members if state law says it must be on the agenda" }, { think: async () => ({ intent: "open_feature", feature: "free-letter", facts: {} }) });
  assert.equal(removal.intent, "open_feature");
  assert.equal(removal.actions[0]?.href, "/#special-meeting-preview");
  const townHall = await chat({ text: "Board here: we want to invite owners to a town hall about the budget" }, { think: async () => ({ intent: "open_feature", feature: "free-letter", facts: {} }) });
  assert.equal(townHall.intent === "open_feature" ? townHall.actions?.[0]?.href !== "/#group-action-preview" : true, true);
  for (const text of ["Board member here, a neighbor is threatening to sue us over the fence decision", "We are a self-managed HOA and need to notify owners about the new gate code"]) {
    const bv = await chat({ text }, { think: async () => ({ intent: "other", reply: "ok", facts: {} }) });
    assert.notEqual(bv.intent === "open_feature" ? bv.actions?.[0]?.href : "", "/#access-cutoff-preview");
    assert.ok(!/neighbor-letter|access-cutoff/.test(JSON.stringify(bv).slice(0, 400)), text);
  }
  const hello = await chat({ text: "" }, { think: noModel });
  assert.match(hello.text, /letter/);

  // 关键词兜底
  assert.equal(fallbackThink("I have a suggestion for your site").intent, "feedback");
  assert.equal(fallbackThink("我有个建议").intent, "feedback");
  assert.equal(fallbackThink("my fence is broken").intent === "feedback", false);
  assert.equal(fallbackThink("I need the HOA financial records").feature, "records");
  assert.equal(fallbackThink("hello").intent, "smalltalk");
  assert.match((await chat({ text: "can I just pay myself?" }, { think: noModel })).text, /don't take individual payments/);
  assert.match((await chat({ text: "how much does it cost?" }, { think: async () => ({ intent: "price", reply: "$99!", facts: {} }) })).text, /first use.*free[\s\S]*\$1 per unit/);
  assert.match((await chat({ text: "多少钱" }, { think: noModel })).text, /每户每月 1 美元/);
  // 代码把关：正在漏水给号码；不许声称发过信；没说过的名字不算
  const urgent = await chat({ text: "water is leaking from my ceiling" }, { think: async () => ({ intent: "question", reply: "I've sent a plumber. Stay safe.", facts: {} }) });
  assert.match(urgent.text, /686-2424[\s\S]*Stay safe\./);
  assert.doesNotMatch(urgent.text, /sent a plumber/);
  assert.equal(tidy("Sorry, 6 a.m. drilling is **rough**. " + "Long sentence here. ".repeat(40), 80), "Sorry, 6 a.m. drilling is rough. Long sentence here. Long sentence here.");
  assert.deepEqual(stated({ name: "Bob", home: "3B" }, "I live in 3B"), { home: "3B" });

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

  // 没有模型时，常见的话也能带到新功能（首页搜索框就是这个助手）
  const routes: [string, string][] = [
    ["water is coming through my ceiling", "water-start"],
    ["there is a leak in my ceiling from the unit above", "neighbor-leak"],
    ["my upstairs neighbor is too loud every night", "neighbor-rules"],
    ["I am selling and need the estoppel from my HOA", "resale-docs"],
    ["can I put in an air conditioner", "change-request"],
    ["they changed the locks on the mailbox", "access-cutoff"],
    ["can the board meet in secret without telling owners", "open-meetings"],
    ["i never got the meeting notice", "open-meetings"],
    ["garage door code stopped working", "access-cutoff"],
    ["can someone pace back and forth on my patio", "neighbor-letter"],
    ["still suffering from noise issues between floors", "neighbor-letter"],
    ["my neighbor keeps renting their unit on Airbnb against the rules", "neighbor-rules"],
    ["I want to rent my condo on Airbnb but the HOA says no", "rental-request"],
    ["我们小区的物业一直不修电梯，我想联合邻居一起写信给董事会", "group-action"],
    ["mi vecino hace mucho ruido de noche", "neighbor-letter"],
    ["the hoa refuses to recognize my esas are my rights being violated", "change-request"],
    ["self-benefit board members case advice", "conflict-notice"],
    ["do i have any recourse against a very large special assessment less than 6 months after closing on my condo", "assessment-increase"],
    ["my neighbor's illegal roof deck wiring is connected to the common electric", "neighbor-letter"],
    ["when your hoa has increased too much what do you do", "assessment-increase"],
    ["does your community allow hardie plank as a replacement for cedar siding", "change-request"],
    ["the hoa is responsible for my front lawn and they let it die", "repair"],
    ["several of my neighbors have the same problem with the broken gate, how can we do this together", "group-action"],
    ["can we hire one lawyer together and split the cost", "group-action"],
    ["how do I get other owners to join me in complaining to the board", "group-action"],
    ["i want to bring my neighbors and a lawyer in on this", "group-action"],
    ["I am a board member and an owner has not paid dues for a year, what letter do I send", "board-dues-notice"],
    ["as board president I want to run a poll of the owners about the fence rule", "group-action"],
    ["the board member's spouse is the hoa treasurer", "conflict-notice"],
    ["a director is using hoa money for his own contractor", "conflict-notice"],
    ["my neighbor's security camera points at my window", "neighbor-letter"],
    ["my neighbor's tree fell on my fence", "neighbor-letter"],
    ["my hoa will not let me install a ring doorbell camera", "change-request"],
    ["termites in the common wall and the hoa says it is not their problem", "repair"],
    ["the board changed the pet rule without a vote of the owners", "rules-vote"],
    ["the board hired a roofing contractor and wants a special assessment but will not show us the bids", "project-oversight"],
    ["the hoa disabled my gate fob because my account is behind", "access-cutoff"],
    ["the hoa fined me for parking on the public street outside my house", "street-parking"],
    ["the hoa is selectively enforcing the trash can rule and only me gets fined", "equal-enforcement"],
    ["my hoa says I need approval to paint my front door", "change-request"],
    ["the hoa is charging me a $500 transfer fee when I sell", "resale-docs"],
    ["cars park on the street all day and block my driveway", "neighbor-rules"],
    ["the pool has been closed all summer and dues went up", "repair"],
    ["the management company never answers and will not give me records", "management-company"],
    ["our reserve study is five years old and dues keep going up", "reserve-study"],
    ["the developer still controls the hoa and there is no board", "developer-turnover"],
    ["we want to dissolve the hoa, how do we start", "group-action"],
    ["I want my neighbors to co-sign a letter to the board", "group-action"],
    ["the board election gave owners one day of notice", "board-election"],
    ["the board refuses to do a reserve study", "reserve-study"],
    ["the board president had a contractor cut down my fence without my permission", "unauthorized-work"],
    ["my next door neighbor lets the yard get overgrown and the HOA ignores it", "neighbor-rules"],
    ["the board never gives notice of its meetings and does not share minutes", "open-meetings"],
    ["I want to write to my neighbor about the music before I go to the board", "neighbor-letter"],
    ["the board turned down my request last week and nobody told me why and I want them to reconsider their decision", "free-letter"],
    ["do I have to join the hoa that started after I bought", "authority-request"],
    ["our management company ignores owners, can we replace it", "management-company"],
    ["the HOA towed my car from the visitor lot", "tow-notice"],
    ["the HOA denied my fence", "change-request"],
    ["my neighbor keeps parking in my spot", "neighbor-rules"],
    ["our dues were raised by 40 percent this year", "assessment-increase"],
    ["the HOA has a rental cap and I want to rent my condo", "rental-request"],
    ["the president's brother got the roof job and I think it is a kickback", "conflict-notice"],
  ];
  for (const [text, id] of routes) {
    const r = await chat({ text }, { think: noModel, extract: async () => ({}) });
    const f = FEATURES.find((x) => x.id === id);
    if (formById(id)) {
      // 聊天里问答出信的功能：进入问答，状态在 contextId 里
      assert.equal(r.intent, "letter", text);
      assert.equal(decodeForm(r.contextId)?.id, id, text);
      continue;
    }
    assert.equal(r.intent, "open_feature", text);
    assert.equal(r.go?.href ?? r.actions[0]?.href, f?.href, text);
  }

  console.log("assistant ok: hello, fallback, letter, open, feedback, contact follow-up, new features");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
