// 下载“人工找到的网址”表（manual-urls.json，不花钱）。讨论串亲自上网找到的整章原文写进那张表，这里每次扫描前把还没存过的取下来，
// 逐条的网页（纽约 339-d…339-mm、罗得岛 7-6-1…108 等）合并成一个文件，存进 lawdb/web/<辖区>/，chapters.mjs 就能认出整章在了。
// 2026-12-21 第零关串建议：以后不用再传话。下载过的不重下；每个网址间隔半秒（对方网站不封）。
import fs from 'node:fs';
import path from 'node:path';
import { HERE, LAW, LOG, fetchPage, aboutHere, dropMisfiled } from './lib.mjs';
const misfiled = dropMisfiled(); if (misfiled.length) console.log('存在别的辖区名下的同一份原文，删掉重下：', misfiled.length, misfiled.join(' '));

const T = JSON.parse(fs.readFileSync(path.join(HERE, 'manual-urls.json'), 'utf8'));
const slugOf = (name) => name.toLowerCase().replace(/[. ]+/g, '-').replace('u-s-', '');
const expand = (e) => e.letters ? e.letters.map((x) => e.url.replace('{x}', x)) : e.from ? Array.from({ length: e.to - e.from + 1 }, (_, i) => e.url.replace('{x}', String(e.from + i).padStart(e.pad || 0, '0'))) : [e.url];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let got = 0, had = 0, skipped = 0;
// 2026-12-21：一次扫描卡了 40 分钟（逐页网址每页最多试三种取法）。所以：整段最多 10 分钟；一页最多 60 秒；
// 连续 4 页取不到就放弃这一条；取不到的当天不再重试（.failed 记日期），第二天再试一次。
const DEADLINE = Date.now() + Number(process.env.MANUAL_MAX_MS || 600000);
const today = new Date().toISOString().slice(0, 10);
const race = (p, ms) => Promise.race([p, new Promise((r) => setTimeout(() => r({ err: 'timeout ' + ms / 1000 + 's' }), ms))]);
for (const [name, list] of Object.entries(T)) {
  if (name.startsWith('_')) continue;
  const dir = path.join(LAW, 'web', slugOf(name)); fs.mkdirSync(dir, { recursive: true });
  for (const e of list) {
    const fn = path.join(dir, 'manual_' + e.url.replace(/^https?:\/\//, '').replace(/\{x\}/, 'ALL').replace(/[^a-z0-9]+/gi, '_').slice(0, 90) + '.txt');
    if (fs.existsSync(fn)) { had++; continue; }
    if (fs.existsSync(fn + '.failed') && fs.readFileSync(fn + '.failed', 'utf8').trim() === today) { skipped++; continue; }
    if (Date.now() > DEADLINE) { console.log(`manual ${name} ${e.act}: out of time, next run`); continue; }
    const parts = []; const tried = []; let miss = 0;
    for (const u of expand(e)) {
      if (Date.now() > DEADLINE) { tried.push({ u, r: 'out of time' }); break; }
      const p = await race(fetchPage(u), 60000); tried.push({ u, r: p.err ? String(p.err).slice(0, 60) : 'ok ' + p.text.length });
      if (p.text) { parts.push(`\n\n===== ${u}\n${p.text}`); miss = 0; } else if (++miss >= (parts.length ? 8 : 4)) break;
      if (expand(e).length > 1) await sleep(500);
    }
    if (!parts.length && !tried.some((t) => t.r === 'out of time')) fs.writeFileSync(fn + '.failed', today);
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
console.log(`manual urls: ${got} new files, ${had} already saved, ${skipped} failed earlier today`);
