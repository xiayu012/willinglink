import assert from 'node:assert/strict';
import { licenseBoardLetter, licenseLandlordLetter, licenseReport } from './rental-license.mjs';

const a = { homes: '14 Elm Court, new tenants since October\n22 Elm Court', checked: true, city: 'College Park', rule: 'the city paused new rental licenses in 2022', docs: 'the bylaws require a copy of the lease and the rental license on file', hoaName: 'Elm Court', name: 'Ann Lee', home: '3 Elm Court', today: '2026-12-23' };
{
  const l = licenseReport(a);
  assert.match(l, /^To the rental licensing office, College Park\n\nI live in Elm Court\. These homes appear to be rented, and I did not find them/);
  assert.match(l, /1\. 14 Elm Court, new tenants since October\.\n2\. 22 Elm Court\./);
  assert.match(l, /not about the people who live there/);
  assert.match(licenseReport({ homes: '14 Elm Court' }), /This home appears to be rented\. Please check whether it has/);
  assert.match(licenseReport({ side: 'board' }), /I am writing for our owners association\./);
}
{
  const l = licenseBoardLetter({ ...a, directors: true });
  assert.match(l, /by January 22, 2027/);
  assert.match(l, /the copies our documents require/);
  assert.match(l, /4\. Some directors rent[^\n]*\n5\. If the manager/);
  assert.match(licenseBoardLetter({}), /a copy of the rental license, if our city or county requires one[\s\S]*\n4\. If the manager/);
}
assert.match(licenseLandlordLetter(a), /Every owner who rents gets this same letter/);
for (const f of [licenseReport, licenseBoardLetter, licenseLandlordLetter]) for (const x of [{}, a]) assert.doesNotMatch(f(x), /undefined|\[|\.\.|\n\n\n|FretGone|illegal/);
console.log('rental-license tests passed');
