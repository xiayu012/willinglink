import assert from 'node:assert/strict';
import { neighborBoardLetter, neighborLeakLetter } from './neighbor-leak.mjs';

const blank = neighborLeakLetter({ today: '2026-12-16' });
assert.doesNotMatch(blank, /\[/);
assert.match(blank, /^To my neighbor,\n\nI am writing about water coming into my home from the direction of your unit\./);
assert.match(blank, /1\. Reply in writing by December 23, 2026\./);
assert.match(blank, /claim number/);
assert.doesNotMatch(blank, /\.\./);
assert.doesNotMatch(blank, /copy to the board/);
assert.doesNotMatch(blank, /own insurance company/);

const full = neighborLeakLetter({ neighbor: 'Ms. Lee', unit: 'Unit 4B', firstNoticed: 'December 10', symptoms: 'a wet stain on the bathroom ceiling', damage: 'peeling paint', evidence: 'dated photos and a moisture reading', access: 'weekdays after 5 p.m.', ownInsurer: true, copyBoard: true, hoaName: 'Bay Vista HOA', name: 'Ana Ruiz', home: 'Unit 3B', urgent: true, today: '2026-12-16' });
assert.match(full, /^Dear Ms\. Lee,\n/);
assert.match(full, /from the direction of your unit \(Unit 4B\)/);
assert.match(full, /I first noticed it on December 10\./);
assert.match(full, /Reply in writing by December 18, 2026\./);
assert.match(full, /shut off the water to your unit/);
assert.match(full, /You can reach me weekdays after 5 p\.m\./);
assert.match(full, /I have also told my own insurance company\./);
assert.match(full, /copy to the board of Bay Vista HOA/);
assert.match(full, /\n\nAna Ruiz\nUnit 3B$/);
assert.doesNotMatch(full, /\.\./);

const il = neighborBoardLetter({ state: 'Illinois', today: '2026-12-16' });
assert.match(il, /If our building is covered by 765 ILCS 605\/18\.4\(j\)/);
assert.doesNotMatch(neighborBoardLetter({ state: 'Texas', today: '2026-12-16' }), /ILCS/);
assert.doesNotMatch(neighborBoardLetter({ state: 'Michigan', today: '2026-12-16' }), /§/);
assert.doesNotMatch(il, /\[/);
assert.match(il, /by December 23, 2026/);
// 1pcf8kk：水从隔壁墙里来、五个月前就停了。不许写“楼上”，不许写“仍在进水”，“on about” 要顺过来。
const past = neighborLeakLetter({ firstNoticed: 'About five months ago, in June', symptoms: 'a stain by the front door', today: '2026-12-23' });
assert.doesNotMatch(past, /above/);
assert.match(past, /I first noticed it about five months ago, in June\./);
const boardPast = neighborBoardLetter({ state: 'Georgia', symptoms: 'a stain by the front door', today: '2026-12-23' });
assert.doesNotMatch(boardPast, /still entering|above mine/);
assert.match(boardPast, /I have not had an answer\. What I see: a stain by the front door\./);
assert.match(neighborBoardLetter({ state: 'Georgia', urgent: true, today: '2026-12-23' }), /and the water is still entering my unit\./);
// 1lvmwoz：水管工已查明是隔壁淋浴管漏、物业经理不回、协会不管、托梁烂了。
const known = { unit: 'next door', firstNoticed: 'three weeks ago', found: 'a slow leak in the shower plumbing of your unit', noAnswer: true, shared: 'the floor joists and the wall between us', today: '2026-12-23' };
const traced = neighborLeakLetter({ ...known, state: 'California' });
assert.match(traced, /^To the owner of the home next door,/);
assert.doesNotMatch(traced, /do not know yet/);
assert.match(traced, /found so far: a slow leak in the shower plumbing/);
assert.match(traced, /written permission for my plumber/);
assert.match(traced, /pass this to the owner today/);
assert.doesNotMatch(traced, /§/); // 加州没有业主之间互相让路的条文
assert.match(neighborLeakLetter({ ...known, state: 'Colorado' }), /If our building is covered by C\.R\.S\. §38-33\.3-307/);
assert.doesNotMatch(neighborLeakLetter({ ...known, state: 'Florida' }), /§/); // 佛州只给协会进门权，不对邻居说
const boardToo = neighborBoardLetter({ ...known, state: 'California' });
assert.match(boardToo, /3\. Inspect the damage to the floor joists and the wall between our two units/);
assert.match(boardToo, /^To the Board of Directors\n\nI have tried to reach the owner of the home next door about water/);
assert.match(boardToo, /shower plumbing of their unit/);
assert.match(neighborBoardLetter({ ...known, firstWritten: 'three weeks ago' }), /^To the Board of Directors\n\nI wrote to the owner of the home next door three weeks ago about/);
assert.match(boardToo, /§4775\(a\)\(1\) makes the association responsible/);
assert.match(boardToo, /4\. Tell me whether the association has reported/);
assert.doesNotMatch(neighborBoardLetter({ state: 'California', today: '2026-12-23' }), /4775|common area/);
assert.match(neighborLeakLetter({ unit: 'Unit B' }), /^To the owner of Unit B,/);
console.log('neighbor-leak tests passed');

// 漏点已经修好（2026-12-24 读帖 17q8xpp）：不再请对方让水管工进来、关水，问损坏怎么赔。
const done = neighborLeakLetter({ found: 'a burst pipe inside your wall, which has since been repaired', damage: 'my kitchen ceiling', state: 'Florida', today: '2026-12-24' });
assert.match(done, /2\. Tell me how you want to handle the damage/);
assert.match(done, /3\. Tell me the name of your insurance company/);
assert.doesNotMatch(done, /plumber to|let a plumber|keep the water off|Stop the source|enter/i);
const notYet = neighborLeakLetter({ found: 'the valve has not been replaced', today: '2026-12-24' });
assert.match(notYet, /my plumber to go in/);
assert.doesNotMatch(neighborBoardLetter({ found: 'the pipe was repaired', today: '2026-12-24' }), /ask for access|right to enter/);
assert.match(neighborBoardLetter({ found: 'a slow leak', today: '2026-12-24' }), /1\. Contact the owner and ask for access/);
console.log('neighbor leak fixed-source ok');
for (const found of ['the tub spout has now been fixed', 'your neighbor fixed it', 'she got the bathtub spout fixed', 'they have replaced the valve']) assert.match(neighborLeakLetter({ found, today: '2026-12-24' }), /handle the damage/, found);
for (const found of ['she never fixed it', 'the valve needs to be replaced', 'he has not repaired the pipe']) assert.doesNotMatch(neighborLeakLetter({ found, today: '2026-12-24' }), /handle the damage/, found);
