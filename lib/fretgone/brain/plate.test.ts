import assert from "node:assert";
import { readFileSync } from "node:fs";
import { elsewhere, lines } from "./plate";

const row = (day: number, a: string, l?: { id: string; body: string }[]) => ({ created_at: new Date(Date.UTC(2026, 11, day)), detail: JSON.stringify({ c: "web", u: `day ${day}`, a, ...(l ? { l } : {}) }) });
const long = `${"x".repeat(900)} Hi neighbor, the letter is here.`;

// 自己的记录：最近一轮整段带上（含车里的信），更早的照旧截短。
const mine = lines([row(1, long), row(2, long, [{ id: "records", body: "To the Board, cart letter." }])], true);
assert.equal(mine.match(/the letter is here/g)?.length, 1);
assert.ok(mine.includes("cart letter."));
assert.ok(mine.indexOf("day 1") < mine.indexOf("day 2"));
// 别人的记录（只是可能是他）：照旧只留开头。
assert.doesNotMatch(lines([row(3, long, [{ id: "records", body: "cart letter." }])]), /letter/);
// 新开的一段对话：第二句起照样看得到以前那些对话，只去掉眼前这一段自己的。
const at = (c: string, k?: string) => ({ detail: JSON.stringify({ c, u: "u", a: "a", ...(k ? { k } : {}) }) });
const rows = [at("web", "now"), at("web", "before"), at("web"), at("email")];
assert.deepEqual(elsewhere(rows, "web", false, "now"), [rows[1], rows[3]]);
assert.deepEqual(elsewhere(rows, "web", true), rows);
assert.deepEqual(elsewhere(rows, "web", false), [rows[0], rows[1], rows[3]]);
console.log("plate ok");
// 只凭同一个网络，不许去翻别人的记录（2026-12-26 线上：另一段对话里的姓名进了眼前这个人的信）。
const source = readFileSync(new URL("./plate.ts", import.meta.url), "utf8");
assert.doesNotMatch(source, /ref = \$\{/, "查记录时不许按网络地址找");
assert.equal(source.match(/step = \$\{key\}|step in/g)?.length, 2, "只按本人的键找，不按话里打出来的邮箱电话找");
