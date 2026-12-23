import assert from 'node:assert/strict';
import { boardRoleJointItems, boardRoleLetter, roleNote } from './board-role.mjs';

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

// 任期满才走（1wu0ry6）：不能写成收到就生效
const term = boardRoleLetter({ mode: 'leave', role: 'treasurer', term: true, last: 'May 1, 2027' });
assert.match(term, /My last day is May 1, 2027, when my term ends, and this letter is my resignation as of that day/);
assert.doesNotMatch(term, /takes effect when the board receives/);
assert.match(boardRoleLetter({ mode: 'leave', term: true }), /My last day is the day my term ends, and/);
assert.match(boardRoleLetter({ mode: 'leave', term: true, last: 'when my term ends in May 2027' }), /My last day is the day my term ends, May 2027, and/);
assert.match(boardRoleLetter({ mode: 'leave', term: true, last: 'May 2027' }), /My last day is the day my term ends, May 2027, and/);
assert.match(boardRoleLetter({ mode: 'leave', last: 'now' }), /takes effect when the board receives/);
assert.match(roleNote({ term: true, state: 'South Carolina' }) ?? '', /stays in office until someone is chosen to follow[\s\S]*§33-31-805\(d\)/);
assert.equal(roleNote({ state: 'South Carolina' }), null);
assert.equal(roleNote({ term: true, state: 'Massachusetts' }), null);

// 没填的整句省掉；不引法条，不说章程里没有这一条，不留方括号
for (const x of [no, bye, boardRoleLetter({}), boardRoleLetter({ mode: 'leave' })]) assert.doesNotMatch(x, /§|\[|undefined|\.\.|illegal|FretGone/);
assert.equal(boardRoleJointItems().length, 3);
console.log('board-role tests passed');
