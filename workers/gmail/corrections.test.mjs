import assert from 'node:assert/strict';
import { correctionClock } from './corrections.mjs';

const run = async (rows, { vendor = false, broken = false } = {}) => {
  const out = [], failed = [];
  const sql = async (s, ...v) => {
    const q = s.join('?');
    if (q.includes("set ref = 'told'")) return rows;
    if (q.includes("set ref = 'failed'")) { failed.push(v[0]); return []; }
    return vendor ? [{}] : [];
  };
  const send = async (to, m) => { if (broken) throw new Error('down'); out.push({ to, ...m }); };
  await correctionClock({ sql, send, text: async (to, words) => out.push({ to, words }) });
  return { out, failed };
};
const email = { id: 1, step: 'email:pat@example.com', detail: 'I told you 30 days. It is 10 days.' };
const one = await run([email, { id: 2, step: 'sms:+15550001111', detail: 'Correction: 10 days.' }]);
assert.deepEqual(one.out.map((x) => x.to), ['pat@example.com', '+15550001111']);
assert.match(one.out[0].body, /10 days\.\n\nFretGone AI assistant$/);
assert.equal(one.out[1].words, 'Correction: 10 days.');
// 对外的人不报 FretGone 的名字
assert.doesNotMatch((await run([email], { vendor: true })).out[0].body, /FretGone/);
// 发失败记下来，不再重发
assert.deepEqual((await run([email], { broken: true })).failed, [1]);
console.log('correction tests passed');
