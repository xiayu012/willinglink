import assert from 'node:assert/strict';
import { hearingReminder } from './fine-dispute.mjs';
import { noiseAsks, noiseNeighborNote } from './noise-accused.mjs';
import { violationResponseLetter } from './violation-response.mjs';

// 1valcej：楼下嫌猫吵，铺了地毯、拆了猫架还是被罚。
const about = 'a $100 fine for failure to comply with noise ordinances';
const side = 'I added rugs and took down the cat wall gym.';
assert.equal(noiseAsks(about, side).length, 3);
assert.match(noiseAsks(about, side).join(' '), /listen from the home that reported it[\s\S]*steps I describe above/);
assert.equal(noiseAsks('noise from my dog', 'He is a quiet dog.').length, 2, '没说做过什么，就不说“上面那几样”');
assert.equal(noiseAsks('noise from a party on May 4').length, 1, '过去的聚会不请人再去听');
assert.deepEqual(noiseAsks('weeds in my front yard', 'I removed them.'), [], '不是声音的事不加');
const note = noiseNeighborNote({ about, side, name: 'Sam', today: '2026-12-23' });
assert.match(note, /until January 6, 2027/);
assert.doesNotMatch(note, /fine|violation|\[|FretGone/i);
assert.equal(noiseNeighborNote({ about: 'my fence color' }), null);
const letter = violationResponseLetter({ about: 'noise from my cat', side, stance: 'disagree', knowsNeighbor: true, today: '2026-12-23' });
assert.match(letter, /5\. The standard the board uses for noise[\s\S]*6\. A dated record[\s\S]*8\. Whether the board will wait two weeks/);
const planned = violationResponseLetter({ about: 'noise from my cat', side, plan: 'I will keep him out of the hallway at night', today: '2026-12-23' });
assert.equal(planned.match(/Whether the steps/g).length, 1, '写了以后怎么防的，同一问只问一遍');
const c = { state: 'Illinois', kind: 'condo', hearing_on: '2027-01-05' };
assert.match(hearingReminder('abc123', { ...c, fines: [about] }).body, /who listened/);
assert.doesNotMatch(hearingReminder('abc123', { ...c, fines: ['fence color'] }).body, /who listened/);
console.log('noise accused: ok');
