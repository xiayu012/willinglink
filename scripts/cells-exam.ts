// “格子到轮子”的考题：考题句子过一遍处境卡（小模型），只看最后递对没有。跑法：npx tsx scripts/cells-exam.ts（要 AI_GATEWAY_API_KEY）。
// 答过的存在 .paid-batch/cells.json，句子没变不再问；一次没填成就停。
import "./fresh-feature-index.mjs";
import fs from "node:fs";
import { pinsFor } from "@/lib/fretgone/card/cart";
import { fillCard } from "@/lib/fretgone/card/fill";
import type { Sign } from "@/lib/fretgone/brain/signs";
import { CASES } from "./signs-cases";

/** 这类句子该递的那一样；没列的处境现在没有硬连线。 */
const WHEEL: Partial<Record<Sign, string>> = { repair_now: "repair", remove_or_sign: "petition", chase_dues: "board-dues-notice" };
// 线上递错过的几句。
const EXTRA: [string, string, boolean][] = [
  ["petition", "A lot of us want the whole board out. They hired a relative for landscaping. How do we remove them?", true],
  ["petition", "I own a home in an HOA in Arizona. The board president has been spending reserve money without a vote. Several neighbors and I want to recall the president.", true],
  ["petition", "There is a $2,400 special assessment per home, 40 homes. Several neighbors and I want to push back together.", true],
  ["repair", "Our furnace room is run by the condo association and the building has been freezing since last night.", true],
];

(async () => {
  const file = ".paid-batch/cells.json";
  const cache: Record<string, ReturnType<typeof pinsFor> & { card: unknown }> = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")) : {};
  const all = [...CASES.flatMap(([key, yes, no]) => (WHEEL[key] ? [...yes.map((s) => [WHEEL[key]!, s, true] as const), ...no.map((s) => [WHEEL[key]!, s, false] as const)] : [])), ...EXTRA];
  let usd = 0, right = 0;
  const wrong: string[] = [];
  for (const [id, s, want] of all) {
    if (!cache[s]) {
      const got = await fillCard([s]);
      usd += got.usd;
      if (!got.cards) throw new Error(`card not filled; stopping: ${s.slice(0, 80)}`);
      cache[s] = { ...pinsFor(got.cards), card: got.cards[0] };
      fs.mkdirSync(".paid-batch", { recursive: true });
      fs.writeFileSync(file, JSON.stringify(cache));
    }
    if (cache[s].add.includes(id) === want) right++;
    else wrong.push(`${id} 应${want ? "递" : "不递"}: ${s.slice(0, 80)}\n    ${JSON.stringify(cache[s].card)}`);
  }
  console.log(`共 ${all.length} 题：对 ${right}；花费 $${usd.toFixed(5)}\n错的:\n  ${wrong.join("\n  ")}`);
})();
