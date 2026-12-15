// 从提示词库里自动找槽位，两样证据合起来（老板 2026-12-15：槽位要落在生产过程本身上）：
//  1. 替换：同一个位置上能互相替换的料（上下文像、却很少同框）。
//  2. 生产过程：把每段料放进同一个句子模板，交给出图用的那个文本编码器，看它把提示词向量往哪个方向推、推多远。
//     推的方向像的，是同一类东西；几乎推不动的是填充词，丢掉。
// 不看图、不打标签、不起名字。产出 data/stream/slots.json.gz，运行时直接读。
// 用法：STREAM_ADMIN_TOKEN=... pnpm tsx scripts/stream-slots.ts
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { gunzipSync, gzipSync } from "node:zlib";
import { unitsOf } from "../lib/stream/slots/units";

async function main() {
const prompts = gunzipSync(readFileSync("data/stream/prompts.txt.gz")).toString("utf8").split("\n").filter(Boolean);
const N = prompts.length;
const docs = prompts.map(unitsOf);
const df = new Map<string, number>();
const ctxCount = new Map<string, Map<string, number>>();
for (const d of docs) {
  for (const u of d) {
    df.set(u.text, (df.get(u.text) ?? 0) + 1);
    let m = ctxCount.get(u.text);
    if (!m) ctxCount.set(u.text, (m = new Map()));
    m.set(u.ctx, (m.get(u.ctx) ?? 0) + 1);
  }
}
const MIN_DF = 5;
// 填充词：跟什么都一起出现、不承载内容（"highly detailed""8k""trending on artstation"）。
// 判据只用统计：出现得多（>0.8%）、而且几乎都是单独一段（不跟在连接词后面）。
const filler = new Set<string>();
for (const [t, n] of df) {
  const c = ctxCount.get(t)!;
  const alone = (c.get(",") ?? 0) / n;
  if (n / N > 0.008 && alone > 0.8) filler.add(t);
}
const vocab = [...df.entries()].filter(([t, n]) => n >= MIN_DF && !filler.has(t)).map(([t]) => t);
const vid = new Map(vocab.map((t, i) => [t, i]));
// 特征：所在位置（连接词）+ 同一句里的其它料（上下文）。用 PPMI 加权。
const feat = new Map<string, number>();
const fid = (f: string) => {
  let i = feat.get(f);
  if (i === undefined) feat.set(f, (i = feat.size));
  return i;
};
const rows: Map<number, number>[] = vocab.map(() => new Map());
const cooc = new Map<string, number>();
for (const d of docs) {
  const ids = d.map((u) => ({ i: vid.get(u.text), u })).filter((x) => x.i !== undefined) as { i: number; u: { text: string; ctx: string } }[];
  const ctxIds = d.filter((u) => df.get(u.text)! >= MIN_DF).map((u) => u.text);
  for (const { i, u } of ids) {
    const r = rows[i];
    const pf = fid(`@${u.ctx}`);
    r.set(pf, (r.get(pf) ?? 0) + 3);
    for (const o of ctxIds) {
      if (o === u.text) continue;
      const f = fid(o);
      r.set(f, (r.get(f) ?? 0) + 1);
    }
  }
  for (let a = 0; a < ids.length; a++)
    for (let b = a + 1; b < ids.length; b++) {
      const k = ids[a].i < ids[b].i ? `${ids[a].i}:${ids[b].i}` : `${ids[b].i}:${ids[a].i}`;
      cooc.set(k, (cooc.get(k) ?? 0) + 1);
    }
}
const colSum = new Float64Array(feat.size);
let total = 0;
for (const r of rows) for (const [f, c] of r) { colSum[f] += c; total += c; }
const vecs = rows.map((r) => {
  const rs = [...r.values()].reduce((s, c) => s + c, 0);
  const out: [number, number][] = [];
  for (const [f, c] of r) {
    const pmi = Math.log((c * total) / (rs * colSum[f]));
    if (pmi > 0) out.push([f, pmi]);
  }
  const norm = Math.sqrt(out.reduce((s, [, v]) => s + v * v, 0)) || 1;
  return out.map(([f, v]) => [f, v / norm] as [number, number]);
});
// ── 生产过程里的方向：文本编码器 ──
const dominant = vocab.map((t) => [...ctxCount.get(t)!.entries()].sort((a, b) => b[1] - a[1])[0][0]);
const template = (u: string, c: string) =>
  c === "^" ? `a picture of ${u}` : c === "," ? `a picture, ${u}` : `a picture ${c} ${u}`;
const CACHE = process.env.EMBED_CACHE ?? "embed-cache.json";
const cache: Record<string, number[]> = existsSync(CACHE) ? JSON.parse(readFileSync(CACHE, "utf8")) : {};
async function embedAll(texts: string[]) {
  const todo = [...new Set(texts)].filter((t) => !cache[t]);
  for (let i = 0; i < todo.length; i += 200) {
    const batch = todo.slice(i, i + 200);
    for (let attempt = 0; attempt < 4; attempt++) {
      const r = await fetch("https://willinglink.com/api/stream/embed", {
        method: "POST",
        headers: { "x-admin-token": process.env.STREAM_ADMIN_TOKEN ?? "", "content-type": "application/json" },
        body: JSON.stringify({ texts: batch }),
      }).catch(() => null);
      const j = (await r?.json().catch(() => null)) as { vectors?: number[][] } | null;
      if (j?.vectors?.length === batch.length) {
        batch.forEach((t, k) => { cache[t] = j.vectors![k]; });
        break;
      }
    }
    writeFileSync(CACHE, JSON.stringify(cache));
    console.log("embedded", Math.min(i + 200, todo.length), "/", todo.length);
  }
}
const BASE = "a picture";
await embedAll([BASE, ...vocab.map((t, i) => template(t, dominant[i]))]);
const base = cache[BASE];
const deltas = vocab.map((t, i) => {
  const v = cache[template(t, dominant[i])];
  return v ? v.map((x, k) => x - base[k]) : null;
});
const mag = deltas.map((d) => (d ? Math.sqrt(d.reduce((s, x) => s + x * x, 0)) : 0));
const sortedMag = [...mag].filter((m) => m > 0).sort((a, b) => a - b);
const magFloor = sortedMag[Math.floor(sortedMag.length * 0.1)] ?? 0;
// 几乎推不动提示词向量的（最小的一成）：对生产几乎没作用，当填充词
const weak = new Set(vocab.map((_, i) => i).filter((i) => mag[i] <= magFloor));
const dir = deltas.map((d, i) => (d ? d.map((x) => x / (mag[i] || 1)) : null));
const embCos = (a: number, b: number) => {
  const x = dir[a], y = dir[b];
  if (!x || !y) return 0;
  let s = 0;
  for (let k = 0; k < x.length; k++) s += x[k] * y[k];
  return s;
};

// 倒排：特征 → 料。太常见的特征（比如很多料都在的位置标记）不拿来找邻居，算量太大也没区分度。
const inv = new Map<number, [number, number][]>();
vecs.forEach((v, i) => { for (const [f, w] of v) { let l = inv.get(f); if (!l) inv.set(f, (l = [])); l.push([i, w]); } });
const K = 10;
// 方向最近的 30 个，也拿来当候选
const embTop: number[][] = vocab.map((_, i) => {
  if (weak.has(i) || !dir[i]) return [];
  const best: [number, number][] = [];
  for (let j = 0; j < vocab.length; j++) {
    if (j === i || weak.has(j)) continue;
    const c = embCos(i, j);
    if (best.length < 30 || c > best[best.length - 1][1]) {
      best.push([j, c]);
      best.sort((a, b) => b[1] - a[1]);
      if (best.length > 30) best.pop();
    }
  }
  return best.map(([j]) => j);
});
const nbrs: [number, number][][] = vecs.map((v, i) => {
  if (weak.has(i)) return [];
  const acc = new Map<number, number>();
  for (const [f, w] of v) {
    const l = inv.get(f)!;
    if (l.length > 3000) continue;
    for (const [j, w2] of l) if (j !== i) acc.set(j, (acc.get(j) ?? 0) + w * w2);
  }
  for (const j of embTop[i]) if (!acc.has(j)) acc.set(j, 0);
  return [...acc.entries()]
    .map(([j, ctxSim]) => [j, 0.5 * ctxSim + 0.5 * Math.max(0, embCos(i, j))] as [number, number])
    .filter(([j, s]) => {
      if (s < 0.3 || weak.has(j)) return false;
      // 能互相替换的东西很少同框（"粉色头发"和"银色头发"不会写在同一句里）
      const k = i < j ? `${i}:${j}` : `${j}:${i}`;
      return (cooc.get(k) ?? 0) / Math.min(df.get(vocab[i])!, df.get(vocab[j])!) < 0.05;
    })
    .sort((a, b) => b[1] - a[1])
    .slice(0, K);
});
// 标签传播聚堆
let s = 12345;
const rng = () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
const label = vocab.map((_, i) => i);
const order = vocab.map((_, i) => i);
for (let r = 0; r < 15; r++) {
  for (let i = order.length - 1; i > 0; i--) { const k = Math.floor(rng() * (i + 1)); [order[i], order[k]] = [order[k], order[i]]; }
  let changed = 0;
  for (const i of order) {
    const sc = new Map<number, number>();
    for (const [j, w] of nbrs[i]) sc.set(label[j], (sc.get(label[j]) ?? 0) + w);
    let best = label[i], bs = -1;
    for (const [l, v] of sc) if (v > bs || (v === bs && l < best)) { best = l; bs = v; }
    if (best !== label[i]) { label[i] = best; changed++; }
  }
  if (!changed) break;
}
const groups = new Map<number, string[]>();
label.forEach((l, i) => { if (weak.has(i)) return; const g = groups.get(l) ?? []; g.push(vocab[i]); groups.set(l, g); });
const members = [...groups.values()]
  .filter((g) => g.length >= 4)
  .map((g) => g.sort((a, b) => df.get(b)! - df.get(a)!).slice(0, 800))
  .sort((a, b) => b.length - a.length);
const fillerAll = [...filler, ...[...weak].map((i) => vocab[i])];
writeFileSync("data/stream/slots.json.gz", gzipSync(JSON.stringify({ members, filler: fillerAll })));
console.log("weak sample:", [...weak].slice(0, 20).map((i) => vocab[i]).join(" | "));
console.log({ prompts: N, vocab: vocab.length, filler: filler.size, slots: members.length, covered: members.reduce((s, g) => s + g.length, 0) });
console.log("filler sample:", [...filler].slice(0, 25).join(" | "));
for (const g of members.slice(0, 40)) console.log(g.length, "::", g.slice(0, 8).join(" | "));

}
main().catch((e) => { console.error(e); process.exit(1); });
