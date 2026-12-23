import assert from 'node:assert/strict';
import { REFUND_WHY, vendorLicenseInquiry, vendorRefundLetter } from './vendor-refund.mjs';

const a = { vendor: 'Cascade Elevator', amount: '1840', why: 'cancelled', papers: 'the service contract and invoice 2207', tries: 'three letters since June and several calls', hoaName: 'Fir Court', name: 'Ann Lee', role: 'President', today: '2026-12-23' };
const l = vendorRefundLetter(a);
assert.match(l, /^To Cascade Elevator\n\nFinal request: refund owed to Fir Court\n\nYour company owes Fir Court a refund of \$1,840\. The contract ended/);
assert.match(l, /By January 6, 2027, please do one of these:/);
assert.match(l, /pay the part you do not dispute/);
assert.match(l, /Ann Lee, President\nFir Court$/);
assert.match(vendorLicenseInquiry({ ...a, license: 'CASCAE*123' }), /Cascade Elevator \(license CASCAE\*123\) owes/);
for (const why of ['', ...Object.keys(REFUND_WHY)]) for (const f of [vendorRefundLetter, vendorLicenseInquiry]) assert.doesNotMatch(f({ why }), /undefined|\[|\.\.|\n\n\n|FretGone|fraud|illegal|NaN/);
console.log('vendor-refund tests passed');
