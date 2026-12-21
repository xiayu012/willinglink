// 下载“人工找到的网址”表（manual-urls.json，不花钱）。讨论串亲自上网找到的整章原文写进那张表，这里每次扫描前把还没存过的取下来，
// 逐条的网页（纽约 339-d…339-mm、罗得岛 7-6-1…108 等）合并成一个文件，存进 lawdb/web/<辖区>/，chapters.mjs 就能认出整章在了。
// 2026-12-21 第零关串建议：以后不用再传话。下载过的不重下；每个网址间隔半秒（对方网站不封）。
import fs from 'node:fs';
import path from 'node:path';
import { HERE, LAW, LOG, fetchPage, aboutHere } from './lib.mjs';

const T = JSON.parse(fs.readFileSync(path.join(HERE, 'manual-urls.json'), 'utf8'));
const slugOf = (name) => name.toLowerCase().replace(/[. ]+/g, '-').replace('u-s-', '');
const expand = (e) => e.letters ? e.letters.map((x) => e.url.replace('{x}', x)) : e.from ? Array.from({ length: e.to - e.from + 1 }, (_, i) => e.url.replace('{x}', String(e.from + i).padStart(e.pad || 0, '0'))) : [e.url];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let got = 0, had = 0;
for (const [name, list] of Object.entries(T)) {
  if (name.startsWith('_')) continue;
  const dir = path.join(LAW, 'web', slugOf(name)); fs.mkdirSync(dir, { recursive: true });
  for (const e of list) {
    const fn = path.join(dir, 'manual_' + e.url.replace(/^https?:\/\//, '').replace(/\{x\}/, 'ALL').replace(/[^a-z0-9]+/gi, '_').slice(0, 90) + '.txt');
    if (fs.existsSync(fn)) { had++; continue; }
    const parts = []; const tried = [];
    for (const u of expand(e)) {
      const p = await fetchPage(u); tried.push({ u, r: p.err ? String(p.err).slice(0, 60) : 'ok ' + p.text.length });
      if (p.text) parts.push(`\n\n===== ${u}\n${p.text}`);
      if (expand(e).length > 1) await sleep(500);
    }
    const ok = parts.length;
    if (ok) {
      fs.writeFileSync(fn, `SOURCE: ${expand(e)[0]}\nDOWNLOADED: ${new Date().toISOString().slice(0, 10)}\nFOUND-BY: manual-urls.json (${e.act}) ${name}\n${parts.join('')}`);
      if (!aboutHere(name, fn)) console.log(`  warn ${name} ${e.act}: saved but page does not name ${name}`);
      got++;
    }
    fs.appendFileSync(LOG, JSON.stringify({ at: new Date().toISOString(), name, topic: 'manual', queries: [], tried: tried.slice(0, 6).map((t) => ({ ...t, r: t.r.startsWith('ok') ? 'saved ' + t.r.slice(3) : t.r })), leads: [] }) + '\n');
    console.log(`manual ${name} ${e.act}: ${ok}/${tried.length} pages`);
  }
}
console.log(`manual urls: ${got} new files, ${had} already saved`);
