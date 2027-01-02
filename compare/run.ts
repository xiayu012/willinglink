// 一次性对照（只在这个分支，不合并）：线上同一套代码和模型。现在版 = Sonar；加评论版 = Sonar 后面接 ownersSay。
// 这台机器连不到网站库：头一趟只问出检索词（groups.json），帖子由会话照 findThreads 的查法取好放进 threads.json，第二趟才出对照。
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { gateway } from "../lib/fretgone/brain/gateway";
import { ownersSay, type Thread } from "../lib/fretgone/brain/owner-talk";
import { searchWeb } from "../lib/fretgone/brain/web";

const QUESTIONS = ["有什么靠谱的物业管理公司推荐吗？", "HOA 做一次储备金研究要多少钱？", "小协会收会费用什么软件好？", "HOA 会费每年涨多少算正常？"];
const saved = "compare/threads.json";

async function main() {
  if (!existsSync(saved)) {
    const groups: string[][][] = [];
    for (const q of QUESTIONS) await ownersSay(gateway, q, true, async (g) => { groups.push(g); return []; });
    writeFileSync("compare/groups.json", JSON.stringify(groups));
    process.exit(0);
  }
  const threads = JSON.parse(readFileSync(saved, "utf8")) as Thread[][];
  const out: string[] = [];
  for (const round of [1, 2]) {
    for (const [i, q] of QUESTIONS.entries()) {
      const began = Date.now();
      let ownMs = 0;
      const own = ownersSay(gateway, q, true, async () => threads[i]).then((r) => { ownMs = Date.now() - began; return r; });
      const web = await searchWeb(q, true);
      const webMs = Date.now() - began;
      const say = await own;
      const { found } = web.out as { found?: string };
      out.push(`## 第 ${round} 轮：${q}`, `现在版（Sonar）：${webMs} ms，$${web.usd}`, `加评论那段：${ownMs} ms，$${say.usd}（不含翻库）`, "### Sonar", found ?? "(没搜成)", "### 接在后面的", say.text || "(没有)");
    }
  }
  writeFileSync("compare/result.md", out.join("\n\n"));
  process.exit(0);
}
void main();
