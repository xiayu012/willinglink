import assert from 'node:assert/strict';
import { dateProblem, noBoardNotice, NO_BOARD_STATES } from './no-board-meeting.mjs';
import { SWEEPS } from './law-sweeps.mjs';

const l = noBoardNotice({ state: 'Arizona', hoaName: 'Mesa Vista HOA', gone: 'All five resigned on November 2, before the recall vote', seats: '5', when: 'January 20, 2027', time: '6 pm', where: 'the park pavilion', joined: 'the 84 owners who signed the attached page', name: 'Dana Holt', home: '12 Mesa Way' });
assert.match(l, /has no directors in office\. All five resigned on November 2, before the recall vote\.[\s\S]*§10-3811\(F\)[\s\S]*84 owners[\s\S]*Date: January 20, 2027[\s\S]*fill the 5 vacant seats[\s\S]*quorum[\s\S]*Dana Holt\n12 Mesa Way/);
assert.doesNotMatch(l, /\.\.|undefined|\[|FretGone/);
assert.equal(noBoardNotice({ state: 'Texas' }), ''); // 没有这条法的州不出通知
assert.doesNotMatch(noBoardNotice({ state: 'Delaware' }), /Date:|undefined|join in calling/);
assert.match(noBoardNotice({ state: 'Delaware' }), /^NOTICE[\s\S]*Our association has no directors/);
assert.match(dateProblem('Arizona', 'December 26, 2026', '2026-12-22'), /10 to 50 days/);
assert.equal(dateProblem('Arizona', 'January 20, 2027', '2026-12-22'), null);
assert.equal(dateProblem('Arizona', 'next week', '2026-12-22'), null);
const sweep = SWEEPS.find((s) => s.topic.startsWith('董事会一个人都不剩'));
for (const s of Object.keys(NO_BOARD_STATES)) assert.ok(sweep.where[s].has, s);
console.log('no-board-meeting tests passed');
