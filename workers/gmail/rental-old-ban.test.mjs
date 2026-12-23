import assert from 'node:assert/strict';
import { longRentedThenBan, rentalOldBanJointItems, rentalOldBanLetter, rentalVotePage } from './rental-old-ban.mjs';

const p = { since: 'more than 10 years', office: 'the management office renewed the leases and charged us for it', ban: '1992', threat: 'tenants must leave at the next renewal, then a $100 fine that grows every month', state: 'Illinois', condo: true, name: 'Dana Lee', home: 'Unit 4B', today: '2026-12-23' };
const x = rentalOldBanLetter(p);
assert.match(x, /rented out my home at Unit 4B for more than 10 years\. I am now told that a vote in 1992 prohibits rentals/);
assert.match(x, /The management office renewed the leases/);
assert.match(x, /765 ILCS 605\/17\(a\)[\s\S]*is not valid unless it is recorded/);
assert.match(x, /by January 6, 2027[\s\S]*how many votes it needs[\s\S]*may stay rented until they are sold/);
assert.doesNotMatch(x, /undefined|Fair Housing|rejected|waive|\.\./);
assert.doesNotMatch(rentalOldBanLetter({ ...p, state: 'Texas' }), /§|ILCS/);
assert.match(rentalOldBanLetter({ since: '2012' }), /home since 2012\. I am now told that an old rule/);
const page = rentalVotePage(p);
assert.match(page, /owners can vote to change it[\s\S]*C\. No rentals at all[\s\S]*including the owners who chose C/);
assert.doesNotMatch(page, /FretGone|undefined/);
for (const j of rentalOldBanJointItems()) assert.ok(j.length <= 300 && !j.includes(':'));

assert.equal(longRentedThenBan('We have been renting it out to tenants for over 10 years now. They claim covenants voted for in 1992 prohibit rentals.'), true);
assert.equal(longRentedThenBan('We own a condo unit and have rented it out for more than 10 years. Now they say a covenant voted in 1992 prohibits rentals.'), true);
assert.equal(longRentedThenBan('The HOA rejected my tenant after I bought last year.'), false);
assert.equal(longRentedThenBan('I want to rent my home because I am moving. The board says rentals are banned by a rule.'), false);
assert.equal(longRentedThenBan('I have lived here for 10 years. No pets rule was voted.'), false);
console.log('rental old ban tests passed');
