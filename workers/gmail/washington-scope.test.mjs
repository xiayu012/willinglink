import assert from 'node:assert/strict';
import { WA_SCOPE, withWashingtonScope } from './washington-scope.mjs';

// 只引新法、没说范围：在引它的那一段后面补一句，只补一次。
const plain = 'Hello\n\nUnder RCW §64.90.285(1), owners must vote.\n\nRCW §64.90.285(3) also applies.\n\nAna';
const fixed = withWashingtonScope(plain);
assert.equal(fixed.split(WA_SCOPE).length, 2);
assert.match(fixed, /owners must vote\. Chapter 64\.90 RCW covers/);
assert.equal(withWashingtonScope(fixed), fixed);
// 老小区也归它管的几条不补；已经说明范围、或同时引了老法的不补；别的州不动。
for (const same of [
  'RCW 64.90.525 gives owners a meeting.', 'Under RCW 64.90.445(2)(i) the board may act.', 'RCW 64.90.405(1)(b) says so.',
  'If this community is governed by RCW chapter 64.90, RCW 64.90.480(7) requires notice.', 'If chapter 64.90 RCW covers our community, RCW 64.90.510 says so.',
  'RCW 64.38.045 or RCW 64.90.495', 'Tex. Prop. Code §209.005',
]) assert.equal(withWashingtonScope(same), same);
assert.notEqual(withWashingtonScope('RCW 64.90.405(2)(x) bars it.'), 'RCW 64.90.405(2)(x) bars it.');
console.log('washington-scope tests passed');
