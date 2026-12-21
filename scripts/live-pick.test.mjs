import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DAY_CAP_USD, livePick } from './live-pick.mjs';

const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'live-')), 'book.json');
const cases = Array.from({ length: 6 }, (_, i) => ({ id: `c${i}`, text: `q${i}`, must: [/x/] }));
const pick = (more = {}) => livePick('t', cases, { file, version: 'v1', all: false, over: false, log: () => {}, ...more });
const ids = (p) => p.run.map((c) => c.id);

// 第一次全问；都过了、什么也没改，就一题也不问
const first = pick();
assert.equal(first.run.length, 6);
first.done(cases.map((c) => ({ id: c.id, cost: 0.01, problem: c.id === 'c4' ? 'bad' : '' })));
assert.deepEqual(ids(pick()), ['c4']);
// 改了代码：没过的必问，其余抽 3 题
const second = pick({ version: 'v2' });
assert.equal(second.run.length, 4);
assert.ok(ids(second).includes('c4'));
// 点名的和 ALL 照问；题目本身改了也要重问
assert.deepEqual(ids(pick({ named: new Set(['c1']) })), ['c1']);
assert.equal(pick({ all: true }).run.length, 6);
assert.deepEqual(livePick('t', [{ ...cases[1], text: 'new wording' }], { file, version: 'v1', all: false, over: false, log: () => {} }).run.length, 1);
// 到了一天的上限就不问
second.done([{ id: 'c4', cost: DAY_CAP_USD, problem: '' }]);
assert.throws(() => pick(), /Nothing was asked/);
assert.doesNotThrow(() => pick({ over: true }));

// 会问线上 AI 的脚本都要走这里，不许绕开
for (const f of fs.readdirSync('scripts').filter((x) => /^live-.*\.mjs$/.test(x) && !x.includes('.test.'))) {
  const src = fs.readFileSync(`scripts/${f}`, 'utf8');
  if (/fetch\([^)]*api\/open\/brain/.test(src)) assert.match(src, /livePick\(/, `${f} asks the live AI without livePick`);
}
console.log('live pick tests passed');
