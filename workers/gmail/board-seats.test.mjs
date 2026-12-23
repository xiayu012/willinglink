import assert from 'node:assert/strict';
import { FILL, fillLaw, HOLD, holdLaw } from './board-seats-law.mjs';
import { asksToResign, boardSeatsLetter, leavesAtTermEnd, seatAppointment, wantsPeople } from './board-seats.mjs';

const sc = boardSeatsLetter({ who: 'director', money: 'Reserves fell 40 percent; Each home needs about $100 more in 2028', done: 'raised dues so 2027 breaks even; cut the maintenance contract', leaving: 'when my term ends next year', help: 'I will train whoever takes over', role: 'Treasurer', today: '2026-12-23' });
assert.match(sc, /Our board is short of people\. The bills come whether or not anyone serves/);
assert.match(sc, /- Reserves fell 40 percent\.\n- Each home needs about \$100 more in 2028\./);
assert.match(sc, /- Raised dues so 2027 breaks even\./);
assert.match(sc, /1\. A board seat until the next election\.\n2\. Keep the books[\s\S]*5\. None of these, but/);
assert.match(sc, /Reply to all with the number by January 2, 2027\. I will train whoever takes over\./);
assert.match(boardSeatsLetter({ directors: '1' }), /down to one director\./);
assert.match(boardSeatsLetter({ directors: '2' }), /down to 2 directors\./);
// 业主写的，不替他说“我要离开董事会”
assert.doesNotMatch(boardSeatsLetter({ who: 'owner', leaving: 'next year', help: 'I will train you' }), /leaving the board|train/);

// 线上实测：同一件事两栏都填，信里就说了两遍
const twice = boardSeatsLetter({ who: 'director', money: 'Dues are being raised enough for 2027 to break even; Reserves fell 40 percent', reserves: 'Reserves dropped 40 percent', done: 'Raised the dues enough for 2027 to break even' });
assert.equal(twice.match(/break even/g)?.length, 1);
assert.equal(twice.match(/40 percent/g)?.length, 1);
assert.match(boardSeatsLetter({ reserves: '30%' }), /- Reserves: 30%\./);

const only = seatAppointment({ who: 'director', alone: true, volunteers: 'Sam Lee and Jo Park', state: 'South Carolina', today: '2026-12-23' });
assert.match(only?.body ?? '', /I appoint these owners[\s\S]*- Sam Lee\n- Jo Park[\s\S]*§33-31-811\(a\)/);
assert.equal(seatAppointment({ who: 'director', alone: true }), null);
assert.match(seatAppointment({ who: 'director', volunteers: 'Sam Lee' })?.body ?? '', /If you no longer want your own seat/);
assert.doesNotMatch(seatAppointment({ who: 'owner' })?.body ?? '', /your own seat/);

for (const x of [sc, boardSeatsLetter({}), only?.body, seatAppointment({})?.body]) assert.doesNotMatch(String(x), /undefined|\[|\.\.|receiver|FretGone/);
assert.ok(Object.keys(HOLD).length === 51 && Object.keys(FILL).length === 49, `${Object.keys(HOLD).length} / ${Object.keys(FILL).length}`);
assert.equal(fillLaw('Massachusetts') + holdLaw('Massachusetts'), '');
assert.doesNotMatch(fillLaw('Illinois'), /too few/);
assert.match(fillLaw('California'), /sole remaining director/);

for (const x of ['my term ends next year', 'I am not going to run again', 'I will not serve another term', "I won't be running again"]) assert.ok(leavesAtTermEnd(x), x);
for (const x of ['I want out now', 'the president will not run the meeting']) assert.ok(!leavesAtTermEnd(x), x);
assert.ok(wantsPeople('How do we get people to serve on the board') && wantsPeople('no one will step up') && !wantsPeople('they fined me'));
assert.ok(asksToResign('I want to step down') && !asksToResign('my term ends next year'));
console.log('board-seats tests passed');
