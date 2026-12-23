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

// 写“有”就要当场抄下读到的原句（2026-12-23 jimmy：要么一开始就做对，不要等另一个人来检查）。旧记录不追。
const QUOTE_FROM = '2026-12-24';
const DAY = /^\d{4}-\d\d-\d\d$/;
/** 一个辖区的“有”缺什么；不缺返回 undefined。 */
function quoteProblem(record, w) {
  for (const day of [record.checked, w.checked ?? record.checked]) if (!DAY.test(day) || Number.isNaN(Date.parse(day))) return `checked 要写成 2026-12-24 这样的日期，现在是 ${day}`;
  if (!w.has || (w.checked ?? record.checked) < QUOTE_FROM) return undefined;
  if (typeof w.quote !== 'string' || !w.quote.trim()) return '写了“有”，但没有 quote：把读到的条文原句逐字抄进来；没读到原句就不能写“有”';
  if (/\p{Script=Han}/u.test(w.quote)) return 'quote 里有中文：要条文原句，不要翻译或概括';
  if (w.quote.trim().split(/\s+/).length < 5) return 'quote 太短，不像一句条文：只有条号或标题不算读到';
  return undefined;
}
{
  const url = 'https://example.gov/law';
  const quote = 'The association shall make the records available within ten business days.';
  const now = { checked: QUOTE_FROM };
  assert.equal(quoteProblem(now, { has: '§1', quote, url }), undefined);
  assert.equal(quoteProblem(now, { none: true, url }), undefined);
  assert.equal(quoteProblem({ checked: '2026-12-23' }, { has: '§1', url }), undefined, '旧记录不追');
  assert.equal(quoteProblem(now, { has: '§1', checked: '2026-12-21', url }), undefined, '新一轮里沿用的旧结论，写明是哪天读的');
  for (const bad of [undefined, ' ', '十个工作日内必须给记录', '§ 33-1258. Records']) assert.ok(quoteProblem(now, { has: '§1', quote: bad, url }), `该拦没拦：${bad}`);
  assert.ok(quoteProblem({ checked: '2027-01-02' }, { has: '§1', url }));
  assert.ok(quoteProblem({ checked: '12/24/2026' }, { has: '§1', quote, url }), '日期写法不对时不能当成旧记录放过');
}

assert.equal(JURISDICTIONS.length, 56, '50 州、华盛顿特区和 5 个属地');
assert.equal(new Set(SWEEPS.map((s) => s.topic)).size, SWEEPS.length, 'law-sweeps/ 里有两个文件写的是同一个主题');
for (const s of SWEEPS) {
  const missing = JURISDICTIONS.filter((j) => !s.where[j]);
  assert.deepEqual(missing, [], `“${s.topic}”还有 ${missing.length} 个辖区没查：${missing.join(', ')}`);
  for (const [j, w] of Object.entries(s.where)) {
    assert.ok(JURISDICTIONS.includes(j), `${s.topic}: 不认识的辖区 ${j}`);
    assert.ok([w.has, w.none, w.blocked].filter(Boolean).length === 1 && /^https:\/\//.test(w.url), `${s.topic} / ${j}: 要写 has、none 或 blocked 之一，并附来源网址`);
    assert.equal(quoteProblem(s, w), undefined, `${s.topic} / ${j}`);
    // 2026-12-20：有两次扫查的脚本把属地直接写成 blocked，一次都没搜。所以记“读不到”必须列出实际试过的网址。
    if (w.blocked) assert.ok(new Set(w.tried).size >= 3 && w.tried.every((u) => /^https:\/\//.test(u)), `${s.topic} / ${j}: blocked 要在 tried 里列出至少 3 个实际查过的网址`);
  }
}
const swept = new Set(SWEEPS.flatMap((s) => s.citations));
const fresh = [...found].filter((c) => !baseline.has(c) && !swept.has(c));
assert.deepEqual(fresh, [], `新的法条引用还没查遍全美：${fresh.join(', ')}。在 law-sweeps/ 里加一个文件（一个主题一个），56 个辖区逐个交代。`);
assert.ok(baseline.size <= 600, '欠账清单只能减少，不能把新引用塞进去');
console.log(`law sweeps ok: ${SWEEPS.length} swept, ${[...baseline].filter((c) => found.has(c) && !swept.has(c)).length} citations still owed`);
