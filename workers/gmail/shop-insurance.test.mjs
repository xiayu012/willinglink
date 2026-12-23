import assert from 'node:assert/strict';
import { agentsLetter, ownersNote } from './shop-insurance.mjs';

const post = { renewal: 'June 1', homes: '20 condo units', cost: 'it takes a third of our dues and went up 16% last year', objection: 'showing our policy to another agency is unethical', hoaName: 'Mill Pond', name: 'Ann Cole', role: 'Trustee', today: '2027-02-01' };
for (const l of [agentsLetter({}), ownersNote({}), agentsLetter(post), ownersNote(post)]) assert.doesNotMatch(l, /\[|undefined|FretGone|§|\n\n\n|\.\.| {2}/);
const a = agentsLetter(post);
assert.match(a, /which renews on June 1\. We have 20 condo units\.[\s\S]*Please do not contact any insurance company for us yet[\s\S]*By February 11, 2027[\s\S]*Step 2\. After we confirm/);
assert.match(agentsLetter({ renewal: 'in June' }), /which renews in June\./);
assert.doesNotMatch(a, /unethical|third of our dues/, '反对的话和预算不告诉经纪');
const o = ownersNote(post);
assert.match(o, /largest costs: it takes a third[\s\S]*current agent is included[\s\S]*We have heard this concern: showing our policy[\s\S]*send us the section or the page/);
assert.doesNotMatch(o, /former|wrong|overreact/i);
console.log('shop insurance ok');
