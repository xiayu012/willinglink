import assert from 'node:assert/strict';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { JURISDICTIONS, SWEEPS } from './law-sweeps.mjs';

const here = new URL('.', import.meta.url);
const CITE = /§+\s?[0-9A-Z][0-9A-Za-z.\-:]*(\([0-9a-z]+\))*/g;
const found = new Set(readdirSync(here)
  .filter((f) => f.endsWith('.mjs') && !/\.test\.|^law-sweeps/.test(f))
  .flatMap((f) => (readFileSync(new URL(f, here), 'utf8').match(CITE) || []).map((c) => c.replace(/[.\-:]+$/, ''))));

// 立规矩之前就在代码里的引用（欠账，只能减少：回填一个手段就把它们从这里删掉）。
const file = new URL('law-sweeps-baseline.txt', here);
if (process.argv.includes('--write-baseline')) writeFileSync(file, `${[...found].sort().join('\n')}\n`);
const baseline = new Set(readFileSync(file, 'utf8').split(/\r?\n/).filter(Boolean));

assert.equal(JURISDICTIONS.length, 56, '50 州、华盛顿特区和 5 个属地');
assert.equal(new Set(SWEEPS.map((s) => s.topic)).size, SWEEPS.length, 'law-sweeps/ 里有两个文件写的是同一个主题');
for (const s of SWEEPS) {
  const missing = JURISDICTIONS.filter((j) => !s.where[j]);
  assert.deepEqual(missing, [], `“${s.topic}”还有 ${missing.length} 个辖区没查：${missing.join(', ')}`);
  for (const [j, w] of Object.entries(s.where)) {
    assert.ok(JURISDICTIONS.includes(j), `${s.topic}: 不认识的辖区 ${j}`);
    assert.ok([w.has, w.none, w.blocked].filter(Boolean).length === 1 && /^https:\/\//.test(w.url), `${s.topic} / ${j}: 要写 has、none 或 blocked 之一，并附来源网址`);
    // 2026-12-20：有两次扫查的脚本把属地直接写成 blocked，一次都没搜。所以记“读不到”必须列出实际试过的网址。
    if (w.blocked) assert.ok(new Set(w.tried).size >= 3 && w.tried.every((u) => /^https:\/\//.test(u)), `${s.topic} / ${j}: blocked 要在 tried 里列出至少 3 个实际查过的网址`);
  }
}
const swept = new Set(SWEEPS.flatMap((s) => s.citations));
const fresh = [...found].filter((c) => !baseline.has(c) && !swept.has(c));
assert.deepEqual(fresh, [], `新的法条引用还没查遍全美：${fresh.join(', ')}。在 law-sweeps/ 里加一个文件（一个主题一个），56 个辖区逐个交代。`);
assert.ok(baseline.size <= 600, '欠账清单只能减少，不能把新引用塞进去');
console.log(`law sweeps ok: ${SWEEPS.length} swept, ${[...baseline].filter((c) => found.has(c) && !swept.has(c)).length} citations still owed`);
