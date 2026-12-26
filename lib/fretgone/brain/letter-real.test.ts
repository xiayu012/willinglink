// npx tsx lib/fretgone/brain/letter-real.test.ts
// 线上固定考卷的真回话（题面是我们编的）：每封还要他填几格。
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { blanksIn } from "./letter-blanks";
import { fromSaid } from "./letter-shorten";
import { letterSpan, ownLetter } from "./own-letter";

const real: Record<string, { said: string; reply: string }> = JSON.parse(readFileSync(join(process.cwd(), "lib/fretgone/brain/letter-real.fixtures.json"), "utf8"));
for (const [id, { said, reply }] of Object.entries(real)) {
  const at = letterSpan(reply)!;
  const got = ownLetter(reply.slice(0, at.start) + fromSaid(reply.slice(at.start, at.end), said) + reply.slice(at.end))!;
  const blanks = blanksIn(got.subject, got.body);
  if (process.env.SHOW) console.log(`\n##### ${id} ${blanks.length}: ${blanks.map((b) => b.label).join(" | ")}\nSUBJECT ${got.subject}\n${got.body}`);
  assert.ok(blanks.length <= 3, `${id}: ${blanks.map((b) => b.label).join(" | ")}`);
  // 不替他编日子、编分期。
  assert.ok(!/answer by (?:January|February)/.test(got.body), id);
  assert.ok(!/per month|payment plan(?=[.]\s*$)/.test(got.body) || /payment plan/i.test(said), id);
}
console.log("ok: letter-real");
