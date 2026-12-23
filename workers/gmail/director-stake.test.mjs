import assert from 'node:assert/strict';
import { STAKE_LAW, stakeJoint, stakeLetter, stakeResolution } from './director-stake.mjs';
import sweep from './law-sweeps/director-stake.mjs';

// 12lyft4：德州；她买的地可能是协会的，她管钱，另两位董事是她的朋友。
const p = { writer: 'director', who: 'The treasurer', matter: 'who owns the lot at 12 Pine Road', sides: 'the treasurer bought it in March, and the county is checking the old plat', money: true, limit: '$500', actions: 'liens on two homes, and $15,000 in fees to one owner', state: 'Texas', today: '2027-01-04' };
const letter = stakeLetter(p);
for (const want of ['To every member of the Board', 'as a member of the board', 'in which the treasurer and the association are on opposite sides', 'who is right', 'not asking anyone to resign', '§22.230', '§209.0051(h)', 'by January 14', 'Please reply to all']) assert.ok(letter.includes(want), want);
const paper = stakeResolution(p);
for (const want of ['It does not decide who is right', 'The treasurer takes no part', 'title search', 'will not lien, fine or cut off the treasurer', 'over $500', 'another director to act as treasurer', 'Votes by name']) assert.ok(paper.includes(want), want);
for (const x of [letter, paper]) assert.doesNotMatch(x, /FretGone|undefined|\[|\bshe\b|\bher\b|stole|crook|fraud|\.\./i);
// 不管钱的董事：不提付款和换财务；没列的州不写法律；没说擅自做的事就不提德州那条公开会议。
const bare = { who: 'Dana Lee', matter: 'a claim for storm damage', state: 'Kentucky' };
assert.doesNotMatch(stakeResolution(bare), /treasurer|payment/);
assert.doesNotMatch(stakeLetter(bare), /§|Under |Steps already/);
assert.doesNotMatch(stakeLetter({ ...p, actions: '' }), /209\.0051/);
assert.equal(stakeJoint(bare).length, 3);
assert.equal(stakeJoint(p).length, 4);
// 写进信的州都有原句。
const has = Object.entries(sweep.where).filter(([, w]) => w.has);
assert.deepEqual(Object.keys(STAKE_LAW).sort(), has.map(([s]) => s).sort());
for (const [s, w] of has) assert.ok(w.quote, s);
// 不是地的争议，不写查地契、别卖别围；有受伤或索赔就提醒告诉保险。
const bite = stakeResolution({ who: 'one director', matter: 'a dog bite in the park and a threat to sue', money: false });
assert.doesNotMatch(bite, /title search|survey|build on|fence|will not lien/);
assert.match(bite, /insurer in writing/);
assert.doesNotMatch(paper, /insurer in writing/);
console.log('director stake ok');
