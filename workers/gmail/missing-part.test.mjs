import assert from 'node:assert/strict';
import { earlierWorkSaid, isMissingPart } from './missing-part.mjs';
import { repairLetter } from './repair.mjs';

const today = '2026-12-23';
const a = { state: 'Florida', condo: true, problem: 'There is no insulation above my living room. The rest of my home has it.', plat: 'the ceiling is marked as a common element', earlier: 'water damage repair about a year ago', name: 'Dana', home: 'Unit 204', hoaName: 'Palm Key', today };
const x = repairLetter(a);
assert.match(x, /missing, not broken/);
assert.match(x, /taken out then and not put back/);
assert.match(x, /§718\.111\(12\)\..*§718\.111\(12\)\(a\)1/);
assert.match(x, /3\. If the plans call for it, or it was taken out[\s\S]*§718\.113\(1\)/);
assert.match(x, /4\. If neither is true, give me written permission/);
assert.doesNotMatch(x, /\[|\.\.|undefined|I will treat the repair/);
// 别的州、没说是哪州、栏杆是复数
assert.match(repairLetter({ ...a, state: 'Ohio' }), /records request under Ohio Rev\. Code §5311\.091/);
assert.doesNotMatch(repairLetter({ ...a, state: '' }), /§|under \./);
assert.match(repairLetter({ ...a, problem: 'The gutters are missing on our building', earlier: '' }), /call for them, or they were taken out/);
// 坏了的、没水没暖的照旧
for (const p of ['the insulation is wet and falling down', 'there is no heat', 'no water in the kitchen', 'the handrail is loose']) assert.equal(isMissingPart(p), false, p);
assert.equal(isMissingPart('I have NO insulation in my living room'), true);
assert.equal(earlierWorkSaid('It is hot. Had some unexpected water damage about a year ago and they did repair it basically no questions asked. Can I get money back?'), 'Had some unexpected water damage about a year ago and they did repair it');
assert.equal(earlierWorkSaid('My AC was repaired twice.'), '');
console.log('missing-part tests passed');
