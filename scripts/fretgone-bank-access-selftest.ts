// 取回银行权限：纯函数自测（不连数据库、不发邮件）。
import assert from "node:assert/strict";
import { buildPackage, cleanFields, stateNotes } from "../lib/fretgone/bank-access/documents";
import { STATE_CODES } from "../lib/fretgone/amendment/law";

// 全部选填：空表格也能生成四份文书，空处留下划线。
const empty = buildPackage(cleanFields({})!);
assert.equal(empty.length, 4);
assert.ok(empty[1].lines.join("\n").includes("______"));
// 填了的字段进入文书。
const filled = buildPackage(cleanFields({ association: "Oak HOA", state: "ca", bank: "Chase", revoke: "ABC Mgmt", signers: "Jane Doe, President\nBob Roe, Treasurer", accountLast4: "1234" })!);
const text = filled.map((s) => s.lines.join("\n")).join("\n");
assert.ok(text.includes("Jane Doe, President") && text.includes("Bob Roe, Treasurer") && text.includes("ending in 1234") && text.includes("revoked"));
assert.ok(text.includes("Civ. Code 4910") && text.includes("5380"));
// 不合法输入拒绝。
assert.equal(cleanFields({ state: "ZZ" }), null);
assert.equal(cleanFields({ accountLast4: "12a" }), null);
assert.equal(cleanFields({ association: "银行" }), null);
assert.equal(cleanFields({ bank: "a\nb" }), null);
assert.equal(cleanFields({ association: 5 }), null);
// 每个州（含 DC）都能生成，非加州不引用法条。
assert.ok(STATE_CODES.length >= 51);
for (const code of STATE_CODES) {
  const pkg = buildPackage(cleanFields({ state: code })!);
  assert.equal(pkg.length, 4);
  if (code !== "CA") assert.ok(!stateNotes(code).join(" ").includes("Civ. Code"));
}
console.log(`bank-access selftest ok (${STATE_CODES.length} states)`);
