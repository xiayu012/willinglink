import assert from "node:assert/strict";
import { cleanBrainState, talk } from "./brain";
import type { gateway, GatewayMessage } from "./gateway";
import { formOf, sane } from "@/lib/fretgone/features/page-forms";
import { ownerWords } from "./owner-words";
import { openFile, searchProject } from "./project";
import { PLAN_MODEL } from "./plan";

// 假模型按剧本回：测的是循环和硬约束，不是它会不会说话。
const script = (...replies: Partial<GatewayMessage>[]): typeof gateway => async ({ onText, model }) => {
  // 通盘想一遍那次（plan.ts）：剧本里不占位置，回“很简单”。
  if (model === PLAN_MODEL) return { usd: 0, message: { role: "assistant", content: "SIMPLE" } };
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

  // 通盘想过的话原样给人看、亮第一封信的按钮，只想这一次
  const think: typeof gateway = async ({ model }) => ({ usd: 0.02, message: { role: "assistant", ...(model === PLAN_MODEL ? { content: "Aim: get answers.\n1. Keep evidence.\nFIRST: conflict-notice" } : { content: "I see.", tool_calls: [call("read_feature", { ids: ["conflict-notice"] })] }) } });
  const p = await talk(undefined, "A vendor is working on a director's unit", { call: think });
  assert.equal(p?.text, "I see.\n\nAim: get answers.\n1. Keep evidence.");
  assert.equal(p?.offer, "conflict-notice");
  assert.equal(p?.state.planned, true);

  // 写信：正文来自功能自己的函数；他没说过的名字不收；没有的功能不认
  const b = await talk(a.state, "Yes", { call: script({ tool_calls: [call("draft_letter", { id: "tow-notice", facts: { state: "Texas", amount: "$480", name: "Made Up" } }), call("offer_feature", { id: "nope" })] }, { content: "Here it is." }) });
  assert.ok(b);
  assert.equal(b.offer, undefined);
  assert.equal(b.drafts[0].values.amount, "$480");
  assert.equal(b.drafts[0].values.name, undefined);
  assert.match(b.drafts[0].body ?? "", /\$480/);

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
  // 短信里看不了信：不给写信和按钮这两个动作
  let given: string[] = [];
  await talk(undefined, "hi", { channel: "sms", call: async ({ tools }) => { given = (tools as { function: { name: string } }[]).map((t) => t.function.name); return { usd: 0, message: { role: "assistant", content: "Hi." } }; } });
  assert.deepEqual(given, ["read_feature", "search_project", "open_file"]);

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
  console.log("brain ok");
})();
