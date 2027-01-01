import assert from 'node:assert/strict';
import { featureOn } from './self-serve.mjs';

// 开关：没设过用默认值（关），设过用设的
const rows = new Map();
const sql = (s, ...v) => Promise.resolve(rows.has(v.join('|')) ? [{ enabled: rows.get(v.join('|')) }] : []);
assert.equal(await featureOn(sql, 'ab12cd34', 'someNewFeature'), false);
rows.set('ab12cd34|someNewFeature', true);
assert.equal(await featureOn(sql, 'ab12cd34', 'someNewFeature'), true);
console.log('self-serve tests passed');
