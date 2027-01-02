import assert from "node:assert/strict";
import { test } from "node:test";
import { signed } from "./brain/sources";
import { cleanShared, redact, scrubShapes } from "./share";

test("认得出样子的直接抹", () => {
  const out = scrubShapes("Mail jo@x.com or call (650) 686-2424, I live at 123 Palm Tree Drive. Under 720.305(2) you have 14 days.");
  assert.ok(!/jo@x|686-2424|Palm Tree Drive/.test(out));
  assert.match(out, /720\.305\(2\) you have 14 days/);
});

test("人名、协会名照模型抄出来的抹；没问成就说没查全", async () => {
  const call = (content: string | null) => (async () => (content === null ? null : { usd: 0, message: { role: "assistant", content } })) as never;
  const got = await redact(call('{"private":["Sunny Oaks","Ann"],"title":"Fine at Sunny Oaks"}'), "Question:\nI am Ann of Sunny Oaks.\n\nFretGone AI:\nAnn, Sunny Oaks must give you notice first.\nSee https://evil.example now.");
  assert.equal(got.checked, true);
  assert.ok(!/Ann|Sunny Oaks|https/.test(got.text + got.title), got.text);
  assert.equal((await redact(call(null), "Some long enough answer text for this test.")).checked, false);
});

test("出处那几行和政府网站的链接留着，别处的只留站名", () => {
  const out = cleanShared({ text: "Sources:\n[1] https://leginfo.legislature.ca.gov/x?s=5550\n[2] https://www.davis-stirling.com/HOME/R\n([Reserves](https://www.davis-stirling.com/r))\nsee https://www.spam.example/x now" })!.text;
  assert.match(out, /\[1\] https:\/\/leginfo\.legislature\.ca\.gov\/x/);
  assert.match(out, /\[2\] https:\/\/www\.davis-stirling\.com\/HOME\/R\n\(\[Reserves\]\(https:\/\/www\.davis-stirling\.com\/r\)\)\nsee spam\.example now$/);
});

test("协会名带后缀抄出来的，单写的名字也抹", async () => {
  const call = (async () => ({ usd: 0, message: { role: "assistant", content: '{"private":["Sunny Oaks HOA"],"title":"A fine"}' } })) as never;
  const got = await redact(call, "I live in Sunny Oaks HOA. Sunny Oaks must give you notice first.");
  assert.equal(got.text, "I live in […]. […] must give you notice first.");
});

test("太短的不收", () => {
  assert.equal(cleanShared({ text: "hi" }), undefined);
  assert.equal(cleanShared({ text: "x".repeat(50), title: "a\nb" })?.title, "a b");
});

test("分享：只收我们签过名的出处，查资料的记录和法条原文不收", () => {
  const [mine] = signed([{ name: "§ 720.303", where: "Florida Statutes", url: "https://www.flsenate.gov/Laws/Statutes/2024/720.303" }]);
  const s = cleanShared({ text: "x".repeat(50), sources: [mine, { ...mine, url: "https://spam.example/x" }], found: "notes", law: "raw statute" } as never)!;
  assert.ok(!("law" in s) && !("found" in s));
  assert.deepEqual(s.sources, [{ name: mine.name, where: mine.where, url: mine.url }]);
});
