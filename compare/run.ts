// 中文问题按美国查了没有：中、英各一题。
import { writeFileSync } from "node:fs";
import { searchWeb } from "../lib/fretgone/brain/web";

async function main() {
  const out: string[] = [];
  for (const q of ["有什么靠谱的物业管理公司推荐吗？", "小协会收会费用什么软件好？", "Can you recommend a good property management company?"]) {
    const began = Date.now(), r = await searchWeb(q, true);
    out.push(`## ${q}`, `${Date.now() - began} ms，$${r.usd}`, (r.out as { found?: string }).found ?? JSON.stringify(r.out));
  }
  writeFileSync("compare/result3.md", out.join("\n\n"));
  process.exit(0);
}
void main();
