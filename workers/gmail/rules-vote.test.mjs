import assert from 'node:assert/strict';
import { plannedJointItems, rulesVoteLetter, groupQuoteLetter } from './rules-vote.mjs';

const blank = rulesVoteLetter({ today: '2026-12-17' });
assert.doesNotMatch(blank, /\[/);
assert.doesNotMatch(blank, /\.\./);
assert.doesNotMatch(blank, /§/);
assert.match(blank, /I am asking how this rule was adopted: the new rule\./);
assert.match(blank, /by December 31, 2026:/);

const full = rulesVoteLetter({ rule: 'the new pet limit', adoptedOn: 'October', problems: ['novote', 'nonotice'], hoaName: 'Oak HOA', name: 'Ana', home: 'Unit 3', today: '2026-12-17' });
assert.match(full, /how this rule was adopted: the new pet limit\. I understand that was around October\. I do not know of any owner vote on it; owners were not told about it beforehand\./);
assert.match(full, /not to enforce it against me/);
assert.match(full, /\n\nAna\nUnit 3$/);
assert.doesNotMatch(full, /\.\./);
// 1qzue6i：只是口头说的，还准备改章程。
const guest = 'if we are not there, only our children, siblings or parents may use the house';
const told = rulesVoteLetter({ rule: guest, problems: ['told', 'planned', 'unrecorded'], facts: 'We never rent the home or charge anyone', state: 'California', today: '2026-12-23' });
assert.match(told, /not been shown in writing: if we are not there/);
assert.match(told, /The facts: We never rent the home or charge anyone\./);
assert.match(told, /2\. If there is no such provision, confirm in writing/);
assert.match(told, /4\. If the association wants such a rule, send every owner/);
assert.doesNotMatch(told, /amendment as adopted|how this rule was adopted|\.\./);
assert.doesNotMatch(rulesVoteLetter({ rule: guest, problems: ['told'] }), /4\. /);
assert.match(rulesVoteLetter({ rule: guest, problems: ['planned'] }), /considering a new restriction/);
assert.equal(plannedJointItems(guest, ['told']).length, 0);
assert.equal(plannedJointItems(guest, ['planned']).length, 3);
// 1atib6i：自己签的回收公司，董事会要他退掉。
const { homeChoiceLaw, HOME_LIMIT, OWN_VENDOR, ownCompany } = await import('./home-choice.mjs');
const { JURISDICTIONS } = await import('./law-sweeps.mjs');
const own = { rule: 'I must cancel the trash and recycling company I hired and use the existing vendor', problems: ['unclear'], service: true, condo: true, state: 'Ohio', line: 'The Association contracts with the management company to solicit bids.', facts: 'The offer was not on the table when I signed up', today: '2026-12-23' };
const l = rulesVoteLetter(own);
assert.match(l, /The words I was pointed to are: "The Association contracts with the management company to solicit bids\." I read them/);
assert.match(l, /1\. Send me the section[\s\S]*4\. If the board wants every home to use one company[\s\S]*§5311\.081\(B\)\(5\)/);
assert.doesNotMatch(l, /how this rule was adopted/);
assert.equal(plannedJointItems('x', [], true).length, 3);
assert.match(homeChoiceLaw({ state: 'Utah', service: true }), /§57-8a-218\(22\)\(c\)/);
assert.match(l, /company I hired and pay for my own home: I must cancel/);
assert.match(groupQuoteLetter({ company: 'Green Haul', trade: 'weekly recycling pickup', homes: '9', today: '2026-12-23' }), /^To Green Haul,[\s\S]*About 9 homes here would like the same service: weekly recycling pickup\.[\s\S]*by January 6, 2027:/);
for (const q of [{}, { name: 'Ana', homes: 'nine of us', hoaName: 'Oak' }]) assert.doesNotMatch(groupQuoteLetter(q), /undefined|\[|\.\.| {2}|FretGone|cancel|dispute/);
assert.equal(homeChoiceLaw({ state: 'Utah', inside: true }), '');
assert.equal(homeChoiceLaw({ state: 'Ohio', service: true, condo: false }), '');
assert.equal(homeChoiceLaw({ state: 'Ohio', condo: true }), '');
for (const s of [...Object.keys(HOME_LIMIT), ...Object.keys(OWN_VENDOR)]) assert.ok(JURISDICTIONS.includes(s), s);
for (const s of ['', ...JURISDICTIONS]) for (const condo of [true, false]) for (const inside of [true, false]) assert.doesNotMatch(rulesVoteLetter({ ...own, state: s, condo, inside }) + rulesVoteLetter({ rule: 'no guests', problems: [], state: s, condo, inside }), /undefined|null|\[|\.\.| {2}|\n\n\n|FretGone|—/, s);
assert.equal(ownCompany('Some of us signed up on our own with a different company for trash. Now the board is pressuring us to cancel and use the existing trash vendor.'), true);
assert.equal(ownCompany('The board hired a new trash company and raised our dues.'), false);
assert.equal(ownCompany('My neighbor hired a contractor to build a fence and the HOA did nothing.'), false);
console.log('rules-vote tests passed');

// 佛州打算改规矩：信里带 20% 联名上议程；别的州不带。
assert.match(rulesVoteLetter({ rule: 'background checks on buyers', problems: ['planned'], state: 'Florida' }), /§720\.303\(2\)\(d\)/);
assert.match(rulesVoteLetter({ rule: 'background checks on buyers', problems: ['planned'], state: 'Florida', condo: true }), /§718\.112\(2\)\(c\)/);
assert.doesNotMatch(rulesVoteLetter({ rule: 'x', problems: ['planned'], state: 'Ohio' }), /petition/);
