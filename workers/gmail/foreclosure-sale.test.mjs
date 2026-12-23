import assert from 'node:assert/strict';
import { BID_LAW, NO_INSIDERS, saleBidMotion, saleLawyerLetter, saleNoticePage } from './foreclosure-sale.mjs';
import sweep from './law-sweeps/association-bid-at-sale.mjs';

const a = { state: 'Minnesota', saleDate: 'January 14, 2027', unit: '14 Birch Lane', owed: 'about $40,000', noMortgage: true, condition: 'Water damage that was not cleaned up', asked: 'We asked what happens if nobody comes, with no answer', hoaName: 'Birch Court', name: 'Dana Lee', role: 'Treasurer', today: '2026-12-23' };
const l = saleLawyerLetter(a);
assert.match(l, /before the foreclosure sale of 14 Birch Lane on January 14, 2027, so it can vote on a bid\. We asked before: we asked what happens/);
assert.match(l, /Please reply by December 26, 2026, or before the sale/);
assert.match(l, /§515B\.3-116, an owner has six months/);
assert.match(l, /power of attorney/);
assert.match(l, /no mortgage/);

// 给外面的一页：不写欠多少、不写没有房贷、不写是谁
const p = saleNoticePage({ ...a, salePlace: 'Sheriff\'s office, Room 2' });
assert.doesNotMatch(p, /40,000|mortgage|owes|unpaid assessments|jail|prison/i);
assert.match(p, /Condition, as far as the board knows: water damage that was not cleaned up\. It is sold as it is\./);
assert.match(p, /do not contact the owner/);

const m = saleBidMotion({ ...a, maxBid: '$38,000' });
assert.match(m, /may bid up to \$38,000, as a credit/);
assert.match(m, /No director, manager or relative/);
assert.match(saleBidMotion(a), /up to the amount it is owed on the sale date/);

for (const f of [saleLawyerLetter, saleNoticePage, saleBidMotion]) assert.doesNotMatch(f({ today: '2026-12-23' }), /undefined|\[|\.\.|  | ,/);
assert.doesNotMatch(saleLawyerLetter({ state: 'California', today: '2026-12-23' }), /§/);
assert.match(saleLawyerLetter({ state: 'Colorado', today: '2026-12-23' }), /§38-33\.3-316\(12\) bars directors/);
// 信里写了条文的州，查法记录里必须是“有”，并带原句
for (const s of [...Object.keys(BID_LAW), ...Object.keys(NO_INSIDERS)]) assert.ok(sweep.where[s]?.has && sweep.where[s].quote, s);
console.log('foreclosure sale ok');
