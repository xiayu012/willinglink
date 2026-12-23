import assert from 'node:assert/strict';
import { boardElectionLetter } from './board-election.mjs';
import { overdueHomesPage, SEAT_LAW, seatBackstop, seatLaw } from './overdue-seats.mjs';
import sweep from './law-sweeps/overdue-seats.mjs';

// 12lhcz4：加州，2015 年以后没选过，五个席位都到期，只肯选两个；罢免会定在四月十九日。
const p = { state: 'California', last: '2015', expired: 'all five: two one-year seats and three two-year seats', offered: 'an election for two of the five seats', rule: '"Two directors serve one year and three serve two years."', when: 'April 19', name: 'Dana Lee', home: 'Unit 4' };
const letter = boardElectionLetter({ ...p, problems: ['overdue', 'recall'], today: '2027-03-20' });
for (const want of ['last election of directors was in 2015', 'Two directors serve one year', 'an election for two of the five seats', '§5100(a)(2)', 'by April 3', 'independent inspector', '§7510(c)', 'not a request to remove anyone', 'removing directors on April 19']) assert.ok(letter.includes(want), want);
assert.doesNotMatch(letter, /FretGone|undefined|\[|refus|illegal|\.\./i);
const page = overdueHomesPage({ ...p, said: 'a recall takes 120 days and new directors would be recalled too' });
for (const want of ['To every home', 'a recall takes 120 days', 'This is different', 'send it back, whoever you support', 'April 19', 'can run again']) assert.ok(page.includes(want), want);
assert.doesNotMatch(page, /FretGone|undefined|§/);
// 没填的不留空话；没条文的州不写法律，也不冒出“去法院”。
const bare = boardElectionLetter({ problems: ['overdue'], state: 'Kentucky' });
assert.doesNotMatch(bare, /§|court|The last election|removing directors|undefined/);
assert.match(boardElectionLetter({ problems: ['overdue'], last: 'June 3, 2019' }), /was on June 3, 2019\./);
// 作废选票和被挡参选仍是各自的信。
assert.match(boardElectionLetter({ problems: ['overdue', 'tossed'] }), /were not counted/);
// 只管公寓的条文不能写给独栋小区；没说是哪种就写明管哪一种。
assert.equal(seatLaw('New York', 'hoa'), '');
assert.match(seatLaw('New York'), /^If this is a condominium: /);
assert.equal(seatLaw('Colorado'), seatLaw('Colorado', 'condo'));
assert.match(seatLaw('New Jersey', 'hoa'), /within 90 days/);
assert.match(seatBackstop('Georgia'), /14-3-703/);
assert.equal(seatBackstop('Virginia'), '');
// 信里有条文的州，扫描记录里都读到了原句；反过来也一样。
const has = Object.entries(sweep.where).filter(([, w]) => w.has).map(([s]) => s).sort();
assert.deepEqual(Object.keys(SEAT_LAW).sort(), has);
for (const s of has) assert.ok(sweep.where[s].quote, s);
assert.doesNotMatch(overdueHomesPage({ said: 'the bylaws are being rewritten' }), /That is about a recall/);
console.log('overdue seats ok');
