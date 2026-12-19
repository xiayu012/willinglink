import assert from 'node:assert/strict';
import { insuranceRequestLetter } from './insurance-request.mjs';

const blank = insuranceRequestLetter({ today: '2026-12-17' });
assert.doesNotMatch(blank, /\[|undefined|\.\.|§/);
assert.match(blank, /^To the Board of Directors and the manager\n\nI am asking the board to share the association's insurance coverage with owners\. Owners need it/);
assert.match(blank, /Please send me, by December 31, 2026:/);
assert.match(blank, /1\. A copy of the declarations page of the association's master property policy/);
assert.doesNotMatch(blank, /claims the association has made/);
const full = insuranceRequestLetter({ worries: ['premium', 'inside', 'claim'], renewal: 'March 1', premium: '$48,000 a year', hoaName: 'Oak HOA', name: 'Ana', home: 'Unit 3', today: '2026-12-17' });
assert.match(full, /, because the insurance share of our assessments has risen sharply; I cannot tell from the governing documents/);
assert.match(full, /I understand it is March 1/);
assert.match(full, /about \$48,000 a year/);
assert.match(full, /6\. The claims the association has made in the last three years/);
assert.match(full, /\n\nAna\nUnit 3$/);
assert.match(full, /^To the Board of Directors and the manager, Oak HOA/);
{
  const { insuranceRequestLetter } = await import('./insurance-request.mjs');
  assert.match(insuranceRequestLetter({}), /send this request to the other owners/);
}
{
  const { insuranceRequestLetter: w } = await import('./insurance-request.mjs');
  const l = w({ worries: ['lender'], lender: 'Rocket Mortgage', needBy: 'January 15' });
  if (!/by January 15:\n1\. The current proof of insurance[\s\S]*\(Rocket Mortgage\)/.test(l) || /other owners|\n4\./.test(l)) throw new Error(l);
  const c = w({ worries: ['ownclaim'] });
  if (!/cause of the damage as your records show them/.test(c)) throw new Error(c);
  if (!/declarations page[\s\S]*signed statement/.test(w({ worries: ['premium', 'ownclaim'] }))) throw new Error('mixed');
}
console.log('insurance-request tests passed');
