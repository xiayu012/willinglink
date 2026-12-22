// 章程资料库收集（2026-12-22 jimmy：下载常见的章程、CC&R、社区规则，放云端，和法条库放一起）。
// 读 sources.json（公开记录的文件：政府站点、州大学示范文本、小区自己公开的文件），下载 → pdftotext 抽文字 → 去掉电话、邮箱、证件号 → 写 .ccr/。
// 作用：给 AI 当“同类小区常见写法”的参考样本，绝不当成用户自己的章程；每份带来源，不合并。仓库是公开的，所以数据加密后另存（见 .github/workflows/ccr-collect.yml）。
import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const OUT = process.env.CCR_DIR || ".ccr";
fs.mkdirSync(path.join(OUT, "text"), { recursive: true });
const manifestPath = path.join(OUT, "manifest.jsonl");
const have = new Map(fs.existsSync(manifestPath) ? fs.readFileSync(manifestPath, "utf8").split("\n").filter(Boolean).map((l) => { const o = JSON.parse(l); return [o.url, o]; }) : []);
const dir = path.join(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1")), "sources");
const sources = fs.readdirSync(dir).filter((f) => f.endsWith(".json")).sort().flatMap((f) => { try { return JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")); } catch { console.log(`bad source file ${f}`); return []; } });

/** 电话、邮箱、社保号、银行账号这类个人信息一律抹掉；条文里的人名多是开发商和公司，不处理。 */
export const scrub = (t) => t
  .replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, "[email]")
  .replace(/\(?\b\d{3}\)?[-. ]\d{3}[-. ]\d{4}\b/g, "[phone]")
  .replace(/\b\d{3}-\d{2}-\d{4}\b/g, "[id]")
  .replace(/\r/g, "")
  .replace(/[ \t]+\n/g, "\n")
  .replace(/\n{3,}/g, "\n\n");

/** 扫描件：pdftotext 抽不出文字时，逐页转图再用 Tesseract 识别（限页数和总时间，免得一本三百页的拖死流程）。 */
export function ocr(pdf, work, maxPages = Number(process.env.CCR_OCR_PAGES || 150)) {
  fs.mkdirSync(work, { recursive: true });
  const r = spawnSync("pdftoppm", ["-r", "150", "-gray", "-l", String(maxPages), "-png", pdf, path.join(work, "p")], { timeout: 600_000 });
  if (r.status !== 0) return "";
  let out = "";
  const deadline = Date.now() + 25 * 60_000;
  for (const f of fs.readdirSync(work).filter((x) => x.endsWith(".png")).sort()) {
    if (Date.now() > deadline) break;
    const t = spawnSync("tesseract", [path.join(work, f), "-", "-l", "eng"], { timeout: 120_000, maxBuffer: 20 * 1024 * 1024 });
    if (t.status === 0) out += t.stdout.toString("utf8") + "\n\n";
    fs.rmSync(path.join(work, f), { force: true });
  }
  return out;
}

// 只试识别：node collect.mjs --ocr-probe <网址>，打印页数和字数，不打印内容、不存。
if (process.argv[2] === "--ocr-probe") {
  const res = await fetch(process.argv[3], { headers: { "user-agent": "Mozilla/5.0 (compatible; research bot)" } });
  const f = path.join(OUT, "probe.pdf"); fs.writeFileSync(f, Buffer.from(await res.arrayBuffer()));
  const t = ocr(f, path.join(OUT, "probe"), 3);
  console.log(`ocr probe: ${t.length} chars from first 3 pages`);
  process.exit(0);
}

let added = 0, failed = 0;
for (const s of sources) {
  if (have.has(s.url)) continue;
  try {
    const res = await fetch(s.url, { headers: { "user-agent": "Mozilla/5.0 (compatible; research bot)" }, signal: AbortSignal.timeout(90_000) });
    if (!res.ok) throw new Error(`http ${res.status}`);
    const buf = Buffer.from(await res.arrayBuffer());
    const id = createHash("sha1").update(s.url).digest("hex").slice(0, 12);
    // 网页版章程（HTML）：去掉脚本、样式和标签，留正文。
    if (/text\/html/i.test(res.headers.get("content-type") || "")) {
      const html = buf.toString("utf8").replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<nav[\s\S]*?<\/nav>|<footer[\s\S]*?<\/footer>/gi, " ").replace(/<\/(p|div|li|h\d|tr|br)>/gi, "\n").replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;|&rsquo;/g, "'").replace(/[ \t]+/g, " ").replace(/\n\s*\n+/g, "\n\n");
      const text = scrub(html);
      if (text.trim().length < 3000) { console.log(`skip (web page too short, ${text.trim().length} chars): ${s.community}`); failed++; continue; }
      fs.writeFileSync(path.join(OUT, "text", `${s.state}-${id}.txt`), text);
      fs.appendFileSync(manifestPath, JSON.stringify({ id, ...s, chars: text.length, collected: new Date().toISOString().slice(0, 10), format: "html", note: "reference sample from another community; never present as the user's own document" }) + "\n");
      added++; console.log(`ok ${s.state} ${s.community} (web page): ${text.length} chars`);
      continue;
    }
    const pdf = path.join(OUT, `${id}.pdf`);
    fs.writeFileSync(pdf, buf);
    let text = "";
    try { text = execFileSync("pdftotext", ["-layout", pdf, "-"], { maxBuffer: 200 * 1024 * 1024 }).toString("utf8"); } catch { text = ""; }
    if (text.trim().length < 3000) { const o = ocr(pdf, path.join(OUT, "ocr-" + id)); if (o.trim().length > text.trim().length) { text = o; s.ocr = true; } fs.rmSync(path.join(OUT, "ocr-" + id), { recursive: true, force: true }); }
    fs.rmSync(pdf, { force: true });
    text = scrub(text);
    if (text.trim().length < 3000) { console.log(`skip (no readable text, ${text.trim().length} chars): ${s.community}`); failed++; continue; }
    fs.writeFileSync(path.join(OUT, "text", `${s.state}-${id}.txt`), text);
    const row = { id, ...s, chars: text.length, collected: new Date().toISOString().slice(0, 10), note: "reference sample from another community; never present as the user's own document" };
    fs.appendFileSync(manifestPath, JSON.stringify(row) + "\n");
    added++;
    console.log(`ok ${s.state} ${s.community}: ${text.length} chars`);
  } catch (e) { failed++; console.log(`fail ${s.community}: ${e instanceof Error ? e.message : e}`); }
}
console.log(`added ${added}, failed ${failed}, total ${fs.readFileSync(manifestPath, "utf8").split("\n").filter(Boolean).length}`);
