import assert from 'node:assert/strict';
import { boardElectionLetter } from './board-election.mjs';

const blank = boardElectionLetter({ today: '2026-12-17' });
assert.doesNotMatch(blank, /\[/);
assert.doesNotMatch(blank, /\.\./);
assert.doesNotMatch(blank, /§/);
assert.match(blank, /run the election of directors openly and fairly\./);
assert.match(blank, /Please send me, by December 31, 2026:/);
assert.doesNotMatch(blank, /inspect the ballots/);

const ca = boardElectionLetter({ problems: ['notice', 'ballots'], item: 'the write-in candidate', state: 'California', hoaName: 'Oak HOA', name: 'Ana', home: 'Unit 3', today: '2026-12-17' });
assert.match(ca, /: owners were given little or no notice of the election; I have questions about how the ballots or proxies were counted\./);
assert.match(ca, /§5115/);
assert.match(ca, /§5105\(a\)\(3\)/);
assert.match(ca, /§5125/);
assert.match(ca, /inspect the ballots, proxies, voter list and tally/);
assert.match(ca, /The board's answer on the write-in candidate, in writing\./);
assert.match(ca, /\n\nAna\nUnit 3$/);
assert.doesNotMatch(ca, /\.\./);
assert.doesNotMatch(boardElectionLetter({ state: 'Ohio', today: '2026-12-17' }), /§/);
const fle = boardElectionLetter({ state: 'Florida', problems: ['notice'], today: '2026-12-18' });
assert.match(fle, /Florida Statutes chapter 720, §720\.306\(9\)\(a\)/);
assert.match(fle, /not less than 14 days before the meeting/);
assert.doesNotMatch(fle, /§5115/);
const txe = boardElectionLetter({ state: 'Texas', problems: ['notice'], today: '2026-12-18' });
assert.match(txe, /Texas Property Code chapter 209, §209\.00593\(a\)/);
assert.match(txe, /not later than the 10th day or earlier than the 60th day/);
console.log('board-election tests passed');
