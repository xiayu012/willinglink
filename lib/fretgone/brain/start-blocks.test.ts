// 网页新路点“开始”：信下面挂着块的功能，每一个都要起出草稿，不然块没地方出来（2026-12-25 法院表格、举报递交整个丢过）。
import "../../../scripts/fresh-feature-index.mjs";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { MANIFESTS } from "@/lib/fretgone/features/defs";
import { hasBlocks } from "@/lib/fretgone/features/types";
import { talk } from "./brain";
import { selfFacts } from "./self-facts";
import type { gateway } from "./gateway";

(async () => {
  // 页面只许按 manifest 的字段挂块，按功能编号挂的这里认不出来。
  const page = readFileSync("app/guide-letters.tsx", "utf8");
  assert.doesNotMatch(page, /item\.id === "[a-z-]+" && </);
  let offered: string[] | undefined;
  const call: typeof gateway = async ({ tools }) => {
    const defs = tools as { function: { name: string; parameters: { properties: { id?: { enum?: string[] } } } } }[];
    const id = defs.find((t) => t.function.name === "draft_letter")?.function.parameters;
    offered = id?.properties.id?.enum;
    return { usd: 0, message: { role: "assistant", content: "Ok." } };
  };
  const lost: string[] = [];
  let n = 0;
  for (const m of MANIFESTS.filter((x) => !x.hidden && hasBlocks(x))) {
    n += 1;
    // 州还没说：起不出草稿也得留着补写的路。
    offered = undefined;
    await talk(undefined, `Yes, please: ${m.title}`, { bare: true, call });
    assert.ok((offered as string[] | undefined)?.includes(m.id), `${m.id}: 补写的工具没给`);
    const home = (await talk(undefined, `I own a home in ${m.states?.includes("California") === false ? m.states[0] : "California"}.`, { bare: true, call }))!;
    const got = (await talk(home.state, `Yes, please: ${m.title}`, { bare: true, call }))!;
    if (!got.drafts.some((d) => d.id === m.id)) lost.push(m.id);
  }
  assert.deepEqual(lost, []);
  assert.ok(n >= 5);
  // 不挂块的照旧由 AI 写，也不给起模板信的工具。
  offered = undefined;
  const plain = MANIFESTS.find((x) => !x.hidden && !hasBlocks(x))!;
  assert.equal((await talk(undefined, `Yes, please: ${plain.title}`, { bare: true, call }))!.drafts.length, 0);
  assert.equal(offered, undefined);
  // 代打电话那一个：代码起的信带办公电话，标题带催办案号。
  const call1 = MANIFESTS.find((x) => x.id === "owner-request")!;
  const told = (await talk(undefined, "I own a home in California. Their office phone is (415) 555-0100.", { bare: true, call }))!;
  assert.ok((await talk(told.state, `Yes, please: ${call1.title}`, { bare: true, call }))!.drafts.some((d) => d.id === "owner-request"));
  const values = { state: "California", phone: "(415) 555-0100", request: "fix the gate" };
  assert.match(typeof call1.subject === "string" ? call1.subject : call1.subject(values, "ab12cd34"), /\[FG-FU-ab12cd34\]/);
  assert.match(call1.letter(values), /I tried your office at \(415\) 555-0100/);
  // 他说过的办公电话、姓名、单元号，代码起的催办信里要有；后说的电话也补得进去。
  const facts = async (first: string, then?: string) => {
    let s = (await talk(undefined, first, { bare: true, call }))!;
    s = (await talk(s.state, `Yes, please: ${call1.title}`, { bare: true, call }))!;
    if (then) s = (await talk(s.state, then, { bare: true, call }))!;
    return s.drafts.find((d) => d.id === "owner-request")!.values;
  };
  const full = await facts("I own unit 12 in California. My property manager has not answered. Their office phone is (415) 555-0100. My name is Test Person.");
  assert.deepEqual([full.phone, full.name, full.home], ["(415) 555-0100", "Test Person", "Unit 12"]);
  assert.match(call1.letter(full), /I tried your office at \(415\) 555-0100/);
  assert.equal((await facts("I own a home in California. My manager ignores me.", "The office number is 415-555-0100.")).phone, "415-555-0100");
  assert.equal(selfFacts("My cell phone is (415) 555-0199, call me. My neighbor in unit 4 is loud.").officePhone, undefined);
  assert.deepEqual(selfFacts("The dog in unit 4 barks. The fine was $4155550100. The pool at 12 Oak Street is closed."), {});
  assert.deepEqual(selfFacts("I'm Janet Fowler at 73 Sycamore Court in Richmond."), { name: "Janet Fowler", home: "73 Sycamore Court" });
  assert.deepEqual(selfFacts("My name is Ann Li. I own a condo at 8 N. Elm St, and my unit 3B leaks."), { name: "Ann Li", home: "8 N. Elm St, Unit 3B" });
  console.log(`start-blocks ok (${n} with blocks of ${MANIFESTS.filter((x) => !x.hidden).length})`);
})();
