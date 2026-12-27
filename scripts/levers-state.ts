// 打印一个州名下的每一招（招的说法、现在的条号、网址、read、note），读原文前先看这个。
// 用法：npx tsx scripts/levers-state.ts California
import { LEVERS } from "../lib/fretgone/brain/levers/find";

const state = process.argv.slice(2).join(" ");
for (const l of LEVERS) {
  const at = l.holds === "anywhere" ? undefined : (l.holds as Record<string, { cite: string; url: string; read: boolean; note?: string }>)[state];
  if (at) console.log(`## ${l.id} read=${at.read} | ${at.cite} | ${at.url}\n${l.text}${at.note ? `\nNOTE: ${at.note}` : ""}\n`);
}
