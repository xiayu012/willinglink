import assert from 'node:assert/strict';
import { CAP_STATES, capLines } from './fine-cap.mjs';
import { fineRule } from './fine-dispute-states.mjs';
import { letterText } from './fine-dispute.mjs';
import { SWEEPS } from './law-sweeps.mjs';

// 和全美记录对得上：有上限的一个不少，一个不多
const sweep = SWEEPS.find((s) => s.topic.startsWith('协会罚款的金额上限'));
assert.deepEqual([...CAP_STATES].sort(), Object.keys(sweep.where).filter((j) => sweep.where[j].has).sort());

const at = (state, fine, o = {}) => capLines({ state, fines: [fine], today: '2026-12-23', ...o }).join('\n');
assert.match(at('Florida', 'a $1,000 fine for a grill on the front patio'), /§720\.305\(2\).*\$100 per violation.*how the \$1,000 is within that limit.*30 days/);
assert.match(at('Florida', '$150 for a bike', { condo: true }), /^\n?Florida Statutes §718\.303\(3\)/);
// 没超、没说金额、没有上限的州、只是通知：不写
for (const [s, f, o] of [['Florida', 'a $100 fine'], ['Florida', 'a fine for a grill'], ['Ohio', 'a $1,000 fine'], ['Utah', 'a $900 fine'], ['Colorado', 'a $500 fine'], ['Puerto Rico', 'a $300 fine']]) assert.equal(at(s, f, o), '', `${s} ${f}`);
assert.match(at('Utah', 'a $900 fine', { condo: true }), /\$500 in any one calendar month/);
// 明尼苏达 2027 年起
assert.equal(at('Minnesota', 'a $300 fine'), '');
assert.match(at('Minnesota', 'a $300 fine', { today: '2027-01-02' }), /\$100 for a single violation/);
// 弗州、波多黎各的上限已经在前一段，只接一句要求；整封信里不重复
for (const [state, kind] of [['Virginia', 'hoa'], ['Puerto Rico', 'condo'], ['Nevada', 'hoa'], ['California', 'hoa'], ['North Carolina', 'condo'], ['Colorado', 'hoa']]) {
  const t = letterText({ state, kind, fines: ['a $900 fine for a boat, May 4'], today: '2026-12-23' });
  assert.match(t, /how the \$900 is within that limit/, state);
  assert.ok(t.indexOf(fineRule(state, kind).basis) < t.indexOf('within that limit'), state);
  assert.ok(!/undefined|\n\n\n/.test(t), state);
}
// 按天累计的已有专门一段，不再加
assert.doesNotMatch(letterText({ state: 'North Carolina', kind: 'hoa', fines: ['$6,000, charged daily at $100 a day'] }), /within that limit/);
console.log('fine cap tests passed');
