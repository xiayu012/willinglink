import assert from 'node:assert/strict';
import { petitionHomes, petitionLaw, spendingJointItems, spendingLetter, spendingNotice } from './spending-notice.mjs';

const post = { state: 'Florida', expense: 'a white marble community sign next to the pool, almost $10,000.', funds: 'surplus from earlier years and part of the reserve account', why: 'Almost no owner knows about it', needs: 'resurfacing the pool and repairing its chair lift', instead: 'a sign that matches our brick houses', insider: true, homes: '134 houses', hoaName: 'Oak POA', name: 'Dana', today: '2026-12-23' };
assert.equal(petitionHomes('134 houses'), 27);
assert.equal(petitionHomes('1,000'), 200);
assert.equal(petitionHomes(''), 0);
const l = spendingLetter(post);
assert.match(l, /^To the Board of Directors, Oak POA\n\nThe board is planning this purchase: a white marble[^\n]*\$10,000\.\nThe money would come from/);
assert.match(l, /1\. Do not sign[\s\S]*2\. Decide it at an open board meeting[\s\S]*3\. Tell owners which provision[\s\S]*4\. Tell owners what is planned for the work that is still waiting \(resurfacing[\s\S]*5\. The work would go to[\s\S]*6\. Before you vote/);
assert.match(l, /by December 30, 2026/);
assert.match(l, /§720\.303\(2\)\(d\)[\s\S]*14 days' notice[\s\S]*27 of our 134 homes\.\n\nDana$/);
// 不指责、不说能拦下来，也不向小区以外提我们
assert.doesNotMatch(l, /illegal|violat|misus|must cancel|fretgone|undefined|\.\./i);
const n = spendingNotice(post);
assert.match(n.body, /To every owner in Oak POA[\s\S]*not a vote against the purchase[\s\S]*we need 27 homes\. The board still decides/);
assert.equal(n.watch, false);
// 公寓引公寓法，不说 14 天通知是法定的
assert.match(petitionLaw({ state: 'Florida', condo: true }), /§718\.112\(2\)\(c\)/);
assert.doesNotMatch(petitionLaw({ state: 'Florida', condo: true }), /720|14 days/);
assert.doesNotMatch(spendingNotice({ ...post, condo: true }).body, /14 days before/);
// 别的州：不引法条，只说按章程开业主大会
const ohio = spendingLetter({ ...post, state: 'Ohio' });
assert.doesNotMatch(ohio, /§|Florida|20 percent/);
assert.match(ohio, /call one under our bylaws/);
assert.match(spendingJointItems(post)[0], /60 days, as Florida Statutes §720\.303\(2\)\(d\) requires[^\n]*sign next to the pool, almost \$10,000$/);
assert.doesNotMatch(spendingJointItems({ ...post, state: 'Ohio' }).join(), /Florida/);
// 什么都没填：信还通顺，没有邻居信和联名
assert.doesNotMatch(spendingLetter({}), /undefined|: \.|\n\n\n/);
assert.equal(spendingNotice({}), null);
assert.deepEqual(spendingJointItems({}), []);
console.log('spending-notice tests passed');
