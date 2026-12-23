import assert from 'node:assert/strict';
import { developerTurnoverLetter } from './developer-turnover.mjs';

const blank = developerTurnoverLetter({ today: '2026-12-17' });
assert.doesNotMatch(blank, /\[/);
assert.doesNotMatch(blank, /\.\./);
assert.doesNotMatch(blank, /§/);
assert.match(blank, /^To the developer and the manager\n\nI am an owner\. I am asking for a clear plan to hand the association over to the owners\./);
assert.match(blank, /Please send me, by December 31, 2026:/);
assert.doesNotMatch(blank, /5\. /);

const full = developerTurnoverLetter({ problems: ['control', 'promised'], since: 'March 2023', hoaName: 'Oak HOA', name: 'Ana', home: 'Unit 3', today: '2026-12-17' });
assert.match(full, /I am an owner in Oak HOA since March 2023\./);
assert.match(full, /because the developer still appoints or controls the board; some of the amenities promised to buyers are not finished\./);
assert.match(full, /5\. The schedule for completing the amenities/);
assert.match(full, /\n\nAna\nUnit 3$/);
assert.doesNotMatch(full, /\.\./);
console.log('developer-turnover tests passed');

// 2026-12-23：按卖出比例算业主席位（developer-control.mjs）
import { CONTROL_STATES, controlRule, stepLaw } from './developer-control.mjs';
import { controlStatus, markDay, turnoverElection, turnoverJointItems, turnoverNote } from './developer-turnover.mjs';
import { developerTool, MEETING_STATES } from './special-meeting-states.mjs';
const today = '2026-12-23';
const texas = { state: 'Texas', homesSold: '186', homesPlanned: '200', boardSize: '3', today };

// 起因帖：剩不到 15 块地，董事会三人 → 三分之一是一席，第 150 户触发；不知道哪天触发就给 45 天，并留下法定期限更晚的余地。
const tx = developerTurnoverLetter({ ...texas, problems: ['control'], hoaName: 'Oak HOA' });
assert.match(tx, /186 of the 200 homes planned .* the developer or a builder\. Under Tex\. Prop\. Code §209\.00591\(c\), no later than 120 days after 75% .* at least one-third of the board\. The 150th sale reached that point\./);
assert.match(tx, /1\. Hold a meeting where owners other than the developer elect at least 1 of the 3 directors no later than February 6, 2027, or by the legal deadline if that is later\./);
assert.match(tx, /closing date of the 150th sale/);
assert.match(tx, /If my count is wrong, or this law does not cover our community, please tell me why in writing\./);
assert.doesNotMatch(tx, /\[|\.\.|undefined|NaN|fraud|unlawful/);
// 知道触发日：120 天算到法定日期；已经过了就照实说，改请 45 天内开。
assert.equal(controlStatus({ ...texas, markDate: 'October 10, 2026' }).due, '2027-02-07');
assert.match(developerTurnoverLetter({ ...texas, markDate: 'October 10, 2026' }), /closed on October 10, 2026, so the last day is February 7, 2027\.[\s\S]*no later than February 7, 2027\./);
assert.match(developerTurnoverLetter({ ...texas, markDate: 'March 3, 2026' }), /the last day was July 1, 2026\.[\s\S]*no later than February 6, 2027\./);
// 没到：照实说还差几户，不要求选举，也不出凑票。
const early = { state: 'Texas', homesSold: '140', homesPlanned: '200', today };
assert.match(developerTurnoverLetter(early), /That is 10 more homes, so I am not asking for that election yet\./);
assert.doesNotMatch(developerTurnoverLetter(early), /Hold a meeting/);
assert.match(turnoverNote(early), /10 more homes to go/);
assert.equal(turnoverElection(early), null);
assert.equal(controlStatus({ ...early, homesSold: '149' }).left, 1);
assert.equal(controlStatus({ ...early, homesSold: '150' }).mark, 150);
// 不知道户数：信里先问开发商；两个数对不上：页面提醒，信里不用。
assert.match(developerTurnoverLetter({ state: 'Texas', today }), /number of homes sold so far and the number planned/);
assert.match(turnoverNote({ state: 'Texas', homesSold: '300', homesPlanned: '200', today }), /check the two numbers/);
assert.equal(controlStatus({ state: 'Texas', homesSold: '300', homesPlanned: '200' }).known, false);
// 没有规定的州不引法条；只有公寓有的州，独栋不引。
assert.doesNotMatch(developerTurnoverLetter({ ...texas, state: 'Indiana' }), /§|this law/);
assert.match(turnoverNote({ ...texas, state: 'Alabama' }), /found no law/);
assert.match(developerTurnoverLetter({ ...texas, state: 'Alabama', condo: true }), /§35-8A-303\(d\)/);
// 席位往上进；内华达一千户以上另一套；佛州的“三个月”按月算。
assert.match(developerTurnoverLetter({ state: 'Colorado', homesSold: '60', homesPlanned: '100', boardSize: '5', today }), /at least 2 of the 5 directors/);
assert.equal(controlStatus({ state: 'Nevada', homesSold: '160', homesPlanned: '1000' }).now.at, 0.15);
assert.equal(controlStatus({ state: 'Nevada', homesSold: '800', homesPlanned: '999' }).now.seats, 'all');
assert.equal(controlStatus({ state: 'Florida', homesSold: '95', homesPlanned: '100', markDate: 'November 30, 2026', today }).due, '2027-02-28');
assert.equal(markDay('last spring', today), '');
assert.equal(markDay('June 3rd, 2026', today), '2026-06-03');
assert.equal(markDay('January 5, 2027', today), '');
// 联名和凑票接现成的流程。
assert.match(turnoverJointItems(texas)[0], /^Hold a meeting where owners .*\(Tex\. Prop\. Code §209\.00591\(c\)\)$/);
assert.equal(turnoverElection(texas).mode, 'election');
// 每个州每个节点都能成句，信里没有空格子。
for (const state of MEETING_STATES) for (const condo of [false, true]) {
  const r = controlRule(state, condo);
  assert.equal(Boolean(developerTool(state)), CONTROL_STATES.includes(state));
  for (const s of r?.steps ?? []) assert.match(stepLaw(r, s), /^Under .*\.$/);
  for (const homesSold of ['', '10', '30', '55', '78', '100']) {
    const letter = developerTurnoverLetter({ state, condo, homesSold, homesPlanned: '100', boardSize: '5', markDate: 'June 3, 2026', today });
    assert.doesNotMatch(letter, /\[|\.\.|undefined|NaN|null| {2}/, `${state} ${condo} ${homesSold}`);
  }
}
console.log('developer control tests passed');

// 2026-12-23（r/HOA bunkv9，华盛顿州，2007 年的八户小区，卖了七户，开发商还一个人当董事会）：64.90 只管 2018 年 7 月以后设立的。
const wa = { state: 'Washington', homesSold: '7', homesPlanned: '8', today };
assert.doesNotMatch(developerTurnoverLetter({ ...wa, builtYear: '2007' }), /§|this law/);
const waCondo = developerTurnoverLetter({ ...wa, builtYear: 'around 2007', condo: true });
assert.match(waCondo, /Under RCW §64\.34\.308\(5\)\(b\), no later than 60 days after 75% .*two years after the last recorded sale of a unit, whichever comes first/);
assert.doesNotMatch(waCondo, /64\.90/);
assert.doesNotMatch(developerTurnoverLetter({ ...wa, builtYear: '1985', condo: true }), /§/);
for (const builtYear of ['2021', '']) assert.match(developerTurnoverLetter({ ...wa, builtYear }), /64\.90\.415[\s\S]*created on or after July 1, 2018/);
assert.doesNotMatch(developerTurnoverLetter({ ...wa, state: 'Tennessee', condo: true, builtYear: '2003' }), /§/);
assert.match(developerTurnoverLetter({ ...wa, state: 'Tennessee', condo: true, builtYear: '2015' }), /66-27-403\(c\)[\s\S]*after January 1, 2009/);
assert.equal((developerTool('Washington').match(/64\.90\.415/g) || []).length, 3);
