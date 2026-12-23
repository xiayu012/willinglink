import assert from 'node:assert/strict';
import { conflictJointItems, conflictNoticeLetter, directorAsManager } from './conflict-notice.mjs';

const blank = conflictNoticeLetter({ today: '2026-12-16' });
assert.doesNotMatch(blank, /\[/);
assert.doesNotMatch(blank, /\.\./);
assert.match(blank, /^To the Board of Directors and the manager\n\nI am writing about work the association has contracted or plans to contract\./);
assert.match(blank, /1\. Tell me in writing, by 2026-12-30,/);
assert.match(blank, /I am not accusing anyone\./);
assert.doesNotMatch(blank, /Fla\. Stat|connection:/);

const fl = conflictNoticeLetter({ work: 'the roof replacement', vendor: 'Top Roofing LLC', amount: '$120,000', connection: 'the owner of the company is the president\'s brother', state: 'Florida', condo: true, hoaName: 'Palm Condo', name: 'Ana', home: 'Unit 3B', today: '2026-12-16' });
assert.match(fl, /about the roof replacement with Top Roofing LLC, about \$120,000\./);
assert.match(fl, /I understand there may be a connection: the owner of the company is the president's brother\./);
assert.match(fl, /§718\.3027/);
assert.match(fl, /two-thirds/);
assert.match(fl, /\n\nAna\nUnit 3B$/);
assert.doesNotMatch(conflictNoticeLetter({ state: 'Florida', condo: false, today: '2026-12-16' }), /718\.3027/);
for (const s of ['California', 'Texas']) assert.doesNotMatch(conflictNoticeLetter({ state: s, condo: true, today: '2026-12-16' }), /§/);
const flh = conflictNoticeLetter({ state: 'Florida', today: '2026-12-18' });
assert.match(flh, /Florida Statutes chapter 720, §720\.3033\(2\)/);
assert.match(flh, /two-thirds of the directors present/);
assert.doesNotMatch(flh, /718\.3027/);
assert.doesNotMatch(conflictNoticeLetter({ state: 'Florida', condo: true, today: '2026-12-18' }), /720\.3033/);
assert.match(conflictNoticeLetter({ state: 'Illinois', today: '2026-12-18' }), /§1-30\(b\)[\s\S]*25% or greater interest/);
assert.doesNotMatch(conflictNoticeLetter({ state: 'Illinois', condo: true, today: '2026-12-18' }), /§1-30/);
assert.match(conflictNoticeLetter({ state: 'Arizona', today: '2026-12-18' }), /§33-1811[\s\S]*void and unenforceable/);
assert.doesNotMatch(conflictNoticeLetter({ state: 'Arizona', condo: true, today: '2026-12-18' }), /33-1811/);
assert.match(conflictNoticeLetter({ state: 'Illinois', condo: true, today: '2026-12-18' }), /765 ILCS 605\), §18\(a\)\(16\)/);
assert.match(conflictNoticeLetter({ state: 'Arizona', condo: true, today: '2026-12-18' }), /chapter 9, §33-1243\(C\)/);
// 董事自己要收钱来管（2026-12-23，evmgzz）
{
  const l = conflictNoticeLetter({ self: true, condo: true, state: 'Illinois', amount: '250', work: 'The proposal to replace the management company', connection: 'The president offers to do the work himself', today: '2026-12-23' });
  assert.match(l, /^To the Board of Directors\n\nI am writing about the proposal to replace the management company, for \$250\.\nAs I understand it, the president offers/);
  assert.match(l, /at least two other quotes[\s\S]*who takes over if this person is away[\s\S]*second owner approving each payment[\s\S]*Start with six months/);
  assert.match(l, /§18\(a\)\(16\)/);
  assert.match(l, /I ask that the vote wait until they are/);
  assert.doesNotMatch(l, /financial interest in the company doing|I will send this letter|\[|\.\./);
  assert.match(conflictNoticeLetter({ amount: '1,200', connection: 'He is the president\'s son' }), /about \$1,200\.\nI understand there may be a connection: he is/);
  assert.equal(conflictJointItems({ self: true }).length, 4);
  assert.ok(conflictJointItems({ self: true }).every((x) => x.length <= 300 && !x.includes(':')));
  assert.deepEqual(conflictJointItems({}), []);
  assert.equal(directorAsManager('The president proposes we drop the management company and he takes over everything. He said we would pay $250.'), true);
  assert.equal(directorAsManager("The president's brother owns the roofing company we pay"), false);
  assert.equal(directorAsManager('A new management company takes over in May and the president raised our fees'), false);
}
console.log('conflict-notice tests passed');
