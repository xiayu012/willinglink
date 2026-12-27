import assert from "node:assert/strict";
import { onlyContents, searchLaw, sectionNumbers, startsHere , named, source, stateCode, legalBasis } from "./law-search";

for (const [s, code] of [["tx", "TX"], ["Washington, D.C.", "DC"], ["D.C.", "DC"], ["Texas (TX)", "TX"], ["State of Ohio", "OH"], ["Washington State", "WA"], ["West Virginia", "WV"], ["U.S. Virgin Islands", "VI"], ["Austin, TX", "TX"], ["Ontario", ""], ["", ""]]) assert.equal(stateCode(s), code, s);

for (const [q, n] of [["Civil Code 5551 balcony inspection", "5551"], ["Property Code 2308.354", "2308.354"], ["765 ILCS 605/19 records", "605/19"], ["765 ILCS 605/14.5", "605/14.5"], ["D.C. 42-1903.10", "42-1903.10"], ["La. R.S. 9:1123.108", "9:1123.108"], ["A.R.S. 33-1803 fines", "33-1803"], ["what does 83.53 require", "83.53"], ["Section 14.5 of the act", "14.5"]] as const)
  assert.deepEqual(sectionNumbers([q]), [n], q);
for (const q of ["notice 10 days before", "a 20 percent increase", "the 2025 budget", "2025-2026 dues", "10-14 days", "1.5 times", "$12.50 fee", "on 12/27/2026", "24/7 access", "Section 8 tenants", "zip code 33101", "5.5 percent"]) assert.deepEqual(sectionNumbers([q]), [], q);
assert.equal(sectionNumbers(["§ 100 § 200 § 300 § 400 § 500"]).length, 4);
assert.ok(onlyContents("5550. Intent 5551. Inspection 5552. Records 5553. Fees 5554. Scope 5555. Dates"));
assert.ok(!onlyContents("5551. (a) The association shall inspect."));

(async () => {
  // 说了州但认不出：照实说，不去查联邦法，也不能引进信里。
  const lost = await searchLaw("Ontario", ["fines"]);
  assert.ok(lost.unknownState && /No law was searched/.test(lost[0].text));
  assert.equal(await legalBasis("Ontario", "a fine", async () => { throw new Error("must not ask"); }), null);
  process.env.AI_GATEWAY_API_KEY = "test";
  const rows = { number: [{ id: "toc", url: "u0", body: "5550. A 5551. B 5552. C 5553. D 5554. E" }, { id: "n", url: "u1", body: "5551. The board shall inspect." }], head: [{ id: "h", url: "u2", body: "Sec. 1. Inspection." }], word: [{ id: "w", url: "u3", body: "balconies inspection rule" }] };
  const sql = (broken: string[] = [], empty = false) => ((strings: TemplateStringsArray) => {
    const q = strings.join("?");
    const part = q.includes("(left(body, 90)") ? "number" : q.includes("ts_rank_cd") ? "word" : q.includes("ts_rank(") ? "head" : "vec";
    return broken.includes(part) ? Promise.reject(new Error(`${part} down`)) : Promise.resolve(empty || part === "vec" ? [] : rows[part]);
  }) as never;
  const down = (async () => { throw new Error("timeout"); }) as never;
  const up = (async () => new Response(JSON.stringify({ data: [{ embedding: [1, 0] }] }))) as never;
  const ask = ["Civil Code 5551 balcony inspection rules"];
  // 向量接口没通：标题、词面照查；点名的条号排最前，目录排最后。
  const words = await searchLaw("California", ask, { sql: sql(), request: down });
  assert.equal(words.wordsOnly, true);
  assert.deepEqual(words.map((p) => p.url), ["u1", "u0", "u2", "u3"]);
  // 一路查询坏了不连累别的。
  assert.deepEqual((await searchLaw("California", ask, { sql: sql(["head", "number"]), request: down })).map((p) => p.url), ["u3"]);
  // 全坏了：抛错，不当成“没有”。查过没有：空。
  await assert.rejects(searchLaw("California", ask, { sql: sql(["number", "head", "word"]), request: down }), /failed/);
  await assert.rejects(searchLaw("California", ask, { sql: sql(["number", "head", "word", "vec"]), request: up }), /failed/);
  const none = await searchLaw("California", ask, { sql: sql([], true), request: up });
  assert.deepEqual([none.length, none.wordsOnly], [0, undefined]);
  // 真库里的几种写法：条文从这里开始的认，别的条文提到它的不认；特区用长横。
  const starts = (n: string, body: string) => new RegExp(startsHere(n)).test(body);
  assert.ok(starts("5551", "pursuant to Section 4775. § 5551 (a) For purposes of this section") && starts("42-1903.10", "§ 42-1901.01 . § 42–1903.10. Insurance obtained by association"));
  assert.ok(!starts("5551", "compiled pursuant to Section 5551. (b) This") && !starts("42-1903.10", "This section is referenced in § 42-1903.10 . Temporary Legislation"));
  assert.equal(source("https://texas.public.law/statutes/tex._occ._code_section_2308.252"), "Texas Occupations Code");
  console.log("ok: law-search");
})();

// 出处：得州认职业法典，不跟着历史附注走；认不出的给网址。
assert.equal(named("https://statutes.capitol.texas.gov/Docs/OC/htm/OC.2308.htm", "Renumbered from Transportation Code, Section 684.053").split("\n")[0], "[From: Texas Occupations Code]");
assert.equal(source("https://statutes.capitol.texas.gov/docviewer/?docName=PR.209.htm"), "Texas Property Code");
assert.equal(source("https://www.hopb.co/illinois-condominium-property-act-765-ilcs-605"), "Illinois Condominium Property Act 765 ILCS 605");
assert.equal(source("https://example.org/x"), "https://example.org/x");
