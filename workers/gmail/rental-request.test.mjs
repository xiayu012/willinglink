import assert from 'node:assert/strict';
import { rentalRequestLetter } from './rental-request.mjs';

const tx = rentalRequestLetter({ state: 'Ohio', today: '2026-12-16' });
assert.doesNotMatch(tx, /\[/);
assert.doesNotMatch(tx, /\.\./);
assert.doesNotMatch(tx, /§/);
assert.match(tx, /^To the Board of Directors and the manager\n\nI want to rent out my home\.\n/);
assert.match(tx, /1\. Send me, by 2026-12-30, the written rule on renting/);
assert.doesNotMatch(tx, /4\. Confirm/);

const ca = rentalRequestLetter({ state: 'California', acquired: 'March 3, 2019', tenantName: 'Sam Lee', tenantContact: 'sam@example.com', reason: 'I am moving for work', hoaName: 'Oak HOA', name: 'Ana', home: 'Unit 3', today: '2026-12-16' });
assert.match(ca, /I want to rent out my home at Unit 3\. I am moving for work\./);
assert.match(ca, /§4740\(a\)/);
assert.match(ca, /I acquired title on March 3, 2019\./);
assert.match(ca, /tenant's name and contact information: Sam Lee, sam@example\.com/);
assert.match(ca, /§4741/);
assert.match(ca, /25 percent/);
assert.match(ca, /4\. Confirm in writing/);
assert.doesNotMatch(ca, /\.\./);
assert.match(ca, /\n\nAna\nUnit 3$/);
const caBlank = rentalRequestLetter({ state: 'California', today: '2026-12-16' });
assert.match(caBlank, /I will send you the date I acquired title\./);
assert.doesNotMatch(caBlank, /\[|\.\./);
const flr = rentalRequestLetter({ state: 'Florida', acquired: 'March 3, 2019', today: '2026-12-18' });
assert.match(flr, /Florida Statutes chapter 720, §720\.306\(1\)\(h\)1/);
assert.match(flr, /less than 6 months[\s\S]*I acquired title on March 3, 2019\./);
assert.doesNotMatch(flr, /§4740|Confirm in writing that I may rent/);
const txr = rentalRequestLetter({ state: 'Texas', today: '2026-12-18' });
assert.match(txr, /Texas Property Code chapter 209, §209\.016\(b\)/);
assert.match(txr, /approved for tenancy by the association/);
assert.doesNotMatch(txr, /§4740|720\.306/);
{
  const { rentalRequestLetter: w } = await import('./rental-request.mjs');
  const l = w({ state: 'California', place: 'I was number 11 and now I am number 35' });
  if (!/About the waiting list: I was number 11 and now I am number 35\.[\s\S]*4\. Send me the waiting list[\s\S]*7\. Confirm in writing/.test(l)) throw new Error(l);
  if (/About the waiting list|4\./.test(w({ state: 'Ohio' }))) throw new Error('plain');
}
console.log('rental-request tests passed');
{
  const l = rentalRequestLetter({ rejected: true, state: 'Florida' });
  assert.match(l, /power to approve or reject a tenant/);
  assert.match(l, /§3604/);
  assert.doesNotMatch(l, /waiting list/);
}
