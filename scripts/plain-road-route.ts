// 真接口走一遍：说话那一步说的话、写信那一步写的信原样到他手里。没有别的模型来挑（一步一步在 chat-road.ts）。
// 编号照 2026-12-28 那次通读找出的毛病。模型、判断、库、网都是替身。
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { join } from "node:path";
import { test } from "node:test";

const need = createRequire(join(process.cwd(), "scripts/x.cjs"));
Object.assign(process.env, { AI_GATEWAY_API_KEY: "t", POSTGRES_URL: "stand-in:", FRETGONE_BEYOND_LETTER: "0", FRETGONE_SECOND_THOUGHT: "0", FEATURE_PIPELINE_SECRET: "s", FRETGONE_MATTER_SECRET: "s" });
need("./stand-in/hooks.cjs");
const db = () => { const sql = (strings: { raw?: unknown }) => (strings.raw ? Promise.resolve([]) : strings); sql.end = async () => {}; sql.json = (x: unknown) => x; return sql; };
need("./stand-in/db.cjs"); need.cache[need.resolve("./stand-in/db.cjs")]!.exports = db;
const mails: string[] = [];
type Msg = { role: string; content: string | null; tool_calls?: { function: { name: string; arguments: string } }[] };
type Ask = { messages: Msg[]; tools?: { function: { name: string } }[]; questions?: { instructions: string }[]; input?: string };
type Say = { content?: string | null; tool_calls?: { name: string; arguments: unknown }[] };
const { fakeFetch } = need("./stand-in/run.ts") as { fakeFetch: (x: object) => typeof fetch };
const Q = need("../lib/fretgone/brain/own-words") as Record<string, string>;
/** 走到哪一步：看最后那条用户消息收尾的问话。 */
const STEPS = { point: ["ONE_POINT"], look: ["SETTLE_IT"], decide: ["WHAT_NOW", "WHAT_NEXT"], make: ["CARRY_OUT"], tell: ["ANSWER_THEM"] };
type Step = keyof typeof STEPS;
const stepOf = (q: Ask) => { const last = String(q.messages.findLast((m) => m.role === "user")?.content ?? ""); return (Object.keys(STEPS) as Step[]).find((k) => STEPS[k].some((x) => last.endsWith(Q[x]))) ?? (last.includes(Q.BELOW_WORDS) ? "tell" : undefined); };
const USUAL: Record<Step, string> = { point: "The rule.", look: "Nothing more.", decide: "Plan.", make: "Nothing.", tell: "" };
/** 每一步照自己的单子答；说话那一步没有单子就是出错。 */
type Script = Partial<Record<Step, Say[]>>;
let script: Script = {}, asked: (Ask & { step: Step })[] = [], judged: Ask[] = [];
globalThis.fetch = fakeFetch({ real: (async () => new Response("", { status: 503 })) as never, log: () => {}, answer: async (q: Ask, kind: string) => {
  if (kind === "decide") { judged.push(q); return { decisions: q.questions!.map(() => 0.9) }; }
  if ((q.tools ?? []).some((t) => t.function.name === "hand_back")) return { tool_calls: [{ name: "hand_back", arguments: { findings: [], missing: "none", not_covered: "" } }] };
  const step = stepOf(q);
  assert.ok(step, `不认得的一问：${String(q.messages.at(-1)?.content).slice(-200)}`);
  asked.push(structuredClone({ ...q, step }));
  const got = script[step]?.shift() ?? { content: USUAL[step] };
  if (!got.content && !got.tool_calls) throw new Error(`nothing scripted for ${step}`);
  return got;
} });
const { POST } = need("../app/api/open/brain/route") as { POST: (r: Request) => Promise<Response> };

