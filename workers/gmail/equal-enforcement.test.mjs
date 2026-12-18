import assert from 'node:assert/strict';
import { equalEnforcementLetter } from './equal-enforcement.mjs';

const blank = equalEnforcementLetter({ today: '2026-12-17' });
assert.doesNotMatch(blank, /\[/);
assert.doesNotMatch(blank, /\.\./);
assert.doesNotMatch(blank, /§/);
assert.match(blank, /I received a notice\. I would like to understand how this rule is being enforced/);
assert.doesNotMatch(blank, /same thing at other homes/);
assert.match(blank, /by December 31, 2026:/);

const full = equalEnforcementLetter({ cited: 'my trash cans being visible', citedOn: 'December 1', others: 'three houses on Elm Street have the same', hoaName: 'Oak HOA', name: 'Ana', home: 'Unit 3', today: '2026-12-17' });
assert.match(full, /I received a notice dated December 1 about my trash cans being visible\./);
assert.match(full, /same thing at other homes: three houses on Elm Street have the same\. I am not asking you to act against anyone in particular\./);
assert.match(full, /hold any fine or further action/);
assert.match(full, /\n\nAna\nUnit 3$/);
assert.doesNotMatch(full, /\.\./);
console.log('equal-enforcement tests passed');
