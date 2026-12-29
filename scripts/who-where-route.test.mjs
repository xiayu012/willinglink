// 真接口走一遍：谁、在哪、出了什么事。问模型、库、发信都是替身，不上网。
import { execFileSync } from 'node:child_process';
import { rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const code = `
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { fakeFetch } from "./scripts/stand-in/run.ts";
const need = createRequire(process.cwd() + "/scripts/x.cjs");
Object.assign(process.env, { AI_GATEWAY_API_KEY: "t", POSTGRES_URL: "stand-in:", FRETGONE_BEYOND_LETTER: "0", FRETGONE_SECOND_THOUGHT: "0" });
need("./stand-in/hooks.cjs");
process.env.FEATURE_PIPELINE_SECRET = "s";
const db = () => { const sql = (strings) => (strings.raw ? Promise.resolve(/violation_case/.test(strings.join("?")) ? [{}] : []) : strings); sql.end = async () => {}; sql.json = (x) => x; return sql; };
need("./stand-in/db.cjs"); need.cache[need.resolve("./stand-in/db.cjs")].exports = db;
need("./stand-in/next-server.cjs").after = () => {};
// 走到哪一步：看最后那条用户消息收尾的问话。
const Q = need("../lib/fretgone/brain/own-words");
const STEPS = { point: [Q.ONE_POINT], look: [Q.SETTLE_IT, Q.WHAT_NOW, Q.WHAT_NEXT], make: [Q.CARRY_OUT], tell: [Q.TELL_THEM, Q.ANSWER_THEM] };
const stepOf = (q) => { const last = String(q.messages.findLast((m) => m.role === "user")?.content ?? ""); return Object.keys(STEPS).find((k) => STEPS[k].some((x) => last.endsWith(x))); };
// steps：叫工具的，查的给查那一步、办的给办那一步；说的话给最后跟他说那一步。urgent：判断模型说此刻出没出事；null 是没问成。
let steps = [], urgent = 0.05, asked = [], judged = [], slowPoint = 0, slowJudge = 0;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
globalThis.fetch = fakeFetch({ real: (async () => new Response("", { status: 503 })), log: () => {}, answer: async (q, kind) => {
  if (kind === "decide") {
    const mine = /danger/.test(q.questions[0].instructions) && q.questions.length === 1;
    if (mine) { judged.push(q); await wait(slowJudge); if (urgent === null) throw new Error("down"); }
    return { decisions: q.questions.map(() => (mine ? urgent : 0.05)) };
  }
  const last = String(q.messages.at(-1).content ?? ""), tools = (q.tools ?? []).map((t) => t.function.name);
  if (last.startsWith("Translate each string")) { const list = JSON.parse(last.slice(last.indexOf("\\n\\n") + 2)); return { content: JSON.stringify(list.map((x) => "ES<" + x + ">")) }; }
  const step = stepOf(q);
  if (step === "point") { await wait(slowPoint); return { content: "P" }; }
  if (!step) return { content: "NOTHING" };
  asked.push(q);
  const mine = steps.findIndex((x) => (x.tool_calls ? step === (x.tool_calls[0].name === "state_office" ? "look" : "make") : step === "tell"));
  return mine < 0 ? { content: step === "tell" ? "Told." : "Fine." } : steps.splice(mine, 1)[0];
} });
const { POST } = need("../app/api/open/brain/route");
const say = async (text, state, more = {}) => {
  const began = Date.now(), r = await POST(new Request("https://x.test/api/open/brain", { method: "POST", headers: { "content-type": "application/json", cookie: "fg_team=1; fg_vid=abcdefgh1234", "x-vercel-ip-country": "US", "x-vercel-ip-country-region": "OH", "x-forwarded-for": "203.0.113.7" }, body: JSON.stringify({ text, test: true, ...more, ...(state ? { state } : {}) }) }));
  let first = 0, all = ""; const read = r.body.getReader(), dec = new TextDecoder();
  for (;;) { const { done, value } = await read.read(); if (done) break; all += dec.decode(value, { stream: true }); if (!first && all.includes('"t":"text"')) first = Date.now() - began; }
  const lines = all.split("\\n").filter(Boolean).map((l) => JSON.parse(l));
  return { lines, first, done: lines.at(-1) };
};
const reset = () => { asked = []; judged = []; steps = []; urgent = 0.05; slowPoint = slowJudge = 0; };
const result = (name) => { for (const q of asked.slice().reverse()) { const m = q.messages.findLast((x) => x.role === "tool"); if (m) return m.content; } };
void (async () => {
  // “管不了董事会”不是停电：不给热线、不摆维修，走正路。
  const over = await say("We have no power over the board. They do whatever they like with our dues in Florida.");
  assert.ok(over.done.steps.includes("chat-road") && !over.done.steps.includes("urgent-repair") && over.done.hotline === "" && !over.done.text.includes("911"), JSON.stringify(over.done).slice(0, 400));
  assert.equal(judged.length, 1);

  // 真出事：热线、维修、头一句，还是走正路；关键点再慢也不等它。
  reset(); urgent = 0.95; slowPoint = 3000;
  const leak = await say("Water is coming through my ceiling right now!");
  assert.ok(leak.done.steps.includes("chat-road") && leak.done.steps.includes("urgent-repair") && leak.done.hotline);
  assert.match(leak.done.text, /^If anyone is in danger, call 911 first\\.[\\s\\S]*Told\\./);
  assert.ok(leak.first < 1500, "头一句等了 " + leak.first);
  console.log("ok first words ms " + leak.first);
  // 说着别的事还算在出事，头一句不再说；修好了就完，页面上的热线也撤掉。
  reset(); urgent = 0.05;
  const still = await say("Who pays for this?", leak.done.state);
  assert.ok(still.done.hotline && !still.done.text.includes("911 first"));
  reset(); urgent = 0.95;
  const fixed = await say("It was fixed in May.", still.done.state);
  assert.ok(fixed.done.hotline === "" && !fixed.done.state.urgent && !fixed.done.steps.includes("urgent-repair"));
  // 判断模型慢：回答照样先到，不等它。
  reset(); slowJudge = 1500; urgent = 0.05;
  const slow = await say("They have no power to fine me, says my neighbor.");
  assert.ok(slow.first < 1200, "回答被判断模型挡了 " + slow.first);
  // 没问成：给热线，走正路，不摆维修。
  reset(); urgent = null;
  const down = await say("I smell gas in the hallway.");
  assert.ok(down.done.hotline && down.done.steps.includes("chat-road") && !down.done.steps.includes("urgent-repair"));

  // 名单在文件里、话在六千字以后：地址都认。
  reset();
  const ask = (list) => ({ tool_calls: [{ name: "send_letter", arguments: { to: list, their_name: "Jane Lee", their_email: "jane@lee.com" } }] });
  steps = [ask(["board@oak.org"])];
  await say("Our gate is broken. ".repeat(330) + "I am Jane Lee, jane@lee.com. Send it to board@oak.org.");
  assert.match(result(), /there is no letter yet/); // 地址认了，才轮到说没有信
  reset(); steps = [ask(["ann@x.com"])];
  const mailIn = (text, attached, more) => say(text, undefined, { channel: "email", who: "jane@lee.com", whoSig: need("../workers/gmail/who.mjs").signWho("jane@lee.com"), attached, ...more });
  await mailIn("Vote\\n\\nPlease write to the people in the file. Jane Lee, jane@lee.com", "r.txt: Unit 1, Ann Bo, ann@x.com");
  assert.match(result(), /there is no letter yet/); // 地址认了，才轮到说没有信
  // 只有我们自己的邮件里写过的地址，不算他给的。
  reset(); steps = [ask(["ours@x.com"])];
  await mailIn("Re: Vote\\n\\nSend it. Jane Lee, jane@lee.com\\n\\nOn Tue, Dec 22, 2026, FretGone wrote:\\n> Try ours@x.com", "", { background: "Our emails with them, oldest first:\\nWe sent (Vote):\\nTry ours@x.com", reply: true });
  assert.match(result(), /never gave this address: ours@x.com/);

  // 主席叫 Virginia：猜的州还在，AI 自己读；没用上猜的就不说“您没说在哪个州”。
  const office = (state, guess) => ({ tool_calls: [{ name: "state_office", arguments: { state, about: "fines", ...(guess === undefined ? {} : { state_is_a_guess: guess }) } }] });
  reset(); steps = [office("Ohio", true)];
  const cole = await say("Our HOA president Virginia Cole keeps fining me $50.");
  assert.match(asked[0].messages.at(-1).content, /connecting from Ohio, which is only a guess/);
  assert.doesNotMatch(asked[0].messages.at(-1).content, /state they named/);
  assert.ok(asked[0].tools.find((t) => t.function.name === "read_law").function.parameters.properties.state_is_a_guess);
  assert.equal(steps.length, 0);
  assert.match(cole.done.text, /You did not say which state, so I looked up Ohio law/);
  reset(); steps = [office("Ohio", false)];
  assert.doesNotMatch((await say("Our place near Dayton got a $50 fine.")).done.text, /did not say which state/);
  reset();
  await say("My condo in Austin TX fined me.");
  assert.doesNotMatch(asked[0].messages.at(-1).content, /connecting from/);

  // 西班牙文：代码添的那句翻过去；日文不夹中文；中文里跟着“你”。
  reset(); steps = [office("Ohio", true), { content: "No pagues la multa todavía, porque la junta no te dio aviso." }];
  const es = await say("Mi asociación me multó cien dólares por mi cerca y no me dio aviso.");
  assert.match(es.done.text, /ES<You did not say which state/);
  assert.ok(es.done.steps.some((x) => x.startsWith("same-tongue:es")));
  reset(); steps = [office("Ohio", true), { content: "まだ罰金を払わないでください。通知がなかったからです。" }];
  assert.doesNotMatch((await say("管理組合が私のフェンスに罰金を科しました。どうすればいいですか。")).done.text, /您|位置/);
  reset(); steps = [office("Ohio", true), { content: "你先别付罚款，他们没有提前通知你。" }];
  const zh = await say("小区业委会罚了我一百美元，没有通知过我。");
  assert.ok(zh.done.text.includes("你没说在哪个州") && !zh.done.text.includes("您"), zh.done.text);
  reset();
  assert.match((await say("thanks", zh.done.state)).done.text, /不客气|Told/);
  console.log("ok who and where through the real route");
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
`;
const file = new URL('../.who-where-check.ts', import.meta.url);
writeFileSync(file, code);
try { process.stdout.write(execFileSync(process.execPath, ['--import', 'tsx', fileURLToPath(file)], { cwd: new URL('..', import.meta.url), encoding: 'utf8' }).split('\n').filter((l) => l.startsWith('ok')).join('\n') + '\n'); } finally { rmSync(file); }
