// 每个辖区“整章在不在本地”的清单（不花钱，只读本地法条库）。2026-12-21 起因：联网兜底触发太多，
// 先分清哪些州是本地本来就缺整部法（该联网找），哪些州整部法都在、只是没有这一条（不该再花钱搜）。
// 三部法：公寓法（condo）、协会/规划社区/共同利益社区法（hoa）、非营利法人法（nonprofit）。
// 判定：文件名或开头 4000 字里出现这部法的名字，且正文够长（≥ 30000 字，像一整章而不是单条）。
// 用法：node chapters.mjs   → 写 out/chapters.json，打印缺章清单（只印辖区和缺哪部，不印条文）。
import fs from 'node:fs';
import path from 'node:path';
import { LAW, OUT, ST, aboutHere } from './lib.mjs';

const KINDS = {
  condo: /condominium|horizontal property|ley de condominios|\bcondo\b/i,
  hoa: /planned (community|unit development)|homeowners'? association|property owners'? association|common[- ]interest|community association|cic\b|hoa\b|poa\b/i,
  nonprofit: /non-?profit corporation|not-for-profit corporation|nonstock corporation|non-stock corporation|corporations not for profit|nonprofit_|_np\b|_np\.|nonprofit/i,
};
const MIN = 30000;
const slugOf = (name) => name.toLowerCase().replace(/[. ]+/g, '-').replace('u-s-', '');

function filesOf(name) {
  const ab = ST[name].toLowerCase(); const slug = slugOf(name); const out = [];
  for (const dir of ['hopb', 'official', 'official2', '.']) {
    const d = path.join(LAW, dir); if (!fs.existsSync(d)) continue;
    for (const f of fs.readdirSync(d)) {
      if (!f.endsWith('.txt')) continue; const low = f.toLowerCase();
      if (dir === 'hopb' ? low.startsWith(slug + '-') : new RegExp(`^${ab}[_.]`).test(low)) out.push(path.join(d, f));
    }
  }
  const wd = path.join(LAW, 'web', slugOf(name));
  if (fs.existsSync(wd)) for (const f of fs.readdirSync(wd)) if (f.endsWith('.txt') && aboutHere(name, path.join(wd, f))) out.push(path.join(wd, f));
  return out;
}

const res = {};
for (const name of Object.keys(ST)) {
  const r = { condo: [], hoa: [], nonprofit: [] };
  for (const f of filesOf(name)) {
    const raw = fs.readFileSync(f, 'utf8'); if (raw.length < MIN) continue;
    const id = path.basename(f) + ' ' + raw.slice(0, 4000);
    for (const [k, re] of Object.entries(KINDS)) if (re.test(id)) r[k].push(path.relative(LAW, f));
  }
  res[name] = { ...r, missing: Object.keys(KINDS).filter((k) => !r[k].length) };
}
fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(path.join(OUT, 'chapters.json'), JSON.stringify(res, null, 1));
const full = Object.entries(res).filter(([, v]) => !v.missing.length).map(([n]) => n);
console.log(`chapters: ${full.length}/56 jurisdictions have all three acts locally`);
for (const [n, v] of Object.entries(res)) if (v.missing.length) console.log('  missing', n.padEnd(26), v.missing.join(', '));
