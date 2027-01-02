// 真接口（app/api/open/brain 的 POST）走一遍：默认走聊天那条路，信在信框里；开关关掉退回卷宗；问模型不成两条路给的一样。
// 邮件里写的信下一封看得到，每步的记录是同一个编号、一封一回合。
// 邮件两封接得上：第二封看得到第一封的整段来往，法院证据册的选择还在，这一件自己的旧话不再当“以前聊过的”递一遍。
// 问模型、库、next/server 都是替身，不上网。
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const code = `
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { fakeFetch } from "./scripts/stand-in/run.ts";
const need = createRequire(process.cwd() + "/scripts/x.cjs");
Object.assign(process.env, { AI_GATEWAY_API_KEY: "t", POSTGRES_URL: "stand-in:", FRETGONE_BEYOND_LETTER: "0", FRETGONE_SECOND_THOUGHT: "0" });
need("./stand-in/hooks.cjs");
process.env.FEATURE_PIPELINE_SECRET = "s";
// 库：只记对话相关的行，别的问什么都是空的。
const rows = [], logged = [];
const db = () => { const sql = (strings, ...v) => {
  if (!strings.raw) return strings;
  const t = strings.join("?");
  if (/insert into fretgone.funnel_event/.test(t)) { const flow = /values \\('(\\w+)'/.exec(t)?.[1]; if (flow) rows.push({ flow, step: v[0], detail: v.at(-1), created_at: new Date() }); return Promise.resolve([]); }
  if (/insert into fretgone.ai_call /.test(t)) { logged.push({ cid: v[1], turn: v[2], steps: JSON.parse(v[4]) }); return Promise.resolve([]); }
  if (/violation_case/.test(t)) return Promise.resolve([{}]);
  const flow = /flow = '(case_file|plate)'/.exec(t)?.[1];
  return Promise.resolve(flow ? rows.filter((x) => x.flow === flow && x.step === v[0]).reverse() : []);
}; sql.end = async () => {}; sql.json = (x) => x; return sql; };
need("./stand-in/db.cjs"); need.cache[need.resolve("./stand-in/db.cjs")].exports = db;
const later = []; need("./stand-in/next-server.cjs").after = (f) => { later.push(f); };
// 跟真的一样，回话发完才跑。
const flush = async () => { while (later.length) { const f = later.shift(); await (typeof f === "function" ? f() : f); } };
// 走到哪一步：看最后那条用户消息收尾的问话。
const Q = need("../lib/fretgone/brain/own-words");
const STEPS = { point: [Q.ONE_POINT], look: [Q.SETTLE_IT], decide: [Q.WHAT_NOW, Q.WHAT_NEXT], make: [Q.CARRY_OUT], tell: [Q.ANSWER_THEM] };
const stepOf = (q) => { const last = String(q.messages.findLast((m) => m.role === "user")?.content ?? ""); return Object.keys(STEPS).find((k) => STEPS[k].some((x) => last.endsWith(x))) ?? (last.includes(Q.BELOW_WORDS) ? "tell" : undefined); };
const at = (step) => asked.filter((q) => stepOf(q) === step);
let hand;
let asked = [], broken = false, tells = false;
const LETTER = "To the Board of Directors:\\n\\nPlease confirm in writing that no approval is required.\\n\\nSincerely,\\n[Your name]";
globalThis.fetch = fakeFetch({ real: (async () => new Response("", { status: 503 })), log: () => {}, answer: async (q, kind) => {
  if (kind === "decide") return { decisions: q.questions.map((x) => 0.05) };
  if (broken) throw new Error("down");
  asked.push(q);
  const tools = (q.tools ?? []).map((t) => t.function.name), has = (n) => tools.includes(n);
  const last = q.messages.at(-1);
  if (has("put_in_file")) return { tool_calls: [{ name: "put_in_file", arguments: { who: "owner", point: "P", facts: [], letter: "Subject: Siding\\n\\n" + LETTER } }] };
  if (has("correct_letter")) return { content: "NOTHING" };
  if (has("hand_back")) return { tool_calls: [{ name: "hand_back", arguments: { holds: "yes" } }] };
  const step = stepOf(q), begun = last.role !== "tool", firstTime = !JSON.stringify(q.messages).includes("They wrote on");
  const letter = (subject) => ({ tool_calls: [{ name: "write_letter", arguments: { to: "Board", asks_for: "x", subject, text: LETTER } }] });
  if (step === "look") return begun ? { tool_calls: [{ name: "state_office", arguments: { state: "Texas", about: "x" } }] } : { content: "FOUND" };
  // 没翻过那张表的说明就填：先拿到那一页，照着再叫一次。
  if (step === "make") return !begun && String(last.content).includes("nothing filled yet") ? { tool_calls: [hand] } : !begun ? { content: "Nothing." } : tells ? letter("Parking rule") : hand ? { tool_calls: [hand] } : firstTime ? letter("Siding") : { content: "Nothing." };
  if (step === "tell") return { content: tells ? "Send this to the board." : hand ? "Done." : firstTime ? "They have no say over siding." : "Told." };
  return { content: "Told." };
} });
const { POST } = need("../app/api/open/brain/route");
const say = async (text, state, more = {}) => {
  const r = await POST(new Request("https://x.test/api/open/brain", { method: "POST", headers: { "content-type": "application/json", cookie: "fg_team=1", "x-vercel-ip-country": "US", "x-vercel-ip-country-region": "TX", "x-forwarded-for": "203.0.113.7" }, body: JSON.stringify({ text, test: true, ...more, ...(state ? { state } : {}) }) }));
  const lines = (await r.text()).split("\\n").filter(Boolean).map((l) => JSON.parse(l));
  return { lines, done: lines.at(-1) };
};
void (async () => {
  const one = await say("Do we need HOA approval to repair our siding?");
  assert.ok(one.done.steps.includes("chat-road"), JSON.stringify(one.done).slice(0, 500));
  assert.match(one.done.own.body, /no approval is required/);
  assert.ok(Array.isArray(one.done.own.at) && /no say over siding/.test(one.done.text) && !one.lines.some((l) => l.t === "text") && one.lines.some((l) => l.tool === "look_again"));
  assert.deepEqual(asked.map(stepOf).filter(Boolean), ["point", "look", "look", "decide", "make", "make", "tell"]);
  for (const step of ["look", "make", "tell"]) assert.match(at(step)[0].messages.at(-1).content, /connecting from Texas/, step);
  asked = [];
  const two = await say("They wrote back: no such rule.", one.done.state);
  assert.deepEqual(asked.map(stepOf).filter(Boolean), ["decide", "make", "tell"]);
  const seen = JSON.stringify(asked[0].messages);
  assert.ok(seen.includes("no say over siding") && seen.includes("no approval is required") && seen.includes("no such rule"));
  assert.match(two.done.text, /Told\\./);
  // 没有回头看那一步，另外那条“补一句”这条路上没有了。
  process.env.FRETGONE_SECOND_THOUGHT = "1";
  const more = await say("Do we need HOA approval to repair our siding?", undefined, { more: true });
  assert.ok(more.done.t === "done" && !more.lines.some((l) => l.t === "more"));
  process.env.FRETGONE_SECOND_THOUGHT = "0";
  // 邮件走同一条路。
  const mail = await say("Siding\\n\\nDo we need HOA approval to repair our siding?", undefined, { channel: "email" });
  assert.ok(mail.done.steps.includes("chat-road") && mail.done.own.body.includes("no approval is required") && !mail.done.text.includes("\\u2063"));
  // 两封邮件，同一条往来。
  const { signWho } = need("../workers/gmail/who.mjs"), who = "ann@example.com";
  const letterIn = (text) => say(text, undefined, { channel: "email", who, whoSig: signWho(who), reply: true, background: "" });
  hand = { name: "fill_form", arguments: { form: "court_window", facts: { kind: "harassment" } } };
  await letterIn("Neighbor with an axe\\n\\nMy name is Ann Lee, ann@example.com, California. He came at me with an axe.");
  await flush();
  const kept = JSON.parse(rows.findLast((x) => x.flow === "case_file").detail);
  assert.ok(kept.chat.messages.length > 1 && !kept.matter && /^[a-f0-9]{12}$/.test(kept.cid), "往来里存的是同一种记录");
  rows.push({ flow: "plate", step: "email:" + who, detail: JSON.stringify({ c: "email", u: "ANOTHER MATTER", a: "ok", k: "000000000000" }), created_at: new Date() });
  hand = { name: "photo_record", arguments: { about: "What he does", state: "California", their_name: "Ann Lee", their_email: who } };
  asked = [];
  await letterIn("Re: Neighbor with an axe\\n\\nLet us keep photos. ann@example.com");
  const main = at("make");
  const mailSeen = main[0].messages.map((m) => m.content ?? "").join("\\n");
  assert.ok(mailSeen.includes("He came at me with an axe") && mailSeen.includes("We told them:"));
  assert.ok(mailSeen.includes("ANOTHER MATTER") && mailSeen.split("He came at me with an axe").length === 2, "这一件自己的旧话只有一份");
  assert.match(main[1].messages.at(-1).content, /"court_book":"harassment"/, "上一封定的法院证据册还在");
  hand = undefined;
  // 邮件里写的那封在他手里，也在下一封看得到的来往里。
  await flush();
  logged.length = 0;
  tells = true;
  const told = await letterIn("Parking\\n\\nThey towed my car.");
  assert.ok(told.done.own.subject === "Parking rule" && told.done.text.startsWith("Send this to the board."), JSON.stringify(told.done).slice(0, 600));
  await flush();
  tells = false;
  asked = [];
  await letterIn("Re: Parking\\n\\nThey answered no.");
  await flush();
  for (const step of ["decide", "make", "tell"]) assert.match(at(step)[0].messages.at(-1).content, /Letter we wrote for them, to Board:[\\s\\S]*Subject: Parking rule[\\s\\S]*no approval is required/, step);
  assert.deepEqual(logged.map((x) => [x.cid, x.turn]), [[told.done.state.cid, 1], [told.done.state.cid, 2]]);
  assert.deepEqual(logged[0].steps.filter((x) => x.kind === "model" && ["point", "settle", "decide", "do", "tell"].includes(x.why)).map((x) => x.why), ["point", "settle", "settle", "decide", "do", "do", "tell"]);
  // 退回卷宗：上一回合的事还在。
  process.env.FRETGONE_CHAT_ROAD = "0";
  asked = [];
  const old = await say("They wrote back: no such rule.", one.done.state);
  assert.ok(old.done.steps.includes("case-file") && !old.done.steps.includes("chat-road"));
  assert.ok(JSON.stringify(asked[0].messages).includes("no approval is required"));
  // 再回到聊天：在卷宗那条路上说的也接得上。
  delete process.env.FRETGONE_CHAT_ROAD;
  asked = [];
  await say("And now?", old.done.state);
  assert.equal(JSON.stringify(asked[0].messages).split("no such rule").length, 2);
  // 问不成：两条路给访客的一样。
  broken = true;
  const down = await say("Do we need approval?");
  process.env.FRETGONE_CHAT_ROAD = "0";
  assert.deepEqual(down.done, (await say("Do we need approval?")).done);
  console.log("ok chat road through the real route");
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
`;
const { writeFileSync, rmSync } = await import('node:fs');
const file = new URL('../.chat-road-check.ts', import.meta.url);
writeFileSync(file, code);
try { process.stdout.write(execFileSync(process.execPath, ['--import', 'tsx', fileURLToPath(file)], { cwd: new URL('..', import.meta.url), encoding: 'utf8' }).split('\n').filter((l) => l.startsWith('ok')).join('\n') + '\n'); } finally { rmSync(file); }
