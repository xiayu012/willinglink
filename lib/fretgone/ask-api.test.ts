import assert from "node:assert/strict";
import { askApi, hashKey, type Key } from "./ask-api";
import { letterAt, ownLetter, sealLetter } from "./brain/own-letter";

const LAB = "fg_lab_aaaaaaaaaaaaaaaaaaaaaaaa", OUT = "fg_out_bbbbbbbbbbbbbbbbbbbbbbbb";
const keys: Record<string, Key> = { [hashKey(LAB)]: { name: "lab", lab: true, per_day: 100 }, [hashKey(OUT)]: { name: "partner", lab: false, per_day: 2 } };

(async () => {
  const seen: { headers: Headers; body: Record<string, unknown> }[] = [];
  const states: Record<string, Record<string, unknown>> = {};
  const count: Record<string, number> = {};
  const talk = `Ask for the rule.\n\n${sealLetter("Subject: Gate\n\nDear Board,\n\nPlease fix the gate.\n\nBo")}\n\nSend it today.`;
  const deps = {
    key: async (h: string) => keys[h],
    used: async (n: string) => (count[n] = (count[n] ?? 0) + 1),
    load: async (vid: string) => states[vid],
    brain: async (r: Request) => {
      const body = (await r.json()) as Record<string, unknown>;
      seen.push({ headers: r.headers, body });
      const vid = /fg_vid=([a-z0-9-]+)/.exec(r.headers.get("cookie") ?? "")![1];
      assert.match(vid, /^[a-z0-9-]{8,40}$/);
      states[vid] = { messages: [{ role: "user", content: body.text }] };
      if (body.text === "down") return new Response(`${JSON.stringify({ t: "failed" })}\n`);
      return new Response(`${JSON.stringify({ t: "text", piece: "Ask" })}\n${JSON.stringify({ t: "done", text: talk, usd: 0.05, steps: ["selfstep"], state: { secret: 1 }, offers: [{ id: "records", title: "Get the records", what: "Ask", href: "/#records-preview" }], own: { ...ownLetter(talk), at: letterAt(talk) } })}\n`);
    },
  };
  const ask = (key: string, body: unknown) => askApi(new Request("https://fretgone.com/api/open/v1/ask", { method: "POST", headers: key ? { authorization: `Bearer ${key}` } : {}, body: JSON.stringify(body) }), deps);

  assert.equal((await ask("fg_lab_wrongwrongwrongwrong", { text: "hi" })).status, 401);
  assert.equal((await ask(LAB, { text: " " })).status, 400);
  assert.equal((await ask("short", { text: "hi" })).status, 401);
  assert.equal(seen.length, 0, "钥匙带错、没有话的，不叫 AI");

  const first = await (await ask(LAB, { text: "The gate is broken.", options: { effort: "high", state: "x", due: 3 } })).json();
  assert.equal(first.reply, "Ask for the rule.\n\nSend it today.");
  assert.deepEqual([first.letter.subject, first.letter.body], ["Gate", "Dear Board,\n\nPlease fix the gate.\n\nBo"]);
  assert.deepEqual(first.next, [{ id: "records", title: "Get the records", what: "Ask", url: "https://fretgone.com/#records-preview" }]);
  assert.equal(first.cost_usd, 0.05);
  assert.ok(!("state" in first));
  assert.deepEqual([seen[0].body.effort, seen[0].body.due, seen[0].body.test, "state" in seen[0].body], ["high", undefined, true, false]);
  assert.match(seen[0].headers.get("cookie")!, /fg_team=1/);

  // 接着聊：从服务器上取那段对话。
  const next = await (await ask(LAB, { text: "They said no.", conversation: first.conversation })).json();
  assert.equal(next.conversation, first.conversation);
  assert.deepEqual(seen[1].body.state, { messages: [{ role: "user", content: "The gate is broken." }] });
  // 别的钥匙拿这个编号接不上；编的编号也不行。
  assert.equal((await ask(OUT, { text: "hi", conversation: first.conversation })).status, 404);
  assert.equal((await ask(LAB, { text: "hi", conversation: "zz" })).status, 404);

  // 给外面用的钥匙：不带测试标记，开关不认，不给看花了多少；到上限就停。
  const out = await (await ask(OUT, { text: "hi there", options: { model: "x" } })).json();
  assert.ok(!("cost_usd" in out) && !("steps" in out));
  assert.ok(!/fg_team/.test(seen.at(-1)!.headers.get("cookie")!) && !("model" in seen.at(-1)!.body) && !("test" in seen.at(-1)!.body));
  assert.equal((await ask(OUT, { text: "down" })).status, 502);
  assert.equal((await ask(OUT, { text: "again" })).status, 429);
  // 不带钥匙也能用：和给外面用的一样，不看花费、开关不认；能接着聊，接不上钥匙开的对话。
  const anon = await (await ask("", { text: "no key", options: { model: "x" } })).json();
  assert.ok(anon.conversation && !("cost_usd" in anon) && !("steps" in anon));
  assert.ok(!/fg_team/.test(seen.at(-1)!.headers.get("cookie")!) && !("model" in seen.at(-1)!.body) && !("test" in seen.at(-1)!.body));
  assert.equal((await ask("", { text: "more", conversation: anon.conversation })).status, 200);
  assert.equal((await ask("", { text: "hi", conversation: first.conversation })).status, 404);
  assert.equal((await ask(LAB, { text: "hi", conversation: anon.conversation })).status, 404);
  // 合起来一天 100 次。
  count.open = 99;
  assert.equal((await ask("", { text: "hundredth" })).status, 200);
  assert.equal((await ask("", { text: "over" })).status, 429);
  // 数不了次数时不答。
  const calls = seen.length;
  const blind = await askApi(new Request("https://fretgone.com/api/open/v1/ask", { method: "POST", body: JSON.stringify({ text: "hi" }) }), { ...deps, used: async () => Number.POSITIVE_INFINITY });
  assert.deepEqual([blind.status, seen.length], [429, calls]);
  // 同时开四个，各是各的对话。
  const four = await Promise.all([1, 2, 3, 4].map(async (n) => (await ask(LAB, { text: `case ${n}` })).json()));
  assert.equal(new Set(four.map((x) => x.conversation)).size, 4);
  console.log("ok: ask-api");
})();
