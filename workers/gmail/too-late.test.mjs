import assert from 'node:assert/strict';
import { letterText } from './fine-dispute.mjs';
import { boardLimitStep, LIMIT_STATES, tooLateLines, tooLateStep, yearsSince } from './too-late.mjs';
import { violationResponseLetter } from './violation-response.mjs';
import sweep from './law-sweeps/too-late-to-sue.mjs';

const today = '2026-12-23';
assert.deepEqual(LIMIT_STATES, Object.entries(sweep.where).filter(([, x]) => 'has' in x).map(([s]) => s));

// 年数宁可少算：只写年份的少算一年，“大约”的少算半年，看不懂就不引。
assert.equal(yearsSince('2014', today), 11);
assert.equal(yearsSince('the 1990s', today), 26);
assert.equal(yearsSince('about 12 years', today), 11.5);
assert.equal(yearsSince('over two years', today), 2);
assert.equal(yearsSince('2026', today), 0);
assert.equal(yearsSince('a long time', today), null);

const shed = { state: 'Georgia', since: '2014', about: 'the shed in my back yard', today };
assert.match(tooLateLines(shed).join('\n'), /§9-3-29[\s\S]*next needs replacing/);
assert.equal(tooLateStep(shed).length, 1);
// 刚过没过说不准、不是建起来的东西、没有期限记录的州：都不引。
assert.deepEqual(tooLateLines({ ...shed, since: 'about two years' }), []);
assert.deepEqual(tooLateLines({ ...shed, about: 'my trash cans' }), []);
for (const state of ['Ohio', 'California', 'Massachusetts', 'Missouri']) assert.deepEqual(tooLateLines({ ...shed, state }), []);
assert.deepEqual(tooLateLines({ ...shed, state: 'Texas', since: '2023' }), []);

const letter = violationResponseLetter({ state: 'Colorado', about: 'the deck behind my house', since: '2014', today });
assert.match(letter, /It has been this way since 2014\./);
assert.match(letter, /\d\. The date the association first knew about this/);
assert.match(letter, /§38-33\.3-123\(2\)/);
assert.match(violationResponseLetter({ state: 'Ohio', about: 'my fence', since: 'about 12 years', today }), /this way for about 12 years\./);
// 已经改好的不争期限；买来就这样的从买房那天算，不重复问“哪天知道的”。
assert.doesNotMatch(violationResponseLetter({ state: 'Colorado', stance: 'fixed', about: 'the deck', since: '2014', today }), /33\.3-123|first knew/);
const before = violationResponseLetter({ state: 'New York', stance: 'before', about: 'the fence', bought: 'March 2018', today });
assert.match(before, /RPAPL §2001/);
assert.doesNotMatch(before, /first knew|It has been this way/);

assert.match(letterText({ state: 'Florida', kind: 'hoa', fines: ['$100 fine for my fence'], since: '2012', today }), /§95\.11\(2\)\(b\)/);
assert.doesNotMatch(letterText({ state: 'Florida', kind: 'hoa', fines: ['$100 fine for my fence'], today }), /95\.11/);
assert.equal(boardLimitStep({ state: 'Colorado', about: 'a shed built without approval' }).length, 1);
assert.equal(boardLimitStep({ state: 'Colorado', about: 'trash bins at the curb' }).length, 0);
console.log('too-late ok');
