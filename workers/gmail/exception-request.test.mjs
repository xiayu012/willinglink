import assert from 'node:assert/strict';
import { exceptionRequestLetter } from './exception-request.mjs';

const blank = exceptionRequestLetter({ today: '2026-12-18' });
assert.doesNotMatch(blank, /\[|\.\.|§/);
assert.match(blank, /^To the Board of Directors\n\nI am asking the board for an exception for my situation\./);
assert.match(blank, /decision in writing by 2027-01-01\./);
assert.doesNotMatch(blank, /What I am asking for|Why:|in return|until |please hold/);

const full = exceptionRequestLetter({ kind: 'plan', what: 'to pay the $20,000 roof assessment in 24 monthly payments', why: 'I am on a fixed income', offer: 'automatic payments on the 1st of each month', until: 'December 2028.', hold: true, hoaName: 'Oak HOA', name: 'Ana', home: '12 Elm St', today: '2026-12-18' });
assert.match(full, /^To the Board of Directors, Oak HOA\n\nI am asking the board for a payment plan\./);
assert.match(full, /What I am asking for: to pay the \$20,000 roof assessment in 24 monthly payments\.\nWhy: I am on a fixed income\.\nWhat I will do in return: automatic payments on the 1st of each month\.\nI am asking for this until December 2028\./);
assert.match(full, /please hold any fine, late fee or further action/);
assert.match(full, /\n\nAna\n12 Elm St$/);
assert.match(exceptionRequestLetter({ kind: 'earlier' }), /confirm, in writing, an approval I was given earlier/);
assert.match(exceptionRequestLetter({ kind: 'variance' }), /\(a variance\)/);
const txp = exceptionRequestLetter({ kind: 'plan', state: 'Texas', today: '2026-12-18' });
assert.match(txp, /more than 14 lots governed by Texas Property Code chapter 209, §209\.0062\(a\)/);
assert.doesNotMatch(exceptionRequestLetter({ kind: 'variance', state: 'Texas' }), /§/);
assert.doesNotMatch(exceptionRequestLetter({ kind: 'plan', state: 'Ohio' }), /§/);
// 16phlln：章程写了困难例外和三十天期限，早申请过，经理说多半不行。
const lease = exceptionRequestLetter({ kind: 'variance', what: 'permission to rent out my unit', until: 'At least six months from the start of the lease', clause: '"To avoid undue hardship, the Board of Directors may grant permission to a Unit Owner to lease his/her unit."', decideIn: 'thirty (30) days', applied: 'three weeks ago', managerSaid: true, today: '2026-12-23' });
assert.match(lease, /for this for at least six months/);
assert.match(lease, /provide for this: “To avoid undue hardship, .* unit\.”\n/);
assert.match(lease, /I first applied three weeks ago\./);
assert.match(lease, /give the board thirty \(30\) days to decide\. That time runs from my first application/);
assert.match(lease, /or by 2026-12-30 if it has already passed/);
assert.match(lease, /decision of the board itself/);
assert.doesNotMatch(lease, /January 6|deemed|approved/);
assert.match(exceptionRequestLetter({ kind: 'variance', what: 'x', until: 'June 2027' }), /for this until June 2027\./);
assert.match(exceptionRequestLetter({ kind: 'time', what: 'x', applied: 'June 3', decideIn: 'within 45 days' }), /I first applied on June 3\.[^]*give the board 45 days to decide/);
console.log('exception-request tests passed');

// 已经被拒过、栏里又填了一整句（2026-12-23，fjsgzi）
{
  const { exceptionJointItems, exceptionRequestLetter: w } = await import('./exception-request.mjs');
  const t = w({ kind: 'variance', what: 'let a friend stay for three months', offer: 'no rent and one named guest', clause: 'If the visit will be more than two weeks, the Board should be notified for approval.', applied: 'We already asked the board, and the request was denied', today: '2026-12-23' });
  assert.match(t, /\nWe already asked the board, and the request was denied\. Please look at it again with what I offer here\./);
  assert.doesNotMatch(t, /applied on|completing that application|If the board says no|  /);
  const d = w({ kind: 'variance', what: 'x', applied: 'June 3', denied: true });
  assert.match(d, /I first applied on June 3\. The board said no\. Please look at it again/);
  assert.match(w({ kind: 'variance', what: 'x', denied: true }), /\n\nThe board said no\. Please look/);
  assert.match(w({ kind: 'variance', what: 'x', applied: 'June 3' }), /on June 3\. If anything the documents ask for was missing then/);
  assert.equal(exceptionJointItems({ kind: 'variance', what: 'let a friend stay.' }).length, 3);
  assert.deepEqual(exceptionJointItems({ kind: 'plan', what: 'pay over time' }), []);
}

// 一时付不出（2026-12-24，1mjph77）
{
  const { exceptionAboutMoney, exceptionRequestLetter: w } = await import('./exception-request.mjs');
  const t = w({ kind: 'time', what: 'one more week to pay the $85,000 special assessment', why: 'the money arrives next week', today: '2026-12-24' });
  assert.match(t, /^To the Board of Directors\n\nI am asking the board for more time to pay\./);
  assert.match(t, /waive it this one time/);
  assert.match(t, /what happens if this is paid late/);
  assert.match(t, /not asking for better terms than another owner/);
  assert.match(t, /Please reply to this email\.$/);
  assert.doesNotMatch(t, /not disputing|this one case|§/);
  assert.match(w({ kind: 'plan', state: 'Texas' }), /§209\.0062[^]*waive it this one time/);
  // 要时间修东西、理由里提到钱，不是缓交。
  const f = w({ kind: 'time', what: 'until spring to repaint the fence', why: 'I cannot pay the painter yet' });
  assert.match(f, /more time to comply/);
  assert.doesNotMatch(f, /late fee|paid late/);
  assert.equal(exceptionAboutMoney({ kind: 'variance', what: 'pay nothing for guest parking' }), false);
}
