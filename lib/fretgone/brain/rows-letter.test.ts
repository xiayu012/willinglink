import assert from "node:assert/strict";
import { ownLetter } from "./own-letter";
import { buildLetter, checkRows, rowsLetter, ROWS_TOOL, type Row } from "./rows-letter";

const words = "My HOA in Georgia sued me over a fence. I applied for approval in 2023 and the manager emailed that it looked fine. 董事会要每户交一万二，我十二月三号发过邮件问为什么。";
const read = "O.C.G.A. § 44-3-231 The association shall make records available within ten business days.";
const rows: Row[] = [
  { kind: "ask", text: "Please send me the records.", source: "" },
  { kind: "fact", text: "I applied for approval in 2023.", source: "I applied for approval in 2023" },
  { kind: "fact", text: "The manager emailed that it looked fine.", source: "<UNKNOWN>" },
  { kind: "fact", text: "I paid the fine in full last week.", source: "" },
  { kind: "fact", text: "The assessment is $12,000 and I asked about it on December 3.", source: "一万二，我十二月三号" },
  { kind: "fact", text: "I applied for approval in 2021.", source: "I applied for approval in 2023" },
  { kind: "law", text: "Under O.C.G.A. § 44-3-231 the association must make records available within ten business days.", source: "§ 44-3-231 The association shall make records available within ten business days" },
  { kind: "law", text: "The association must answer within 5 days.", source: "make records available within ten business days" },
  { kind: "law", text: "Owners may recover fees.", source: "owners may recover attorney fees" },
  { kind: "ask", text: "Please refund $450.", source: "" },
];
const got = checkRows(rows, words, read);
assert.deepEqual(got.kept.map((r) => r.text), [rows[0], rows[1], rows[2], rows[4], rows[6]].map((r) => r.text));
assert.equal(got.dropped, 5);
assert.match(got.kept[2].source, /manager emailed/);

const letter = buildLetter({ to: "Dear Board of Directors,", subject: "Records" }, got.kept, words, new Date("2026-12-24T12:00:00Z"));
assert.ok(letter.startsWith("Subject: Records\n\nDear Board of Directors,\n\nI applied"));
assert.ok(letter.indexOf("Under O.C.G.A") < letter.indexOf("Please send me"), "事实、法条、要求的顺序");
assert.ok(letter.includes("by January 7, 2027."));
assert.equal(ownLetter(letter)?.subject, "Records");
// 只有字段名，没有说明文字
assert.ok(!JSON.stringify(ROWS_TOOL).includes("description"));

void (async () => {
  const call = async () => ({ message: { role: "assistant" as const, content: null, tool_calls: [{ id: "1", type: "function" as const, function: { name: "letter", arguments: JSON.stringify({ from: "x", to: "Board", subject: "Fence", rows }) } }] }, usd: 0.001 });
  const out = await rowsLetter(words, read, call);
  assert.ok(out.block.includes("Dear Board,") && out.dropped === 5 && out.usd === 0.001);
  assert.equal((await rowsLetter(words, read, async () => null)).block, "");
  console.log("ok: rows-letter");
  process.exit(0);
})();
