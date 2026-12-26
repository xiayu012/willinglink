// 给法条库补缺的条文：读一份 jsonl（每行一节 {state, heads, url, body}），切段、算向量、只新增不改旧的。
// 用法：DRY=1 node scripts/law-fill.mjs 文件.jsonl    只切段，不花钱不写库
//       node scripts/law-fill.mjs 文件.jsonl          写进 fretgone.law_passage（要 POSTGRES_URL、AI_GATEWAY_API_KEY）
// 入之前先对过官网原文。切段大小和向量模型跟库里原来的一致（law-search.ts 用同一个模型查）。
// 长条文切开以后，后面几段开头补上“[§ 3604, continued]”：不补的话，单看那一段不知道是哪一条。
import crypto from "node:crypto";
import fs from "node:fs";
import { pathToFileURL } from "node:url";

const MODEL = "alibaba/qwen3-embedding-8b", DIM = 512, MOST = 1500;

export function split({ state, heads, body }) {
  const pieces = [];
  let buf = "";
  const flush = () => { if (buf.trim()) pieces.push(buf.trim()); buf = ""; };
  for (const line of String(body).split("\n").map((l) => l.replace(/\s+/g, " ").trim()).filter(Boolean)) {
    // 一行就很长的，在句子或分号后面断开。
    for (const part of line.length > MOST ? line.match(new RegExp(`.{1,${MOST - 1}}(?:[.;:](?=\\s|$)|$)|.{1,${MOST}}`, "g")) : [line]) {
      if (buf && buf.length + part.length > MOST) flush();
      buf += `${part.trim()}\n`;
    }
  }
  flush();
  return pieces.map((p, i) => {
    const text = i ? `[§ ${heads}, continued]\n${p}` : p;
    return { id: crypto.createHash("sha1").update(state + text).digest("hex"), text };
  });
}

async function main() {
  const rows = fs.readFileSync(process.argv[2], "utf8").trim().split("\n").map((l) => JSON.parse(l));
  const all = rows.flatMap((r) => split(r).map((p) => ({ ...p, state: r.state, heads: r.heads, url: r.url })));
  console.log("sections", rows.length, "passages", all.length, "longest", Math.max(...all.map((a) => a.text.length)));
  if (process.env.DRY) return;
  const { POSTGRES_URL, AI_GATEWAY_API_KEY } = process.env;
  if (!POSTGRES_URL || !AI_GATEWAY_API_KEY) throw new Error("POSTGRES_URL and AI_GATEWAY_API_KEY are required");
  const { default: postgres } = await import("postgres");
  const sql = postgres(POSTGRES_URL, { max: 1, prepare: false });
  try {
    const have = new Set((await sql`select id from fretgone.law_passage where id = any(${all.map((a) => a.id)})`).map((r) => r.id));
    const todo = all.filter((a) => !have.has(a.id));
    let added = 0;
    for (let i = 0; i < todo.length; i += 20) {
      const some = todo.slice(i, i + 20);
      const res = await fetch("https://ai-gateway.vercel.sh/v1/embeddings", { method: "POST", headers: { authorization: `Bearer ${AI_GATEWAY_API_KEY}`, "content-type": "application/json" }, body: JSON.stringify({ model: MODEL, input: some.map((s) => s.text) }), signal: AbortSignal.timeout(90_000) });
      if (!res.ok) throw new Error(`gateway ${res.status}`);
      const { data } = await res.json();
      for (const [k, s] of some.entries()) {
        const v = data[k].embedding.slice(0, DIM), n = Math.hypot(...v) || 1;
        added += (await sql`insert into fretgone.law_passage (id, state, url, heads, body, v) values (${s.id}, ${s.state}, ${s.url}, ${s.heads}, ${s.text}, ${`[${v.map((x) => +(x / n).toFixed(4)).join(",")}]`}::halfvec) on conflict (id) do nothing returning 1`).length;
      }
    }
    console.log("already there", have.size, "added", added);
  } finally {
    await sql.end();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
