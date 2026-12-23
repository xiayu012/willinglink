import assert from 'node:assert/strict';
import { boardRoleJointItems, boardRoleLetter } from './board-role.mjs';

const no = boardRoleLetter({ mode: 'refuse', told: 'all owners have to take turns and I can not say no', when: 'December 22', why: 'I work two jobs and care for my child', hoaName: 'Mill Row HOA', name: 'Ana Reyes', home: 'Unit 4', today: '2026-12-23' });
assert.match(no, /^To the board and all owners, Mill Row HOA\n\nOn December 22 I was told that I have to take over running the association\. I have not agreed to it, and my answer is no\./);
assert.match(no, /What I was told: all owners have to take turns and I can not say no\./);
assert.match(no, /tell me who was given my name[\s\S]*wording by January 6, 2027\./);
assert.match(no, /Ana Reyes\nUnit 4$/);

const bye = boardRoleLetter({ mode: 'leave', role: 'the president', last: 'January 31, 2027', handover: 'the check book and the insurance file', next: 'Sam Lee', today: '2026-12-23' });
assert.match(bye, /I am stepping down from the board and as president\. My last day is January 31, 2027\./);
assert.match(bye, /hand over the check book and the insurance file\. I suggest Sam Lee\./);
assert.doesNotMatch(bye, /I have not agreed/);
assert.match(boardRoleLetter({ mode: 'leave', role: 'board member' }), /from the board\. This takes effect when the board receives this letter/);

// 没填的整句省掉；不引法条，不说章程里没有这一条，不留方括号
for (const x of [no, bye, boardRoleLetter({}), boardRoleLetter({ mode: 'leave' })]) assert.doesNotMatch(x, /§|\[|undefined|\.\.|illegal|FretGone/);
assert.equal(boardRoleJointItems().length, 3);
console.log('board-role tests passed');
