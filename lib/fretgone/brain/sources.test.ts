import assert from "node:assert/strict";
import { test } from "node:test";
import { checkedSources, pickSources, type Seen, signed, tableSeen } from "./sources";

const seen: Seen[] = [
  { kind: "law", url: "https://statutes.capitol.texas.gov/Docs/PR/htm/PR.209.htm", text: "Sec. 209.006. NOTICE REQUIRED BEFORE ENFORCEMENT ACTION. Before a fine the association must give notice." },
  { kind: "law", url: "https://statutes.capitol.texas.gov/Docs/PR/htm/PR.202.htm", text: "Sec. 202.012. FLAG DISPLAY. An association may not prohibit a flag. See Section 209.007." },
  { kind: "page", url: "https://www.example.gov/hoa-fines", text: "How to contest a fine." },
  { kind: "search", url: "https://www.example.org/unused" },
];

test("引了条号的给那一段的链接；查到没引的、只被别处提到的不给", () => {
  assert.deepEqual(pickSources(seen, "Texas Property Code § 209.006 says they must write first."), [{ name: "§ 209.006", where: "Texas Property Code", url: seen[0].url, passage: seen[0].text }]);
  assert.deepEqual(pickSources(seen, "Ask for a hearing under § 209.007."), []);
  assert.deepEqual(pickSources(seen, "Write to the board."), []);
});

test("回话里自己摆的链接，读到过的那个才算；编的不算", () => {
  assert.deepEqual(pickSources(seen, "See [the guide](https://www.example.gov/hoa-fines) and https://made.up/x."), [{ name: "the guide", where: "example.gov", url: seen[2].url }]);
});

test("结论表里记着的条号，给表里的网址", () => {
  const table = tableSeen('- Fine hearing\n  Florida: FOUND, Fla. Stat. 720.305(2) requires 14 days. https://www.flsenate.gov/Laws/Statutes/2024/0720 Checked 2026-12-01.');
  assert.deepEqual(pickSources(table, "Florida Statutes § 720.305 gives you 14 days.").map((x) => x.url), ["https://www.flsenate.gov/Laws/Statutes/2024/0720"]);
});

test("页面交回来的出处：没签名的、改过的不收", () => {
  const [one] = signed([{ name: "§ 1", where: "", url: "https://a.gov/1" }]);
  assert.deepEqual(checkedSources([one, { ...one, url: "https://b.com/" }, { name: "x", where: "", url: "javascript:alert(1)" }]), [{ name: "§ 1", where: "", url: "https://a.gov/1" }]);
});

test("点开看的一小段：从引的那一条里截，结论表的记录和搜到的网址不给段落；段落也在签名里", () => {
  const long = `33-1247. Upkeep of the condominium A. ${"Unrelated words about common elements go here. ".repeat(20)}The association is responsible for repair of water pipes in the walls. Mail to board@example.com.`;
  const [one] = pickSources([{ kind: "law", url: "https://www.azleg.gov/ars/33/01247.htm", text: long }], "Under § 33-1247 the association must repair water pipes.");
  assert.ok(one.passage!.includes("repair of water pipes") && one.passage!.startsWith("… ") && one.passage!.length < 520);
  assert.ok(!one.passage!.includes("board@example.com"));
  const table = tableSeen("  Florida: FOUND, Fla. Stat. 720.305(2) requires 14 days. https://www.flsenate.gov/0720 Checked 2026-12-01.");
  assert.equal(pickSources(table, "Florida Statutes § 720.305 gives you 14 days.")[0].passage, undefined);
  assert.equal(pickSources([{ kind: "search", url: "https://a.org/x" }], "See https://a.org/x")[0].passage, undefined);
  const [mine] = signed([one]);
  assert.equal(checkedSources([mine])[0].passage, one.passage);
  assert.deepEqual(checkedSources([{ ...mine, passage: "made up" }, { ...mine, passage: undefined }]), []);
});
