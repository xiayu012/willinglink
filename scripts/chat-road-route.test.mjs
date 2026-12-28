// 真接口（app/api/open/brain 的 POST）走一遍：默认走聊天那条路，信在信框里；开关关掉退回卷宗；问模型不成两条路给的一样。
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
let asked = [], broken = false;
const LETTER = "To the Board of Directors:\\n\\nPlease confirm in writing that no approval is required.\\n\\nSincerely,\\n[Your name]";
globalThis.fetch = fakeFetch({ real: (async () => new Response("", { status: 503 })), log: () => {}, answer: async (q, kind) => {
  if (kind === "decide") return { decisions: q.questions.map(() => 0.05) };
  if (broken) throw new Error("down");
  asked.push(q);
  const tools = (q.tools ?? []).map((t) => t.function.name), has = (n) => tools.includes(n);
  if (has("put_in_file")) return { tool_calls: [{ name: "put_in_file", arguments: { who: "owner", point: "P", facts: [], letter: "Subject: Siding\\n\\n" + LETTER } }] };
  if (has("correct_letter")) return { content: "NOTHING" };
  if (has("write_letter") && !q.messages.some((m) => m.role === "assistant")) return { content: "They have no say over siding.", tool_calls: [{ name: "write_letter", arguments: { to: "Board", asks_for: "x", subject: "Siding", text: LETTER } }] };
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
  assert.ok(Array.isArray(one.done.own.at) && one.lines.some((l) => l.t === "text" && /no say over siding/.test(l.piece)));
  const first = asked.find((q) => (q.tools ?? []).some((t) => t.function.name === "write_letter"));
  assert.match(first.messages.at(-1).content, /connecting from Texas/);
  asked = [];
  const two = await say("They wrote back: no such rule.", one.done.state);
  const seen = JSON.stringify(asked[0].messages);
  assert.ok(seen.includes("no say over siding") && seen.includes("no approval is required") && seen.includes("no such rule"));
  assert.match(two.done.text, /Told\\./);
  // 邮件走同一条路。
  const mail = await say("Siding\\n\\nDo we need HOA approval to repair our siding?", undefined, { channel: "email" });
  assert.ok(mail.done.steps.includes("chat-road") && mail.done.own.body.includes("no approval is required") && !mail.done.text.includes("\\u2063"));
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
