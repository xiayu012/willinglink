import assert from 'node:assert/strict';
import { clearedLetter, collectorPaidLetter, paidCollector } from './account-cleared.mjs';
import { letterText } from './account-dispute.mjs';
import { newOwnerJointItems, newOwnerLetter } from './living-rules.mjs';

for (const yes of ['They said it went to collections, so I paid the collection agency the assessment plus their fee.', 'Fine, I called the collection agency and payed the assessment plus whatever fee they have.', 'They said it went to a collection agency, so I paid the agency the assessment plus their fee.', 'We paid $640 to the collector last week.']) assert.equal(paidCollector(yes), true, yes);
for (const no of ['I have not paid the collection agency.', 'I paid my dues on time but they sent it to a collection agency.', 'I paid the collection agency $1,025. Now they say I owe another $2,500.', 'Should I pay the collection agency?', 'If I paid the collector, would it end?']) assert.equal(paidCollector(no), false, no);
const p = { state: 'Texas', kind: 'hoa', problems: ['cleared', 'collection'], details: 'The payment did not go through and the account went to collection', hoaName: 'Oak Master HOA', home: '12 Elm Street', name: 'Lee Poe', today: '2026-12-23' };
const b = letterText(p);
assert.match(b, /my balance is zero[\s\S]*address it went to[\s\S]*§209\.0064[\s\S]*before it goes to a collection agency/);
assert.doesNotMatch(b, /payoff|Look for my payment|pause|undefined|\.\.|FretGone/);
assert.doesNotMatch(clearedLetter({}), /§|undefined|\[/);
assert.match(letterText({ ...p, problems: ['cleared', 'lawsuit'] }), /A court case has been filed/); // 有法院文书时，仍走要紧的那封
assert.match(collectorPaidLetter(p), /paid in full and closed[\s\S]*credit bureau[\s\S]*Lee Poe$/);
const two = newOwnerLetter({ two: true, closing: 'December 1, 2026', today: '2026-12-23' });
assert.match(two, /5\. Which of our two associations this is[\s\S]*6\. If the two sets of rules differ/);
assert.doesNotMatch(newOwnerLetter({ today: '2026-12-23' }), /two associations/);
for (const x of newOwnerJointItems()) assert.ok(x.length < 300 && !x.includes(':'));
console.log('account cleared ok');
