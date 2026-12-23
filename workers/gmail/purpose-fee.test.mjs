import assert from 'node:assert/strict';
import { purposeFeeJointItems, purposeFeeLetter, purposeFeeNeighbors } from './purpose-fee.mjs';

const a = { item: 'garages', amount: '$15 a month', promise: 'a 2011 memo said the fee was strictly for the garages', spent: 'it has paid for roofs and paint, and no garage has been repaired in ten years', own: 'new garage doors', state: 'Colorado', condo: true, hoaName: 'Aspen Court', name: 'Lee Park', home: 'Unit 12', today: '2026-12-23' };
const l = purposeFeeLetter({ ...a, changed: true });
assert.match(l, /separate fee for the garages, \$15 a month\.\nA 2011 memo said[^\n]*garages\.\nIt has paid for roofs/);
assert.match(l, /number of owners who voted for it[\s\S]*Under C\.R\.S\. §38-33\.3-217\(3\)[^\n]*only when it is recorded/);
assert.match(l, /by January 6, 2027:/);
assert.match(l, /why only some homes pay it/);
assert.doesNotMatch(l, /misus|illegal|refund|embezzl|\[|undefined|\.\./i);

// 没说改过章程：不引法条，也不问改章程的事；什么都没填也读得通
const plain = purposeFeeLetter({ ...a, changed: false });
assert.doesNotMatch(plain, /§|general account:/);
const blank = purposeFeeLetter({ today: '2026-12-23' });
assert.doesNotMatch(blank, /undefined|\[|\.\.|  | ,/);
assert.match(blank, /a separate fee that only some homes pay\./);
// 没读到该州规定就不写
assert.doesNotMatch(purposeFeeLetter({ ...a, changed: true, state: 'Wyoming' }), /§/);

const n = purposeFeeNeighbors(a);
assert.match(n, /that other homes in Aspen Court do not pay\. We are now being told to pay for this ourselves: new garage doors\./);
assert.match(n, /4\. Which you prefer/);
assert.doesNotMatch(purposeFeeNeighbors({}), /undefined|\.\.|  /);
assert.equal(purposeFeeJointItems('our dock').length, 3);
assert.match(purposeFeeJointItems('our dock')[0], /fee for the dock collected/);
console.log('purpose fee ok');
