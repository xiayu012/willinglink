import assert from 'node:assert/strict';
import { angryOwnerLetter, neighborTargetedLetter, officialAddressNotice, sharedPlaceNotice } from './angry-owner.mjs';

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
// 被骂的是邻居
const bare = neighborTargetedLetter({});
assert.doesNotMatch(bare, /undefined|\.\.|reported to us|reserved/);
const nb = neighborTargetedLetter({ owner: 'Mr. Reed', place: 'the curb space by the mailbox', whyOpen: 'the street belongs to the city, and parking is first come, first served', reported: 'your mother has shouted at guests who parked there and left notes on their cars', touched: true, bias: true, contact: 'board@oakrow.org', name: 'Sam Ito', role: 'Vice President' });
assert.match(nb, /The curb space by the mailbox is not reserved for any one home\. The street belongs to the city, and parking is first come, first served\. If you have a deed/);
assert.match(nb, /reported to us: Your mother has shouted[^\n]*If it did not happen that way/);
assert.match(nb, /\n2\. Do not touch[^\n]*\n3\. Make no remarks[^\n]*\n4\. If you think/);
assert.match(nb, /no fine/);
for (const l of [bare, nb]) assert.doesNotMatch(l, /§|CFR|lawyer|police|legal action|harass|FretGone/i);
assert.equal(sharedPlaceNotice({}), '');
const every = sharedPlaceNotice({ place: 'the curb space by the mailbox', whyOpen: 'the street belongs to the city', contact: 'board@oakrow.org' });
assert.match(every, /The street belongs to the city\. You and your guests may use it/);
assert.doesNotMatch(every, /Reed|mother|undefined|FretGone/);
console.log('angry-owner tests passed');
