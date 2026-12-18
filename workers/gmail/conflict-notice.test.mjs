import assert from 'node:assert/strict';
import { conflictNoticeLetter } from './conflict-notice.mjs';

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
console.log('conflict-notice tests passed');
