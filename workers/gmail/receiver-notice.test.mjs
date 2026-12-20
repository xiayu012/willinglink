import assert from 'node:assert/strict';
import { receiverNoticeLetter } from './receiver-notice.mjs';

const base = { hoaName: 'Pine HOA', name: 'Ana Ruiz', home: '4 Elm Ct', today: '2026-12-19' };
const fl = receiverNoticeLetter({ ...base, state: 'Florida' });
assert.match(fl, /^NOTICE OF INTENT TO APPLY FOR RECEIVERSHIP/);
assert.match(fl, /within 30 days/);
assert.match(fl, /§720\.3053/);
assert.match(receiverNoticeLetter({ ...base, state: 'Florida', condo: true }), /condominium unit[\s\S]*§718\.1124/);
const or = receiverNoticeLetter({ ...base, state: 'Oregon' });
assert.match(or, /ORS 94\.642/);
assert.match(or, /February 2, 2027/);
const md = receiverNoticeLetter({ ...base, state: 'Maryland', others: 'Ben Ito, 6 Elm Ct\nCy Lee, 8 Elm Ct' });
assert.match(md, /11B-111\.5/);
assert.match(md, /Cy Lee/);
assert.match(receiverNoticeLetter({ ...base, state: 'Maryland', condo: true }), /11-109\.3[\s\S]*unit owners/);
assert.equal(receiverNoticeLetter({ ...base, state: 'Texas' }), '');
assert.doesNotMatch(fl + or + md, /\[|undefined|\.\./);
console.log('receiver-notice tests passed');
