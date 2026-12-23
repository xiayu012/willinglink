import assert from 'node:assert/strict';
import { COVER_AMOUNT, COVER_NOTICE, coverAsks, coverLaw } from './insurance-lapse.mjs';
import { insuranceRequestLetter } from './insurance-request.mjs';
import notice from './law-sweeps/insurance-lapse-notice.mjs';
import amount from './law-sweeps/insurance-replacement-cost.mjs';
import { blockedLoanLetter } from './resale-docs.mjs';

// 信里引的州，必须是全美表里写着“有”的州。
for (const s of Object.keys(COVER_NOTICE)) assert.ok(notice.where[s]?.quote, s);
for (const s of Object.keys(COVER_AMOUNT)) assert.ok(amount.where[s]?.quote, s);
assert.deepEqual(Object.keys(notice.where).filter((s) => notice.where[s].has && !COVER_NOTICE[s]), []);
for (const x of [...Object.values(COVER_NOTICE), ...Object.values(COVER_AMOUNT)]) assert.doesNotMatch(x.law, /\[|undefined|\.\.|FretGone/);

// 没断过保、只赔折旧价：“买不到才通知”的州不引通知，任何变更都要通知的州引。
assert.deepEqual(coverLaw('Alabama', { reduced: true }), []);
assert.equal(coverLaw('California', { reduced: true }).length, 1);
assert.match(coverLaw('Utah', { gone: true, reduced: true })[1], /100% of the full replacement cost[\s\S]*actual cash value meets that/);
assert.deepEqual(coverLaw('Florida', { gone: true, reduced: true }), []);
assert.deepEqual(coverLaw('', { gone: true }), []);
assert.deepEqual(coverAsks({}), []);
assert.match(coverAsks({ gone: true })[2], /^If full replacement cost coverage is not in place today: a written statement/);

// 1hq3vh6：加州，断保 6 到 11 月没人说，只剩折旧价，贷款公司不收。
const l = insuranceRequestLetter({ worries: ['lapsed', 'cashvalue'], state: 'California', hoaName: 'Oak HOA', name: 'Ana', home: 'Unit 3', today: '2026-12-23' });
assert.match(l, /1\. Every date in the last 24 months[\s\S]*2\. If there was a gap[\s\S]*3\. A written statement from the association's insurance agent[\s\S]*4\. The date of the board meeting/);
assert.match(l, /California Civil Code §5810/);
assert.doesNotMatch(l, /How the deductible|interior of the units|\[|undefined|\.\./);
assert.match(insuranceRequestLetter({ worries: ['lapsed', 'inside'], state: 'Ohio' }), /interior of the units/);
assert.doesNotMatch(insuranceRequestLetter({ worries: ['premium'], state: 'California' }), /§|24 months/); // 没有断保就不引

const b = blockedLoanLetter({ refused: 'insurance', cover: 'both', state: 'California', hoaName: 'Oak HOA', today: '2026-12-23' });
assert.match(b, /1\. The master policy declarations page, and a quote[\s\S]*4\. A written statement[\s\S]*5\. Your permission for the insurance agent[\s\S]*6\. The date of the board meeting[\s\S]*§5810[\s\S]*Reply all/);
assert.equal(b.match(/on the agenda/g).length, 1);
assert.doesNotMatch(blockedLoanLetter({ refused: 'insurance', state: 'California' }), /§|24 months/); // 不知道哪里不够，就不猜
assert.doesNotMatch(blockedLoanLetter({ refused: 'reserves', cover: 'both', state: 'California' }), /§|agent/);
console.log('insurance-lapse tests passed');
