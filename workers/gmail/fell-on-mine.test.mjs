import assert from 'node:assert/strict';
import { fellJointItems, fellToBoard, fellToOwnInsurer } from './fell-on-mine.mjs';

const blank = fellToBoard({});
assert.doesNotMatch(blank, /\[|undefined|FretGone|§|\n\n\n|\.\./i);
assert.doesNotMatch(blank, /happened before|look loose now|deductible/, '没说过的不替业主说');
assert.equal(fellToOwnInsurer({ fell: 'a board' }), null, '没报自己的保险就没有第二封');
const post = { fell: 'A 12-foot fascia board', from: 'the balcony above the driveway', when: 'May 3', hit: 'the hood of my car', cost: 'about $6,000', seen: 'It was held by small nails that had rusted', before: 'The man who put it back said boards had fallen four or five times at other units', asked: 'I wrote to the president several times and had no answer', insurer: 'my car insurance', deductible: '$1,000', hoaName: 'Alder Court', name: 'Sam', today: '2026-12-23' };
const l = fellToBoard(post);
assert.match(l, /A 12-foot fascia board came down from the balcony above the driveway on May 3 and damaged the hood of my car\. The repair estimate is about \$6,000\./);
assert.match(l, /1\. By December 26, 2026, have every similar part[\s\S]*2\. Report this to the association's liability insurer[^\n]*January 6, 2027[\s\S]*6\. My car insurance is handling my claim, and I have to pay a deductible of \$1,000\./);
assert.doesNotMatch(l, /negligen|must pay|legally/i, '不断言协会有过失');
const own = fellToOwnInsurer(post);
assert.match(own, /include my deductible[\s\S]*free to ask for the deductible myself[\s\S]*without telling me first/);
assert.doesNotMatch(own + l, /undefined|FretGone|\n\n\n/);
assert.equal(fellJointItems(post).length, 4);
assert.doesNotMatch(fellJointItems(post).join(' '), /car|6,000/);
assert.deepEqual(fellJointItems({ fell: 'x' }), []);
