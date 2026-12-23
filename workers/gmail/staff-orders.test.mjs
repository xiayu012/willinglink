import assert from 'node:assert/strict';
import { MEETING_LAW, staffOrdersLetter, staffResolution, WRITERS } from './staff-orders.mjs';
import sweep from './law-sweeps/board-written-consent.mjs';

const base = { who: 'Two directors', orders: '1. Dismissed two maintenance workers.\n2. Cancelled the spring tournament', state: 'Virginia', hoaName: 'Pine Lake', name: 'Ann Lee', home: '4 Fairway Dr', today: '2026-12-23' };
{
  const l = staffOrdersLetter({ ...base, writer: 'owner' });
  assert.match(l, /I own a home here\. Two directors have been giving orders/);
  assert.match(l, /1\. Dismissed two maintenance workers\.\n2\. Cancelled the spring tournament\./);
  assert.match(l, /55\.1-1816/);
  assert.match(l, /January 6, 2027/);
  assert.match(l, /in writing to the manager\./);
  assert.match(l, /I will raise this at the next board meeting/);
}
{
  const l = staffOrdersLetter({ ...base, writer: 'manager', who: 'the treasurer', state: 'Ohio' });
  assert.match(l, /The treasurer has been giving orders/);
  assert.match(l, /in writing to me\./);
  assert.match(l, /I will carry out what the board decides/);
  assert.doesNotMatch(l, /Under |raise this/);
}
{
  const l = staffOrdersLetter({ ...base, writer: 'staff', lead: 'Dana Cole, the community manager' });
  assert.match(l, /pass it to Dana Cole, the community manager\./);
  assert.match(staffOrdersLetter({ writer: 'company', who: 'the president' }), /We manage the association\. The president has been giving orders about our staff[^]*tell us which of these orders the board voted on/);
}
assert.doesNotMatch(staffOrdersLetter({ ...base, condo: true }), /55\.1/, '弗吉尼亚公寓那条没读到原句，不引');
{
  const r = staffResolution({ hoaName: 'Pine Lake', limit: '$500' });
  assert.match(r, /spending more than \$500 outside/);
  assert.match(r, /The manager directs staff/);
  assert.match(staffResolution({}), /more than \$________ outside/);
}
for (const writer of ['', ...Object.keys(WRITERS)]) for (const s of [staffOrdersLetter({ writer }), staffResolution({ writer })]) {
  assert.doesNotMatch(s, /undefined|\[|\n\n\n|\.\.|FretGone/);
}
for (const s of Object.keys(MEETING_LAW)) assert.ok(/** @type {any} */ (sweep.where)[s].has, s);
console.log('staff-orders tests passed');
