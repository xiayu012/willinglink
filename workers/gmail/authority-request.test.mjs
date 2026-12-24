import assert from 'node:assert/strict';
import { authorityHolderLetter, authorityRequestLetter, hoaStartedLater, neighborsLetter, nobodyVoted, notInRegister, onlyRestrictions, paidDues, ruleAtHome, saidNeverSetUp } from './authority-request.mjs';

const blank = authorityRequestLetter({ today: '2026-12-17' });
assert.doesNotMatch(blank, /\[/);
assert.doesNotMatch(blank, /\.\./);
assert.doesNotMatch(blank, /§/);
assert.match(blank, /^To the Board of Directors and the manager\n\nI am asking the association to show, in writing, the authority under which it requires my home to belong to it and pay assessments\./);
assert.match(blank, /Please send me, by 2026-12-31:/);
assert.match(blank, /1\. A copy of the recorded declaration/);
assert.match(blank, /4\. The provision that authorizes/);
assert.doesNotMatch(blank, /5\. |My deed|formed or began/);

const full = authorityRequestLetter({ amount: '$1,250.50', noDeed: true, newlyFormed: true, hoaName: 'Oak HOA', name: 'Ana', home: '12 Elm St', today: '2026-12-17' });
assert.match(full, /pay the \$1,250\.5 it has asked for\./);
assert.match(full, /6\. An itemized statement showing how the \$1,250\.5 was calculated\./);
assert.match(full, /My deed and the documents I received at closing do not mention the association\./);
assert.match(full, /formed or began collecting after I bought my home\./);
assert.match(full, /do not record a lien/);
assert.match(full, /\n\nAna\n12 Elm St$/);
assert.doesNotMatch(authorityRequestLetter({ amount: 'about 1k', today: '2026-12-17' }), /\$/);
assert.doesNotMatch(full, /\.\./);
assert.match(authorityRequestLetter({ leave: true, today: '2026-12-18' }), /\n5\. The provision, if any, that allows a lot to be withdrawn from the association/);
assert.match(authorityRequestLetter({ leave: true, amount: '500', today: '2026-12-18' }), /\n6\. The provision, if any, that allows a lot to be withdrawn/);
assert.doesNotMatch(authorityRequestLetter({ today: '2026-12-18' }), /withdrawn/);
// r/HOA 1gprgh9：没成立过协会，开发商还握着登记的限制
const va = authorityRequestLetter({ amount: '$100 a year dues', informal: true, developerHolds: true, plan: 'privacy fence', today: '2026-12-23' });
assert.match(va, /pay the \$100 a year it has asked for\./);
assert.match(va, /\n6\. If there is no such document or provision, a plain statement that joining and paying the \$100 a year are voluntary\.\n7\. The recorded document/);
assert.match(va, /\n8\. .*for a privacy fence on my lot/);
const dev = authorityHolderLetter({ holder: 'Ridge Land Co.', plan: 'building a privacy fence', name: 'Ana', home: '12 Elm St', today: '2026-12-23' });
assert.match(dev, /^Dear Ridge Land Co\.,\n\nI own 12 Elm St in/);
assert.match(dev, /3\. Do you approve a privacy fence on my lot/);
assert.doesNotMatch(authorityHolderLetter({ today: '2026-12-23' }), /undefined|\[|I plan|approve a |§|FretGone/);
for (const [x, y] of [['new deck', 'a new deck'], ['solar panels', 'solar panels'], ['Addition', 'an addition'], ['my shed.', 'a shed']]) assert.ok(authorityHolderLetter({ plan: x }).includes(`put up ${y},`), x);
// r/HOA 14wwzv0：州的登记里查不到，登记的文件只有建房限制，已经交了 50 块
const said = "I'm starting to think the HOA isn't even a legal entity. I can't find the HOA on the state's business website. There is one official document recorded with the county but all it has are building restrictions. I wrote the dues check to the HOA's name.";
assert.ok(notInRegister(said) && onlyRestrictions(said) && paidDues(said));
assert.ok(!saidNeverSetUp(said));
assert.ok(saidNeverSetUp('The minutes say no HOA was ever established here.'));
assert.ok(!notInRegister("I can't find the rule about fences on the HOA website."));
assert.ok(!paidDues('They sent us a bill for dues.'));
const mi = authorityRequestLetter({ amount: '$50', unregistered: true, noDues: true, paid: true, today: '2026-12-23' });
assert.match(mi, /sets building restrictions and says nothing[\s\S]*never registered[\s\S]*last three years[\s\S]*voluntary[\s\S]*good neighbors/);
assert.doesNotMatch(mi, /ever set up|record a lien|itemized|\.\./);
const nb = neighborsLetter({ amount: '$50' });
assert.match(nb, /Do you pay the \$50/);
assert.doesNotMatch(nb, /undefined|\[|§|\.\./);
// r/fuckHOA wh8w0q：二十五年没有协会，几户邻居后来自己成立一个，没选举，要钱又要罚船
const later = 'I have owned my house for 25 years and there was never any HOA here. In 2019 a few neighbors set one up as a nonprofit. Nobody voted for the board, they appointed themselves.';
assert.ok(hoaStartedLater(later) && nobodyVoted(later) && !saidNeverSetUp(later));
for (const x of ['The HOA was formed in 1998 by the developer.', 'There was no HOA president elected this year.', 'My neighbors formed a committee to talk to the HOA board.']) assert.ok(!hoaStartedLater(x), x);
const grp = { amount: '700', newlyFormed: true, selfAppointed: true, rule: 'a boat in my driveway', since: 'for 13 years', forWhat: 'a new entrance wall' };
const g1 = authorityRequestLetter({ ...grp, today: '2026-12-23' });
assert.match(g1, /notice about a boat in my driveway\. It has been like that for 13 years\. I dispute/);
assert.match(g1, /names this association[\s\S]*elected them[\s\S]*\$700 for a new entrance wall was decided[\s\S]*does not allow a boat[\s\S]*do not fine me, record a lien/);
assert.doesNotMatch(g1, /undefined|\[|§|itemized|\.\./);
const g2 = neighborsLetter({ ...grp, newGroup: true });
assert.match(g2, /asks every home for \$700 for a new entrance wall and has written to me about a boat/);
assert.doesNotMatch(neighborsLetter({ newGroup: true }), /undefined|\[|§| It {2}|\$/);
// 家里的东西照用；修正案、表决、会费不是“不许的东西”
for (const x of ['a boat in my driveway', 'my privacy fence', 'two parked trailers']) assert.equal(ruleAtHome(x), x);
for (const x of ['the amendment to require all owners to join, which failed at the 2023 annual meeting', 'yearly dues', 'joining the association']) assert.equal(ruleAtHome(x), '', x);
assert.doesNotMatch(authorityRequestLetter({ rule: 'the amendment to require all owners to join', today: '2026-12-23' }), /notice about|does not allow/);
console.log('authority-request tests passed');
