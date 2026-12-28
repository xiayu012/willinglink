// 真接口走一遍：代码只看、不改，可疑的交回给同一个 AI 自己改一次；还可疑的留着、列出来。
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
let script: (Say | Error)[] = [], asked: Ask[] = [], judged: Ask[] = [], judge: (q: string, input: string) => number = () => 0.05, judgeDown = false;
globalThis.fetch = fakeFetch({ real: (async () => new Response("", { status: 503 })) as never, log: () => {}, answer: async (q: Ask, kind: string) => {
  if (kind === "decide") { judged.push(q); if (judgeDown) throw new Error("down"); return { decisions: q.questions!.map((x) => judge(x.instructions, q.input!)) }; }
  if (/the one point it all turns on/.test(JSON.stringify(q.messages))&& !(q.tools ?? []).length) return { content: "The rule." };
  if ((q.tools ?? []).some((t) => t.function.name === "hand_back")) return { tool_calls: [{ name: "hand_back", arguments: { findings: [], missing: "none", not_covered: "" } }] };
  asked.push(structuredClone(q));
  const got = script.shift();
  if (!got || got instanceof Error) throw got ?? new Error("nothing scripted");
  return got;
} });
const { POST } = need("../app/api/open/brain/route") as { POST: (r: Request) => Promise<Response> };

const letter = (text: string, more: object = {}) => ({ name: "write_letter", arguments: { to: "Board", asks_for: "x", subject: "Fine", text, ...more } });
const draft = (content: string, ...tool_calls: Say["tool_calls"] & object): Say => ({ content, tool_calls });
type Done = { t: string; text: string; own?: { subject: string; body: string; check?: string[]; unchecked?: boolean }; state: { chat: { messages: { role: string; content: unknown }[] } }; steps: string[] };
async function say(text: string, answers: (Say | Error)[], { state, yes = () => false, more = {}, down = false }: { state?: unknown; yes?: (q: string, input: string) => boolean; more?: object; down?: boolean } = {}) {
  [script, asked, judged, judge, judgeDown] = [answers, [], [], (q, input) => (yes(q, input) ? 0.9 : 0.05), down];
  const r = await POST(new Request("https://x.test/api/open/brain", { method: "POST", headers: { "content-type": "application/json", cookie: "fg_team=1; fg_vid=0b7c8c1e-3a53-4a9f-9a3e-5d1a2b3c4d5e", "x-forwarded-for": `203.0.113.${Math.floor(Math.random() * 250)}` }, body: JSON.stringify({ text, test: true, ...more, ...(state ? { state } : {}) }) }));
  const lines = (await r.text()).split("\n").filter(Boolean).map((l) => JSON.parse(l));
  const done = lines.findLast((l) => l.t === "done") as Done;
  assert.ok(done, JSON.stringify(lines).slice(0, 400));
  assert.equal(script.length, 0, "剧本里的回答都用上了");
  return { done, lines, chat: JSON.stringify(done.state.chat), asked, judged };
}
/** 交回去的那一条。 */
const handedBack = (list: Ask[]) => String(list.at(-1)!.messages.findLast((m) => m.role === "user")!.content);
const about = (words: string) => (q: string) => q.startsWith("Sentence in a letter") && q.split("\n")[0].includes(words);
const POST_FL = "My HOA in Florida fined me $100 for my fence.";
const FENCE = "Dear Board,\n\nYou fined me $100 for my fence.\n\nPlease cancel the fine.\n\nSincerely,\n[Your name]";
const LAW = "Fla. Stat. § 720.3099 requires a written notice before a fine.";
/** 上一回合查到过这一条的来往。 */
const looked = (reply: string, quote = LAW, said = POST_FL) => ({ drafts: [], messages: [{ role: "user", content: said }, { role: "assistant", content: reply }], chat: { seen: 2, messages: [{ role: "user", content: `Today: 2026-12-20.\n\n${said}` }, { role: "assistant", content: [{ type: "tool-call", toolCallId: "l1", toolName: "read_law", input: { state: "Florida", question: "q" } }] }, { role: "tool", content: [{ type: "tool-result", toolCallId: "l1", toolName: "read_law", output: { type: "text", value: JSON.stringify({ findings: [{ answer: "yes", section: "§ 720.3099", quote }] }) } }] }, { role: "assistant", content: [{ type: "text", text: reply }] }] } });

