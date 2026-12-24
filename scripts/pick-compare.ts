// 同一把尺量老办法（2026-12-24 电脑串要的，回答“为什么不直接让新路做默认”）：
// 抽 300 个合格卡的帖子，把标题和正文前 1500 字当用户的话，只跑线上原来的“挑功能”（不填卡、不走 cartFor），
// 用 measure.ts 同样的口径和 cartFor 并排量。批量花钱照 paid-batch.mjs 的规矩：先考三题、答过的存盘不重问、网关拒绝就全停。
// 跑法：POSTS_DB_URL=（帖子库连接串） AI_GATEWAY_API_KEY=… npx tsx scripts/pick-compare.ts
// 估价：每帖一次 perplexity/pplx-decider-v1.3（输入 $0.02/百万 token，约 126 问），300 帖约 $0.3–0.7；超过 $3 自动停。
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import postgres from "postgres";
import { ALL_FEATURES } from "@/lib/fretgone/features/registry";
import { pickFeatures } from "@/lib/fretgone/brain/picker";

const SIZE = 300;
const MAX_USD = 3;
const dir = ".paid-batch/pick-compare";
const features = ALL_FEATURES.filter((f) => !f.hidden && f.id !== "letters");
const sha = (s: string) => createHash("sha256").update(s).digest("hex").slice(0, 32);
const stamp = sha(JSON.stringify(features.map((f) => [f.id, f.title, f.what, (f as { pickNote?: string }).pickNote ?? ""])));
let usd = 0;
let refused = 0;

const request: typeof fetch = async (url, init) => {
  const res = await fetch(url, init);
  if ([401, 402, 403].includes(res.status)) refused = res.status;
  return res;
};
async function pick(text: string): Promise<string[] | null> {
  const file = path.join(dir, `${sha(stamp + text)}.json`);
  if (fs.existsSync(file)) return JSON.parse(fs.readFileSync(file, "utf8"));
  if (usd >= MAX_USD) throw new Error(`花到 $${usd.toFixed(2)}，停`);
  const got = await pickFeatures(text, features, { request });
  if (refused) throw new Error(`网关拒绝 ${refused}，全停；已问到的都存着`);
  usd += got.usd;
  if (!got.ok) return null; // 没问成的不存，重跑时补
  fs.writeFileSync(file, JSON.stringify(got.ids));
  return got.ids;
}

(async () => {
  fs.mkdirSync(dir, { recursive: true });
  // 先考三题：正反都要有，不过不许全量。
  const exam: [string, (ids: string[]) => boolean][] = [
    ["My HOA in California fined me $100 and set a hearing next week. I want to fight the fine.", (ids) => ids.includes("fine-dispute")],
    ["My HOA in Texas towed my car last night and I had to pay $480 to get it back.", (ids) => ids.includes("tow-notice")],
    ["What is a good recipe for banana bread?", (ids) => ids.length === 0],
  ];
  for (const [text, ok] of exam) {
    const ids = await pick(text);
    if (!ids || !ok(ids)) throw new Error(`考题没过：${text} → ${JSON.stringify(ids)}`);
  }
  console.log(`考题过了。这三题花了 $${usd.toFixed(4)}`);

  const url = process.env.POSTS_DB_URL;
  if (!url) throw new Error("缺 POSTS_DB_URL（帖子库）");
  const sql = postgres(url, { max: 2 });
  const rows = await sql`select distinct on (c.post_id) c.post_id, c.card, c.steps, p.title, left(p.body, 1500) as body
    from post_chain c join post_chain_check k on k.post_id = c.post_id and k.reader = c.reader join post p on p.id = c.post_id
    where k.why_is_verbatim and not k.redo and c.card is not null order by c.post_id, c.reader`;
  await sql.end();

  // 按事由分堆，各堆按比例抽；堆里按编号的哈希排，重跑抽到的是同一批。
  const piles = new Map<string, (typeof rows)[number][]>();
  for (const r of rows) piles.set(String(r.card.matter), [...(piles.get(String(r.card.matter)) ?? []), r]);
  const spread = [...piles.values()].flatMap((list) => list.sort((a, b) => sha(a.post_id).localeCompare(sha(b.post_id))).map((r, i) => ({ r, at: (i + 0.5) / list.length })));
  const sample = spread.sort((a, b) => a.at - b.at).slice(0, SIZE).map((x) => x.r);

  const clean = (s: unknown) => String(s ?? "").replace(/[|;>\n]/g, " ").trim();
  const lines = sample.map((r) => {
    const c = r.card as Record<string, unknown>;
    const has = Array.isArray(c.has) ? c.has : [c.has ?? "none"];
    const also = Array.isArray(c.also) ? c.also : [];
    const steps = (Array.isArray(r.steps) ? r.steps : []).map((s: { wheel?: string; to?: string }) => `${clean(s.wheel)}>${clean(s.to)}`).join(";");
    return [r.post_id, c.who, c.other, c.decides, c.direction, c.matter, c.stage, c.clock, c.state ?? "unknown", c.housing, c.money, c.together, has.join(","), also.join(","), steps].map((x, i) => (i === 14 ? x : clean(x))).join("|");
  });

  const carts: Record<string, string[]> = {};
  const queue = [...sample];
  let missed = 0;
  await Promise.all(Array.from({ length: 4 }, async () => {
    for (let r = queue.shift(); r; r = queue.shift()) {
      const ids = await pick(`${r.title}\n\n${r.body ?? ""}`);
      if (ids) carts[r.post_id] = ids;
      else missed++;
    }
  }));
  console.log(`挑功能问完：${sample.length} 帖，没问成 ${missed} 帖（重跑会补），这次花 $${usd.toFixed(3)}`);
  if (missed > SIZE / 20) throw new Error("没问成的太多，先重跑补齐再看数");

  const exportFile = path.join(dir, "sample.json");
  const cartsFile = path.join(dir, "carts.json");
  fs.writeFileSync(exportFile, JSON.stringify({ data: { rows: [{ d: lines.join("\n") }] } }));
  fs.writeFileSync(cartsFile, JSON.stringify(carts));
  const measure = (env: Record<string, string>) => execFileSync("npx", ["tsx", "lib/fretgone/card/measure.ts", exportFile], { env: { ...process.env, ...env }, encoding: "utf8", shell: process.platform === "win32" }).split("\ngroups")[0];
  console.log("\n== 老办法（只挑功能，前三样）==\n" + measure({ CARTS: cartsFile }));
  console.log("\n== 新办法（cartFor，线上口径）==\n" + measure({ LIVE: "1" }));
})().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
