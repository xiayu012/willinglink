import assert from "node:assert/strict";
import { LAW_MAX, cleanText, newOnly, noRule, onlyContents, searchLaw, sectionNumbers, startsHere , named, source, stateCode, legalBasis } from "./law-search";

for (const [s, code] of [["tx", "TX"], ["Washington, D.C.", "DC"], ["D.C.", "DC"], ["Texas (TX)", "TX"], ["State of Ohio", "OH"], ["Washington State", "WA"], ["West Virginia", "WV"], ["U.S. Virgin Islands", "VI"], ["Austin, TX", "TX"], ["Ontario", ""], ["", ""]]) assert.equal(stateCode(s), code, s);

for (const [q, n] of [["Civil Code 5551 balcony inspection", "5551"], ["Property Code 2308.354", "2308.354"], ["765 ILCS 605/19 records", "605/19"], ["765 ILCS 605/14.5", "605/14.5"], ["D.C. 42-1903.10", "42-1903.10"], ["La. R.S. 9:1123.108", "9:1123.108"], ["A.R.S. 33-1803 fines", "33-1803"], ["what does 83.53 require", "83.53"], ["Section 14.5 of the act", "14.5"]] as const)
  assert.deepEqual(sectionNumbers([q]), [n], q);
for (const [q, n] of [["42 U.S.C. 3617 retaliation", ["3617"]], ["42 U.S.C. 3604, 3617; state act", ["3604", "3617"]], ["42 U.S.C. 3610(a), 3613", ["3610", "3613"]], ["Section 5551, 120 days later", ["5551"]], ["Section 5551, 2025 session", ["5551"]]] as const) assert.deepEqual(sectionNumbers([q]), n, q);
for (const q of ["notice 10 days before", "a 20 percent increase", "the 2025 budget", "2025-2026 dues", "10-14 days", "1.5 times", "$12.50 fee", "on 12/27/2026", "24/7 access", "Section 8 tenants", "zip code 33101", "5.5 percent"]) assert.deepEqual(sectionNumbers([q]), [], q);
assert.equal(sectionNumbers(["§ 100 § 200 § 300 § 400 § 500"]).length, 4);
assert.ok(onlyContents("5550. Intent 5551. Inspection 5552. Records 5553. Fees 5554. Scope 5555. Dates"));
assert.ok(!onlyContents("5551. (a) The association shall inspect."));

// 整页存下来的：下载记录去掉，网页记号变回字；导航、目录、修订记录不算条文，短的残段和没有动词的清单照留。
assert.equal(cleanText("SOURCE: https://x.example/a\nDOWNLOADED: 2026-01-01\nFOUND-BY: Ohio statute text: can a board fine an owner\n\n&sect;&nbsp;5&#x2003;The owner&rsquo;s &ldquo;lot&rdquo; &#8212; &bogus;"), "§ 5 The owner’s “lot” — &bogus;");
assert.ok(noRule("Home Senate House Citator Search Statutes Search Tips Laws Committees Session Bills Calendars Journals Reports Appointments Redistricting Videos Topics Publications Employment Contact Privacy Statement"));
assert.ok(noRule("12.1 Meetings. 12.2 Quorum. 12.3 Voting by members. 12.4 Notice of meetings. 12.5 Records. 12.6 Officers. 12.7 Removal of directors. 12.8 Vacancies. 12.9 Fees. 12.10 Liens."));
assert.ok(!noRule("(3) impose late charges for payments that are not made by the date set in the bylaws; (4) adopt a budget for the common areas; (5) hire a manager or an agent for the association; and"));
assert.ok(!noRule("Sec. 1. Inspection."));
{ const fresh = newOnly(), a = "the board shall send every owner a written notice of the meeting at least ten days before the date set for it", b = "and an owner who was not told of the meeting may ask the court to set aside any vote that was taken at it";
  assert.deepEqual([fresh(`${a} ${b}`), fresh(`${a}`), fresh(`${b} within one year of the vote and recover the costs of the action from the association if the court agrees`)], [true, false, true]); }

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
  // 三种问法各找到一大堆：总数不过 56，联邦的几段一定在，每一路排第一的都在前面；库里存了几份的只要一份；点名而没有的条号报出来。
  {
    const many = (from: string, n: number) => Array.from({ length: n }, (_, i) => ({ id: `${from}${i}`, url: from, dist: 0.1 + i / 1000, body: `Rule ${from}${i} says board${i} shall give owner${i} ${from}notice${i} before meeting${i} of ${from}members${i}.` }));
    let vec = 0;
    const big = ((strings: TemplateStringsArray, ...given: unknown[]) => {
      const q = strings.join("?");
      if (q.includes("(left(body, 90)")) return Promise.resolve(given.includes(true) ? [{ id: "f", url: "us", body: "§ 3617. Interference. It shall be unlawful to interfere." }] : []);
      if (q.includes("ts_rank")) return Promise.resolve([]);
      if (q.includes("state = 'US'")) return Promise.resolve(many("fed", 4).map((r) => ({ ...r, dist: 0 })));
      const rows = many("abc"[vec++ % 3], 60);
      return Promise.resolve(rows.flatMap((r) => [r, { ...r, id: `${r.id}-copy` }]));
    }) as never;
    const three = (async () => new Response(JSON.stringify({ data: [1, 2, 3].map(() => ({ embedding: [1, 0] })) }))) as never;
    const got = await searchLaw("Ohio", ["42 U.S.C. 3617 and Ohio 5312.99 retaliation", "b", "c"], { sql: big, request: three });
    assert.equal(got.length, LAW_MAX);
    assert.deepEqual(got.slice(0, 4).map((p) => p.url), ["us", "a", "b", "c"]);
    assert.equal(got.filter((p) => p.url === "fed").length, 4);
    assert.equal(new Set(got.map((p) => p.text)).size, got.length);
    assert.deepEqual(got.notHeld, ["5312.99"]);
  }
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
