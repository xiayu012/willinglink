// 章程样本建索引（2026-12-22）：和法条库同一种切法（约 1500 字一段）、同一个编码模型，送进网站数据库。只在 GitHub 上跑，不经过任何人的电脑。
// 已经入库的文件跳过；网关拒绝就停。日志只报数，不打印内容。
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const DIR = process.env.CCR_DIR || ".ccr";
const SITE = process.env.SITE || "https://fretgone.com";
const MODEL = "alibaba/qwen3-embedding-8b", DIM = 512;

/** 按行攒到约 1500 字一段；太短的碎片不要。 */
export function chunk(text, size = 1500) {
  const out = [];
  let buf = "";
  const flush = () => { const t = buf.trim(); if (t.length > 200) out.push(t); buf = ""; };
  for (const line of text.split("\n")) {
    buf += `${line.replace(/\s+/g, " ")}\n`;
    while (buf.length > size + 1000) { const rest = buf.slice(size); buf = buf.slice(0, size); flush(); buf = rest; }
    if (buf.length > size) flush();
  }
  flush();
  return out;
}

async function main() {
  const post = async (body) => {
    for (let tries = 0; ; tries++) {
      const res = await fetch(`${SITE}/api/fretgone/sample-index`, { method: "POST", headers: { "content-type": "application/json", "x-pipeline-secret": process.env.FEATURE_PIPELINE_SECRET ?? "" }, body: JSON.stringify(body), signal: AbortSignal.timeout(60_000) }).catch(() => null);
      if (res?.ok) return res.json();
      if (tries >= 3 || (res && res.status < 500)) throw new Error(`site ${res?.status ?? "no answer"}`);
      await new Promise((r) => setTimeout(r, 3000 * (tries + 1)));
    }
  };
  const embed = async (input) => {
    for (let tries = 0; ; tries++) {
      const res = await fetch("https://ai-gateway.vercel.sh/v1/embeddings", { method: "POST", headers: { authorization: `Bearer ${process.env.AI_GATEWAY_API_KEY}`, "content-type": "application/json" }, body: JSON.stringify({ model: MODEL, input }), signal: AbortSignal.timeout(90_000) }).catch(() => null);
      if (res && [401, 402, 403].includes(res.status)) throw new Error(`gateway refused ${res.status}, stopping`);
      if (res?.ok) { const j = await res.json(); return { v: j.data.map((d) => { const v = d.embedding.slice(0, DIM), n = Math.hypot(...v) || 1; return v.map((x) => +(x / n).toFixed(4)); }), usd: Number(j.usage?.cost ?? 0) }; }
      if (tries >= 3) throw new Error(`gateway ${res?.status ?? "no answer"}`);
      await new Promise((r) => setTimeout(r, 3000 * (tries + 1)));
    }
  };
  const docs = fs.readFileSync(path.join(DIR, "manifest.jsonl"), "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l));
  const { docs: had } = await post({ have: true });
  const todo = docs.filter((d) => !had.includes(d.id));
  let added = 0, usd = 0, next = 0, failed = 0, stop = "";
  const worker = async () => {
    while (!stop && next < todo.length) {
      const d = todo[next++];
      const file = path.join(DIR, "text", `${d.state}-${d.id}.txt`);
      if (!fs.existsSync(file)) { failed++; continue; }
      const parts = [...new Set(chunk(fs.readFileSync(file, "utf8")))];
      try {
        const rows = [];
        for (let i = 0; i < parts.length; i += 40) {
          const some = parts.slice(i, i + 40);
          const e = await embed(some);
          usd += e.usd;
          some.forEach((body, k) => rows.push({ id: createHash("sha1").update(d.id + body).digest("hex"), state: d.state, doc: d.id, name: d.community, kind: d.type, url: d.url, body, v: e.v[k] }));
        }
        for (let i = 0; i < rows.length; i += 200) await post({ rows: rows.slice(i, i + 200) });
        added += rows.length;
      } catch (e) {
        failed++;
        console.log(`fail ${d.state} ${d.community}: ${e.message}`);
        if (/refused/.test(e.message)) stop = e.message;
      }
    }
  };
  await Promise.all(Array.from({ length: 5 }, worker));
  console.log(`documents ${docs.length}, already in ${had.length}, passages added ${added}, failed ${failed}, cost $${usd.toFixed(3)}${stop ? `, stopped: ${stop}` : ""}`);
  if (failed) process.exit(1);
}
if (process.argv[1]?.endsWith("index.mjs")) await main();
