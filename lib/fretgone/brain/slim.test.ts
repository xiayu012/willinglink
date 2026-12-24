import assert from "node:assert/strict";
import { talk } from "./brain";

// 瘦环境只少给：目录是整份的几行原文，说明其余部分一字不变；工具只留办事那几样。不开时和原来一样。
async function main() {
  const seen: { system: string; tools: string[]; bare?: boolean }[] = [];
  const run = (slim: boolean, picked = true) => talk(undefined, "My car was towed from my own spot in Texas.", {
    slim,
    saveFeedback: async () => {},
    pick: async () => ({ ok: picked, ids: picked ? ["tow-notice", "records", "idr", "adr", "petition", "repair", "damage"] : [], top: "", usd: 0 }),
    fill: async () => ({ now: [], usd: 0 }),
    engine: async (a: { system: string; bare?: boolean; tools: { function: { name: string } }[] }) => {
      seen.push({ system: a.system, bare: a.bare, tools: a.tools.map((t) => t.function.name) });
      return { text: "Ready.", usd: 0, timing: {} };
    },
  } as never);
  await run(false);
  const reply = await run(true);
  await run(true, false);
  const [full, thin, noPick] = seen;
  const directory = (s: string) => s.match(/<features>\n([\s\S]*?)\n<\/features>/)![1].split("\n");
  const rest = (s: string) => s.replace(/<features>[\s\S]*?<\/features>/, "");
  assert.equal(rest(thin.system), rest(full.system));
  assert.ok(directory(thin.system).length < 12 && directory(full.system).length > 100);
  for (const line of directory(thin.system)) assert.ok(directory(full.system).includes(line));
  assert.ok(directory(thin.system).some((l) => l.startsWith("tow-notice:")));
  assert.ok(!directory(thin.system).some((l) => l.startsWith("damage:")), "only the first five picked");
  for (const t of thin.tools) assert.ok(["read_feature", "read_law", "state_office", "offer_feature", "draft_letter", "read_sample_documents"].includes(t), t);
  assert.ok(full.tools.includes("search_web") && full.tools.includes("leave_feedback"));
  assert.equal(thin.bare, true);
  assert.ok(!full.bare);
  assert.ok(reply!.steps.some((s) => /^slim:\d+\|\d+$/.test(s)));
  assert.equal(noPick.system, full.system);
  console.log("ok: slim environment");
}
main().catch((e) => { console.error(e); process.exit(1); });