test("没有可疑的：一个字不改，不多问主模型，判断模型只问一次（11、27 的老改法都不在了）", async () => {
  const text = "To the Florida Commission on Human Relations:\n\nYou fined me $100. Please inspect my unit.\n\nFlorida law requires the association to respond within a set time.\n\nI will be holding my dues in escrow until the pool is repaired.\n\nSincerely,\n[Your name and unit]";
  const got = await say(`${POST_FL} I am putting my dues in escrow until they fix the pool.`, [draft("Send it today. It gives them until January 11, 2027 to answer, and you can go to small claims after 30 days.", letter(text))]);
  assert.equal(got.done.own!.body, text);
  assert.ok(got.done.text.startsWith("Send it today. It gives them until January 11, 2027 to answer, and you can go to small claims after 30 days."));
  assert.deepEqual([got.asked.length, got.judged.length], [1, 1]);
  assert.ok(!got.done.own!.check && !got.done.steps.some((s) => /^(corrected|correct:|letter-|overclaimed|not-in-letter|unread|misapplied)/.test(s)), got.done.steps.join());
});

test("1：上一回合读过的条文，这一回写进信里照样算读过", async () => {
  const text = FENCE.replace("Please cancel", `${LAW} Please cancel`);
  const got = await say("Yes, write it.", [draft("Here it is.", letter(text))], { state: looked("Want me to write the letter?") });
  assert.equal(got.done.own!.body, text);
  assert.ok(!got.done.text.includes("not read") && got.asked.length === 1);
});

test("法条里写的数目不用他说过；他自己的钱数照旧要核", async () => {
  const quote = `${LAW} Minimum damages are $50 per day.`, text = FENCE.replace("Please cancel", "The member is entitled to $50 per day. I paid you $50 in May. Please cancel");
  const got = await say("Yes, write it.", [draft("Here it is.", letter(text)), draft("Here it is.", letter(FENCE))], { state: looked("Want it?", quote), yes: (q) => q.includes('amount "$50"') });
  assert.ok(handedBack(got.asked).includes("I paid you $50 in May") && !handedBack(got.asked).includes("The member is entitled"));
});

test("没读过的条文：交回去；它改好了就干净，没改就留着、写明没读到", async () => {
  const bad = FENCE.replace("Please cancel", `${LAW} Please cancel`);
  const fixed = await say(POST_FL, [draft("Here it is.", letter(bad)), draft("Send this today.", letter(FENCE))]);
  assert.match(handedBack(fixed.asked), /The letter says "Fla\. Stat\. § 720\.3099[^"]*" You have not read the law text for/);
  assert.equal(fixed.done.own!.body, FENCE);
  assert.ok(!fixed.done.text.includes("not read"));
  const kept = await say(POST_FL, [draft("Here it is.", letter(bad)), draft("Send this today.", letter(bad))]);
  assert.equal(kept.done.own!.body, bad);
  assert.match(kept.done.text, /I have not read the law text behind [^\n]*720\.3099/);
  assert.ok(kept.done.own!.check!.some((x) => x.includes("720.3099")));
  assert.equal(kept.asked.length, 2, "只改一次");
});

