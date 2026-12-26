import "../../../scripts/fresh-feature-index.mjs";
import assert from "node:assert/strict";
import "./own-facts.test"; // CI 只跑本文件，这一份跟着跑，不用另改工作流
import "./cited.test";
import "./start-blocks.test";
import "./near-features.test";
import "./claimed.test";
import { lettersIn, sameNetworkFits } from "./plate";
import { ourLaw } from "./our-law";
import { pickFeatures } from "./picker";
import { guardReply, sameQuestion } from "./brain";
import { countyFooter, isBill, legalBasis, withScope } from "./law-search";
import { offeredToWrite, askedForYes, wroteItHere, cleanBrainState, stateFromLetters, ownStory, knownFacts, letterPromised, talk, addedContacts, wrongState } from "./brain";
import { isEngineError, replacesReply, streamer, alreadySaid, notAgain, unsaid, plain, record } from "./engine";
import type { gateway, GatewayMessage } from "./gateway";
import { formOf, sane } from "@/lib/fretgone/features/page-forms";
import { ownerWords } from "./owner-words";
import { openFile, searchProject } from "./project";
import { ALL_FEATURES } from "@/lib/fretgone/features/registry";

// 假模型按剧本回：测的是循环和硬约束，不是它会不会说话。
const script = (...replies: Partial<GatewayMessage>[]): typeof gateway => async ({ onText }) => {
  const m = { role: "assistant" as const, content: null, ...replies.shift() };
  if (m.content) onText?.(m.content);
  return { usd: 0.01, message: m };
};
const call = (name: string, args: object) => ({ id: `c-${name}`, type: "function" as const, function: { name, arguments: JSON.stringify(args) } });

