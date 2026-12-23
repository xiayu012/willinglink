import assert from 'node:assert/strict';
import { FIDELITY, fidelityLine, fidelitySplit, lossNoticeLetter, receiptsMemo } from './missing-money.mjs';
import sweep from './law-sweeps/fidelity-cover.mjs';

// 信里会引的州，正好是读到原句的州
assert.deepEqual(Object.keys(FIDELITY).sort(), Object.entries(sweep.where).filter(([, w]) => w.has).map(([j]) => j).sort());

const a = { charges: 'Netflix and Disney, every month; car insurance\nfour cash withdrawals', total: '$500 a month', since: 'March 2026', state: 'Virginia', hoaName: 'Oak Hollow HOA', name: 'Ana Reyes', role: 'Vice President', today: '2026-12-23' };
const ins = lossNoticeLetter(a);
assert.match(ins, /- Netflix and Disney, every month\n- Car insurance\n- Four cash withdrawals\n- Together about \$500 a month/);
assert.match(ins, /possible loss under our crime, fidelity or employee dishonesty coverage\./);
assert.match(ins, /§55\.1-1827\(B\) tells associations to keep insurance/);
assert.match(lossNoticeLetter({ ...a, condo: true }), /§55\.1-1963\(B\)/);
const memo = receiptsMemo(a);
assert.match(memo, /by January 2, 2027[\s\S]*5\. A director whose payments are in question does not vote/);
// 保险已经通知过，给董事的信里不提，免得有人先去动记录
assert.doesNotMatch(memo, /insurer|insurance (?:agent|company|policy)|police/i);
for (const x of [ins, memo, lossNoticeLetter({}), receiptsMemo({})]) assert.doesNotMatch(x, /stole|steal|embezzl|undefined|null|\[|\.\.|FretGone|—| {2}/);
// 没有这条法的州、只管公寓的州、还没生效的州，不引
assert.equal(fidelityLine('Georgia'), '');
assert.equal(fidelityLine('Hawaii'), '');
assert.match(fidelityLine('Hawaii', true), /associations with more than five homes to keep/);
assert.equal(fidelityLine('Tennessee', false, '2026-12-31'), '');
assert.match(fidelityLine('Tennessee', false, '2027-01-01'), /66-27-902/);
assert.equal(fidelitySplit('California'), false);
assert.equal(fidelitySplit('Virginia'), true);
console.log('missing-money tests passed');
