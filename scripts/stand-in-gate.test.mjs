// 替身的闸：写库、发信、别家主机一律出不去，查法条照常。STAND_IN_GATE_URL 给了连接串，就再拿真库验一遍“只读事务”（只查，不写）。
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const code = `
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import net from "node:net";
import https from "node:https";
import { disarm, fakeFetch, PRETEND } from "./scripts/stand-in/run.ts";
const need = createRequire(process.cwd() + "/scripts/x.cjs");
const gate = need("./stand-in/gate.cjs");
const native = globalThis.fetch;
const URL_ = process.env.STAND_IN_GATE_URL;
void (async () => {
  // 1. 语句：只有查那两张表的放行。
  const went = [];
  const sql = gate.gatedSql(async (s, v, text) => { went.push(text); return [{ id: "law", url: "u", body: "Sec. 1. x", doc: "d", name: "n", state: "TX", kind: "k", dist: 0.1, d: 0.1, r: 1 }]; });
  const key = "web:x";
  for (const q of [
    () => sql\`insert into fretgone.funnel_event (flow, step) values ('reminder', \${key})\`,
    () => sql\`update fretgone.funnel_event set ref = 'told' where step = \${key} returning detail\`,
    () => sql\`delete from fretgone.law_passage where state = \${"TX"}\`,
    () => sql\`with t as (insert into fretgone.ai_call_text (hash) values (\${key}) returning hash) select * from t\`,
    () => sql\`with old as (delete from fretgone.law_passage returning id) select id from fretgone.law_passage\`,
    () => sql\`select * from fretgone.funnel_event where step = \${key}\`,
    () => sql\`select id from fretgone.law_passage l join fretgone.funnel_event e on e.ref = l.id\`,
    () => sql\`select id from fretgone.law_passage, fretgone.funnel_event\`,
    () => sql\`select id from fretgone.law_passage, public.users\`,
    () => sql\`select id into fretgone.copy from fretgone.law_passage\`,
    () => sql\`select nextval('x') from fretgone.law_passage\`,
    () => sql\`select 1 from fretgone.law_passage; delete from fretgone.law_passage\`,
    () => sql\`select 1 from fretgone.law_passage where state = 'a' -- \${key}\`,
    () => sql\`select id from fretgone.law_passage \${sql\`where state = \${"TX"}\`}\`,
    () => sql.unsafe("select id from fretgone.law_passage"),
    () => sql.unsafe("delete from fretgone.law_passage where id = $1", ["1"]),
    () => sql.begin(async (tx) => tx\`insert into fretgone.violation_case (ref) values (\${key})\`),
  ]) assert.ok(Array.isArray(await q()));
  assert.deepEqual(went, []);
  assert.equal(gate.refused.length, 17);
  assert.ok(gate.refused.includes("write insert fretgone.funnel_event") && gate.refused.includes("write update fretgone.funnel_event") && gate.refused.includes("write delete fretgone.law_passage"));
  assert.ok(!gate.refused.join().includes(key));
  // 2. 回执的样子跟线上办成了一样。
  const [r] = await sql\`insert into fretgone.settlement_intake_rate (bucket, count) values (\${"b"}, 1) on conflict (bucket) do update set count = fretgone.settlement_intake_rate.count + 1 returning count\`;
  assert.equal(r.count, 1);
  const [row] = await sql\`insert into fretgone.funnel_event (flow, step, ref) values ('due_step', \${key}, 'waiting') returning id::int as id, step\`;
  assert.ok(row.id > 0 && row.step === key);
  assert.equal((await sql\`select count(*)::int as n from fretgone.board_meeting where initiator_email = \${"a"}\`)[0].n, 0);
  // 3. 网站自己查法条、查样本的每一条 SQL 都放得过去。
  need("./stand-in/hooks.cjs");
  const { searchLaw, searchSamples } = need("../lib/fretgone/brain/law-search");
  const vectors = async () => new Response(JSON.stringify({ data: [0, 1].map(() => ({ embedding: Array(512).fill(0.1) })) }));
  process.env.AI_GATEWAY_API_KEY = "t";
  const before = gate.refused.length;
  for (const request of [vectors, async () => new Response("", { status: 503 })]) {
    await searchLaw("TX", ["Property Code 209.006 notice before a fine is charged to owners", "removal of a director by the members 605/19"], { sql, request });
    await searchSamples("TX", ["parking on the street overnight"], { sql, request });
  }
  assert.ok(went.length >= 5);
  assert.deepEqual(gate.refused.slice(before), []);
  // 4. 几只手真走一遍：写和寄都拦下了，回给 AI 的还是线上办成了的样子。
  let real = 0;
  globalThis.fetch = fakeFetch({ real: async () => { real++; return new Response("x"); }, log: () => {}, answer: async () => ({ content: "" }) });
  Object.assign(process.env, PRETEND, { POSTGRES_URL: "stand-in:" });
  const { hands } = need("../lib/fretgone/brain/hands/connect"), { run: sendLetter } = need("../lib/fretgone/brain/hands/send-letter");
  const { remindOn } = need("../lib/fretgone/brain/due-step"), { askHomes } = need("../lib/fretgone/brain/ask-homes"), { startSurvey } = need("../lib/fretgone/owner-survey/actions");
  const { ownerVote } = need("../lib/fretgone/brain/owner-vote"), { startAssessment } = need("../lib/fretgone/assessment/actions"), { startBuild } = need("../lib/fretgone/brain/builds");
  const said = "I am Pat Roe, pat@example.org, unit 4 in Oakview, Texas condo. The roof leaks into my bedroom. Others: ann@example.org, bob@example.org, board@example.org. Notice 10 days, quorum 10 percent, 40 homes.";
  const who = { key, said, ip: "203.0.113.7", team: false }, h = hands(who), soon = (n) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
  const mails = () => gate.refused.filter((x) => x === "send gmail.googleapis.com").length;
  const does = async (name, run, good) => { const had = mails(), got = await run(); assert.ok(good(got), name + " " + JSON.stringify(got)); assert.equal(mails() - had, name === "set_reminder" || name === "hand_to_dev" ? 0 : 1, name + " mail"); };
  await does("set_reminder", () => remindOn(key)({ on: soon(9), about: "call the board" }), (x) => x.set === true);
  await does("send_letter", () => sendLetter({ to: ["board@example.org"], subject: "Roof leak", letter: "Dear Board,\\n\\nPlease repair the roof over unit 4 within ten days.\\n\\nPat Roe", their_name: "Pat Roe", their_email: "pat@example.org" }, who), (x) => x.sent_to === "pat@example.org" && x.waiting_for);
  await does("photo_record", () => h.photo_record.use({ about: "water in the bedroom", state: "Texas", their_name: "Pat Roe", their_email: "pat@example.org" }, said), (x) => x.sent === true);
  await does("call_board_meeting", () => h.call_board_meeting.use({ their_email: "pat@example.org", directors: ["ann@example.org"], time_zone: "America/Chicago" }, said), (x) => x.sent === true);
  await does("open_claim", () => h.open_claim.use({ their_email: "pat@example.org", state: "TX" }, said), (x) => x.sent === true);
  await does("ask_people", () => askHomes({ who: "named_people", list: ["Ann ann@example.org"], answer: "choose", title: "Did you see the leak?", choices: ["Yes", "No"], association: "Oakview", their_name: "Pat Roe", their_email: "pat@example.org" }, said, (b) => startSurvey(b, who.ip, false)), (x) => x.sent_to === "pat@example.org" && x.people === 1);
  const homes = "\\nHomes: Unit 1, Ann Lee, ann@example.org; Unit 2, Bob Ray, bob@example.org. Dues go from $200 to $230 a month on " + soon(80) + ". Meeting " + soon(40) + " at 7 pm.";
  await does("hold_owner_vote", () => ownerVote({ for: "dues", monthly: 230, monthly_now: 200, what_it_pays: "insurance", why: "The premium rose", budget: "Insurance $30,000", association: "Oakview", state: "Texas", condo: true, meeting: soon(40) + " 19:00", time_zone: "America/Chicago", starts_on: soon(80), their_name: "Pat Roe", their_email: "pat@example.org", other_directors: ["bob@example.org"], homes: ["Unit 1, Ann Lee, ann@example.org", "Unit 2, Bob Ray, bob@example.org"], they_are_a_director: true, threshold_unknown: true }, said + homes, (b) => startAssessment(b, who.ip, false)), (x) => x.homes === 2 && x.waiting_for);
  await does("hand_to_dev", () => startBuild({ request: "a pool log", slug: "pool-log" }), (x) => x?.id > 0 && x.key);
  assert.equal(real, 0);
  // 5. 请求：发信拦下、给回执；别的写、我们自己的网站、带钥匙的读都不出去。
  let out = 0;
  const f = fakeFetch({ real: async () => { out++; return new Response("x"); }, log: () => {}, answer: async () => ({ content: "" }) });
  const sent = await f("https://gmail.googleapis.com/gmail/v1/users/me/messages/send", { method: "POST", body: "{}" });
  assert.ok(sent.ok && (await sent.json()).threadId);
  for (const [u, o] of [["https://api.twilio.com/x", { method: "POST" }], ["https://api.vercel.com/x", {}], ["https://fretgone.com/", {}], ["https://example.org/", {}], ["https://ai-gateway.vercel.sh/v1/images", { method: "POST", body: "{}" }]]) assert.equal((await f(u, o)).status, 503);
  assert.equal(out, 0);
  assert.ok(gate.refused.includes("send gmail.googleapis.com") && gate.refused.includes("POST api.twilio.com"));
  for (const bad of ["https://fretgone.com/a", "https://x.vercel.app", "http://localhost:3000", "http://10.0.0.1/", "https://www.googleapis.com/", "file:///c:/x", "https://a:b@example.org/"]) assert.equal(gate.pageUrl(bad), undefined, bad);
  assert.ok(gate.pageUrl("https://statutes.capitol.texas.gov/Docs/PR/htm/PR.209.htm"));
  // 6. 套接字：绕开 fetch 也连不出去。
  gate.gateSockets();
  const fails = (s) => new Promise((ok, no) => { s.on("connect", () => no(new Error("it connected"))); s.on("error", (e) => ok(e.message)); });
  assert.match(await fails(net.connect(443, "example.com")), /refused by the stand-in/);
  assert.match(await fails(net.connect({ host: "smtp.gmail.com", port: 465 })), /refused by the stand-in/);
  assert.match(await fails(https.get("https://api.twilio.com/")), /refused by the stand-in/);
  await assert.rejects(native("https://example.com/"));
  assert.ok(gate.refused.includes("connection api.twilio.com") && gate.refused.includes("connection example.com"));
  const env = { POSTGRES_URL: "u", DB_POSTGRES_URL: "u", TWILIO_AUTH_TOKEN: "t", GOOGLE_GMAIL_REFRESH_TOKEN: "g", PATH: "p" };
  disarm(env);
  assert.deepEqual(env, { PATH: "p" });
  // 7. 真库：查得到法条；同一条路上硬塞一条写，服务器自己拒绝。
  if (URL_) {
    const library = gate.readOnlyLibrary(URL_), tag = (s, ...v) => library(s, v);
    assert.equal((await tag\`select id from fretgone.law_passage where state = \${"TX"} limit 2\`).length, 2);
    const live = gate.gatedSql(library);
    assert.equal((await live\`select id from fretgone.law_passage where state = \${"TX"} limit 2\`).length, 2);
    await assert.rejects(tag\`delete from fretgone.law_passage where false\`, (e) => e.code === "25006");
    await assert.rejects(tag\`insert into fretgone.funnel_event (flow, step) select 'x', 'x' where false\`, (e) => e.code === "25006");
    console.log("ok real library, read-only on the server");
  }
  console.log("ok stand-in gate");
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
`;
const file = new URL('../.stand-in-gate-check.ts', import.meta.url);
writeFileSync(file, code);
try { process.stdout.write(execFileSync(process.execPath, ['--import', 'tsx', fileURLToPath(file)], { cwd: new URL('..', import.meta.url), encoding: 'utf8' })); } finally { rmSync(file); }