(async () => {
  let heard = "";
  const a = await talk(undefined, "They towed my car in Texas, $480", {
    onText: (p) => { heard += p; },
    call: script({ content: "I hear you.", tool_calls: [call("read_feature", { ids: ["tow-notice"], state: "Texas" })] }, { content: "Want the letter?", tool_calls: [call("offer_feature", { id: "tow-notice" })] }),
  });
  assert.ok(a);
  assert.equal(a.text, "I hear you.\n\nWant the letter?");
  assert.equal(heard, a.text);
  assert.equal(a.offer, "tow-notice");
  assert.equal(a.drafts.length, 0);
  assert.match(String(a.state.messages.find((m) => m.role === "tool")?.content), /The letter it writes/);

  // 它放进购物车的，没写成信就留到下一轮；写成信就撤；认不得的编号带不进来
  assert.deepEqual(cleanBrainState({ ...a.state, cart: ["tow-notice", "nope"] })?.cart, ["tow-notice"]);
  const stays = await talk(a.state, "What else?", { call: script({ content: "Tell me the date." }) });
  assert.ok(stays?.offers?.some((o) => o.id === "tow-notice"));
  const wrote = await talk(a.state, "Write it", { call: script({ tool_calls: [call("draft_letter", { id: "tow-notice", facts: { state: "Texas", amount: "$480" } })] }, { content: "Ready." }) });
  assert.ok(!(await talk(wrote?.state, "Thanks", { call: script({ content: "Sure." }) }))?.offers?.some((o) => o.id === "tow-notice"));
  const { fineDispute } = await import("../features/defs/fine-dispute");
  const notice = fineDispute.letter({ state: "Oregon", noticeOnly: true, fines: "no fine charged yet; a violation notice by email about a second car in our driveway" });
  assert.match(notice, /- a violation notice by email/);
  assert.doesNotMatch(notice, /no fine charged/);

  // 聊天里交开发：当场拿到凭条记在会话里，对话照常；同时只做一件；没签名的凭条进不来
  let filed = 0;
  const make = async () => ({ id: ++filed, key: "k", what: "x", at: 0 });
  const file = () => script({ tool_calls: [call("hand_to_dev", { request: "a yearly reminder", slug: "reminder" })] }, { content: "Building it." });
  const h = await talk(undefined, "Can you remind me every year?", { call: file(), mayBuild: true, startBuild: make });
  assert.equal(h?.state.builds?.[0].id, 1);
  const h2 = await talk(h?.state, "And now?", { call: file(), mayBuild: true, startBuild: make });
  assert.equal(h2?.state.builds?.length, 2);
  assert.deepEqual(cleanBrainState(h?.state)?.builds, []);

  // 写信：正文来自功能自己的函数；他没说过的名字不收；没有的功能不认
  const b = await talk(a.state, "Yes", { call: script({ tool_calls: [call("draft_letter", { id: "tow-notice", facts: { state: "Texas", amount: "$480", name: "Made Up" } }), call("offer_feature", { id: "nope" })] }, { content: "Here it is." }) });
  assert.ok(b);
  assert.equal(b.offer, undefined);
  assert.equal(b.drafts[0].values.amount, "$480");
  assert.equal(b.drafts[0].values.name, undefined);
  assert.match(b.drafts[0].body ?? "", /\$480/);

  // 经过早就讲完了的人点“开始”：代码把他自己的话放进法院陈述，不再问一遍；求助的话和问句不进去
  const tale = "The former HOA president yells at me from her stoop when I leave for work. She reached into our car and took my placard, and police took her to jail. He would write me letters saying \"leave now\". I'm thinking about a restraining order. Can I get one?";
  const order = await talk(undefined, tale, { call: script({ content: "A court can order that." }) });
  const start = await talk(order?.state, "Tennessee, it's a single-family HOA. I think the CC&Rs cover dogs. Handle all of it.", { call: script({ content: "Ok." }) });
  const court = (await talk(start?.state, "Yes, please: Someone threatens or harasses you: ask a court to order them to stop", { call: script({ content: "Ready." }) }))?.drafts.find((x) => x.id === "harassment-order");
  assert.deepEqual(court?.missing, []);
  assert.match(court?.body ?? "", /What happened:\n.*took my placard.*write me letters saying "leave now"/);
  assert.doesNotMatch(court?.body ?? "", /thinking about|Can I get|CC&R|Handle all|Yes, please|single-family/);
  assert.equal(ownStory([{ role: "user", content: "She threatened me. Yes." }]), "");

  // 网页新路点“开始”：写信类的代码不起模板信，交给 AI；自带页面的功能照旧递出页面
  const press = async (title: string) => (await talk(a.state, `Yes, please: ${title}`, { bare: true, call: script({ content: "Ok." }) }))!;
  const typed = await press(ALL_FEATURES.find((f) => f.id === "tow-notice")!.title);
  assert.ok(typed.steps.includes("cartstart:tow-notice"));
  assert.equal(typed.drafts.length, 0);
  assert.equal((await press(ALL_FEATURES.find((f) => f.id === "petition")!.title)).drafts[0]?.id, "petition");

  // 反馈：渠道能存才存得了；他没打过的邮箱不带上
  const kept: { message: string; contact?: string }[] = [];
  const told = script({ tool_calls: [call("leave_feedback", { message: "Add dark mode", email: "made@up.com" })] }, { content: "Passed on." });
  await talk(undefined, "Please add dark mode to your site", { call: told, saveFeedback: async (f) => void kept.push(f) });
  assert.deepEqual(kept, [{ message: "Add dark mode", contact: undefined }]);

  // 邮件里写的信带追踪编号和抄送，功能的跟进才接得上；网页上由发信按钮带，这里不重复
  const write = () => script({ tool_calls: [call("draft_letter", { id: "repair", facts: { state: "Ohio", problem: "roof leak" } })] }, { content: "Below." });
  const mail = await talk(undefined, "Ohio, roof leak", { channel: "email", call: write() });
  assert.match(mail?.drafts[0].subject ?? "", /^Repair request — Ohio \[FG-RP-[a-z0-9]{6,12}\]$/);
  assert.equal(mail?.drafts[0].cc, "contact@fretgone.com");
  const site = await talk(undefined, "Ohio, roof leak", { call: write() });
  assert.equal(site?.drafts[0].cc, undefined);
  // 自己写页面的功能，邮件里也给全文；给董事会的投诉带跟进编号，给邻居的便条不带
  const noise = (id: string) => talk(undefined, "Florida, loud music after midnight", { channel: "email", call: script({ tool_calls: [call("draft_letter", { id, facts: { state: "Florida", problem: "noise", what: "loud music", when: "after midnight" } })] }, { content: "Below." }) });
  const [toBoard, toNeighbor] = [(await noise("neighbor-rules"))?.drafts[0], (await noise("neighbor-letter"))?.drafts[0]];
  assert.match(toBoard?.body ?? "", /loud music/);
  assert.match(toBoard?.subject ?? "", /\[FG-ES-/);
  assert.equal(toBoard?.cc, "contact@fretgone.com");
  assert.ok(toNeighbor?.body);
  assert.equal(toNeighbor?.cc, undefined);
  let mailTools: string[] = [];
  await talk(undefined, "hi", { channel: "email", call: async ({ tools }) => { mailTools = (tools as { function: { name: string } }[]).map((t) => t.function.name); return { usd: 0, message: { role: "assistant", content: "Hi." } }; } });
  assert.ok(mailTools.includes("draft_letter") && !mailTools.includes("offer_feature"));
  // 罚款信的听证期限必须交给它说；下一轮它看得到自己信里的法条
  const sentToModel: string[] = [];
  const spy = (steps: Parameters<typeof script>) => { const inner = script(...steps); return async (x: Parameters<typeof inner>[0]) => { sentToModel.push(JSON.stringify(x)); return inner(x); }; };
  const fine = await talk(undefined, "Ohio HOA fined me $100 for a trash bin", { call: spy([{ tool_calls: [call("draft_letter", { id: "fine-dispute", facts: { state: "Ohio", fines: "$100, trash bin" } })] }, { content: "Ready." }]) });
  assert.match(sentToModel.join(""), /mustTellThem[^}]*10 days/);
  sentToModel.length = 0;
  await talk(fine?.state, "They refused a hearing", { call: spy([{ content: "Next." }]) });
  assert.match(sentToModel[0], /Letters already written here[^|]*5312\.11/);
  // 读过法条的案子，第一次搜索先递回我们读过的原文，不联网
  sentToModel.length = 0;
  await talk(fine?.state, "They refused a hearing", { call: spy([{ tool_calls: [call("search_web", { query: "Ohio HOA fine hearing refused" })] }, { content: "The board may not levy the charge before the hearing." }]) });
  assert.match(sentToModel.join(""), /notSearchedYet[^]*5312\.11/);
  // 邮件第二封：以前写过的信找得回来，法条和本人信息接得上；同一种信只留最近的；认不出的丢掉
  const turnOf = (l: unknown[]) => ({ detail: JSON.stringify({ c: "email", u: "q", a: "a", l }) });
  const mailed = lettersIn([turnOf([{ id: "fine-dispute", body: "", v: { state: "Ohio", name: "Alex Kim" } }]), { detail: "broken" }, turnOf([{ id: "fine-dispute", body: "", v: { state: "Texas" } }, { id: "nope", body: "", v: {} }])]);
  assert.equal(mailed.length, 2);
  const again = stateFromLetters(mailed);
  assert.deepEqual(again?.drafts.map((d) => [d.id, d.values.state]), [["fine-dispute", "Ohio"]]);
  assert.equal(stateFromLetters([]), undefined);
  sentToModel.length = 0;
  await talk(again, "They refused the hearing.", { channel: "email", call: spy([{ content: "ok" }]) });
  assert.match(sentToModel[0], /5312\.11/);
  assert.match(sentToModel[0], /name = Alex Kim/);
  // 说完整并且问过了，亮按钮之后不再重复；没说完的、短的照常说
  const saidAll = `${"Board meetings must be open to all members. ".repeat(12)}Is your community a condo or an HOA with houses?`;
  assert.ok(alreadySaid(saidAll));
  assert.ok(!alreadySaid("Let me check that. Is it a condo?"));
  assert.ok(!alreadySaid("Board meetings must be open to all members. ".repeat(12)));
  assert.ok(alreadySaid("I can draft a calm note to your neighbor now. It will ask them to stop the smoke reaching your unit. Which state is your home in?"));
  // 第一次提问，我们读过的法条先拿出来；公寓和独栋小区两条都给；不对题、没读过的不硬塞
  const ohio = ourLaw("Ohio", "how many days do I have to ask my HOA for a hearing after a fine notice");
  assert.match(ohio, /5312\.11/);
  assert.match(ohio, /5311\.081/);
  assert.match(ohio, /10 days/);
  assert.equal(ourLaw("Ohio", "can my neighbor park a boat in his driveway"), "");
  assert.match(ourLaw("Virginia", "where can I complain about the board"), /Ombudsman/);
  sentToModel.length = 0;
  await talk(undefined, "In Ohio, how many days do I have to ask for a hearing after a fine notice?", { call: spy([{ tool_calls: [call("search_web", { query: "Ohio HOA fine hearing request deadline days" })] }, { content: "Ten days." }]) });
  assert.match(sentToModel.join(""), /notSearchedYet[^]*5312\.11/);
  // 同一个网络上的别人：对话开了头就不看；州对不上也不看
  const neighbour = JSON.stringify({ c: "web", u: "I live in a condo in Virginia", a: "The Virginia ombudsman" });
  assert.equal(sameNetworkFits("My HOA in Arizona", neighbour, true), false);
  assert.equal(sameNetworkFits("They refused both times", neighbour, false), false);
  assert.equal(sameNetworkFits("My condo in Virginia again", neighbour, true), true);
  // 只管某个州的功能，别的州的人用不了
  const va = ["Virginia"];
  assert.match(wrongState(va, "My HOA in Arizona will not show me the contract", [], "Virginia"), /only for Virginia, and this person is in arizona/);
  assert.match(wrongState(va, "my condo in West Virginia", [], undefined), /west virginia/);
  assert.match(wrongState(va, "They refused both times", ["Arizona"], undefined), /arizona/);
  assert.equal(wrongState(va, "I live in virginia.", [], undefined), "");
  assert.equal(wrongState(va, "我在弗吉尼亚", [], "Virginia"), "");
  assert.match(wrongState(va, "They refused both times", [], undefined), /ask that first/);
  assert.equal(wrongState(undefined, "Arizona", [], undefined), "");
  const az = await talk(undefined, "My HOA in Arizona refuses my records request", { call: script({ tool_calls: [call("draft_letter", { id: "virginia-records", facts: { stage: "again" } })] }, { content: "ok" }) });
  assert.equal(az?.drafts.length, 0);
  // 前一封信里的姓名、住址、小区、州，后面的信自动带上，也告诉它别再问；对方那户的地址不带
  const who = { state: "Arizona", hoaName: "Desert Crest", name: "Jo Park", home: "8 Crest Way" };
  assert.deepEqual(knownFacts([{ id: "records", values: who }]), who);
  assert.equal(knownFacts([{ id: "entry-request", values: { home: "4C" } }]).home, undefined);
  const first = await talk(undefined, "Records please. Desert Crest, Arizona. I am Jo Park, 8 Crest Way.", { call: script({ tool_calls: [call("draft_letter", { id: "records", facts: who })] }, { content: "ok" }) });
  sentToModel.length = 0;
  const next = await talk(first?.state, "They added a late fee", { call: spy([{ tool_calls: [call("draft_letter", { id: "account-dispute", facts: { problems: ["fees"] } })] }, { content: "ok" }]) });
  assert.match(sentToModel[0], /never ask for these again[^"]*name = Jo Park/);
  assert.match(next?.drafts.at(-1)?.body ?? "", /Jo Park/);
  // 没说过的联系方式写不进信里；说过的、换了说法的照收
  assert.deepEqual(addedContacts("No answer today, by phone, text and email.", "Unit 4C will not answer us"), ["phone calls", "text messages", "emails"]);
  assert.deepEqual(addedContacts("I called twice and emailed on May 3", "I phoned twice, then sent a note on May 3"), []);
  // 2026-12-22：写“他骂我孩子 called them a slur”不是打电话；用户说“报警”再写“called the police”也不是编造
  assert.deepEqual(addedContacts("Recently he called my children a slur and threatened me.", "他叫我的孩子们杂种，还拿斧头威胁我"), []);
  assert.deepEqual(addedContacts("I called the police many times.", "我多次报警，警察一直没来"), []);
  assert.deepEqual(addedContacts("I called the board twice.", "Unit 4C will not answer us"), ["phone calls"]);
  // 别的语言：说过的放行，没说过的拦下，认不准的文字不查
  for (const s of ["我打了两次电话", "두 번 전화했어요", "Llamé dos veces y nadie contesta", "Liguei duas vezes", "J'ai appelé deux fois", "Tumawag ako nang dalawang beses", "Я звонил два раза", "Tôi đã gọi hai lần"]) assert.deepEqual(addedContacts("I called twice", s), [], s);
  for (const s of ["物业一直不理我", "관리사무소가 답을 안 해요", "La administración no me responde", "A administração não responde", "Le syndic ne répond pas"]) assert.deepEqual(addedContacts("I called twice and sent text messages", s), ["phone calls", "text messages"], s);
  for (const s of ["我五月三号写了邮件", "Les escribí el 3 de mayo", "5월 3일에 이메일을 보냈어요"]) assert.deepEqual(addedContacts("I emailed on May 3", s), [], s);
  assert.deepEqual(addedContacts("I emailed them", "楼上漏水，物业不管 😡"), ["emails"]);
  const entry = await talk(undefined, "Water from unit 4C, they will not answer us", { call: script({ tool_calls: [call("draft_letter", { id: "entry-request", facts: { home: "4C", reason: "water", tried: "No answer by phone and email" } })] }, { content: "Ready." }) });
  assert.doesNotMatch(entry?.drafts[0].body ?? "", /phone/);
  // 叫人发信却没写：认得出；单纯讲法律、讲怎么保安全的不算
  for (const s of ["3. Send the board one more written demand, separate from the first one.", "So ask the manager in writing to quote the provision.", "Once you tell me, I'll write the code-office complaint text.", "接下来可以再给董事会发一封书面通知。"]) assert.ok(letterPromised(s), s);
  assert.ok(wroteItHere(`Here is text you can send: "I received your reply. ${"Please name the written rule. ".repeat(10)}Alex Kim"`));
  assert.ok(!wroteItHere("Send the board one more written demand, and quote their words \"the fine stands\"."));
  // 漏水、谁修：带上扫描时读过的原文（2026-12-21）
  assert.match(ourLaw("Arizona", "water is leaking from the roof, who has to repair it?"), /33-1247[^|]*association is responsible/);
  assert.doesNotMatch(ourLaw("Arizona", "they fined me for my trash bin"), /33-1247/);
  // 德州 §81.204 只管 1994 年以前设立的公寓，带出来时必须连这一句。
  assert.match(ourLaw("Texas", "the main water pipe broke, who pays for the repair?"), /before January 1, 1994[^|]*81\.204/);
  assert.equal(unsaid("I can write to the board.\n\nWhen did it start?", "I can write to the board."), "When did it start?");
  assert.equal(unsaid("A new point.", "I can write to the board."), "A new point.");
  // 线上真的说了两遍的一段（围栏，第 4 步）
  const once = "Good, the $75 is off the account. Ask the manager for a written account statement showing the August charge reversed and a $0 balance on it, so the removal is on paper and doesn't reappear at the next billing. I've put a one-word confirmation email in your cart that does this.\n\nThe fence is still waiting on the board's decision. When they answer, send me their reply and I'll tell you what to do next.";
  const twice = once.replace("that does this.", "that asks for exactly that.").replace("what to do next.", "the next step.");
  assert.equal(notAgain(twice, once), "");
  assert.equal(notAgain("Send the board the photos and the plumber's invoice, and ask them to vote on the repair at the January meeting.", once), "Send the board the photos and the plumber's invoice, and ask them to vote on the repair at the January meeting.");
  const posted = `Dear Board of Directors,\n\n${once}\n\nThank you,\nLuis Ortega`;
  assert.equal(notAgain(posted, once), posted, "信里的话一个字不动");
  assert.match(ourLaw("North Carolina", "they added a late fee, is that allowed?"), /twenty dollars/);
  for (const s of ["I can draft a written request to the board.", "The letter would ask the board for the budget.", "I can send this as a written records request.", "我可以帮你起草一封信。", "I've put a rental request in your cart.", "Your cart already holds the reply."]) assert.ok(offeredToWrite(s), s);
  assert.ok(!offeredToWrite("Which records did you ask for?"));
  assert.match(ourLaw("California", "the board raised our dues 40% with no vote"), /5605/);
  assert.match(ourLaw("California", "my HOA says I cannot put up a flag"), /4710/);
  assert.match(ourLaw("California", "can they amend the declaration without my vote?"), /4270/);
  assert.match(ourLaw("Arizona", "are board meetings open to owners?"), /33-1248/);
  assert.match(ourLaw("Texas", "they towed my car last night"), /2308\.252[^|]*open_page/);
  assert.match(ourLaw("Texas", "a director has a conflict of interest"), /22\.230/);
  assert.match(ourLaw("Minnesota", "the sewer pipe serving only one unit broke, who pays for the repair?"), /515B\.2-109\(c\)[^|]*515B\.3-115\(e\)\(1\)/);
  assert.match(ourLaw("Florida", "can they stop me replacing the back yard grass with native plants?"), /720\.3075\(4\)\(b\)[^|]*\|[^|]*720\.3045|720\.3045[^|]*\|[^|]*720\.3075/);
  assert.equal(plain("1. **Ask** them."), "1. Ask them.");
  assert.ok(record([{ role: "assistant", content: "word ".repeat(300) }]).length < 260);
  assert.equal(plain("A.\n\n[开始](offer_feature: damage)\n\nB."), "A.\n\nB.");
  for (const s of ["我已经为你准备好了功能。你可以点下面的按钮开始。", "可以走\"损坏索赔\"流程。"]) assert.ok(offeredToWrite(s), s);
  {
    const reply = (async () => new Response(JSON.stringify({ answers: [{ name: "idr", probability: 0.2 }, { name: "inspection", probability: 0.75 }, { name: "damage", probability: 0.9 }] }))) as never;
    const got = await pickFeatures("my window broke", [{ id: "damage", title: "d", what: "w" }], { request: reply, key: "k" });
    assert.deepEqual(got.ids, ["damage", "inspection"]);
    assert.deepEqual((await pickFeatures("x", [], { request: (async () => new Response("no", { status: 402 })) as never, key: "k" })).ids, []);
  }
  {
    // 每个能进购物车的功能都有中文短字，新功能漏写这里会报
    const { ALL_FEATURES } = await import("@/lib/fretgone/features/registry");
    const { cardText } = await import("./card-text");
    assert.deepEqual(ALL_FEATURES.filter((f) => !f.hidden && f.id !== "letters" && !cardText(f.id, f.title, f.what).zh).map((f) => f.id), []);
  }
  {
    // 信里逐项要了规则和证据，它再要一遍的不收；请对方留住录像的照收（2026-12-23，1fw6dvl）
    // 接在“我答应这些条件”后面的，另起一组，不能变成用户答应的条件（2026-12-23，1kcxnme）
  assert.equal((await import("./also-ask")).withAlsoAsk("I agree to these conditions:\n1. I pay.\n2. I insure.\n\nPlease answer by May 1.", ["Provide the written policy."]), "I agree to these conditions:\n1. I pay.\n2. I insure.\n\nPlease also answer:\n1. Provide the written policy.\n\nPlease answer by May 1.");
  const { keepAsks } = await import("./also-ask");
    const { manifestById } = await import("@/lib/fretgone/features/registry");
    const m = manifestById("violation-response");
    const a = { about: "my dog not being controlled", heard: true };
    const kept = keepAsks(["Identify the exact rule or section the board says the dog violated and the date it was adopted.", "Provide the written complaint from the other neighbor and all evidence the board has, including any video requested or received.", "Confirm in writing that no fine or further action will be taken until Joe has written notice of a hearing with its date and topic, and a chance to respond.", "Please keep the evidence and any video from that week."], { said: "", read: "", body: m?.letter(a) ?? "", covered: m?.covers?.(a) });
    assert.deepEqual(kept, ["Please keep the evidence and any video from that week."]);
  }
  {
    const none = { stateKnown: false, letterThisTurn: false, earlier: [] as string[] };
    // 调过写信但缺州、没有正文的，不算写成：不能把它自己写的那封换成“信在屏幕上了”（2026-12-23 读帖 107ta7y）
    const { letterDone } = await import("./brain");
    const step = ["pick:x", "draft_letter:change-request"];
    assert.equal(letterDone(step, [{ id: "change-request", missing: ["state"] }]), false);
    assert.equal(letterDone(step, [{ id: "change-request", missing: [], body: "To the Board" }]), true);
    assert.equal(letterDone(step, [{ id: "group-action", missing: [] }]), false);
    assert.equal(letterDone(["draft_letter:group-action"], [{ id: "group-action", missing: [] }]), true);
    assert.ok(guardReply("Under Cal. Civil Code §4765 you may ask.", none), "没说州不许引法条");
    assert.equal(guardReply("Under Cal. Civil Code §4765 you may ask.", { ...none, stateKnown: true }), undefined);
    assert.ok(guardReply("x".repeat(500), { ...none, letterThisTurn: true }), "信出了回复要短");
    assert.ok(replacesReply(guardReply("x".repeat(500), { ...none, letterThisTurn: true }) ?? ""), "叫它缩短时，长的那版要换掉，不能两版一起给人");
    assert.equal(replacesReply("Call offer_feature now and write nothing more."), false, "补按钮时前面的话要留着");
    assert.equal(guardReply("信在屏幕上了。", { ...none, letterThisTurn: true }), undefined);
    assert.ok(guardReply("Okay. Which date did your payment leave your bank account?", { ...none, earlier: ["Which date did the payment leave your bank account?"] }), "同一问题不重问");
    assert.equal(guardReply("What is the name of your association?", { ...none, earlier: ["Which date did the payment leave your bank?"] }), undefined);
    assert.ok(sameQuestion("通知上写的日期是哪天？", "通知上的日期是哪天？"));
  }
  {
    // 补法律依据：引文必须逐字在条文里
    const found = (async () => [{ url: "u", text: "Sec. 5. The association shall make records available within ten business days of a written request by a member." }]) as never;
    const good = await legalBasis("Ohio", "records", async () => '{"cite":"Sec. 5","quote":"The association shall make records available within ten business days of a written request by a member."}', found);
    assert.match(String(good), /Sec\. 5.*ten business days/);
    const made = await legalBasis("Ohio", "records", async () => '{"cite":"Sec. 9","quote":"The association must answer every owner within five days and pay a penalty of one hundred dollars."}', found);
    assert.equal(made, null);
    // 公寓的信不引只管独栋小区的法
    const quote = "The association shall make records available within ten business days of a written request by a member.";
    const planned = (async () => [{ url: "https://x.gov/chapter_47F.html", text: quote }]) as never;
    const answer = async () => JSON.stringify({ cite: "47F-3-118", quote });
    assert.equal(await legalBasis("North Carolina", "records", answer, planned, "condo"), null);
    assert.match(String(await legalBasis("North Carolina", "records", answer, planned, "hoa")), /47F-3-118/);
  }
  for (const s of ["Reply yes and I will write the reply to the board.", "Just say \"yes\" and I'll draft it.", "回复“好”我就帮您写给董事会。"]) assert.ok(askedForYes(s), s);
  for (const s of ["I have written the letter; send it today.", "Say what you received and when.", "Did the board say yes to your request?"]) assert.ok(!askedForYes(s), s);
  for (const s of ["Stay out from under it and move belongings out of that room.", "In Ohio the board must give you written notice 7 days before a hearing.", "Keep the manager's reply as your proof."]) assert.ok(!letterPromised(s), s);
  // 边写边送：正常的话逐段送出且不丢字；报错和重复的段落不送
  const flow = (already: string, pieces: string[]) => { let shown = ""; const s = streamer(() => already, (p) => { shown += p; }); s.start(); for (const p of pieces) s.push(p); return { shown, sent: s.sent() }; };
  const long = "The dispute letter is ready for you to review. It asks for a hearing.";
  assert.equal(flow("", [long.slice(0, 20), long.slice(20, 50), long.slice(50)]).shown, long);
  assert.equal(flow("Hello.", [long]).shown, `\n\n${long}`);
  assert.equal(flow("", ["API Error: 402 the AI Gateway requires a payment method to go on"]).shown, "");
  assert.equal(flow(long, [long]).shown, "");
  assert.equal(flow("", ["Short."]).sent, 0);
  // 短信里看不了信：不给写信和按钮这两个动作
  let given: string[] = [];
  await talk(undefined, "hi", { channel: "sms", call: async ({ tools }) => { given = (tools as { function: { name: string } }[]).map((t) => t.function.name); return { usd: 0, message: { role: "assistant", content: "Hi." } }; } });
  assert.deepEqual(given, ["read_feature", "search_project", "open_file", "read_law", "read_sample_documents", "search_web"]);

  // 修理公司：看不到产品资料和我们的名字，只能把话带给另一方
  let seen = { system: "", tools: [] as string[] };
  const carried: string[] = [];
  const ask = script({ tool_calls: [call("pass_on", { words: "Is the water shut off?" })] }, { content: "I asked the owner." });
  const v = await talk(undefined, "is the water shut off?", {
    channel: "sms", outsider: true, passOn: (w) => void carried.push(w),
    call: async (x) => { seen = { system: x.system, tools: (x.tools as { function: { name: string } }[]).map((t) => t.function.name) }; return ask(x); },
  });
  assert.doesNotMatch(seen.system, /FretGone/i);
  assert.deepEqual(seen.tools, ["pass_on"]);
  assert.deepEqual(carried, ["Is the water shut off?"]);
  assert.equal(v?.text, "I asked the owner.");

  // 写好的信不让模型再读一遍；它要读时有 read_letter，用户自己的长段话填进去时才直接给它看
  const back = async (facts: object) => {
    const r = await talk(undefined, "yes", { call: script({ tool_calls: [call("draft_letter", { id: "repair", facts })] }, { tool_calls: [call("read_letter", { id: "repair" })] }, { content: "Below." }) });
    return r!.state.messages.filter((m) => m.role === "tool").map((m) => String(m.content));
  };
  const [short, whole] = await back({ state: "Ohio", problem: "roof leak" });
  assert.doesNotMatch(short, /Board of Directors/);
  assert.match(whole, /Board of Directors[\s\S]*roof leak/);
  assert.match((await back({ state: "Ohio", problem: "water comes through the ceiling. ".repeat(8) }))[0], /Board of Directors/);

  // 可多选的栏位只给了一个词也接得住；给错了就把能用的选项告诉它
  const memo = async (asks: unknown) => {
    const r = await talk(undefined, "yes", { call: script({ tool_calls: [call("draft_letter", { id: "director-record", facts: { issue: "The president will not call a board meeting", asks } })] }, { content: "Ready." }) });
    return { body: r!.drafts[0]?.body ?? "", told: String(r!.state.messages.find((m) => m.role === "tool")?.content) };
  };
  assert.match((await memo("meeting")).body, /Set a date for a board meeting/);
  assert.match((await memo("call it")).told, /asks: use only .*meeting/);

  assert.equal(await talk(undefined, "hi", { call: async () => null }), null);
  assert.equal(cleanBrainState({ messages: [{ role: "system", content: "x" }] }), undefined);
  assert.equal(cleanBrainState(JSON.parse(JSON.stringify(b.state)))?.drafts[0].values.amount, "$480");
  // 老板原话全都读得到，只遮电话邮箱；读过的十分钟内不再去取
  const lines = await ownerWords(async () => new Response("# jimmy\n打给我 415-555-0134 或 a.b@example.com\n2026-12-19 说了话"));
  assert.deepEqual(lines.slice(1), ["打给我 [phone hidden] 或 [email hidden]", "2026-12-19 说了话"]);
  // 项目本身能翻：搜得到、打得开；测试和会话样本不开，也跳不出这几个目录
  const found = await searchProject("receiver ORS 94.642");
  assert.ok(found.hits.length > 0);
  const opened = await openFile(found.hits[0].at);
  assert.ok("text" in opened && opened.text.length > 100);
  for (const f of ["../../.env.local", ".env.local", "lib/fretgone/brain/brain.test.ts", "lib/chat/coliving/evals/schema.ts"]) assert.ok("error" in (await openFile(f)), f);
  // 填进信的值要像样：州名当地址、“HOA”当协会名、“my neighbor”当姓名都不收
  const tow = formOf("tow-notice");
  assert.ok(tow);
  const bad = sane(tow, { home: "Florida", hoaName: "HOA", name: "my neighbor", amount: "$480" });
  assert.deepEqual([bad.home, bad.hoaName, bad.name, bad.amount], [undefined, undefined, undefined, "$480"]);
  assert.equal(sane(tow, { home: "12 Oak Lane" }).home, "12 Oak Lane");
  // 引擎的报错不许当成回答给访客看；正常说到 AI 或错误的话不误伤。
  assert.ok(isEngineError("API Error: 402 AI Gateway requires a positive credit balance for all requests."));
  assert.ok(!isEngineError("The board made an error in your ledger. Here is the letter."));
  // 转述不当原话；打了引号的才算（2026-12-22）。
{
  const { quotedBy } = await import("./brain");
  assert.equal(quotedBy("Their letter says the CC&Rs let them fine immediately.", "Their letter says the CC&Rs let them fine immediately."), false);
  assert.equal(quotedBy('They wrote \u201cNo hearings for trash.\u201d and left', "No hearings for trash"), true);
  assert.equal(quotedBy('They wrote "no hearings" to me', "we never hold hearings"), false);
}
// 州的缩写：明显的才认（2026-12-22）。
{
  const { stateNamed } = await import("./states");
  assert.deepEqual(stateNamed("[MD] [Condo] President decides alone"), ["maryland"]);
  assert.deepEqual(stateNamed("I'm in CA, the cost can go much higher"), ["california"]);
  assert.deepEqual(stateNamed("We live in Austin, TX 78701"), ["texas"]);
  assert.deepEqual(stateNamed("[IN] [SFH] utility bills"), ["indiana"]);
  assert.deepEqual(stateNamed("Is it in OR out? OK, tell ME. HOA board in LA. in PM hours, hi"), []);
  assert.deepEqual(stateNamed("in Ohio, [OH]"), ["ohio"]);
  assert.deepEqual(stateNamed("I own the third floor of a 3-unit condo near Boston."), ["massachusetts"]);
  assert.deepEqual(stateNamed("We live in Chicago."), ["illinois"]);
  assert.deepEqual(stateNamed("I live in a Chicago condo built long ago."), ["illinois"]);
  assert.deepEqual(stateNamed("Our Seattle townhouse has a leak."), ["washington"]);
  assert.deepEqual(stateNamed("Another owner moved to a Miami condo."), []);
  assert.deepEqual(stateNamed("The absent owner moved to a place in Miami and the owner works in Denver."), []);
  assert.deepEqual(stateNamed("Our condo near Boston is just over the line in New Hampshire."), ["new hampshire"]);
}
// AI 写经过、代码写法条的信（2026-12-22）：填之前看得到整封信，写完直接给它读，空格子不进信
{
  const { letterShape } = await import("./brain");
  assert.match(String(letterShape("management-company", "Florida").letterShape), /«story»[\s\S]*I understand that is «renewal»/);
  assert.deepEqual(letterShape("repair", "Ohio"), {});
  const { spy, seen } = (() => { const seen: string[] = []; const s = script({ tool_calls: [call("draft_letter", { id: "management-company", facts: { state: "Florida", condo: true, renewal: "[date current contract expires]", story: "The renewal is for five years." } })] }, { content: "Ready." }); return { seen, spy: (async (o: Parameters<typeof s>[0]) => { seen.push(JSON.stringify(o.messages)); return s(o); }) as typeof s }; })();
  const r = await talk(undefined, "Florida condo, the manager's contract renewal is for five years", { call: spy });
  assert.doesNotMatch(String(r?.drafts[0]?.body), /\[|I understand/);
  assert.match(String(r?.drafts[0]?.body), /The renewal is for five years\./);
  assert.ok(seen.at(-1)?.includes("readItThrough") && seen.at(-1)?.includes("holds a blank"));
}
// 让原有宠物留下（2026-12-22）：给它看的是申请那一种信；写完告诉它下面有邻居联署的按钮；查遍全美的信不再临时补别的法条
{
  const { letterShape } = await import("./brain");
  assert.match(String(letterShape("pet-rule", "").letterShape), /rest of their lives[\s\S]*«story»[\s\S]*«others»[\s\S]*- «offer»/);
  const seen: string[] = [];
  const s = script({ tool_calls: [call("draft_letter", { id: "pet-rule", facts: { issue: "stay", state: "Ohio", ruleWhen: "older", pet: "three small dogs", story: "Nobody objected to them for years." } })] }, { content: "Ready." });
  const r = await talk(undefined, "Ohio HOA, one pet limit never enforced, we have three small dogs and now got a letter", { call: (async (o: Parameters<typeof s>[0]) => { seen.push(JSON.stringify(o.messages)); return s(o); }) as typeof s });
  assert.match(String(r?.drafts[0]?.body), /three small dogs[\s\S]*Nobody objected to them for years\./);
  assert.equal(r?.drafts[0]?.lawNote, undefined);
  assert.ok(seen.at(-1)?.includes("neighborsCanSign"));
}
// 空格子抠掉以后句子仍然通顺（2026-12-22 出过 “$ per unit, payable by,”）
{
  // 整句因为空格子没了，要告诉它，它才会补回来
  let back = "";
  const fence = await talk(undefined, "North Carolina HOA. Change the CC&Rs to allow privacy fences", { call: async (x) => { back = String(x.messages.filter((m) => m.role === "tool").at(-1)?.content ?? ""); return back ? { usd: 0, message: { role: "assistant", content: "Ready." } } : { usd: 0, message: { role: "assistant", content: null, tool_calls: [call("draft_letter", { id: "amendment", facts: { state: "North Carolina", title: "Allow privacy fences", proposal: "Allow privacy fences in back yards. Existing aluminum fences may stay. Neighbors who share a fence split it [share] each." } })] } }; } });
  assert.match(back, /proposal: left out because it holds a blank/);
  assert.match(String(fence?.drafts[0].values.proposal), /Existing aluminum fences may stay\.$/);
  const { dropBlanks } = await import("./brain");
  assert.equal(dropBlanks("On [date] she took our bag. A cup was left on our car. She watches from her window [dates]."), "She took our bag. A cup was left on our car. She watches from her window.");
  const out = dropBlanks("The board approves the repair at $9,000, funded by a special assessment of $[amount] per unit, payable by [date], under the declaration.");
  assert.doesNotMatch(out, /\$ |by,|\[/);
  assert.match(out, /repair at \$9,000, under the declaration\./);
}
{
  const { dropBlanks } = await import("./brain");
  assert.equal(dropBlanks("My unit was dry. Exact amounts and dates: [amounts]."), "My unit was dry.");
  // 2026-12-23 读帖 xne4cu：信里印出 “our race, including.”、“moved in,.”、“as president until”
  assert.equal(dropBlanks("She has made comments about our age and our race, including [exact words]. She came twice."), "She has made comments about our age and our race. She came twice.");
  assert.equal(dropBlanks("Since the day we moved in, [date]."), "Since the day we moved in.");
  assert.equal(dropBlanks("She ran the association as president until [date]"), "She ran the association as president");
}
{
  const { dropInventedDates } = await import("./brain");
  assert.equal(dropInventedDates("this morning, December 23, 2026, at about 9am", "this morning at 9am they came"), "this morning at about 9am");
  assert.equal(dropInventedDates("on December 3", "last week, on December 3, they came"), "on December 3");
  assert.equal(dropInventedDates("December 22, 2026", "late last night he came"), "");
}
// 邻居烦人的事固定问一句章程的滋扰条款；说过、问过、没有协会、别的事都不问
{
  const { nuisanceAsk } = await import("./brain");
  const o = { tools: ["neighbor-letter"], theirs: "my neighbor leaves notes on our cars", earlier: [] as string[] };
  const q = nuisanceAsk("Start with a note.", o);
  assert.match(q, /nuisance or annoying neighbors\?/);
  assert.equal(nuisanceAsk("x", { ...o, earlier: [q] }), "");
  assert.equal(nuisanceAsk("Does your covenant have a general clause saying nothing may be done that is a nuisance or annoyance to other owners?", o), ""); // 读帖 r3o5uc：自己问过了就别再问一遍
  assert.equal(nuisanceAsk("x", { ...o, theirs: "our rules have a nuisance clause" }), "");
  assert.equal(nuisanceAsk("x", { ...o, theirs: "no HOA here, just a neighbor" }), "");
  assert.equal(nuisanceAsk("x", { ...o, tools: ["records"] }), "");
  assert.equal(nuisanceAsk("x", { ...o, tools: ["violation-response", "neighbor-rules"] }), "");
  assert.equal(nuisanceAsk("x", { ...o, tools: ["neighbor-rules", "rental-request"] }), "");
  assert.match(nuisanceAsk("x", { ...o, theirs: "邻居天天贴条" }), /滋扰/);
}
{
  const { someoneEntered } = await import("./brain");
  const { askedRecords } = await import("./brain");
  assert.equal(askedRecords("The board hired a company for $21,000 without any notice or meeting. Dues are heading to $1,500."), false);
  assert.equal(askedRecords("I emailed the manager for the budget twice"), true);
  assert.equal(askedRecords("They didn’t respond"), true);
  const ask = (said: string) => talk(undefined, said, { call: script({ tool_calls: [call("draft_letter", { id: "records", facts: { state: "Florida", which: "the management contract", answer: "none" } })] }, { content: "Ready." }) });
  const fresh = (await ask("Florida, a five-unit townhouse condominium. The board hired a $21,000 manager."))?.drafts[0].body ?? "";
  assert.match(fresh, /under Florida Statutes §718\.111\(12\), as applicable/);
  assert.doesNotMatch(fresh, /have not had an answer|under[^.]*720\.303\(4\)/);
  assert.match((await ask("Florida condo. I asked for the management contract in May."))?.drafts[0].body ?? "", /have not had an answer/);
  const { promisedRecords } = await import("./brain");
  const indiana = "Indiana, a new subdivision of houses. I have asked for the budget and financials for two months: promised, never sent.";
  assert.equal(promisedRecords(indiana), true);
  assert.equal(promisedRecords("They promised a pool and never sent anyone. I asked for a meeting."), false);
  assert.equal(promisedRecords("I asked for the budget. They said no."), false);
  const later = (await talk(undefined, indiana, { call: script({ tool_calls: [call("draft_letter", { id: "records", facts: { state: "Indiana" } })] }, { content: "Ready." }) }))?.drafts[0].body ?? "";
  assert.match(later, /under Ind\. Code §32-25\.5-3-3\(g\), as applicable/);
  assert.match(later, /They have not come\./);
  assert.match(later, /attorney general/);
  assert.doesNotMatch(later, /32-25-8-8|\[/);
  // 印第安纳没有按户数交权的法：移交信不等户数；德州有，照旧先问。
  const handover = (state: string) => talk(undefined, `${state}, a new subdivision of houses. The developers hand control to us at the end of this year.`, { call: script({ tool_calls: [call("draft_letter", { id: "developer-turnover", facts: { state } })] }, { content: "Ready." }) });
  const plan = (await handover("Indiana"))?.drafts[0];
  assert.deepEqual(plan?.missing, []);
  assert.match(plan?.body ?? "", /hand control of the association to the owners/);
  assert.doesNotMatch(plan?.body ?? "", /undefined|\[|§/);
  assert.deepEqual((await handover("Texas"))?.drafts[0].missing, ["homesSold", "homesPlanned"]);
  assert.equal(someoneEntered("Three board members showed up at my door. The HOA lawyer threatens fines and says they will come onto my property to correct violations."), false);
  assert.equal(someoneEntered("The manager entered my unit on Tuesday without telling me."), true);
  assert.equal(someoneEntered("Contractors came and put plastic over two of my doors."), true);
  assert.equal(someoneEntered("他们昨天进了我的院子"), true);
}
{
  const { holdsApproval, approvalTakenBack, ordinaryVehicle, hearingUnexplained, fineOnlyThreatened, dropBlanks } = await import("./brain");
  assert.equal(fineOnlyThreatened("Tenants must leave at the next renewal, and after that there is a $100 monthly fine that goes up each month."), true);
  assert.equal(fineOnlyThreatened("They fined me $100 and will add another $100 next month."), false);
  assert.equal(fineOnlyThreatened("I got a $50 fine. They say it will double."), false);
  assert.equal(fineOnlyThreatened("My neighbor is nice."), false);
  assert.doesNotMatch(dropBlanks("A $100 monthly fine for rental, increasing by $100 each month, with the first charge as [date]"), /first charge/);
  assert.equal(ordinaryVehicle("They told me my tall passenger van is a commercial vehicle. No signs, no tools."), true);
  assert.equal(ordinaryVehicle("My Ford F-250 with my company logo is a commercial vehicle and I am on call for my job"), false);
  assert.equal(ordinaryVehicle("They say my RV cannot stay in the driveway"), false);
  assert.equal(hearingUnexplained("They called me to a hearing and ruled against me. They never told me a lawyer would be there."), false);
  assert.equal(hearingUnexplained("I was called to a hearing and they did not tell me what it was about."), true);
  assert.equal(hearingUnexplained("I found out only at the hearing that it was about the dog."), true);
  const { complaintSaid } = await import("./brain");
  assert.equal(complaintSaid("I got a second notice with no photo and the manager never calls back."), false);
  assert.equal(complaintSaid("A neighbor keeps turning me in and nobody checks."), true);
  assert.equal(complaintSaid("They send notices after complaints and show no proof."), true);
  assert.equal(approvalTakenBack("The committee approved my garden. The new directors say they will make me return it to how it was."), "return it to how it was");
  assert.equal(approvalTakenBack("They want me to remove my fence. I never asked."), "");
  assert.equal(approvalTakenBack("The board approved my fence last week."), "");
  assert.equal(holdsApproval("I have the developer certificate of compliance for it"), true);
  assert.equal(holdsApproval("The old board approved our windows twice by email"), true);
  assert.equal(holdsApproval("The board approved it, but I would like a variance for the height"), false);
  assert.equal(holdsApproval("My fence is too tall and they sent a notice"), false);
}
// 董事替临终老人问一棵树：备忘录说清是什么事，改建申请不许写成“我家”（2026-12-23，1swwc65）
{
  const said = "I'm on the board of my HOA in Arizona. We have a 94-year-old resident who is on hospice. She got a landscaping violation letter for missing a tree. She has 16 shrubs and 1 tree. Her daughter asked me for help. The president said if I won't help he'll plant it himself. He is also paid by the HOA to maintain the lakes.";
  const made = await talk(undefined, said, { call: script({ tool_calls: [call("draft_letter", { id: "director-record", facts: { state: "Arizona" } }), call("draft_letter", { id: "change-request", facts: { change: "other" } }), call("draft_letter", { id: "conflict-notice", facts: { state: "Arizona", connection: "The president is paid by the HOA to maintain the lakes, and he has directed the manager on a violation affecting a homeowner" } })] }, { content: "Ready." }) });
  const d = made?.drafts.find((x) => x.id === "director-record");
  assert.match(d?.body ?? "", /missing a tree[\s\S]*I suggest we accept/);
  assert.doesNotMatch(d?.body ?? "", /hospice|94/);
  const { manifestById } = await import("@/lib/fretgone/features/registry");
  assert.match(manifestById("director-record")?.second?.(d?.values as never)?.body ?? "", /my mother needs because of a disability/);
  assert.equal(made?.drafts.some((x) => x.id === "change-request"), false);
  const c = made?.drafts.find((x) => x.id === "conflict-notice")?.body ?? "";
  assert.match(c, /maintain the lakes\./);
  assert.doesNotMatch(c, /homeowner\.|send this letter to the other owners/);
}
// 答应给对方看的清单后面不接追问（2026-12-23 线上实测：查账答复里多出一条“Date the owner's written request was received.”）
{
  const made = await talk(undefined, "I am on the board of a Michigan condo. An owner asked for bank statements on December 14, 2026", { call: script({ tool_calls: [call("draft_letter", { id: "records-reply", facts: { state: "Michigan", received: "December 14, 2026", need: ["bank"] }, alsoAsk: ["Date the owner's written request was received."] })] }, { content: "Ready." }) });
  const d = made?.drafts.find((x) => x.id === "records-reply");
  assert.ok(d?.body?.includes("Bank statements"));
  assert.equal(d?.alsoAsk, undefined);
  assert.doesNotMatch(d?.body ?? "", /written request was received/);
}
{
  const { keepAsks, withAlsoAsk } = await import("./also-ask");
  const ctx = { said: "They charged me $1,000 in late fees and I never got a notice", read: "765 ILCS 605/18(a)(8) ... Section 18.4 of the Act", body: "To the Board\n\nPlease:\n1. Send me an itemized statement.\n2. Reverse the late fees.\n\nPlease reply in writing." };
  const kept = keepAsks(["Show how and when the notice of the new amount was sent to me", "Pay me $5,000 or I will sue", "Explain this under Section 99.123 of the Code", "Fill in [date] here", "Hold collection on the $1,000 until the board answers", "Send me an itemized statement.", "One", "Confirm compliance with Section 18.4", "A fifth request that is fine to add here"], ctx);
  assert.deepEqual(kept, ["Show how and when the notice of the new amount was sent to me.", "Hold collection on the $1,000 until the board answers.", "Confirm compliance with Section 18.4."]);
  assert.match(withAlsoAsk(ctx.body, kept), /2\. Reverse the late fees\.\n3\. Show how and when[^\n]+\n4\. Hold collection on the \$1,000[^\n]+\n5\. Confirm[^\n]+\n\nPlease reply in writing\./);
  assert.match(withAlsoAsk("Dear neighbor,\n\nThe music is loud.\n\nThank you.", ["Could we agree on quiet after 10 pm?"]), /loud\.\n\nI also ask:\n- Could we agree on quiet after 10 pm\?\n\nThank you\./);
  assert.equal(withAlsoAsk("x", []), "x");
  // 问用户的话不许进寄给别人的信
  {
    assert.deepEqual(keepAsks(["What is the name of the HOA and your name?", "What's the name of your association?", "Tell me your unit number.", "Tell me the name of the association's insurer."], ctx), ["Tell me the name of the association's insurer."]);
    // 要全体业主表决的事，记录信自动带上业主名单；他说不要就不带，别的记录信也不带。
    const wrote = async (said: string) => (await talk(undefined, said, { call: script({ tool_calls: [call("draft_letter", { id: "records", facts: { state: "New York", need: ["financial"] } })] }, { content: "Ready." }) }))?.drafts[0].body ?? "";
    const vote = "New York. Our board wants all owners to ratify the 1988 bylaws. I want the records first.";
    assert.match(await wrote(vote), /list of owners/i);
    assert.doesNotMatch(await wrote(`${vote} Leave out the owner list.`), /list of owners/i);
    assert.doesNotMatch(await wrote("New York. I want to see the budget records."), /list of owners/i);
  }
  assert.deepEqual(keepAsks(["What is the HOA's name, so the letter can be finished?", "Confirm in writing who receives and answers owner records requests"], ctx), ["Confirm in writing who receives and answers owner records requests."]);
  const made = await talk(undefined, "Ohio HOA. My roof leaks and the board ignores me", { call: script({ tool_calls: [call("draft_letter", { id: "repair", facts: { state: "Ohio", problem: "roof leak" }, alsoAsk: ["Tell me whether the roof is a common element under the declaration", "Or I will sue you"] })] }, { content: "Ready." }) });
  const d = made?.drafts.find((x) => x.id === "repair");
  assert.deepEqual(d?.alsoAsk, ["Tell me whether the roof is a common element under the declaration."]);
  assert.match(d?.body ?? "", /\d\. Tell me whether the roof is a common element under the declaration\./);
  assert.doesNotMatch(d?.body ?? "", /sue you/);
}
// 董事会要答复业主先装后报的太阳能板（2026-12-23，1u8uyhq）：不写董事求自己董事会的信，先出给业主的答复。
{
  const said = "I'm on the board of an HOA in Colorado. A homeowner in a duplex had solar panels put on the roof without asking us. The association insures the roofs.";
  const made = await talk(undefined, said, { call: script({ tool_calls: [call("draft_letter", { id: "insurance-request", facts: { state: "Colorado" } }), call("draft_letter", { id: "answer-change-request", facts: { state: "Colorado", change: "solar panels", place: "the roof", done: true, shared: true } })] }, { content: "The answer is on your screen." }) });
  assert.deepEqual(made?.drafts.map((x) => x.id), ["answer-change-request"]);
  assert.match(made?.drafts[0].body ?? "", /not asking you to take it down[\s\S]*AGREEMENT ABOUT A CHANGE/);
}
// 围栏是批给前任业主的：它选了“买来就这样”，照原话改成“批准过”（2026-12-23，1vgesik）；贴过来的规则一字不差才印（1vorf0r）。
{
  const said = "My HOA in California gave me a violation for a fence I did not put up. Their own paperwork shows the fence was applied for by the previous owner in 2017, approved and erected in 2017. After two hearings I was told to remove the fence, then asked to submit an architectural application, which was denied.";
  const made = await talk(undefined, said, { call: script({ tool_calls: [call("draft_letter", { id: "violation-response", facts: { state: "California", about: "the patio fence", stance: "before" } })] }, { content: "The reply is on your screen." }) });
  assert.match(made?.drafts[0].body ?? "", /approved this for an earlier owner[\s\S]*Put the order to remove it on hold/);
  const { pastedIn } = await import("./brain");
  assert.equal(pastedIn("The rules: 3.8.1 Patio furniture that is well-maintained, in good condition", "Patio furniture that is well-maintained"), true);
  assert.equal(pastedIn("Patio tables are fine if maintained", "Patio furniture that is well-maintained"), false);
}
// 大门烂了，还没申请，先问什么样的能批（2026-12-23，9m76dd）；过了期限才拒（bitu5x）
{
  const said = "My front door and frame in Mississippi are falling apart. The HOA has a rule that every front door must be the original one. We have not started this process and want to know what they would approve before we pay for an estimate.";
  const made = await talk(undefined, said, { call: script({ tool_calls: [call("draft_letter", { id: "change-request", facts: { change: "exterior", details: "replace my front door and frame", ruleText: "every front door must be the original one", asking: true } })] }, { content: "The letter is on your screen." }) });
  assert.match(made?.drafts[0].body ?? "", /Before I apply or pay[\s\S]*a new one that looks the same/);
  const late = "I submitted my fence application on February 28. The covenants say if it is not approved or disapproved in writing within thirty days it is automatically approved. They denied it on April 4.";
  const two = await talk(undefined, late, { call: script({ tool_calls: [call("draft_letter", { id: "change-request", facts: { change: "fence", applied: "February 28", denied: "April 4", limit: "not approved or disapproved in writing within thirty days, it is automatically approved" } })] }, { content: "The letter is on your screen." }) });
  assert.match(two?.drafts[0].body ?? "", /is 35 days/);
}
// 新房围栏没人答：市里要的信、开发商、去掉“____”（2026-12-23，1ezdxww）
{
  const said = "New construction, the neighborhood isn't finished yet. I want a fence and concrete pads. The city needs a letter from the HOA before it gives a permit. I applied June 27. The CC&Rs say if the Declarant doesn't approve or disapprove within 30 days they are deemed disapproved.";
  const made = await talk(undefined, said, { call: script({ tool_calls: [call("draft_letter", { id: "change-request", facts: { change: "fence", details: "a fence and concrete pads", applied: "June 27", silent: true, limit: "if the Declarant does not approve or disapprove within 30 days they are deemed disapproved (section blank: ____)" } })] }, { content: "Ready." }) });
  const body = made?.drafts.find((x) => x.id === "change-request")?.body ?? "";
  assert.match(body, /^To the Declarant[\s\S]*they give 30 days to decide[\s\S]*permit office/);
  assert.doesNotMatch(body, /____|deemed/);
}
// 给法院的陈述里，编号清单是请法院下的命令：AI 想到的问题不许接进去（2026-12-23 俄勒冈帖）
{
  const made = await talk(undefined, "My Oregon neighbor follows me and threatened me", { call: script({ tool_calls: [call("draft_letter", { id: "harassment-order", facts: { state: "Oregon", incidents: "My neighbor follows me and threatened me" }, alsoAsk: ["What is the full name and address of the neighbor?"] })] }, { content: "Here it is." }) });
  const d = made?.drafts.find((x) => x.id === "harassment-order");
  assert.match(d?.body ?? "", /I ask the court to order this person to:/);
  assert.doesNotMatch(d?.body ?? "", /full name and address/);
}
// 只问街道停车的人，不写“我的房子归不归协会、该不该交会费”（2026-12-23 宾州工作车帖）
{
  const { onlyStreetQuestion } = await import("./brain");
  assert.equal(onlyStreetQuestion("So I parked my truck on the street and got a second violation. The township says our streets are public."), true);
  assert.equal(onlyStreetQuestion("They fine me for parking on the street, but my deed never mentions an HOA"), false);
  const made = await talk(undefined, "My HOA in Pennsylvania fined me for parking on a public street", { call: script({ tool_calls: [call("draft_letter", { id: "authority-request", facts: {} }), call("draft_letter", { id: "street-parking", facts: { state: "Pennsylvania", vehicle: "my truck" } })] }, { content: "Ready." }) });
  assert.deepEqual(made?.drafts.map((x) => x.id), ["street-parking"]);
}
// 只收到通知、已经写了回复：不再写一封罚款异议说同一件事；真罚了款照写（2026-12-23，17t465i）
{
  const reply = call("draft_letter", { id: "violation-response", facts: { state: "Michigan", about: "a sports flag" } });
  const twice = await talk(undefined, "My Michigan condo sent a warning letter about my sports flag", { call: script({ tool_calls: [reply, call("draft_letter", { id: "fine-dispute", facts: { state: "Michigan", noticeOnly: true } })] }, { content: "Ready." }) });
  assert.deepEqual(twice?.drafts.map((x) => x.id), ["violation-response"]);
  const fined = await talk(undefined, "My Michigan condo sent a warning letter about my sports flag and then fined me $50", { call: script({ tool_calls: [reply, call("draft_letter", { id: "fine-dispute", facts: { state: "Michigan", fines: "$50, sports flag" } })] }, { content: "Ready." }) });
  assert.equal(fined?.drafts.length, 2);
}
// 租客（2026-12-23 内华达帖）：不给业主那封“我的房子归不归协会”；罚款信按租客写。
{
  const made = await talk(undefined, "We are renting a house in an HOA in Nevada and got fined for a dying bush", { call: script({ tool_calls: [call("draft_letter", { id: "authority-request", facts: {} }), call("draft_letter", { id: "fine-dispute", facts: { state: "Nevada", fines: "a dying bush" } })] }, { content: "Ready." }) });
  assert.equal(made?.drafts.some((x) => x.id === "authority-request"), false);
  assert.match(made?.drafts.find((x) => x.id === "fine-dispute")?.body ?? "", /I rent this home\. I am not its owner\./);
  // 下一轮浏览器带回来时，这一项还在
  assert.equal(cleanBrainState(JSON.parse(JSON.stringify(made?.state)))?.drafts.find((x) => x.id === "fine-dispute")?.values.renter, true);
}
{
  const { keepAsks } = await import("./also-ask");
  const body = "Please:\n1. Send me an itemized statement for the last 24 months. Show every charge, every payment, and how each payment was applied.\n2. Reverse the late fees.";
  assert.deepEqual(keepAsks(["Provide an itemized statement of every late fee charged, its date and the amount of the payment it was based on.", "Identify the document that governs the auto-draft system and the bank recurring payment."], { said: "", read: "", body }), ["Identify the document that governs the auto-draft system and the bank recurring payment."]);
}
// 加州董事兼秘书：议题被挡，自己就能召集；被请出闭门会要问清（2026-12-23，18df650）
{
  const said = "I'm the Secretary on an HOA board in California. The President refused my two agenda items. At the next meeting she made me leave the executive session so they could discuss me.";
  const made = await talk(undefined, said, { call: script({ tool_calls: [call("draft_letter", { id: "director-record", facts: { state: "California", role: "Secretary", issue: "The President refused my two agenda items", asks: ["vote"] } })] }, { content: "Ready." }) });
  const body = made?.drafts.find((x) => x.id === "director-record")?.body ?? "";
  assert.match(body, /§7211\(a\)\(1\)[\s\S]*I will send the notice for the meeting myself/);
  assert.match(body, /About the closed session I was asked to leave/);
}
// 科罗拉多的少数派董事：给物业的信不冒充董事会；备忘录要那张纸、把话附进会议记录，不说“年会没开法院介入”（2026-12-23，1psig51）
{
  const said = "I'm on the board of a condo association in Colorado. The other board members defer to the manager on everything. The minutes only say I raised concerns. This week the manager emailed that there is suddenly a $25,000 deficit: the insurance line was raised over what we agreed. I asked the board to meet and got no reply.";
  const made = await talk(undefined, said, { call: script({ tool_calls: [call("draft_letter", { id: "director-record", facts: { state: "Colorado", issue: "The insurance line was raised about $25,000 over what we agreed", asks: ["meeting"] } }), call("draft_letter", { id: "board-manager", facts: { kind: "notice", problems: "The insurance line was raised about $25,000" } })] }, { content: "Ready." }) });
  const memo = made?.drafts.find((x) => x.id === "director-record");
  assert.match(memo?.body ?? "", /broker's written quote[\s\S]*Attach this memo to the minutes[\s\S]*§7-128-401\(3\)/);
  assert.doesNotMatch(memo?.body ?? "", /annual meeting/);
  assert.match((await import("../features/registry")).manifestById("director-record")?.second?.(memo?.values as never)?.body ?? "", /enter my dissent/);
  assert.match(made?.drafts.find((x) => x.id === "board-manager")?.body ?? "", /I am writing in that role only/);
}
// 已经付给催收公司（2026-12-23，n4d9x4）：不再请协会找付款、叫停催收，改要两边的结清证明
{
  const said = "Two HOAs billed us in Texas. The second payment did not go through and it went to a collection agency, so I paid the agency. I paid the collection agency the assessment plus their fee.";
  const made = await talk(undefined, said, { call: script({ tool_calls: [call("draft_letter", { id: "account-dispute", facts: { state: "Texas", problems: ["missing", "collection", "fees"], details: "The second payment did not go through and I paid the agency." } })] }, { content: "Ready." }) });
  const d = made?.drafts.find((x) => x.id === "account-dispute");
  assert.match(d?.body ?? "", /my balance is zero/);
  assert.doesNotMatch(d?.body ?? "", /Look for my payment/);
  const { manifestById } = await import("@/lib/fretgone/features/registry");
  assert.match(manifestById("account-dispute")?.second?.(d?.values as never)?.body ?? "", /paid in full and closed/);
}
// 买房文件允许养狗，搬来才说禁养（2026-12-23，1dxv3mp）：代码认出来，并且不再写第二封“规则怎么通过的”
{
  const said = "My mom bought a condo in Arizona a month ago with a small dog. The CC&Rs from before closing say pets are allowed. Now the president says no pets, after an 11 to 9 vote.";
  const made = await talk(undefined, said, { call: script({ tool_calls: [call("draft_letter", { id: "pet-rule", facts: { state: "Arizona", condo: true, pet: "one small dog" } }), call("draft_letter", { id: "rules-vote", facts: { rule: "the no pets rule", problems: ["unrecorded"] } })] }, { content: "Ready." }) });
  assert.deepEqual(made?.drafts.map((x) => x.id), ["pet-rule"]);
  assert.match(made?.drafts[0].body ?? "", /I bought with those documents in hand[\s\S]*§33-1227\(C\)/);
}
// 协会电话里答应赔、他也接受了：不写叫停追责的信，写一封请对方确认的（2026-12-23，1cwvxm7）
{
  const said = "My HOA admitted they cut my internet wire. On a 3-way call the HOA agreed to pay Spectrum for the repair. They said they'll give me 2 months of waived HOA fees. I agreed, I just want my internet back.";
  const no = await talk(undefined, said, { call: script({ tool_calls: [call("draft_letter", { id: "unauthorized-work", facts: { what: "cut the wire" } })] }, { content: "Ready." }) });
  assert.equal(no?.drafts.some((x) => x.id === "unauthorized-work"), false);
  const made = await talk(undefined, said, { call: script({ tool_calls: [call("draft_letter", { id: "confirm-agreement", facts: { agreed: "the association pays Spectrum for the repair\ntwo months of my dues are waived", payee: "Spectrum" } })] }, { content: "Ready." }) });
  assert.match(made?.drafts.find((x) => x.id === "confirm-agreement")?.body ?? "", /- The association pays Spectrum for the repair\.\n- Two months of my dues are waived\./);
}
// 交费日提前、还没人被罚（2026-12-23，1mq4xyu）：只写一封，要的是给每一户一份说清楚的通知
{
  const said = "North Carolina HOA. The $75 has always been due on the 30th. They emailed that it is due the 25th and any payment after that gets a $15 late fee, no notice of a change. Our CC&Rs say 30 days.";
  const made = await talk(undefined, said, { call: script({ tool_calls: [call("draft_letter", { id: "account-dispute", facts: { state: "North Carolina", problems: ["fees"], details: "the due date moved" } }), call("draft_letter", { id: "rules-vote", facts: { state: "North Carolina", problems: ["nonotice"], rule: "The due date for the $75 payment moved from the 30th to the 25th, with a $15 late fee after that" } })] }, { content: "Ready." }) });
  assert.deepEqual(made?.drafts.map((x) => x.id), ["rules-vote"]);
  assert.match(made?.drafts[0].body ?? "", /Send every home one corrected notice/);
}
// 没通过的议案不能当法条引（2026-12-23，1wu0ry6）
assert.ok(isBill("https://www.scstatehouse.gov/sess109_1991-1992/bills/3788.htm") && isBill("https://billstatus.ls.state.ms.us/documents/2011/html/HB/1300-1399/HB1366IN.htm"));
assert.ok(!isBill("https://mca.legmt.gov/bills/mca/title_0350/chapter_0020/part_0050/section_0200/0350-0020-0050-0200.html") && !isBill("https://www.scstatehouse.gov/Archives/CodeofLaws2024/t33c031"));
// 堪萨斯：2011 年前设立的小区也适用（58-4606(a)），现查结果里固定带上原句。
assert.match(withScope("KS", [{ url: "u", text: "t" }])[0].text, /created in this state before the effective date of this act/);
assert.equal(withScope("GA", [{ url: "u", text: "t" }]).length, 1);
// 得州第 204 章只限部分县：条文带着适用范围走，回话引了却没说限县就补一句（1so96i9）
{
  const [a, b] = withScope("TX", [{ url: "https://statutes.capitol.texas.gov/Docs/PR/htm/PR.204.htm", text: "Sec. 204.010. POWERS OF PROPERTY OWNERS' ASSOCIATION." }, { url: "https://statutes.capitol.texas.gov/Docs/PR/htm/PR.202.htm", text: "Sec. 202.006." }]);
  assert.match(a.text, /^Tex\. Prop\. Code §204\.002\(a\)[\s\S]*3\.3 million[\s\S]*Sec\. 204\.010/);
  assert.equal(b.text, "Sec. 202.006.");
  assert.match(countyFooter("Under Tex. Prop. Code §204.010(a)(6), the association may regulate mailboxes."), /applies only in some counties/);
  assert.equal(countyFooter("In Harris County, §204.010 lets the association regulate mailboxes."), "In Harris County, §204.010 lets the association regulate mailboxes.");
  assert.equal(countyFooter("Under §202.006 it must be filed."), "Under §202.006 it must be filed.");
}
assert.equal(withScope("KS", []).length, 0);
// 北卡：1999 年前设立的小区，法定人数减半那一条（47F-3-109）不在适用清单里。
assert.match(withScope("NC", [{ url: "u", text: "t" }])[0].text, /before January 1, 1999/);
assert.doesNotMatch(withScope("NC", [{ url: "u", text: "t" }])[0].text, /47F-3-109/);
assert.match(withScope("NH", [{ url: "u", text: "RSA 356-B:40, II-a says an officer shall not directly receive any salary" }])[0].text, /any member of the board of directors/);
assert.equal(withScope("NH", [{ url: "u", text: "RSA 356-B:40-a management" }]).length, 1);
// 没人肯接、任期满才走（2026-12-23，1wu0ry6）：不替他当场辞职，招人的信不等“还剩几位董事”
{
  const said = "I'm the treasurer of an HOA in South Carolina and really the only board member who does anything. Nobody will volunteer. My term ends next year and I'm not running again.";
  const made = await talk(undefined, said, { call: script({ tool_calls: [call("draft_letter", { id: "board-role", facts: { mode: "leave", role: "treasurer" } }), call("draft_letter", { id: "board-seats", facts: { who: "director", state: "South Carolina", leaving: "when my term ends next year", money: "each home needs about $100 more in 2028" } })] }, { content: "Ready." }) });
  assert.deepEqual(made?.drafts.map((x) => x.id), ["board-seats"]);
  assert.match(made?.drafts[0].body ?? "", /I am leaving the board when my term ends next year\.[\s\S]*1\. A board seat/);
  const bye = await talk(undefined, "I'm on the board in Ohio. I want to resign when my term ends in May 2027.", { call: script({ tool_calls: [call("draft_letter", { id: "board-role", facts: { mode: "leave" } })] }, { content: "Ready." }) });
  assert.match(bye?.drafts[0].body ?? "", /resignation as of that day/);
}
// 修喷淋前要大家搬空储物笼，租客一只手臂还没好（2026-12-23，q89jtk）：不写成残疾通融，写请协会统一安排，另一封给租赁公司
{
  const said = "I rent a condo on the 4th floor through a property management company. The HOA is updating the sprinkler system and about 50 of us have to empty our storage lockers. I can't use one arm until it heals.";
  const made = await talk(undefined, said, { call: script({ tool_calls: [call("draft_letter", { id: "change-request", facts: { change: "service", disability: true } })] }, { tool_calls: [call("draft_letter", { id: "entry-notice", facts: { kind: "planned", where: "my storage locker", help: "I cannot use one arm until it heals" } })] }, { content: "Ready." }) });
  assert.deepEqual(made?.drafts.map((x) => x.id), ["entry-notice"]);
  assert.match(made?.drafts[0].body ?? "", /what really has to be clear[\s\S]*one locked place/);
  assert.equal(made?.drafts[0].values.rents, true);
}
// 替楼上邻居问轮椅能不能放楼下（2026-12-23，1la2iwr）：写成替她开口，先有一张问她的条子
{
  const { manifestById } = await import("@/lib/fretgone/features/registry");
  const said = "Illinois condo. My neighbor is close to 70 and lives with her 100 year old mother. She carries the wheelchair up the stairs every day. There is an empty alcove, completely out of the way. Can she leave the wheelchair downstairs?";
  const made = await talk(undefined, said, { call: script({ tool_calls: [call("draft_letter", { id: "change-request", facts: { state: "Illinois", change: "service", person: "my neighbor's mother", details: "leave the wheelchair in the empty alcove next to the stairs" } })] }, { content: "Ready." }) });
  assert.match(made?.drafts[0].body ?? "", /my neighbor's mother needs[\s\S]*with their permission[\s\S]*ask the fire department/);
  assert.match(manifestById("change-request")?.second?.(made?.drafts[0].values as never)?.body ?? "", /I will not send anything unless you say yes/);
}
// 搬走的人留着泳池钥匙（2026-12-23，1lnss16）：写给管泳池的董事会，换锁的报价不能写成门禁卡的
{
  const said = "I'm a director in Kansas. We share a pool with the HOA next door. A family that moved away kept their key and others who don't pay use it. They say rekeying costs $5,600. I want fobs.";
  const made = await talk(undefined, said, { call: script({ tool_calls: [call("draft_letter", { id: "board-proposal", facts: { proposal: "electronic fobs" } })] }, { tool_calls: [call("draft_letter", { id: "pool-keys", facts: { place: "the pool", left: "a family that moved away kept its key", quote: "$5,600 to rekey the gate", idea: "fobs", shared: true } })] }, { content: "Ready." }) });
  assert.deepEqual(made?.drafts.map((x) => x.id), ["pool-keys"]);
  assert.match(made?.drafts[0].body ?? "", /same kind of key: the written quote \(the figure I was given: \$5,600 to rekey the gate\)/);
}
// 会费包的草坪养护被邻居叫停（2026-12-23，153dcfd）：不写成报修；认了要冲洗外墙的那封也不再要证据和听证
{
  const said = "I got a notice that my siding is dirty. I'll wash it. But our dues pay for full lawn care and my lawn is nothing but clover, because a neighbor with an allergy told the crew to stop.";
  const made = await talk(undefined, said, { call: script({ tool_calls: [call("draft_letter", { id: "repair", facts: { state: "Maryland", problem: "the lawn is not getting its fertilizer" } }), call("draft_letter", { id: "violation-response", facts: { state: "Maryland", about: "the dirty siding", stance: "time", side: "I agree it needs washing and I will do it." } })] }, { tool_calls: [call("draft_letter", { id: "paid-service", facts: { service: "full lawn care", stopped: "a neighbor with an allergy told the crew to stop", health: true } })] }, { content: "Ready." }) });
  assert.deepEqual(made?.drafts.map((x) => x.id).sort(), ["paid-service", "violation-response"]);
  const notice = made?.drafts.find((x) => x.id === "violation-response")?.body ?? "";
  assert(!/evidence|depository/.test(notice) && /no fine if it is done by then/.test(notice), notice);
}
// 罚了很多户、章程没给权力（2026-12-23，1xll4hi）：自己没被罚，也替大家问清
{
  const said = "Illinois HOA, 800 homes, about $70k a year. The board adopted a manual of rules and other owners are getting fined daily. I haven't been fined. Our covenant does not give them any power to fine anyone.";
  const made = await talk(undefined, said, { call: script({ tool_calls: [call("draft_letter", { id: "rules-vote", facts: { state: "Illinois", rule: "the manual of rules" } }), call("draft_letter", { id: "fine-dispute", facts: { state: "Illinois", fines: "daily fines" } })] }, { tool_calls: [call("draft_letter", { id: "fines-for-all", facts: { state: "Illinois", rules: "the manual of rules", budget: "about $70,000" } })] }, { content: "Ready." }) });
  assert.deepEqual(made?.drafts.map((x) => x.id), ["fines-for-all"]);
  assert.match(made?.drafts[0].body ?? "", /1-75\(a\) exempts/);
}
// 不许在人行道遛狗（2026-12-23）：它填成“投诉”，代码改回“在哪里遛狗”
{
  const made = await talk(undefined, "New Jersey condo. The HOA says dogs can't be walked on the sidewalk, only on the driveway where cars pass", { call: script({ tool_calls: [call("draft_letter", { id: "pet-rule", facts: { state: "New Jersey", condo: true, issue: "complaint", where: "the sidewalks" } })] }, { content: "Ready." }) });
  assert.match(made?.drafts.find((x) => x.id === "pet-rule")?.body ?? "", /walk their dogs on the sidewalks[\s\S]*§46:8B-6/);
}
// 欠费的业主提醒过也不回：直接出第二封正式通知，三条出路后面不接别的追问（2026-12-23，14shrmz）
{
  const said = "I'm a trustee of a 3-unit condo in Boston. One owner owes $6,806.48. We offered installments and she doesn't answer anything.";
  const made = await talk(undefined, said, { call: script({ tool_calls: [call("draft_letter", { id: "board-dues-notice", facts: { amount: "$6,806.48", state: "Massachusetts", condo: true }, alsoAsk: ["Which bank do you use?"] })] }, { content: "Ready." }) });
  const d = made?.drafts.find((x) => x.id === "board-dues-notice");
  assert.equal(d?.values.stage, "second");
  assert.match(d?.body ?? "", /Second notice: unpaid assessments[\s\S]*\$6,806\.48 unpaid\.[\s\S]*2\. Ask for a payment plan/);
  assert.doesNotMatch(d?.body ?? "", /Which bank|sixty|This notice is given under/);
}
// 自己签的回收公司，董事会要退掉：问哪一条管得到自己家，并给公司一封要团体价的信（2026-12-23，1atib6i）
{
  const said = "Ohio condo. Some of us signed up on our own with a different company for trash and recycling. The board is pressuring us to cancel and use the existing trash vendor.";
  const made = await talk(undefined, said, { call: script({ tool_calls: [call("draft_letter", { id: "rules-vote", facts: { state: "Ohio", condo: true, problems: ["unclear"], rule: "we must cancel our own trash company" } })] }, { content: "Ready." }) });
  const d = made?.drafts.find((x) => x.id === "rules-vote");
  assert.equal(d?.values.service, true);
  assert.match(d?.body ?? "", /stops an owner from choosing and paying a company[\s\S]*§5311\.081/);
}
// 协会剪走 Spectrum 的线：信里点出那家公司，并有写给它的第二封（2026-12-23，1cuqgx4）
{
  const said = "The HOA had someone get on our roof and cut our Spectrum internet wire, and they took it. New wire goes in Monday.";
  const made = await talk(undefined, said, { call: script({ tool_calls: [call("draft_letter", { id: "unauthorized-work", facts: { what: "cut and took the internet wire", where: "our roof", newLine: "Monday" } })] }, { content: "Ready." }) });
  const d = made?.drafts.find((x) => x.id === "unauthorized-work");
  assert.match(d?.body ?? "", /belongs to Spectrum[^\n]*installed on Monday/);
  const { manifestById } = await import("@/lib/fretgone/features/registry");
  assert.match(manifestById("unauthorized-work")?.second?.(d?.values as never)?.body ?? "", /^To Spectrum\n/);
}
// 三户公寓，一户不回话：全体通知之外另写一封给他；董事会写给全体业主的信不接“请书面确认章程哪一条”（2026-12-23，13or285）
{
  const said = "3-unit condo near Boston. The roof leaks. The third owner balked at the cost and now won't talk at all.";
  const made = await talk(undefined, said, { call: script({ tool_calls: [call("draft_letter", { id: "special-assessment-vote", facts: { state: "Massachusetts", condo: true, project: "the shared roof" }, alsoAsk: ["Confirm in writing which bylaw allows this."] })] }, { content: "Ready." }) });
  const d = made?.drafts.find((x) => x.id === "special-assessment-vote");
  assert.equal(d?.values.quiet, true);
  assert.doesNotMatch(d?.body ?? "", /Confirm in writing|\$0/);
  const { manifestById } = await import("@/lib/fretgone/features/registry");
  assert.match(manifestById("special-assessment-vote")?.second?.(d?.values as never)?.body ?? "", /Send a contractor you trust/);
}
// 董事会要出租的业主押一个月租金：不知道州也写得出，并有写给其他业主的第二封（2026-12-23，jvkswg）
{
  const said = "Our condo board passed a motion that owners who lease their units must give the association a deposit equal to one month's rent. We get it back only when we move in or sell.";
  const made = await talk(undefined, said, { call: script({ tool_calls: [call("draft_letter", { id: "rental-request", facts: { place: "The board wants a deposit from owners who lease" } })] }, { content: "Ready." }) });
  const d = made?.drafts.find((x) => x.id === "rental-request");
  assert.match(d?.body ?? "", /a deposit equal to one month's rent\.[\s\S]*which account it is held in/);
  assert.doesNotMatch(d?.body ?? "", /waiting list/);
  assert.deepEqual(d?.missing, []);
  const { manifestById } = await import("@/lib/fretgone/features/registry");
  assert.match(manifestById("rental-request")?.second?.(d?.values as never)?.body ?? "", /^Dear neighbors[\s\S]*no deposit, with the owner billed/);
}
// “我交 $93，多数人交 $83”不是涨价（2026-12-23，zljky4）
{
  const said = "Oregon. I pay $93 a month, most pay $83. The reserve was $46,000 in 2021 and is over $100,000 now. I can't follow the budget.";
  const made = await talk(undefined, said, { call: script({ tool_calls: [call("draft_letter", { id: "assessment-increase", facts: { state: "Oregon", kind: "regular", oldAmount: "$83", newAmount: "$93", period: "a month" } })] }, { content: "Ready." }) });
  const d = made?.drafts.find((x) => x.id === "assessment-increase");
  assert.match(d?.body ?? "", /how the reserve is shown in our budget/);
  assert.doesNotMatch(d?.body ?? "", /increase|12%|\$83/);
}
// 批过的阳台纱窗：请协会确认，不重审；AI 换个说法又问的两件不接，承包商那一问留下（2026-12-23，10lyef3）
{
  const said = "Florida condo. In 2019 the HOA approved my porch screen in writing. The new board wants a new request and will not give me the specifications. They say I need a contractor.";
  const alsoAsk = ["Confirm in writing whether the 2019 approval for this porch screen is still valid, and if not, the specific reason and the rule it relies on.", "Provide in writing the specifications and procedures the rules cite for screen enclosures, and say where they are published.", "Identify the provision that requires a contractor rather than owner installation."];
  const made = await talk(undefined, said, { call: script({ tool_calls: [call("draft_letter", { id: "change-request", facts: { state: "Florida", change: "screens", details: "a screen on my porch", approval: "2019", noStandards: true }, alsoAsk })] }, { content: "Ready." }) });
  const d = made?.drafts.find((x) => x.id === "change-request");
  assert.deepEqual(d?.alsoAsk, [alsoAsk[2]]);
  assert.match(d?.body ?? "", /confirm its approval of a porch or patio screen/);
}
// 罚款已经开出来：信里请免掉、先挂起，不写“请别罚我”（2026-12-23，inrqty）
{
  const said = "Condo. Letter 2 was a $50 fine for sandbags, feeding wildlife and a dog leashed outside. I don't feed wildlife. I fixed the sandbag.";
  const made = await talk(undefined, said, { call: script({ tool_calls: [call("draft_letter", { id: "violation-response", facts: { about: "sandbags, feeding wildlife and a dog leashed outside", stance: "disagree", side: "I don't feed wildlife. I fixed the sandbag." } })] }, { content: "Ready." }) });
  const body = made?.drafts.find((x) => x.id === "violation-response")?.body ?? "";
  assert.match(body, /Waive the \$50 fine[\s\S]*hold the \$50 fine/);
  assert.doesNotMatch(body, /do not believe I have broken|do not fine me/);
}
// 查不到登记的协会：不写“从没成立过”，不按公司法要记录，另有一封给邻居（2026-12-23，14wwzv0）
{
  const said = "I can't find the HOA on the state's business website. The recorded document only has building restrictions. I wrote the dues check for $50 to the HOA's name.";
  const made = await talk(undefined, said, { call: script({ tool_calls: [call("draft_letter", { id: "authority-request", facts: { informal: true, amount: "$50" } }), call("draft_letter", { id: "records", facts: { state: "Michigan", which: "the articles" } })] }, { content: "Ready." }) });
  const d = made?.drafts.find((x) => x.id === "authority-request");
  assert.match(d?.body ?? "", /did not find it[\s\S]*good neighbors/);
  assert.doesNotMatch(d?.body ?? "", /ever set up/);
  assert.equal(made?.drafts.some((x) => x.id === "records"), false);
}
// 几户邻居后来自己成立的协会：不写“请改车辆规矩”，通知在“凭什么管我”那封里争，另有一封给每一户（2026-12-23，wh8w0q）
{
  const said = "I have owned my house for 25 years and there was never any HOA here. In 2019 a few neighbors set one up as a nonprofit. Nobody voted for the board. They want $700 from every home and threaten fines over my boat, which has been in my driveway for 13 years.";
  const cart = async () => ({ ok: true, ids: ["vehicle-rule"], usd: 0, top: "vehicle-rule" });
  const plain = await talk(undefined, said, { pick: cart as never, engine: (async () => ({ text: "Ask first.", usd: 0 })) as never });
  assert.deepEqual(plain?.offers?.map((o) => o.id), ["authority-request"]);
  const made = await talk(undefined, said, { call: script({ tool_calls: [call("draft_letter", { id: "vehicle-rule", facts: { kind: "boat", vehicle: "boat" } }), call("draft_letter", { id: "authority-request", facts: { amount: "$700", rule: "a boat in my driveway", since: "13 years" } })] }, { content: "Ready." }) });
  assert.equal(made?.drafts.some((x) => x.id === "vehicle-rule"), false);
  assert.match(made?.drafts.find((x) => x.id === "authority-request")?.body ?? "", /notice about a boat in my driveway[\s\S]*elected them/);
  assert.match((await import("../features/registry")).manifestById("authority-request")?.second?.(made?.drafts.find((x) => x.id === "authority-request")?.values as never)?.body ?? "", /To the other owners in our neighborhood/);
}
// 买房时给的文件里没有这条规矩：问出处和登记号，另有一封给过户公司（2026-12-23，wrjehy）
{
  const said = "I bought my house in Florida in January 2021. The manager gave me one 36-page document from 2000. The HOA is now trying to enforce restrictions that were not contained in the document I was given, like where garbage cans go.";
  const made = await talk(undefined, said, { call: script({ tool_calls: [call("draft_letter", { id: "rules-vote", facts: { state: "Florida", problems: ["unclear"], rule: "where garbage cans are kept" } })] }, { content: "Ready." }) });
  const d = made?.drafts.find((x) => x.id === "rules-vote");
  assert.match(d?.body ?? "", /not in those documents: where garbage cans are kept[\s\S]*one complete set/);
  assert.match((await import("../features/registry")).manifestById("rules-vote")?.second?.(d?.values as never)?.body ?? "", /handled the closing/);
}
// 还没成交的买家担心储备金：不写“我是业主”的查账信，改问协会，另请经纪人延期（2026-12-23，1dvnhi5）
{
  const said = "I'm under contract to buy a condo in Colorado and have until tomorrow to get my earnest money back. The 2017 reserve study shows $2M; at the end of 2023 the reserve fund was $286K.";
  const cart = async () => ({ ok: true, ids: ["reserve-study", "records"], usd: 0, top: "reserve-study" });
  const plain = await talk(undefined, said, { pick: cart as never, engine: (async () => ({ text: "Ask first.", usd: 0 })) as never });
  assert.deepEqual(plain?.offers?.map((o) => o.id), ["before-you-buy"]);
  const made = await talk(undefined, said, { call: script({ tool_calls: [call("draft_letter", { id: "records", facts: { state: "Colorado", need: ["financial"] } })] }, { content: "Ready." }) });
  assert.deepEqual(made?.drafts.map((d) => d.id), ["before-you-buy"]);
  assert.equal(made?.drafts[0]?.values.stage, "contract");
  assert.match(made?.drafts[0]?.body ?? "", /What is in the reserve fund today/);
  assert.doesNotMatch(made?.drafts[0]?.body ?? "", /I am an owner/);
}
// AI 归纳的经过被拦掉时，用他自己的原话补；被起诉要出期限提醒；要的是儿子的病历（2026-12-23，1jlftp9）
{
  const said = "Oklahoma condo. They placed a lien on my condo and are suing me for $6k. In November it was only $3,900. They fined me for having 4 dogs, which I don't. They also want my son's medical records.";
  const made = await talk(undefined, said, { call: script({ tool_calls: [call("draft_letter", { id: "account-dispute", facts: { state: "Oklahoma" } }), call("draft_letter", { id: "violation-response", facts: { state: "Oklahoma" } }), call("draft_letter", { id: "change-request", facts: { state: "Oklahoma", change: "other", disability: true } })] }, { content: "Ready." }) });
  const body = (id: string) => made?.drafts.find((x) => x.id === id)?.body ?? "";
  assert.match(body("account-dispute"), /The association placed a lien on my condo and is suing me for \$6k\. In November it was only \$3,900\.[\s\S]*A court case has been filed/);
  assert.match(body("violation-response"), /The association fined me for having 4 dogs/);
  assert.match(body("change-request"), /my son's medical records/);
  assert.equal(made?.drafts.find((x) => x.id === "change-request")?.subject, "Your request for medical records");
}
// “全部帮我办”时，排第一的罢免页由代码备好并点名；没说全办就不动（2026-12-23，13ll87n）
{
  const cart = async () => ({ ok: true, ids: ["petition", "records"], usd: 0, top: "petition" });
  const reply = async () => ({ text: "Both letters are ready to review.", usd: 0 });
  const said = "New Mexico condo. Over half the owners signed a petition for the president to step down, and the vote was cancelled for lack of quorum.";
  const run = (text: string) => talk(undefined, text, { pick: cart as never, engine: reply as never });
  const all = await run(`${said} Handle all of it.`);
  assert.equal(all?.drafts.find((d) => d.id === "petition")?.values.mode, "remove");
  assert.equal(all?.drafts.find((d) => d.id === "petition")?.values.state, "New Mexico");
  assert.match(all?.text ?? "", /The step that decides this is also below[^\n]*Remove directors or call a vote\./);
  assert.equal(all?.offers?.some((o) => o.id === "petition"), false);
  assert.equal((await run(said))?.drafts.length, 0);
}
// 年会要到了、五个人已经报名：信不说“来不及报名”，备好的是赢下选举那一页（2026-12-23，si745k）
{
  const said = "Florida HOA. We want to vote out the whole board at the annual meeting on March 3. Five candidates already turned in their forms and we are collecting proxies. Ballots will be mailed February 21. Quorum is 30 percent.";
  const made = await talk(undefined, said, { call: script({ tool_calls: [call("draft_letter", { id: "board-election", facts: { state: "Florida", kind: "hoa", problems: ["late", "nomination"] } })] }, { content: "Ready." }) });
  const body = made?.drafts.find((x) => x.id === "board-election")?.body ?? "";
  assert.match(body, /Owners have signed up to run/);
  assert.doesNotMatch(body, /little real chance|not given a fair way/);
  const all = await talk(undefined, `${said} Handle all of it.`, { pick: (async () => ({ ok: true, ids: ["petition"], usd: 0, top: "petition" })) as never, engine: (async () => ({ text: "Ready.", usd: 0 })) as never });
  const v = all?.drafts.find((d) => d.id === "petition")?.values;
  assert.deepEqual([v?.mode, v?.meetingDate, v?.quorum], ["election", "March 3", "30"]);
}
// 得州水压帖（2026-12-23）：活在别人院子里，不写停工信；报修信要量水压、查阀门；“Unknown” 不进信；换了说法的重复请求不收；不相干的条文不附。
{
  const said = "Texas house. The HOA had some guys digging in someone's yard. Now my water pressure is very low and upstairs is just a trickle.";
  const made = await talk(undefined, said, { call: script({ tool_calls: [call("draft_letter", { id: "unauthorized-work", facts: { state: "Texas", what: "digging" } }), call("draft_letter", { id: "repair", facts: { state: "Texas", problem: "very low water pressure", history: "Unknown; they said they were fixing it" } })] }, { content: "Ready." }) });
  assert.equal(made?.drafts.some((x) => x.id === "unauthorized-work"), false);
  const body = made?.drafts.find((x) => x.id === "repair")?.body ?? "";
  assert.match(body, /This is urgent\./);
  assert.match(body, /measure the pressure at an outside tap/);
  assert.doesNotMatch(body, /Unknown/);
  const { saysUnknown } = await import("./brain");
  assert.equal(saysUnknown("Unknown; the association said so"), true);
  assert.equal(saysUnknown("Unknown men entered my unit"), false);
  const { keepAsks } = await import("./also-ask");
  const letter = "Please:\n1. Tell me whether the board decided on this, at which meeting.\n2. Name one person I should deal with.\n3. The written authority for this work.\n4. Who will pay to repair the damage.";
  assert.deepEqual(keepAsks(["Did the board vote or approve the statement about my home?", "Who is the one written contact the board will use with me?", "Who authorized the people who dug in the yard?", "Who will pay for restoring the yard and the lost water?", "Did the board get a permit from the city for the digging?"], { said, read: "", body: letter }), ["Did the board get a permit from the city for the digging?"]);
  const { offTopic } = await import("./law-search");
  const fines = 'The statute I am relying on (209.0051): "The board may not, unless done in an open meeting, consider or vote on: (1) fines;"';
  assert.equal(offTopic(fines, "They threatened me by email. My house is fine."), true);
  assert.equal(offTopic(fines, "They fined me $50"), false);
  assert.equal(offTopic('x: "The board shall answer within ten days."', "They ignore me"), false);
  // 1fsl4a0：申请被拒，后面接了一条讲“被指控的业主”听证的法。
  const charged = 'The statute I am relying on (§ 47F-3-107.1): "The lot owner charged shall be given notice of the charge, opportunity to be heard and to present evidence, and notice of the decision."';
  assert.equal(offTopic(charged, "They denied our metal shop but others have one"), true);
  assert.equal(offTopic(charged, "They fined me without a hearing"), false);
  const { withAlsoAsk } = await import("./also-ask");
  assert.match(withAlsoAsk("Please:\n1. Send me the rule.", ["Why was our shop denied when other homes have one?"]), /2\. Why was our shop denied when other homes have one\?/);
  assert.match(withAlsoAsk("Please:\n1. Send me the rule.", ["Which section requires a match, and does it name the materials?"]), /2\. Which section requires a match, and does it name the materials\?/);
}
// 主席自己要收钱当物业（2026-12-23，evmgzz）：写表决前要谈好的几件事，不问“有没有利益关系”
{
  const made = await talk(undefined, "Illinois condo, 7 units. The president proposes we drop the management company and he takes over everything. We'd pay $250.", { call: script({ tool_calls: [call("draft_letter", { id: "conflict-notice", facts: { state: "Illinois", condo: true, connection: "the president would do the work himself" } })] }, { content: "Ready." }) });
  const d = made?.drafts.find((x) => x.id === "conflict-notice");
  assert.match(d?.body ?? "", /at least two other quotes[\s\S]*second owner approving each payment/);
  assert.equal(d?.subject, "Before we vote: a board member as paid manager");
}
{
  const { billedForOtherUnit } = await import("./brain");
  assert.equal(billedForOtherUnit("The HOA is repairing the downstairs unit and will bill me for my heater's share"), true);
  assert.equal(billedForOtherUnit("The HOA charged me $400 for a gate my car hit"), false);
  assert.equal(billedForOtherUnit("Water from my unit reached the unit below"), false);
  const { paidAfterSale } = await import("./brain");
  assert.equal(paidAfterSale("My husband and I sold our house a month ago. We forgot one auto-pay, so they got $150 in dues. Will they refund it?"), true);
  assert.equal(paidAfterSale("We are selling our house and the HOA added a $900 charge at closing"), false);
  assert.equal(paidAfterSale("The HOA sold the house next door and will not refund my overpayment"), false);
}

{
  const { collectorWrote } = await import("./brain");
  assert.equal(collectorWrote("The association attorney just sent me a demand letter saying I owe $2,130"), true);
  assert.equal(collectorWrote("I got a collection letter from a law firm"), true);
  assert.equal(collectorWrote("I am thinking of hiring a lawyer about my late fees"), false);
  const { MANIFESTS } = await import("../features/defs");
  const m = MANIFESTS.find((x) => x.id === "account-dispute")!;
  const two = m.second?.({ state: "Connecticut", problems: ["fees", "collection"], details: "The attorney says I owe $2,130" });
  assert.match(two?.body ?? "", /I dispute this debt and request verification under 15 U\.S\.C\. §1692g\(b\)/);
  assert.equal(m.second?.({ state: "Connecticut", problems: ["fees"], details: "x" }), null);
  assert.equal(m.second?.({ state: "Connecticut", problems: ["collection"], sendTo: "collector", details: "x" }), null);
}
{
  const { alsoReady } = await import("./brain");
  const d = (id: string, title: string, subject: string, body = "x") => ({ id, title, subject, body, missing: [] as string[] });
  const four = [d("reserve-study", "The board will not plan for big repairs", "Request: the reserve study, funding plan and budget"), d("records", "Get HOA financial records", "HOA records request"), d("petition", "Remove directors or call a vote", "", "")];
  assert.equal(alsoReady("The reserve study letter is ready on screen.", four), "Also ready below: Get HOA financial records. Also below, to open when you are ready: Remove directors or call a vote.");
  assert.equal(alsoReady("The reserve letter, the records request and the page to remove directors are ready.", four), "");
  assert.equal(alsoReady("Your letter is ready.", four.slice(0, 1)), "");
  assert.equal(alsoReady("They are all on your screen.", four), "");
}
// 2026-12-23 读帖 x4kyaz：业主会人数不够，董事会说自己可以定，问归谁定，另给全体业主一封凑人数
{
  const said = "I'm in a condo in Washington state. At our annual meeting there was no quorum. The board says they can just pass the new rules and the budget on their own.";
  const made = await talk(undefined, said, { call: script({ tool_calls: [call("draft_letter", { id: "rules-vote", facts: { state: "Washington", condo: true, problems: ["novote"], rule: "the new rules and the budget" } })] }, { content: "Ready." }) });
  const d = made?.drafts.find((x) => x.id === "rules-vote");
  assert.match(d?.body ?? "", /who decides it: the owners or the board/);
  assert.match((await import("../features/registry")).manifestById("rules-vote")?.second?.(d?.values as never)?.body ?? "", /Too few of us came/);
}
// 2026-12-23 读帖 x84y4t：协会早解散了，旧会员每月向县里投诉：信写给县里，不写给不存在的董事会
{
  const said = "We had an HOA until 6 years ago, when 75% of the owners dissolved it. Now a few old members keep complaining to the county about me and my trailers. A dozen other homes get notices of the complaints too. I'm not in violation.";
  const made = await talk(undefined, said, { call: script({ tool_calls: [call("draft_letter", { id: "violation-response", facts: { side: "not in violation" } })] }, { tool_calls: [call("draft_letter", { id: "county-complaints", facts: { about: "my trailers", clean: true } })] }, { content: "Ready." }) });
  assert.deepEqual(made?.drafts.map((x) => x.id), ["county-complaints"]);
  assert.match(made?.drafts[0]?.body ?? "", /written result|the result/);
  assert.equal(made?.drafts[0]?.values.exHoa, true);
}
// 2026-12-23 读帖 x8b8ar：问用户的话不进信；对方只是会员的，不写“一位董事”那封
{
  const { keepAsks } = await import("./also-ask");
  assert.deepEqual(keepAsks(["Which state is your home in?", "What state is the property in?", "Tell me which section allows this charge on my lot."], { said: "", read: "", body: "1. A copy of the declaration." }), ["Tell me which section allows this charge on my lot."]);
  const { onlyMember } = await import("./brain");
  assert.equal(onlyMember("An HOA that isn't in my deed. On Sunday one of their members came onto my property and argued with me."), true);
  assert.equal(onlyMember("One of the board members came to my house and yelled."), false);
  assert.equal(onlyMember("The president screamed at one of the members."), false);
}
// 2026-12-23 读帖 k6a5z2、1qzue6i：信里已经要“哪一条，没有就书面确认”，补问又来一遍
{
  const { keepAsks } = await import("./also-ask");
  const { MANIFESTS } = await import("../features/defs");
  const body = String(MANIFESTS.find((m) => m.id === "rules-vote")?.letter({ state: "North Carolina", problems: ["told"], rule: "no trash cans in view" }));
  assert.deepEqual(keepAsks(["Name the exact provision in the governing documents that requires screening trash cans, or confirm in writing that there is none.", "Tell me who carried out the October inspection."], { said: "", read: "", body }), ["Tell me who carried out the October inspection."]);
}
// 2026-12-23 亚利桑那街道停车帖：没提过听证，信里却写“没有给我听证”；补问的“Whether…”单独成句读不通
{
  const { hearingRefused } = await import("./brain");
  assert.equal(hearingRefused("Their lawyer sent a cease and desist and a fine for a trailer on the city street"), false);
  assert.equal(hearingRefused("I got a hearing notice for May 4"), false);
  assert.equal(hearingRefused("They fined me without a hearing"), true);
  assert.equal(hearingRefused("The board won’t give me a hearing"), true);
  assert.equal(hearingRefused("协会没有给我听证就罚了"), true);
  const said = "Arizona HOA. Their lawyer sent me a letter: $100 fine for my brother's trailer parked on the city street";
  const made = await talk(undefined, said, { call: script({ tool_calls: [call("draft_letter", { id: "fine-dispute", facts: { state: "Arizona", fines: "$100, my brother's trailer parked on the city street", hearing: "refused" } }), call("draft_letter", { id: "street-parking", facts: { state: "Arizona", vehicle: "my brother's trailer" } })] }, { content: "Ready." }) });
  const of = (id: string) => made?.drafts.find((x) => x.id === id);
  assert.doesNotMatch(of("fine-dispute")?.body ?? "", /I have not been given a hearing/);
  assert.match(of("fine-dispute")?.body ?? "", /§33-1818/);
  assert.match(of("street-parking")?.body ?? "", /and to the association's attorney/);
  const { withAlsoAsk } = await import("./also-ask");
  assert.match(withAlsoAsk("Please:\n1. Send me the rule.", ["When will the work be finished?"]), /2\. When will the work be finished\?/);
  assert.match(withAlsoAsk("Please:\n1. Send me the rule.", ["Whether the street is public."]), /2\. Tell me whether the street is public\./);
  assert.match(withAlsoAsk("Please:\n1. Take a vote on it.", ["The last day of the current contract.", "A copy of the contract."]), /2\. Tell me the last day of the current contract\.\n3\. Send me a copy of the contract\./);
  assert.match(withAlsoAsk("Please send me:\n1. The rule.", ["Whether the street is public."]), /2\. Whether the street is public\./);
}
// 二十来年没有年会的老小区，没说州（2026-12-23，s4nbwy）：信照样写出来，说过的毛病都在，AI 一项没勾也补上。
{
  const said = "In all my years here there has never been an annual meeting or an election that I know of. The CC&Rs say nothing about fines or any penalty for violations, but neighbors got liens.";
  const made = await talk(undefined, said, { call: script({ tool_calls: [call("draft_letter", { id: "open-meetings", facts: {} })] }, { content: "The letter is on your screen." }) });
  const d = made?.drafts.find((x) => x.id === "open-meetings");
  assert.deepEqual(d?.missing, []);
  assert.match(d?.body ?? "", /date of the next annual owners' meeting[\s\S]*The provision, with its wording/);
}
// 新董事会在想怎么换管理公司，没表决（2026-12-23，1kgy1yi）：不写不续约通知，先要合同和账，另一份问题发给每家公司。
{
  const said = "I'm on a new condo board in Nevada. We still use the builder's management company and our manager left. How do we pick a new company and switch smoothly?";
  const made = await talk(undefined, said, { call: script({ tool_calls: [call("draft_letter", { id: "board-manager", facts: { kind: "nonrenew", state: "Nevada", condo: true, builderSigned: true } })] }, { content: "The letter is on your screen." }) });
  const d = made?.drafts.find((x) => x.id === "board-manager");
  assert.match(d?.body ?? "", /signed management agreement with every amendment/);
  assert.doesNotMatch(d?.body ?? "", /will not renew/);
}
// 会长说董事会想做节水绿化（2026-12-23，1fa1eca）：不是“请董事会考虑”，是给董事一封、给全体业主一封，带上花费。
{
  const said = "I'm president of our HOA in Colorado, 270 homes. Water for irrigating turf is 1/3 of our budget, almost $100K a year. The board wants to xeriscape two pocket parks and the medians.";
  const made = await talk(undefined, said, { call: script({ tool_calls: [call("draft_letter", { id: "board-proposal", facts: { kind: "adopt", proposal: "Xeriscape the two pocket parks and the medians. Keep irrigation for the trees." } })] }, { content: "The letters are on your screen." }) });
  const d = made?.drafts.find((x) => x.id === "board-proposal");
  assert.match(d?.body ?? "", /To the directors[\s\S]*\$100K a year/);
  const all = made?.drafts.find((x) => x.id !== "board-proposal" || x !== d)?.body ?? JSON.stringify(made?.drafts);
  assert.match(all, /\$100K/);
  assert.doesNotMatch(JSON.stringify(made?.drafts), /leak or damage/);
}
// 佛州公寓，董事会从不回信，会长动了手（2026-12-23，1q6wn3x）
{
  const said = "I own a unit in a 55+ condo in Florida. The board never answers my emails. They towed my late mother's car while it was in probate. Rules are enforced for some people only. The president grabbed me and told me to watch my back. I filed a police report.";
  const made = await talk(undefined, said, { call: script({ tool_calls: [
    call("draft_letter", { id: "board-conduct", facts: { kind: "threat", who: "the board president", what: "The president grabbed me and told me to watch my back.", state: "Florida" } }),
    call("draft_letter", { id: "equal-enforcement", facts: { cited: "a rule I was cited for" } }),
    call("draft_letter", { id: "tow-notice", facts: { state: "Florida" } }),
    call("draft_letter", { id: "written-answer", facts: { question: "Why are rules enforced for some people only?", state: "Florida" } }),
  ] }, { content: "The letters are on your screen." }) });
  const of = (id: string) => made?.drafts.find((x) => x.id === id)?.body ?? "";
  assert.match(of("board-conduct"), /put hands on me[\s\S]*Police: I filed a police report\.[\s\S]*718\.112/);
  assert.doesNotMatch(of("equal-enforcement"), /I received a notice|cited for/);
  assert.match(of("tow-notice"), /My late mother's car was towed/);
  assert.match(of("written-answer"), /have not had an answer[\s\S]*30 days/);
  const { handsOn, policeSaid } = await import("./brain");
  assert.equal(handsOn("The board hit me with a fine"), false);
  assert.equal(policeSaid("Should I call the police?"), "");
  const { needsInquiry } = await import("./first-step");
  assert.equal(needsInquiry(said), true);
  assert.equal(needsInquiry("I live in an HOA of single-family homes in Florida and the board never answers my emails"), false);
  assert.equal(needsInquiry("Our HOA in Washington ignores my letters"), true);
}
// 协会注销二十年，自己这边在重办，有一户说是自愿的（2026-12-23，tilk0u）：写给每一户，另一封给律师
{
  const said = "Our 22-home neighborhood in Ohio has CC&Rs, but the HOA was inactive and administratively dissolved 20 years ago. One investor owns 13 homes. The HOA is being reformed and papers are filed. One homeowner tells everyone the new HOA is totally voluntary and has no powers.";
  const { needsRestart } = await import("./first-step");
  assert.equal(needsRestart(said), true);
  const made = await talk(undefined, said, { call: script({ tool_calls: [call("draft_letter", { id: "good-standing", facts: { state: "Ohio", side: "board", status: "administratively dissolved 20 years ago", bigOwner: "One investor owns 13 homes" } })] }, { content: "The letter is on your screen." }) });
  const d = made?.drafts.find((x) => x.id === "good-standing");
  assert.match(d?.body ?? "", /^To every owner[\s\S]*administratively dissolved 20 years ago[\s\S]*One investor owns 13 homes, so/);
}
// 加州协会被税务局停权，模型在记录那一栏没写是哪一家（1q6rl8a）：代码补上，信不引州务卿那条
{
  const said = "California condo. I found our HOA has been suspended by the FTB since April 2024.";
  const made = await talk(undefined, said, { call: script({ tool_calls: [call("draft_letter", { id: "good-standing", facts: { state: "California", side: "owner", status: "suspended since April 2024" } })] }, { content: "The letter is on your screen." }) });
  const d = made?.drafts.find((x) => x.id === "good-standing");
  assert.match(d?.body ?? "", /§23305[\s\S]*certificate of revivor/);
  assert.doesNotMatch(d?.body ?? "", /5008\.6/);
}
// 章程允许签字的书面文件通过（2026-12-23，10s72ec）：它挑了业主联署，代码改成每户一张同意书
{
  const said = "Florida HOA. Our committee rewrote parts of the CC&Rs. They may be amended by a vote of 67% OR by a written instrument signed by 67%.";
  const made = await talk(undefined, said, { call: script({ tool_calls: [call("draft_letter", { id: "amendment", facts: { state: "Florida", title: "Cap dues increases", proposal: "Add a cap on dues increases. Rewrite what needs architectural approval." } })] }, { content: "Ready." }) });
  assert.deepEqual(made?.drafts.map((x) => x.id), ["amendment-vote"]);
  assert.match(made?.drafts[0].body ?? "", /written document signed[\s\S]*Add a cap on dues increases[\s\S]*67%/);
}
// 小区自己的私家路，镇里不接管（2026-12-23，u2sr8w）：他说过的那一句由代码放进给镇里的信
{
  const said = "I live in an HOA in Pennsylvania with 5 miles of private roads and more than 75 potholes. The township will not take over the roads until they are up to code.";
  const made = await talk(undefined, said, { call: script({ tool_calls: [call("draft_letter", { id: "repair", facts: { state: "Pennsylvania", problem: "more than 75 potholes on our private roads" } })] }, { content: "The letter is on your screen." }) });
  const d = made?.drafts.find((x) => x.id === "repair");
  assert.match(d?.body ?? "", /road base and the drainage/);
  assert.match(JSON.stringify(d), /The township will not take over the roads until they are up to code/);
}
// 好几户不交会费，明天开大会（2026-12-23，u9fidx）：购物车里由代码放进“对每一户同一套办法”；自己欠费的人不放
{
  const { needsDuesPlan } = await import("./first-step");
  const said = "Two neighbors told me there are some houses that straight up refuse to pay dues ($700/Year). Others pay the dues but not the annual assessment for the pool. The annual meeting is tomorrow. Should I bring it up?";
  assert.equal(needsDuesPlan(said), true);
  assert.equal(needsDuesPlan("I refuse to pay my HOA dues until they fix the roof"), false);
  const made = await talk(undefined, said, { call: script({ content: "Yes, bring it up, without names." }) });
  assert.ok(JSON.stringify(made?.offers ?? made).includes("dues-for-all"));
}
// 一投诉就发通知、从不核实，邻居还进后院（2026-12-23，wynsao）：它只填了事由，代码照原话补勾，另出一张给邻居
{
  const said = "We're in Kansas. Our neighbor is trespassing in our backyard, which has a gated privacy fence; I caught them on camera. The manager keeps issuing violations about weeds after complaints, without proof. They told me it was too late to dispute.";
  const made = await talk(undefined, said, { call: script({ tool_calls: [call("draft_letter", { id: "violation-response", facts: { about: "weeds", stance: "disagree", state: "Kansas" } })] }, { content: "The letter is on your screen." }) });
  const d = made?.drafts.find((x) => x.id === "violation-response");
  assert.match(d?.body ?? "", /I am not asking who complained[\s\S]*sets a deadline to dispute[\s\S]*taken inside my fence[\s\S]*58-4608\(c\)/);
  const { manifestById } = await import("../features/registry");
  assert.match(manifestById("violation-response")?.second?.({ ...d?.values } as never)?.body ?? "", /do not come onto my property again/);
}
// 一位业主想装大门，董事会还没决定（2026-12-23，ucmb7z）：信不能写成董事会在计划
{
  const said = "We are an 18-unit condo in Ohio and share a driveway with three apartment complexes. An HOA member is now saying he wants us to become a gated community. He says it will add $30,000 to each condo. I want facts for the meeting.";
  const made = await talk(undefined, said, { call: script({ tool_calls: [call("draft_letter", { id: "expense-discussion", facts: { state: "Ohio", expense: "a gate at the driveway" } })] }, { content: "The letter is on your screen." }) });
  const d = made?.drafts.find((x) => x.id === "expense-discussion");
  assert.match(d?.body ?? "", /An owner has proposed this[\s\S]*right to use the driveway/);
  assert.doesNotMatch(d?.body ?? "", /The board is planning/);
}
// 选票发来了，字没写清、只讲一边（2026-12-23，uqzx3f）：要问的几条由代码写进信里
{
  const said = "My HOA sent out a ballot to let it regulate the use of non-family fractionally owned properties and the conduct of fractional owners. The entire ballot uses incredibly biased and vague wording. I don't even know the exact definition of fractional housing.";
  const made = await talk(undefined, said, { call: script({ tool_calls: [call("draft_letter", { id: "board-proposal", facts: { kind: "draft", clause: "regulate the use of non-family fractionally owned properties and the conduct of fractional owners" } })] }, { content: "The letter is on your screen." }) });
  const d = made?.drafts.find((x) => x.id === "board-proposal");
  assert.match(d?.body ?? "", /ballot has already gone out[\s\S]*Who counts as family[\s\S]*Withdraw this ballot[\s\S]*neutral wording/);
}
console.log("brain ok");
})();

// 卡什么都没给时照旧办法；卡认出来时车只按卡放，不问挑功能，聊天 AI 也加不进去。
(async () => {
  process.env.FRETGONE_CARD_FIRST = "1";
  let asked = 0;
  let toolNames: string[] = [];
  const spy = script({ content: "Ok.", tool_calls: [call("offer_feature", { id: "ask-owners" })] }, { content: "Done." });
  const r = await talk(undefined, "My Texas HOA will not fix the roof leak", {
    call: (async (args: { tools: { function: { name: string } }[] }) => { toolNames = args.tools.map((t) => t.function.name); return (spy as unknown as (a: unknown) => unknown)(args); }) as never,
    pick: (async () => { asked++; return { ok: true, ids: ["public-records"], top: "", usd: 0 }; }) as never,
    fill: (async () => ({ cards: [{}], now: ["written-answer", "no-such-feature", "repair"], usd: 0.001, ms: 5 })) as never,
  });
  assert.equal(asked, 0);
  assert.deepEqual(r!.offers!.map((o) => o.id), ["repair"]);
  assert.ok(!toolNames.includes("offer_feature"));
  assert.ok(r!.steps.includes("route:card"));
  const empty = await talk(undefined, "HOA is too much", { call: script({ content: "What happened?" }), pick: (async () => ({ ok: true, ids: ["repair"], top: "", usd: 0 })) as never, fill: (async () => ({ cards: [{}], now: [], usd: 0, ms: 0 })) as never });
  assert.deepEqual(empty!.offers!.map((o) => o.id), ["repair"]);
  assert.ok(empty!.steps.includes("route:fallback"));
  delete process.env.FRETGONE_CARD_FIRST;
  console.log("ok: card decides the cart when switched on");
})();

// 旧办法（默认）：卡上查出来的步进车，最多三样；车里已有写给协会的具体请求信时，通用的书面答复不再放。
(async () => {
  delete process.env.FRETGONE_CARD_FIRST;
  const r = await talk(undefined, "My Texas HOA will not fix the roof leak", {
    call: script({ content: "I hear you." }),
    pick: (async () => ({ ok: true, ids: ["repair", "public-records", "ask-owners"], top: "", usd: 0 })) as never,
    fill: (async () => ({ cards: [{}], now: ["written-answer", "no-such-feature", "repair"], usd: 0.001, ms: 5 })) as never,
  });
  assert.deepEqual(r!.offers!.slice(0, 3).map((o) => o.id), ["repair", "public-records", "ask-owners"]);
  assert.equal(r!.offers!.length, 3);
  delete process.env.FRETGONE_CARD_FIRST;
  console.log("ok: card cart merged (default)");
})();

// 连问三轮：车里的东西位置不变，新的排后面，写成信的才离开。
(async () => {
  const turn = (ids: string[]) => ({ call: script({ content: "Ok." }), pick: (async () => ({ ok: true, ids, top: "", usd: 0 })) as never, fill: (async () => ({ cards: null, now: [], usd: 0, ms: 0 })) as never });
  const one = await talk(undefined, "My Texas HOA fined me $100", turn(["fine-dispute", "photo-log"]));
  assert.deepEqual(one!.offers!.map((o) => o.id), ["fine-dispute", "photo-log"]);
  const two = await talk(cleanBrainState(one!.state), "What else?", turn(["violation-response", "photo-log"]));
  assert.deepEqual(two!.offers!.map((o) => o.id), ["fine-dispute", "photo-log", "violation-response"]);
  const three = await talk(cleanBrainState(two!.state), "Anything more?", turn(["idr", "violation-response", "fine-dispute"]));
  assert.deepEqual(three!.offers!.map((o) => o.id), ["fine-dispute", "photo-log", "violation-response"]);
  console.log("ok: cart order stable");
})();

// 2026-12-24 线上二十题的四个毛病。
(async () => {
  const quiet = (ids: string[], now: string[] = []) => ({ call: script({ content: "Ok." }), pick: (async () => ({ ok: true, ids, top: "", usd: 0 })) as never, fill: (async () => ({ cards: now.length ? [{}] : null, now, usd: 0, ms: 0 })) as never });
  const cart = async (said: string, ids: string[], now?: string[]) => (await talk(undefined, said, quiet(ids, now)))!.offers!.map((o) => o.id);
  // 1. 万能项不顶替具体的信。
  assert.ok(!(await cart("My Texas HOA will not answer", ["written-answer", "public-records"], ["written-answer"])).includes("written-answer"));
  // 2. 罢免：联名在最前，接管通知不放。
  const recall = await cart("We want to remove our entire HOA board. I'm in Florida.", ["ask-owners"], ["receiver-notice", "board-seats"]);
  assert.equal(recall[0], "petition");
  assert.ok(!recall.includes("receiver-notice"));
  // 3. 起草了的一定在车里。
  const solar = await talk(undefined, "I applied to my Arizona HOA to install solar panels 60 days ago, no answer.", { ...quiet([]), call: script({ tool_calls: [call("draft_letter", { id: "change-request", facts: { state: "Arizona" } })] }, { content: "Ready." }) });
  assert.equal(solar!.offers![0]?.id, "change-request");
  // 4. 董事催欠费、多年不开年会。
  assert.equal((await cart("I'm a director on our HOA board in Colorado. One owner hasn't paid dues in eight months.", ["written-answer"]))[0], "board-dues-notice");
  assert.equal((await cart("Our HOA in Georgia hasn't held an annual meeting or an election in four years.", ["open-meetings"]))[0], "hold-meeting");
  console.log("ok: four faults seen live");
})();

// 补位的不挤掉卡加的拍照；没提法院不放禁令。
(async () => {
  const ask = async (said: string, ids: string[], now: string[]) => (await talk(undefined, said, { call: script({ content: "Ok." }), pick: (async () => ({ ok: true, ids, top: "", usd: 0 })) as never, fill: (async () => ({ cards: [{}], now, usd: 0, ms: 0 })) as never }))!.offers!.map((o) => o.id);
  const leak = await ask("I rent a condo in Florida and the ceiling leaks, the manager will not answer.", ["third-party-note", "owner-request", "water-start"], ["written-answer", "third-party-note", "photo-log"]);
  assert.ok(leak.includes("photo-log"), leak.join());
  const roof = await ask("My roof leaks and the HOA does not answer. Arizona.", ["injunctive-relief", "repair", "photo-log"], ["repair", "photo-log"]);
  assert.ok(!roof.includes("injunctive-relief") && roof[0] === "repair", roof.join());
  console.log("ok: card adds outrank fill");
})();

(async () => {
  const r = await talk(undefined, "I'm a director on our HOA board in Colorado. One owner hasn't paid dues in eight months.", { call: script({ content: "Ok." }), pick: (async () => ({ ok: true, ids: ["board-dues-notice"], top: "", usd: 0 })) as never, fill: (async () => ({ cards: [{}], now: ["board-dues-notice", "ask-owners"], usd: 0, ms: 0 })) as never });
  assert.deepEqual(r!.offers!.map((o) => o.id), ["board-dues-notice"]);
  console.log("ok: no every-home survey for one owner's dues");
})();
