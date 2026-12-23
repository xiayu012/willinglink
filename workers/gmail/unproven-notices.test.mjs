import assert from 'node:assert/strict';
import { enforcementLines, ENFORCEMENT_STATES } from './enforcement-standard.mjs';
import { equalEnforcementLetter } from './equal-enforcement.mjs';
import { JURISDICTIONS } from './law-sweeps.mjs';
import { neighborRulesLetter } from './neighbor-rules.mjs';
import { doorClosed, neighborCameIn, stayOutNotice, unprovenNotices } from './unproven-notices.mjs';
import { violationResponseLetter } from './violation-response.mjs';

const said = 'We\'re in Kansas. We\'ve long suspected our neighbor is going into our backyard, which has a gated privacy fence. The property management company says they\'ve received numerous complaints and keep issuing violations without proof. I received a letter stating a hearing was "unnecessary" because the complaint had been resolved. Today I caught my neighbor on camera trespassing again. They told me since it had been more than 10 days, they were no longer eligible for dispute.';
assert.ok(unprovenNotices(said) && doorClosed(said) && neighborCameIn(said));
for (const x of ['I got a violation letter about weeds with no photo.', 'A neighbor filed a complaint about my dog and I got a notice.', 'I want to complain about noise. I have photos.']) assert.ok(!unprovenNotices(x), x);
for (const x of ['The HOA says I was trespassing on my neighbor\'s yard.', 'The manager came into my yard without notice.', 'My neighbor accused me of going into their yard.', 'My neighbor parks in front of my driveway.', 'My neighbor\'s tree fell onto my fence.']) assert.ok(!neighborCameIn(x), x);
assert.ok(!doorClosed('They offered me a hearing next week.'));

const v = { stance: 'disagree', about: 'weeds in my garden beds', state: 'Kansas', complaints: true, closedOff: true, enters: true, name: 'Ana', home: '12 Elm St', today: '2026-12-23' };
const l = violationResponseLetter(v);
assert.match(l, /violation notices about weeds in my garden beds that the association keeps sending me\. They follow complaints[\s\S]*2\. For each notice[\s\S]*where that person was standing[\s\S]*not asking who complained/);
assert.match(l, /looking over my fence[\s\S]*does not count as an earlier violation[\s\S]*lets the board refuse a hearing[\s\S]*walk the outside of my home[\s\S]*taken inside my fence[\s\S]*no trespassing[\s\S]*K\.S\.A\. §58-4608\(c\)[\s\S]*further action on these notices\./);
assert.doesNotMatch(l, /neighbor|who observed it/);
assert.deepEqual(l.match(/^\d+\./gm)?.map(Number), Array.from({ length: 9 }, (_, i) => i + 1));
const noisy = violationResponseLetter({ ...v, about: 'loud music', enters: false });
assert.match(noisy, /what was heard/);
assert.doesNotMatch(noisy, /looking over my fence|walk the outside/);
assert.doesNotMatch(violationResponseLetter({ about: 'weeds', stance: 'unclear', state: 'Kansas' }), /arbitrary|These follow/);
for (const state of ['', ...JURISDICTIONS]) for (const condo of [true, false]) for (const stance of ['', 'disagree', 'fixed', 'notme', 'time']) assert.doesNotMatch(violationResponseLetter({ ...v, state, condo, stance }), /undefined|null|\[|\.\.| {2}|\n\n\n|FretGone/, `${state} ${stance}`);

const n = stayOutNotice({ enteredWhen: 'December 20, on my camera.', name: 'Ana', home: '12 Elm St' });
assert.match(n, /^To my neighbor,\n\nYou have come onto my property at 12 Elm St without my permission \(December 20, on my camera\)\./);
assert.doesNotMatch(n + stayOutNotice({}), /undefined|\[|\.\.| {2}|FretGone|§|complain|HOA/);
assert.match(neighborRulesLetter({ problem: 'entering', what: 'you climbed over my fence', today: '2026-12-23' }), /You do not have permission to enter/);
assert.match(neighborRulesLetter({ problem: 'entering', what: 'you walked across my lawn to take photos', today: '2026-12-23' }), /Ask me first/);

assert.equal(ENFORCEMENT_STATES.length, 9);
assert.deepEqual(enforcementLines('Louisiana', true), []);
assert.deepEqual(enforcementLines('Florida', false, 'my trash cans'), []);
assert.match(enforcementLines('Florida', false, 'my fence')[1], /§720\.3035/);
assert.match(equalEnforcementLetter({ cited: 'my trash cans', state: 'Utah', condo: true }), /same way for every owner\.\n\nUnder Utah Code §57-8-10\.7\(3\)[\s\S]*\n\nUntil I have/);
assert.doesNotMatch(equalEnforcementLetter({ cited: 'my trash cans', state: 'Ohio' }), /§/);
console.log('unproven-notices tests passed');