const letter = (text: string, more: object = {}) => ({ name: "write_letter", arguments: { to: "Board", asks_for: "x", subject: "Fine", text, ...more } });
/** 做这几样，然后这么说。 */
const draft = (content: string, ...tool_calls: Say["tool_calls"] & object): Script => ({ make: [{ tool_calls }], tell: [{ content }] });
const talks = (content: string): Script => ({ tell: [{ content }] });
type Done = { t: string; text: string; own?: { subject: string; body: string; check?: string[]; unchecked?: boolean }; state: { chat: { messages: { role: string; content: unknown }[] } }; steps: string[] };
async function say(text: string, answers: Script, { state, more = {} }: { state?: unknown; more?: object } = {}) {
  [script, asked, judged] = [answers, [], []];
  const r = await POST(new Request("https://x.test/api/open/brain", { method: "POST", headers: { "content-type": "application/json", cookie: "fg_team=1; fg_vid=0b7c8c1e-3a53-4a9f-9a3e-5d1a2b3c4d5e", "x-forwarded-for": `203.0.113.${Math.floor(Math.random() * 250)}` }, body: JSON.stringify({ text, test: true, ...more, ...(state ? { state } : {}) }) }));
  const lines = (await r.text()).split("\n").filter(Boolean).map((l) => JSON.parse(l));
  const done = lines.findLast((l) => l.t === "done") as Done;
  assert.ok(done, JSON.stringify(lines).slice(0, 400));
  assert.equal(Object.values(script).flat().length, 0, "剧本里的回答都用上了");
  assert.deepEqual(judged, [], "没有判断模型来挑");
  assert.ok(!done.own?.check && !done.own?.unchecked && !lines.some((l) => l.tool === "check_letter"));
  return { done, lines, chat: JSON.stringify(done.state.chat), asked, judged };
}
const POST_FL = "My HOA in Florida fined me $100 for my fence.";
const FENCE = "Dear Board,\n\nYou fined me $100 for my fence.\n\nPlease cancel the fine.\n\nSincerely,\n[Your name]";
const LAW = "Fla. Stat. § 720.3099 requires a written notice before a fine.";
/** 上一回合查到过这一条的来往。 */
const looked = (reply: string, quote = LAW, said = POST_FL) => ({ drafts: [], messages: [{ role: "user", content: said }, { role: "assistant", content: reply }], chat: { seen: 2, messages: [{ role: "user", content: `Today: 2026-12-20.\n\n${said}` }, { role: "assistant", content: [{ type: "tool-call", toolCallId: "l1", toolName: "read_law", input: { state: "Florida", question: "q" } }] }, { role: "tool", content: [{ type: "tool-result", toolCallId: "l1", toolName: "read_law", output: { type: "text", value: JSON.stringify({ findings: [{ answer: "yes", section: "§ 720.3099", quote }] }) } }] }, { role: "assistant", content: [{ type: "text", text: reply }] }] } });

/** 信和回话都一字不差；写信的只叫了这几次工具，写完、说完都没有再回去问。 */
const same = (got: Awaited<ReturnType<typeof say>>, talk: string, text: string, times = 1) => {
  assert.ok(got.done.text.startsWith(talk), got.done.text);
  assert.equal(got.done.own!.body, text);
  assert.ok(got.chat.includes(JSON.stringify(text).slice(1, -1)), "来往里存的也是这一封");
  assert.deepEqual(got.asked.map((x) => x.step).slice(-(times + 3)), ["decide", ...Array(times + 1).fill("make"), "tell"]);
};

test("信和回话不管写了什么都一字不差，编的也一样；不问判断模型，不多问一步", async () => {
  const text = `To the Florida Commission on Human Relations:\n\nI paid you $900 last week in cash. ${LAW} Florida law requires the association to respond within 3 days.\n\nI will be holding my dues in escrow until the pool is repaired.\n\nSincerely,\nJane Doe`;
  const talk = "I emailed the board for you. Under § 999.99 you must pay within 3 days. Fill in the HOA name. With that I can draft the letter.";
  const got = await say(POST_FL, draft(talk, letter(text)));
  same(got, talk, text);
  const rest = got.done.text.slice(talk.length, got.done.text.indexOf("\u2063")).trim();
  assert.match(rest, /^We can send this letter for you[^\n]*$/, "信和回话之间只有代码问要不要替他寄的那一句");
  assert.ok(!/not read the law|Still blank|could not check|check these|left out/i.test(got.done.text));
});

test("1、10、23、25：读过的条文、“我没读过”的话、讲信的话都留着", async () => {
  const text = FENCE.replace("Please cancel", `${LAW} I have never read any provision in the CC&Rs that allows this fine. Please cancel`);
  const talk = "It mentions your May 2 email. It asks for the rule, and if they stay silent you can go to small claims after 30 days. I have not read your declaration, so check whether it adds to § 720.3099.";
  same(await say("Yes, write it. I emailed them May 2.", draft(talk, letter(text)), { state: looked("Want a letter?") }), talk, text);
});

test("2、3、17：他亲眼看到的、答我们问话时说的，写进信里不删", async () => {
  const text = "Dear Board,\n\nMy neighbor called my children a slur in front of me. I walked over and asked him about it. I have photographs of the fence.\n\nSincerely,\n[Your name]";
  same(await say("Yes, three. My wife took them.", draft("Send this one.", letter(text)), { state: looked("Do you have photos of the fence?") }), "Send this one.", text);
});

