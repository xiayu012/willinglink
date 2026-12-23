import assert from 'node:assert/strict';
import { CERT_LAW, cancelNoticeLine, certificateLetter, insuranceOffJointItems, insuranceOffLetter } from './insurance-certificate.mjs';
import { insuranceRequestLetter } from './insurance-request.mjs';
import sweep from './law-sweeps/insurance-certificate.mjs';

const clean = (/** @type {unknown} */ x) => assert.doesNotMatch(String(x), /\[|undefined|null|FretGone|\n\n\n|\.\.| {2}/);
const post = { worries: ['off'], state: 'Texas', selling: true, needBy: 'Monday', heard: 'The manager said coverage stopped three weeks ago', premium: '$340 a month', hoaName: 'Pecan Row', name: 'Dana', home: 'Unit 14', today: '2026-12-23' };
const l = insuranceRequestLetter(post);
assert.equal(l, insuranceOffLetter(post));
assert.match(l, /sale of my home is on hold because of this, and the lender needs proof of coverage by Monday\./);
assert.match(l, /By December 25, 2026, please:\n1\.[\s\S]*reinstate the policy with no gap[\s\S]*every owner and lienholder[\s\S]*§82\.111\(c\)[\s\S]*§82\.111\(h\)[\s\S]*30 days after it mailed notice[\s\S]*Then, by January 6, 2027:\n6\./);
assert.doesNotMatch(l, /negligen|illegal|stole|stop paying/i, '先接上保险，不说谁失职');
clean(l); clean(insuranceOffLetter({})); clean(certificateLetter({ worries: ['off'] })?.body);
assert.doesNotMatch(insuranceOffLetter({}), /sale|premium.*\$|§/);

// 得州：只通知协会，业主没有直接要证明的条文，就不引，也不说会寄给业主
const tx = certificateLetter(post)?.body ?? '';
assert.doesNotMatch(tx, /§|certificate holder/);
assert.match(tx, /reinstated without a gap/);
// 有条文的州：引条文，登记成证明持有人
const nc = certificateLetter({ worries: ['lender'], state: 'North Carolina', lender: 'Rocket Mortgage' })?.body ?? '';
assert.match(nc, /§47C-3-113\(g\)[\s\S]*so that Rocket Mortgage can use it\.\n2\. Confirmation that you have me on record as a certificate holder[\s\S]*will be mailed to me too/);
assert.doesNotMatch(nc, /no longer in force/, '只要证明的不问断保');
assert.match(certificateLetter({ worries: ['lapse'], state: 'Vermont' })?.body ?? '', /insurance notices the law requires come to me too/);
assert.doesNotMatch(certificateLetter({ worries: ['lapse'], state: 'Washington' })?.body ?? '', /certificate holder/);
assert.equal(certificateLetter({ worries: ['premium'] }), null);
assert.equal(cancelNoticeLine('Ohio'), '');
assert.match(cancelNoticeLine('Connecticut'), /until 60 days/);
assert.equal(insuranceOffJointItems(['premium']).length, 0);
assert.doesNotMatch(insuranceOffJointItems(['off']).join(' '), /sale|my /);
for (const j of Object.keys(CERT_LAW)) { clean(cancelNoticeLine(j)); clean(certificateLetter({ worries: ['off'], state: j })?.body); }
assert.deepEqual(Object.keys(CERT_LAW).sort(), Object.entries(sweep.where).filter(([, w]) => 'has' in w).map(([j]) => j).sort());
console.log('insurance certificate ok');
