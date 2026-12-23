import assert from 'node:assert/strict';
import { unpaidVendorNote, unpaidWorkLetter } from './unpaid-work.mjs';

const a = { work: 'cleaning and snow removal', owed: 'over $2,000', invoices: 'September, $700\nOctober, $700', bounced: 'two checks sent for these invoices were returned by the bank', others: 'the landscapers have not been paid either', essential: 'clearing snow and ice from the walkways', owner: true, company: 'Park Upkeep Inc.', hoaName: 'Lakeview Condominium', name: 'Sam Ortiz', today: '2026-12-23' };
const l = unpaidWorkLetter(a);
assert.match(l, /^To every director and the manager, Lakeview Condominium\n/);
assert.match(l, /- September, \$700\n- October, \$700/);
assert.match(l, /directly from the bank, not through the management company/);
assert.match(l, /until December 30, 2026: clearing snow and ice from the walkways\. My other work stops now/);
assert.match(l, /assessments are a separate matter and I am paying them as usual/);
assert.match(l, /not the only one: the landscapers have not been paid either\.\n/);
// 没查过的钱不写：滞纳金、退票罚金
assert.doesNotMatch(l, /late fee|penalt|treble|§|steal|stole|fraud/i);

const plain = unpaidWorkLetter({ today: '2026-12-23' });
assert.doesNotMatch(plain, /returned|undefined|\[|\.\.|  |assessments/);
assert.match(plain, /I will stop work after December 30, 2026 until I am paid/);
assert.doesNotMatch(unpaidVendorNote({}), /undefined|\.\.|  /);
assert.match(unpaidVendorNote(a), /We both work for Lakeview Condominium/);
console.log('unpaid work ok');