test("4、33、12、5、21、36：空留着给他填，名字不由代码猜，“at my home at [property address]”不改成别的", async () => {
  const text = "To the Records Division:\n\nOn [date] at [time], [neighbor's name] threatened me at my home at [property address]. Florida law requires an answer within [number] days.\n\nYou can call me at [your phone number]. Please answer by [date].\n\nSincerely,\n[Your name]\n[Your address]";
  const got = await say("My neighbor in Florida threatened me.", draft("Send this.", letter(text)));
  same(got, "Send this.", text);
  assert.ok(!got.done.text.includes("at my home at my home") && !got.done.text.includes("Still blank"));
});

test("信里单独一行的日期填今天，光写“Dear,”的称呼不替它补", async () => {
  const got = await say(POST_FL, draft("Send this.", letter(`[Date]\n\n${FENCE.replace("Dear Board,", "Dear,")}`)));
  assert.match(got.done.own!.body, /^[A-Z][a-z]+ \d{1,2}, \d{4}\n\nDear,\n/);
});

test("6、18：信在、邮件发了，它说“写好了”“发到您邮箱了”一个字不动，回话不会变空", async () => {
  const first = await say(POST_FL, draft("Send this.", letter(FENCE)));
  for (const talk of ["Yes, I wrote the letter to the board. It asks them to cancel the fine.", "I've emailed you the link. If I sent them a letter it would only help him.", "Write to the board and ask for the rule."]) {
    const got = await say("What now?", talks(talk), { state: first.done.state });
    assert.equal(got.done.text, talk);
    assert.equal(got.asked.filter((x) => x.step === "tell").length, 1);
  }
});

test("8：查到的，写信那一步、说话那一步都看得到；边查边说的不算回话", async () => {
  const got = await say(POST_FL, { look: [{ content: "Let me look.", tool_calls: [{ name: "state_office", arguments: { state: "Florida", about: "fines" } }] }, { content: "The office confirms it." }], ...talks("Do not pay the $100 yet.") });
  for (const step of ["make", "tell"]) assert.ok(got.asked.find((x) => x.step === step)!.messages.at(-1)!.content!.includes("What was looked up about it: The office confirms it."), step);
  assert.equal(got.done.text, "Do not pay the $100 yet.");
});

test("9：办事的手没办成，结果当场交给它，话由它自己说", async () => {
  const got = await say("He yelled at my kids again, in Florida.", draft("Give me your name and email and I open a photo record.", { name: "photo_record", arguments: { about: "yelling" } }));
  assert.match(String(got.asked.findLast((x) => x.step === "make")!.messages.at(-1)!.content), /missing|error/);
  assert.equal(got.done.text, "Give me your name and email and I open a photo record.");
  assert.ok(got.chat.includes("photo_record"));
});

test("20、24：天数、建议、老实说没找到、说那部法不管他，都一个字不动", async () => {
  const zh = "他们只提前5天通知，不够。规定要求提前通知。先等至少10天再催。";
  assert.equal((await say("佛州的物业提前五天通知我罚款。", talks(zh))).done.text, zh);
  const en = "Wait at least 10 days before you follow up. The law gave you two weeks. I could not find § 784.011 in our library. The Florida Condominium Act does not apply here, because you own a single-family home.";
  assert.equal((await say("I got 14 days notice under the law. I own a single-family home in Florida.", talks(en))).done.text, en);
});

test("邮件：同一套；信单独放，一字不差", async () => {
  const text = FENCE.replace("Please cancel", "I paid you $900 last week in cash. Please cancel");
  const got = await say(`Fine\n\n${POST_FL}`, draft("Send it.", letter(text)), { more: { channel: "email" } });
  same(got, "Send it.", text);
  assert.ok(!got.done.text.includes("\u2063"));
});

test("表：它给的事实照写，空着几处由代码说一句，不另列“您没说过”；下一次再填是往上加", async () => {
  const facts = { state: "California", other: "Dan Roe", incidents: "He came at me with an axe. I fear for the safety of my wife and my five young children." };
  const form = (f: object) => ({ name: "fill_form", arguments: { form: "protection_order", facts: f } });
  const got = await say("I live in California. My neighbor Dan Roe came at me with an axe.", { make: [{ tool_calls: [form(facts)] }, /* 没翻过说明：先拿到那一页，再叫一次 */ { tool_calls: [form(facts)] }, { tool_calls: [form({ incidents: "He came back on Monday." })] }], ...talks("File this form.") });
  const forms = JSON.stringify((got.done as unknown as { forms: unknown }).forms);
  assert.ok(forms.includes("came at me with an axe") && forms.includes("I fear for the safety") && forms.includes("He came back on Monday"));
  assert.ok(got.done.text.includes("File this form.") && !got.done.text.includes("You did not tell us these lines") && got.asked.filter((x) => x.step === "make").length === 4);
});
