import assert from 'node:assert/strict';
import { removedDirectorLetter as l, REMOVAL_LAW, SEAT_COURT } from './removed-director.mjs';
const me = { who: 'me', elected: 'at the March 2026 annual meeting', told: 'May 2', reason: 'the bylaws say a director must be on the deed', eligible: 'my home is held in a trust, and the bylaws allow that', published: 'the agenda said I was removed after a thorough check of my background', background: true, gag: true, hoaName: 'Oak HOA', name: 'Dana Holt', today: '2026-12-22' };
for (const state of ['', ...Object.keys(REMOVAL_LAW), 'Oklahoma', 'New York']) for (const x of [me, { who: 'other', director: 'Pat Lee', published: 'x', gag: true, background: true }, {}]) {
  const s = l({ ...x, state });
  assert.doesNotMatch(s, /undefined|\n\n\n|\[|\.\.|FretGone/, `${state} ${s}`);
  assert.equal(/§1681b/.test(s), x === me);
  assert.equal(/(court|Chancery) to decide/.test(s), Boolean(SEAT_COURT[state]));
}
const ca = l({ ...me, state: 'California' });
assert.match(ca, /§7221/); assert.match(ca, /tell me what that is based on, or withdraw it/); assert.match(ca, /January 1, 2027/);
assert.match(l({ ...me, state: 'Minnesota' }), /may not act unilaterally to determine/);
assert.doesNotMatch(l({ ...me, state: 'New York' }).replace(/15 U\.S\.C\. §1681b/, ''), /§/);
assert.match(l({ who: 'other', director: 'Pat Lee' }), /Pat Lee was elected/);
console.log('removed-director tests passed');
