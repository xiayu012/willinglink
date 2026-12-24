// 第一把尺：查表能替代多少 AI 挑功能（2026-12-23）。跑法：npx tsx lib/fretgone/card/when.test.ts（对不上的逐条列出来）
// read-cards.json：帖子库 post_chain 里读帖人填好的卡（只读导出，不带原帖文字）。took 是那条路用到的功能，照读帖人写的步骤和结论标的；空的是当时没有功能能接。
// before：写这张表时已经看过的卡。没看过的那一批（before 为 false）才说明表准不准，两批分开算。
// 添新卡：select post_id, card, steps from post_chain where card is not null，照步骤标 took，before 写 false；改过 WHEN 之后，把当时已有的都改成 true。
import assert from "node:assert/strict";
import { ALL_FEATURES } from "@/lib/fretgone/features/registry";
import { checkCard } from "./card";
import cards from "./read-cards.json";
import { featuresFor, WHEN } from "./when";

const known = new Set(ALL_FEATURES.map((f) => f.id));
for (const id of Object.keys(WHEN)) assert.ok(known.has(id), `${id}: no such feature`);
assert.equal(new Set(cards.map((c) => c.post)).size, cards.length, "a post is listed twice");

// 最早那十个功能单独守底线：其余的条件是 2026-12-24 照功能简介填的，还没有读帖人照它们标过。
const FIRST = ["violation-response", "fine-dispute", "change-request", "repair", "records", "open-meetings", "board-election", "account-dispute", "insurance-request", "neighbor-rules"];
function measure(before: boolean, only?: readonly string[]) {
  const r = { cards: 0, wanted: 0, found: 0, offered: 0, off: [] as string[] };
  for (const row of cards.filter((c) => c.before === before)) {
    const { card, problems } = checkCard(row.card);
    assert.ok(card, `${row.post}: ${problems.join("; ")}`);
    for (const id of row.took) assert.ok(known.has(id), `${row.post}: no feature ${id}`);
    const keep = (id: string) => (only ? only.includes(id) : !!WHEN[id]);
    const table = featuresFor(card).filter(keep);
    const reader = (row.took as string[]).filter(keep);
    const both = table.filter((id) => reader.includes(id)).length;
    r.cards++;
    r.wanted += reader.length;
    r.found += both;
    r.offered += table.length;
    if (both < table.length || both < reader.length) r.off.push(`  ${row.post}  table: ${table.join(", ") || "none"}  reader: ${row.took.join(", ") || "none"}`);
  }
  return r;
}

const seen = measure(true);
const fresh = measure(false);
for (const [name, r] of [["seen while writing the table", seen], ["not seen before", fresh]] as const) {
  console.log(`${name}: ${r.cards} cards, found ${r.found} of ${r.wanted} the readers used; ${r.offered - r.found} of ${r.offered} offered were not used`);
  console.log(r.off.join("\n"));
}
// 只防倒退：现在的水平是底线，不是目标。
const a = measure(true, FIRST);
const b = measure(false, FIRST);
assert.ok(a.found / a.wanted >= 0.8 && a.found / a.offered >= 0.8);
assert.ok(b.found / b.wanted >= 0.65 && b.found / b.offered >= 0.75);
