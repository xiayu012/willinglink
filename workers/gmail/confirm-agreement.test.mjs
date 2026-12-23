import assert from 'node:assert/strict';
import { agreedList, confirmAgreementLetter, confirmToCompany, settledSaid } from './confirm-agreement.mjs';

const post = "My HOA admitted they cut my internet wire. On a 3-way call the HOA agreed to pay Spectrum for the repair. They said they'll give me 2 months of waived HOA fees as an apology. I agreed, I just want my internet back.";
assert.equal(settledSaid(post), true);
assert.equal(settledSaid(`${post} But now they refuse to waive anything.`), false);
assert.equal(settledSaid('The HOA cut my wire and says it was allowed.'), false);
assert.equal(settledSaid('They offered to pay half but I have not decided.'), false);

assert.deepEqual(agreedList('1. the association pays Spectrum.\n- two months of my dues are waived'), ['the association pays Spectrum', 'two months of my dues are waived']);
const l = confirmAgreementLetter({ agreed: 'the association pays Spectrum for the repair and any extra fees\ntwo months of my dues are waived', about: 'my internet line that was cut', when: 'on the phone on December 22', payee: 'Spectrum', mistake: true, name: 'Marcus', today: '2026-12-23' });
assert.match(l, /- The association pays Spectrum for the repair and any extra fees\.\n- Two months of my dues are waived\./);
assert.match(l, /"confirmed" by December 30, 2026/);
assert.match(l, /account statement that shows the credit/);
assert.match(l, /other owners do not pay for it/);
assert.doesNotMatch(l, /court|§|FretGone|\[|undefined|\.\./);
// 没有免钱的事就不要对账单
assert.doesNotMatch(confirmAgreementLetter({ agreed: 'the fence may stay' }), /statement|Spectrum/);
const c = confirmToCompany({ payee: 'Spectrum', work: 'the line runs where nobody sees it', home: '18 Heron Way' });
assert.match(c, /^To Spectrum\n[\s\S]*the association is to be billed, not me/);
assert.doesNotMatch(c, /FretGone|undefined/);
console.log('confirm-agreement ok');
