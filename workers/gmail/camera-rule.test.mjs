import assert from 'node:assert/strict';
import { cameraRule, cameraRuleLetter } from './camera-rule.mjs';

assert(cameraRule('the ban on security cameras other than doorbell cameras'));
assert(!cameraRule('the new pet limit'));
const a = { rule: 'the ban on security cameras other than doorbell cameras', adoptedOn: 'September 23, 2026', problems: ['novote'], name: 'Ana', today: '2026-12-23' };
const tn = cameraRuleLetter({ ...a, state: 'Tennessee' });
assert.match(tn, /adopted around September 23, 2026\. I do not know of any owner vote on it\./);
assert.match(tn, /by January 6, 2027:\n1\. Put this on the agenda of the next open board meeting, to replace the ban[\s\S]*4\. Name the section/);
assert.doesNotMatch(tn, /§/);
assert.match(cameraRuleLetter({ ...a, state: 'Texas' }), /§202\.023\(b\)/);
assert.doesNotMatch(cameraRuleLetter({ ...a, state: 'Texas', condo: true }), /§/);
const plan = cameraRuleLetter({ rule: 'a ban on cameras', problems: ['planned'] });
assert(!/to replace the ban|on hold|minutes/.test(plan) && /3\. Name the section/.test(plan));
for (const x of [tn, plan]) assert(!/undefined|\[|\.\.|illegal|FretGone/.test(x), x);
console.log('camera-rule tests passed');
