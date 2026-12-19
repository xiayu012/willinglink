import assert from 'node:assert/strict';
import { secondNoticeLetter } from './second-notice.mjs';

const blank = secondNoticeLetter({ today: '2026-12-18' });
assert.doesNotMatch(blank, /\[|\.\.|§|lawsuit|attorney/);
assert.match(blank, /a request I already made\.\nI have received no answer\./);
assert.match(blank, /by 2026-12-28:\n1\. Answer in writing, saying what will be done/);
const a = secondNoticeLetter({ asked: 'repair of the fence between my yard and the common area', when: 'October 3', how: 'email', got: 'stall', want: 'give me a repair date', hoaName: 'Oak Hollow HOA', name: 'Ana Reyes', home: '12 Elm St', today: '2026-12-18' });
assert.match(a, /^To the Board of Directors and the manager, Oak Hollow HOA\n\nThis is a follow-up to a request I already made on October 3, by email\.\nWhat I asked: repair of the fence[^\n]*area\.\nI have been told to wait/);
assert.match(a, /Answer in writing, and do this: give me a repair date\./);
assert.match(a, /\n\nAna Reyes\n12 Elm St$/);
console.log('second-notice tests passed');
