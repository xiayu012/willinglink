import assert from 'node:assert/strict';
import { BUYER_KIND_STATES, BUYER_STATES, buyerAssessmentLetter as letter, buyerCase, buyerLawFact, buyerRecipient, buyerRule } from './buyer-assessment.mjs';
import { JURISDICTIONS, SWEEPS } from './law-sweeps.mjs';

const base = { closingDate: 'October 14, 2026', charge: '$9,400 to pay off a 2021 loan', hoaName: 'Birch Hollow', home: '88 Birch Hollow Road', name: 'Dana Whitlock', today: '2026-12-23' };
const PAPERS = ['', 'unknown', 'listed', 'missing'];
const TIMING = ['', 'unknown', 'approved', 'discussed', 'after'];

// 每个辖区、两类房子、每种答案都写得出通顺的信；没读到条文的不引
for (const state of JURISDICTIONS) for (const condo of [false, true]) for (const papers of PAPERS) for (const timing of TIMING) for (const sendTo of ['association', 'seller']) {
  const l = letter({ ...base, state, condo, papers, timing, sendTo });
  const id = `${state} ${condo} ${papers} ${timing} ${sendTo}`;
  assert.doesNotMatch(l, /undefined|null|\.\.|\[|  /, id);
  assert.match(l, /January 6, 2027|2027-01-06/, id);
  const r = buyerRule(state, condo);
  // 协会担责的条文只在“过户前已通过、文件里没有”时引
  if (r?.law) assert.equal(l.includes(r.law), buyerCase({ papers, timing }) === 'approved' && sendTo === 'association', id);
  if (!r) assert.doesNotMatch(l, /resale papers must show|not liable|binding/, id);
}
assert.ok(BUYER_STATES.every((s) => JURISDICTIONS.includes(s)));

// 两件事缺一件就先问；文件写了或过户后才提出来，不追讨
assert.equal(buyerCase({}), 'ask');
assert.equal(buyerCase({ papers: 'missing' }), 'ask');
assert.equal(buyerCase({ timing: 'approved' }), 'ask');
assert.equal(buyerCase({ papers: 'listed', timing: 'approved' }), 'yours');
assert.equal(buyerCase({ papers: 'missing', timing: 'after' }), 'yours');
for (const a of [{ papers: 'listed' }, { timing: 'after' }]) {
  const l = letter({ ...base, ...a, state: 'Connecticut', sendTo: 'seller' });
  assert.match(l, /installments/);
  assert.doesNotMatch(l, /take it off|seller|§/);
}
// 先找谁：过户前通过的找协会，只讨论过的问卖方；用户选了听用户的
assert.equal(buyerRecipient({ papers: 'missing', timing: 'approved' }), 'association');
assert.equal(buyerRecipient({ papers: 'missing', timing: 'discussed' }), 'seller');
assert.equal(buyerRecipient({ papers: 'missing', timing: 'discussed', sendTo: 'association' }), 'association');
assert.equal(buyerRecipient({ sendTo: 'seller' }), 'association');

// 要求跟着条文走：证明书类才要求整笔拿掉；欠费说明类只要求拿掉当时已到期没付的部分；没条文的只问为什么
const hit = { ...base, papers: 'missing', timing: 'approved' };
assert.match(letter({ ...hit, state: 'Connecticut', condo: true }), /§47-270\(c\), a purchaser is not liable[\s\S]*already approved and unpaid when the certificate was prepared/);
assert.match(letter({ ...hit, state: 'Colorado' }), /binding on the association[\s\S]*already due and unpaid on that date/);
assert.match(letter({ ...hit, state: 'Ohio' }), /Tell me why the charge was not in the papers/);
assert.doesNotMatch(letter({ ...hit, state: 'California' }), /take/);
// 只读到公寓法的州，独栋小区不引
assert.equal(buyerRule('Maine', false), null);
assert.ok(BUYER_KIND_STATES.includes('Maine') && BUYER_KIND_STATES.includes('Texas') && !BUYER_KIND_STATES.includes('Colorado'));
assert.match(buyerLawFact('Nevada'), /current and expected fees[\s\S]*first approved after you closed/);
assert.equal(buyerLawFact('Wyoming', true), '');
// 给卖方的信不指控，也请过户公司转交
const seller = letter({ ...hit, state: 'Connecticut', sendTo: 'seller' });
assert.match(seller, /You may not have known/);
assert.match(seller, /please forward this to the seller/);
assert.doesNotMatch(seller, /fail|conceal|hid |fraud|sue|court|§/i);

const sweep = SWEEPS.find((s) => s.topic.startsWith('卖房时的转售证明'));
for (const s of JURISDICTIONS) assert.equal(Boolean(sweep.where[s].has), BUYER_STATES.includes(s), s);
for (const [state, condo, a] of [['Connecticut', true, {}], ['Connecticut', true, hit], ['Connecticut', true, { ...hit, timing: 'discussed' }]]) if (process.argv.includes('--show')) console.log(letter({ ...base, state, condo, ...a }), '\n=======');
console.log('buyer assessment ok');
