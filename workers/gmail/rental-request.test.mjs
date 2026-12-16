import assert from 'node:assert/strict';
import { rentalRequestLetter } from './rental-request.mjs';

const tx = rentalRequestLetter({ state: 'Texas', today: '2026-12-16' });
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
console.log('rental-request tests passed');
