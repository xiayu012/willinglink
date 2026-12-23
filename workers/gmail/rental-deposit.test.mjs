import assert from 'node:assert/strict';
import { RENTAL_CHARGE_LAW, rentalChargeJointItems, rentalChargeLetter, rentalChargeNeighbors, rentalChargeSaid } from './rental-deposit.mjs';

const post = "Our condo board just passed a motion requiring owners who lease their units to give the association a deposit equal to one month's rent, separate from the tenant's deposit.";
assert.equal(rentalChargeSaid(post), "a deposit equal to one month's rent");
assert.equal(rentalChargeSaid('The HOA wants landlords to pay a $500 deposit when they rent.'), 'a deposit of $500');
for (const x of ['My landlord will not return my deposit after I moved out of the rental.', 'The HOA caps rentals at 5 homes and I am on the waiting list.', 'I paid a deposit to a roofer.', 'My tenant wants the deposit back and the HOA must be told.']) assert.equal(rentalChargeSaid(x), '', x);

const l = rentalChargeLetter({ charge: "a deposit equal to one month's rent.", adopted: 'a board motion last week', name: 'Ana', home: 'Unit 3', today: '2026-12-23' });
assert.match(l, /rent out their homes: a deposit equal to one month's rent\. As I understand it, this is how it was decided: a board motion last week\./);
assert.match(l, /Send me, by January 6, 2027/);
assert.match(l, /does not bind anyone here/);
assert.doesNotMatch(l, /§|FretGone|\[|\.\.|undefined/);
for (const [state, law] of Object.entries(RENTAL_CHARGE_LAW)) {
  const x = rentalChargeLetter({ charge: 'a deposit', state, today: '2026-12-23' });
  assert.ok(x.includes(law) && !x.includes('does not bind'), state);
}
// 收费（不是押金）不问专户和退款，也不拿押金的判例来说
const fee = rentalChargeLetter({ charge: 'a $300 yearly rental fee', state: 'Ohio', today: '2026-12-23' });
assert.match(fee, /which cost it covers/);
assert.doesNotMatch(fee, /which account|Coventry/);
assert.match(rentalChargeLetter({ charge: 'a $200 lease fee', state: 'Florida' }), /none when the same tenant renews/);
assert.doesNotMatch(rentalChargeLetter({ charge: 'a $200 lease fee', state: 'New Jersey' }), /Coventry/);
const n = rentalChargeNeighbors({ charge: 'a deposit', hoaName: 'Oak Condo' });
assert.match(n, /the deposit as proposed; no deposit/);
assert.equal(rentalChargeJointItems('a deposit').length, 3);
console.log('rental-deposit ok');
