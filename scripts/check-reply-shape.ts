// 扫一批回话，列出结构上的毛病。用法：npx tsx scripts/check-reply-shape.ts 回话.json（数组，每项有 n 和 reply）
import { readFileSync } from "node:fs";
import { flaws } from "../lib/fretgone/brain/reply-shape";

const rows = JSON.parse(readFileSync(process.argv[2], "utf8")) as { n?: number; reply: string }[];
const count: Record<string, number> = {};
for (const [i, r] of rows.entries()) for (const f of flaws(r.reply ?? "")) {
  count[f.kind] = (count[f.kind] ?? 0) + 1;
  console.log(`#${r.n ?? i} ${f.kind}: ${f.at}`);
}
console.log(rows.length, "replies", JSON.stringify(count));