test("2、17：判断模型怀疑的句子不删；它对着来往看过、留下的，列出来请他核对", async () => {
  const text = "Dear Board,\n\nMy neighbor called my children a slur in front of me. I walked over and asked him about it.\n\nThe law requires fair treatment of every owner.\n\nSincerely,\n[Your name]";
  const got = await say("我亲眼看到他叫我的孩子们“杂种”，于是上前质问他。", [draft("寄这封。", letter(text)), draft("寄这封信。", letter(text))], { yes: about("a slur") });
  assert.match(handedBack(got.asked), /called my children a slur in front of me\." I did not find that they told you this\./);
  assert.equal(got.done.own!.body, text);
  assert.deepEqual(got.done.own!.check, ["My neighbor called my children a slur in front of me."]);
  assert.equal(got.judged.length, 1, "没有新句子，判断模型不再问");
  // 留着请他核对的，来往里也记着：下一句“是真的”才知道说哪句。
  const next = await say("是真的。", [{ content: "好，那就寄。" }], { state: got.done.state });
  assert.ok(next.judged[0].input!.includes("Listed beside that letter for them to check") && next.judged[0].input!.includes("a slur in front of me"));
});

test("3：判断模型看得到我们问的那句，“有，三张”才读得懂", async () => {
  const q = "Do you have photos of the fence from before the fine?";
  const text = FENCE.replace("Please cancel", "I have photographs of the fence. Please cancel");
  const got = await say("Yes, three. My wife took them.", [draft("Send it.", letter(text))], { state: looked(q), yes: (x, input) => about("photographs")(x) && !input.includes(q) });
  assert.match(got.judged[0].input!, /What our AI said is not evidence by itself/);
  assert.match(got.judged[0].input!, new RegExp(`Our AI said:\\n${q.replace("?", "\\?")}\\n\\nThey said on [\\d-]+:\\nYes, three\\.`));
  assert.equal(got.done.own!.body, text);
  assert.equal(got.asked.length, 1);
});

test("4、33：信里的空留着，交回时点名；它没改成的由代码说还空着哪几处；叫他填没有的空也交回", async () => {
  const text = "To the Records Division:\n\nOn [date] at [time], [neighbor's name] threatened me.\n\nYou can call me at [your phone number].\n\nSincerely,\n[Your name]\n[Your address]";
  const got = await say("My neighbor in Florida threatened me.", [draft("Send this.", letter(text)), draft("Send this to the police.", letter(text))]);
  assert.match(handedBack(got.asked), /still has these blanks: \[date\], \[time\], \[neighbor's name\], \[your phone number\]\./);
  assert.equal(got.done.own!.body, text);
  assert.match(got.done.text, /Still blank in the letter, for you to fill in: date, time, neighbor's name, your phone number\./);
  const none = await say(POST_FL, [draft("Fill in the HOA name and your name and unit.", letter(FENCE)), draft("Sign it and send it.", letter(FENCE))], { yes: (q) => q.startsWith("The reply asks the person to fill in") });
  assert.match(handedBack(none.asked), /asks them to fill in something that is not blank/);
  assert.ok(none.done.text.startsWith("Sign it and send it.") && !none.chat.includes("Fill in the HOA name"));
});

test("6、18：信在、邮件发了，它说“写好了”“发到您邮箱了”一个字不动，回话不会变空", async () => {
  const first = await say(POST_FL, [draft("Send this.", letter(FENCE))]);
  const got = await say("Did you write the letter?", [{ content: "Yes, I wrote the letter to the board. It asks them to cancel the fine." }], { state: first.done.state });
  assert.equal(got.done.text, "Yes, I wrote the letter to the board. It asks them to cancel the fine.");
  const mail = await say("What now?", [{ content: "I've emailed you the link. If I sent them a letter it would only help him." }], { state: first.done.state });
  assert.equal(mail.done.text, "I've emailed you the link. If I sent them a letter it would only help him.");
});

test("8：边查边说的回答不丢", async () => {
  const got = await say(POST_FL, [draft("Do not pay the $100 yet. Take a photo tonight.", { name: "state_office", arguments: { state: "Florida", about: "fines" } }), { content: "The office confirms it." }]);
  assert.ok(got.done.text.startsWith("Do not pay the $100 yet. Take a photo tonight.\n\nThe office confirms it."));
  assert.ok(got.chat.includes("Do not pay the $100 yet"));
});

test("9：办事的手没办成，先说的那句由它自己改掉；草稿不进来往", async () => {
  const got = await say("He yelled at my kids again, in Florida.", [draft("I opened a dated photo record for you.", { name: "photo_record", arguments: { about: "yelling" } }), { content: "I need your name and email first." }, { content: "Give me your name and email and I open a photo record." }]);
  assert.match(handedBack(got.asked), /photo_record did not go through\. It answered: \{/);
  assert.ok(got.done.text.startsWith("Give me your name and email") && !got.done.text.includes("I opened"));
  assert.ok(!got.chat.includes("I opened a dated") && !got.chat.includes("From our system") && got.chat.includes("photo_record"));
});

test("10、23、26、25：讲信的话、“我没读过”的话都留着", async () => {
  const text = FENCE.replace("Please cancel", `${LAW} I have never read any provision in the CC&Rs that allows this fine. Please cancel`);
  const talk = "It mentions your May 2 email. It asks for the rule, and if they stay silent you can go to small claims after 30 days. I have not read your declaration, so check whether it adds to § 720.3099.";
  const got = await say("Yes, write it. I emailed them May 2.", [draft(talk, letter(text))], { state: looked("Want a letter?") });
  assert.ok(got.done.text.startsWith(talk));
  assert.equal(got.done.own!.body, text);
});

test("12、5、21、36：名字不由代码猜；“by [date]”“at my home at [property address]”“within [number] days”都不改成别的", async () => {
  const text = "Dear Board,\n\nI am writing about planned siding repair at my home at [property address]. Florida law requires the association to respond within [number] days.\n\nPlease answer in writing by [date].\n\nSincerely,\n[Your name]";
  const got = await say("邻居在佛州骂我孩子，我叫他停下来，他不听。", [draft("寄这封。", letter(text)), draft("寄这封，日期您定。", letter(text))]);
  assert.equal(got.done.own!.body, text);
});

test("16：信已经在下面了还说“要不要我写”：它自己改掉", async () => {
  const got = await say(POST_FL, [draft("With that I can draft the letter.", letter(FENCE)), { content: "The letter below is ready to send." }], { yes: (q) => q.startsWith("The reply offers to write") });
  assert.match(handedBack(got.asked), /offers to write a letter that is already written/);
  assert.ok(got.done.text.startsWith("The letter below is ready to send.") && got.done.own!.body === FENCE, "没再交的那封照旧在");
});

test("叫他写信、信没写：同一次改正里补上", async () => {
  const got = await say(POST_FL, [{ content: "Write to the board and ask for the rule." }, draft("Send this to the board.", letter(FENCE))], { yes: (q) => q.startsWith("The reply tells this person to write") });
  assert.match(handedBack(got.asked), /no letter for it is written/);
  assert.ok(got.done.text.startsWith("Send this to the board.") && got.done.own!.body === FENCE);
});

test("20、24：他自己说的天数、平常的建议、老实说没找到、说那部法不管他，都一个字不动", async () => {
  const zh = "他们只提前5天通知，不够。规定要求提前通知。先等至少10天再催。";
  const one = await say("佛州的物业提前五天通知我罚款。", [{ content: zh }]);
  assert.ok(one.done.text.startsWith(zh));
  const en = "Wait at least 10 days before you follow up. The law gave you two weeks. I could not find § 784.011 in our library. The Florida Condominium Act does not apply here, because you own a single-family home.";
  const two = await say("I got 14 days notice under the law. I own a single-family home in Florida.", [{ content: en }], { yes: (q) => q.startsWith("Sentence in the reply") && q.includes("could not find") });
  assert.equal(two.done.text, en);
  assert.equal(two.asked.length, 1);
  const nc = "Dear Board,\n\n§ 47F-3-107.1 requires a hearing before any fine.\n\nSincerely,\n[Your name]";
  const three = await say("Yes, write it.", [draft("Here.", letter(nc))], { state: looked("Want it?", "§ 47F-3-107.1: a hearing must be held", "My HOA in North Carolina fined me $50.") });
  assert.equal(three.done.own!.body, nc);
});

test("34：判断模型没答上，信框和来往里是同一封，写明没核对", async () => {
  const text = "Dear Board,\n\nPlease answer by [date].\n\nSincerely,\n[Your name]";
  const got = await say(POST_FL, [draft("Send it.", letter(text)), draft("Send it.", letter(text))], { down: true });
  assert.equal(got.done.own!.unchecked, true);
  assert.equal(got.done.own!.body, text);
  assert.ok(got.chat.includes(JSON.stringify(text).slice(1, -1)));
  assert.match(got.done.text, /could not check the facts/);
});

test("没改成：草稿照出，可疑的列着；回话不会空", async () => {
  const text = FENCE.replace("Please cancel", "I paid you $900 last week in cash. Please cancel");
  const got = await say(POST_FL, [draft("Send it.", letter(text)), new Error("down")], { yes: (q) => q.includes("$900") });
  assert.ok(got.done.text.startsWith("Send it.") && got.done.steps.includes("correct:failed"));
  assert.equal(got.done.own!.body, text);
  assert.deepEqual(got.done.own!.check, ["I paid you $900 last week in cash."]);
  assert.ok(!got.chat.includes("From our system"));
});

test("邮件：同一套；信单独放，请他核对的跟着", async () => {
  const text = FENCE.replace("Please cancel", "I paid you $900 last week in cash. Please cancel");
  const got = await say(`Fine\n\n${POST_FL}`, [draft("Send it.", letter(text)), draft("Send this one.", letter(FENCE))], { yes: (q) => q.includes("$900"), more: { channel: "email" } });
  assert.ok(got.done.text.startsWith("Send this one.") && !got.done.text.includes("\u2063"));
  assert.equal(got.done.own!.body, FENCE);
  assert.ok(!got.chat.includes("$900") && !got.done.own!.check);
});

test("表上由他签字担保的话一样核：它重填一次，编的那句不在表上，下一回也不会又回来", async () => {
  const facts = { state: "California", other: "Dan Roe", incidents: "He came at me with an axe. I fear for the safety of my wife and my five young children." };
  const form = (f: object) => ({ name: "fill_form", arguments: { form: "protection_order", facts: f } });
  const said = "I live in California. My neighbor Dan Roe came at me with an axe.";
  const got = await say(said, [draft("", form(facts)), { content: "File this form." }, draft("", form({ incidents: "He came at me with an axe." })), { content: "File the form today." }], { yes: about("I fear for the safety") });
  assert.match(handedBack(got.asked.slice(0, 3)), /The form says "I fear for the safety[^"]*" I did not find that they told you this\.[\s\S]*call fill_form again/);
  const forms = JSON.stringify((got.done as unknown as { forms: unknown }).forms);
  assert.ok(forms.includes("came at me with an axe") && !forms.includes("I fear for the safety"));
  assert.ok(!got.chat.includes("I fear for the safety") && got.done.text.includes("File the form today."));
  const kept = await say(said, [draft("", form(facts)), { content: "File this form." }, { content: "File the form today." }], { yes: about("I fear for the safety") });
  assert.match(kept.done.text, /You did not tell us these lines on the form\.[^\n]*\n- I fear for the safety/);
});
