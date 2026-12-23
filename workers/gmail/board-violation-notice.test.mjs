import assert from 'node:assert/strict';
import { boardViolationNoticeLetter, cureDaysFor, recordedFineLaw } from './board-violation-notice.mjs';
import { FINE_STATES } from './fine-dispute-states.mjs';
import { SWEEPS } from './law-sweeps.mjs';

const base = { rule: 'trash bins must be stored out of sight except on collection day', section: 'Rules section 4.2', observed: 'Two trash bins were at the curb all week at 14 Maple Crossing', observedOn: 'December 3', today: '2026-12-22' };

// Florida：记录里有法（HOA 720.305(2)），信里条件句 + 听证；整改期限默认 14 天。
const fl = boardViolationNoticeLetter({ ...base, state: 'Florida', owner: 'Mr. Lee', unit: '14 Maple Crossing', adopted: true, hoaName: 'Cedar Pointe HOA', name: 'Dana Whitfield', role: 'President', manager: 'Sam Ortiz', contact: 'board@example.org' });
assert.match(fl, /^Dear Mr\. Lee,/);
assert.match(fl, /from the board of Cedar Pointe HOA \(14 Maple Crossing\)/);
assert.match(fl, /The rule, Rules section 4\.2: trash bins must be stored/);
assert.match(fl, /This rule was adopted by the board and notified to owners\./);
assert.match(fl, /What was observed, on December 3: Two trash bins/);
assert.match(fl, /correct this by January 5, 2027 \(14 days/);
assert.match(fl, /If this community is governed by Fla\. Stat\. §720\.305\(2\): You get at least 14 days' written notice and a hearing\./);
assert.match(fl, /Before any fine is decided, the board will offer you notice and the chance to be heard/);
assert.match(fl, /cc: Sam Ortiz, community manager$/);
assert.doesNotMatch(fl, /\$|FretGone|lawyer|attorney|lien|\[|\.\./i);
// 公寓用另一条法
assert.match(boardViolationNoticeLetter({ ...base, state: 'Florida', condo: true }), /Fla\. Stat\. §718\.303\(3\)/);

// 没有记录的州：信里不提法律，也不许诺听证；没填董事会就不写“已通过”。
const none = boardViolationNoticeLetter({ ...base, state: 'Georgia' });
assert.doesNotMatch(none, /§|statute|law|hearing|chance to be heard/i);
assert.doesNotMatch(none, /was adopted by the board/);
assert.match(none, /^Dear owner,/);
assert.match(none, /cc: Community manager$/);

// 罚款金额只在董事会给了、且规则已通过时才写。
assert.doesNotMatch(boardViolationNoticeLetter({ ...base, state: 'Florida' }), /\$\d/);
assert.doesNotMatch(boardViolationNoticeLetter({ ...base, state: 'Florida', fineAmount: '50' }), /\$50/);
assert.match(boardViolationNoticeLetter({ ...base, state: 'Florida', adopted: true, fineAmount: '50' }), /fine of \$50 for this rule; no fine has been imposed/);

// 期限：自己填的优先，州记录的 windowDays 次之，否则 14。
assert.equal(cureDaysFor(null, ''), 14);
assert.equal(cureDaysFor(null, '30 days'), 30);
assert.equal(cureDaysFor(null, '9999'), 14);
assert.equal(cureDaysFor(recordedFineLaw('Arizona'), ''), 14);
assert.match(boardViolationNoticeLetter({ ...base, state: 'Arizona' }), /\(14 days/);
// 州法有最少整改天数的，信上不能少于它；董事会给得更多就照他们的（2026-12-23）。
for (const condo of [true, false]) assert.match(boardViolationNoticeLetter({ ...base, state: 'Maryland', condo }), /\(15 days/);
assert.match(boardViolationNoticeLetter({ ...base, state: 'Maryland', condo: true, cureDays: '7' }), /\(15 days/);
assert.match(boardViolationNoticeLetter({ ...base, state: 'Maryland', condo: true, cureDays: '30' }), /\(30 days/);
assert.match(boardViolationNoticeLetter({ ...base, state: 'Colorado' }), /\(30 days/);

// 每个有记录的州：条文必须在 law-sweeps 里有“罚款前…”记录（has），不是 none 或读不到。
const sweeps = SWEEPS.filter((s) => s.topic.startsWith('罚款前'));
assert.equal(sweeps.length, 2);
for (const state of FINE_STATES) for (const condo of [false, true]) {
  const law = recordedFineLaw(state, condo);
  if (!law) continue;
  assert.ok(sweeps.some((s) => s.where[state]?.has), `${state}: 有条文记录但 law-sweeps 里没有 has`);
  const l = boardViolationNoticeLetter({ ...base, state, condo, adopted: true });
  assert.ok(l.includes(law.law), `${state}: 信里要有记录的法名`);
  assert.doesNotMatch(l, /\$|\[|\.\.|FretGone/);
}
console.log('board-violation-notice tests passed');
