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
// 2026-12-23 r/HOA 1i4nngv：联排屋，协会修外墙，却说房子由各家自己保
{
  const { insuranceRequestLetter: w, ownInsurerLetter: own } = await import('./insurance-request.mjs');
  const l = w({ worries: ['shell'], hoaName: 'Oak Row Townhomes', name: 'Priya Nair' });
  assert.match(l, /roof and outside walls of my home[\s\S]*\n1\. Whether the roof[\s\S]*recorded plat[\s\S]*\n4\. If a fire damages several[\s\S]*\n5\. The year my roof/);
  assert.doesNotMatch(l, /interior of the units|§|\[|undefined/);
  assert.match(w({ worries: ['shell', 'deductible'] }), /How the deductible is applied/);
  const mine = own({ worries: ['shell'], hoaName: 'Oak Row Townhomes', name: 'Priya Nair' });
  assert.match(mine?.body ?? '', /attached to other homes in Oak Row Townhomes\.[\s\S]*Or only the inside[\s\S]*Please do not reduce or cancel/);
  assert.equal(own({ worries: ['inside'] }), null);
  assert.doesNotMatch(own({ worries: ['shell'] })?.body ?? '', /undefined|\[| {2}|FretGone/);
}
console.log('insurance-request tests passed');
