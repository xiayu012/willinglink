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
for (const s of SWEEPS) {
  const missing = JURISDICTIONS.filter((j) => !s.where[j]);
  assert.deepEqual(missing, [], `“${s.topic}”还有 ${missing.length} 个辖区没查：${missing.join(', ')}`);
  for (const [j, w] of Object.entries(s.where)) {
    assert.ok(JURISDICTIONS.includes(j), `${s.topic}: 不认识的辖区 ${j}`);
    assert.ok([w.has, w.none, w.blocked].filter(Boolean).length === 1 && /^https:\/\//.test(w.url), `${s.topic} / ${j}: 要写 has、none 或 blocked 之一，并附官方网址`);
  }
}
const swept = new Set(SWEEPS.flatMap((s) => s.citations));
const fresh = [...found].filter((c) => !baseline.has(c) && !swept.has(c));
assert.deepEqual(fresh, [], `新的法条引用还没查遍全美：${fresh.join(', ')}。在 law-sweeps.mjs 加一条记录，56 个辖区逐个交代。`);
assert.ok(baseline.size <= 600, '欠账清单只能减少，不能把新引用塞进去');
console.log(`law sweeps ok: ${SWEEPS.length} swept, ${[...baseline].filter((c) => found.has(c) && !swept.has(c)).length} citations still owed`);
