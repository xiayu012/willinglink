import assert from 'node:assert/strict';
import { changeRestrictionsLetter, planToNeighborsLetter } from './old-restrictions.mjs';

const today = '2026-12-23';
assert.equal(changeRestrictionsLetter({}), '');
const bare = planToNeighborsLetter({ today });
assert.doesNotMatch(bare, /undefined|\.\.|My plan|committee/);
const plan = planToNeighborsLetter({ plan: 'a 12 by 16 foot room at the back of the house', recorded: 'the 1960s', committee: true, name: 'Ana Ruiz', home: '18 Linden Way', today });
assert.match(plan, /My plan: a 12 by 16 foot room[^\n]*drawing/);
assert.match(plan, /restrictions from the 1960s\. It asks for approval from an architectural committee/);
assert.match(plan, /\n1\. Do you know of anyone[^\n]*\n2\. Does anything[^\n]*\n3\. If you have no objection/);
assert.match(plan, /do not object to it\. It does not change the restrictions/);
const change = changeRestrictionsLetter({ clauses: 'exterior additions need approval from an architectural committee, and chickens are not allowed', recorded: 'the 1960s', homes: 'about 40 lots', share: '51% of the lot owners', name: 'Ana Ruiz', home: '18 Linden Way', today });
assert.match(change, /^Dear neighbor,\n\nOur lots \(about 40 lots\) share/);
assert.match(change, /it says that exterior additions need approval[^\n]*not allowed\./);
assert.match(change, /if 51% of the lot owners agree\./);
assert.match(change, /would not create a homeowners association, dues or any new rule/);
assert.match(change, /You are not signing anything now/);
assert.match(plan, /by January 6, 2027:/);
// 不写给不存在的董事会，不谈会费欠款，不断言限制失效
for (const l of [bare, plan, change]) assert.doesNotMatch(l, /§|Board of Directors|manager|assessment|lien|expired|unenforceable|FretGone/i);
console.log('old-restrictions tests passed');
