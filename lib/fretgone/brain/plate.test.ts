import assert from "node:assert";
import { lines } from "./plate";

const row = (day: number, a: string, l?: { id: string; body: string }[]) => ({ created_at: new Date(Date.UTC(2026, 11, day)), detail: JSON.stringify({ c: "web", u: `day ${day}`, a, ...(l ? { l } : {}) }) });
const long = `${"x".repeat(900)} Hi neighbor, the letter is here.`;

// 自己的记录：最近一轮整段带上（含车里的信），更早的照旧截短。
const mine = lines([row(1, long), row(2, long, [{ id: "records", body: "To the Board, cart letter." }])], true);
assert.equal(mine.match(/the letter is here/g)?.length, 1);
assert.ok(mine.includes("cart letter."));
assert.ok(mine.indexOf("day 1") < mine.indexOf("day 2"));
// 别人的记录（只是可能是他）：照旧只留开头。
assert.doesNotMatch(lines([row(3, long, [{ id: "records", body: "cart letter." }])]), /letter/);
console.log("plate ok");
