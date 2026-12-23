import assert from 'node:assert/strict';
import { angryOwnerLetter, officialAddressNotice } from './angry-owner.mjs';

const blank = angryOwnerLetter({});
assert.doesNotMatch(blank, /\[|\.\.|undefined|§|\n3\. /);
assert.match(blank, /^Dear neighbor,\n\nThe board has read what you sent us\. We are/);

const full = angryOwnerLetter({ owner: 'Ms. Hale', topic: 'the siding assessment', facts: 'the owners approved the loan 59 to 3 on May 1', incident: 'on April 20 you came to a director\'s home and shouted at him', atHome: true, contact: 'board@fernridge.org', every: 'every two weeks', hoaName: 'Fern Ridge HOA', name: 'Lee Park', role: 'Secretary' });
assert.match(full, /about the siding assessment\./);
assert.match(full, /Where this stands: The owners approved the loan 59 to 3 on May 1\.\nIf one of these facts is wrong/);
assert.match(full, /On April 20 you came[^\n]*shouted at him\. Please do not do that again\./);
assert.match(full, /in writing, every two weeks\./);
assert.match(full, /\n3\. Please do not come to a director's home/);
assert.match(full, /including to disagree with us\. This is not a violation notice, and there is no fine\./);
assert.match(full, /Sent for the board by Lee Park, Secretary$/);
// 不威胁
for (const l of [blank, full]) assert.doesNotMatch(l, /cease and desist|lawyer|attorney|police|legal action|harass|FretGone/i);

assert.equal(officialAddressNotice({}), '');
const n = officialAddressNotice({ lookalike: 'fernridge@yahoo.com', contact: 'board@fernridge.org' });
assert.match(n, /fernridge@yahoo\.com\. It does not belong/);
assert.match(n, /Any owner may campaign/);
console.log('angry-owner tests passed');
