import assert from 'node:assert/strict';
import { human, humanDates, mailDates } from './dates.mjs';

assert.equal(human('2026-12-31'), 'December 31, 2026');
for (const [a, b] of [
  ['by 2027-01-02.', 'by January 2, 2027.'],
  ['approved on 2019.', 'approved in 2019.'],
  ['applied on March 2023.', 'applied in March 2023.'],
  ['towed on October from Elm', 'towed in October from Elm'],
  ['applied on Last week.', 'applied last week.'],
  ['applied on two weeks ago.', 'applied two weeks ago.'],
  ['applied on in May.', 'applied in May.'],
  // 不该动的
  ['applied on March 3, 2023.', 'applied on March 3, 2023.'],
  ['applied on March 3.', 'applied on March 3.'],
  ['applied on October 2 and again', 'applied on October 2 and again'],
  ['the fence on 2019 Elm Street', 'the fence on 2019 Elm Street'],
  ['parking on May Street', 'parking on May Street'],
  ['the sign on the summer house', 'the sign on the summer house'],
]) assert.equal(humanDates(a), b);
assert.equal(mailDates('Your letter went out on 2026-12-01. No answer by 2026-12-31? Reply SENT with the date, like SENT 2026-12-10, or HEARING 2026-12-20.'), 'Your letter went out on December 1, 2026. No answer by December 31, 2026? Reply SENT with the date, like SENT 2026-12-10, or HEARING 2026-12-20.');
assert.equal(mailDates('https://fretgone.com/x?day=2026-12-10 and /files/2026-12-10/a.pdf'), 'https://fretgone.com/x?day=2026-12-10 and /files/2026-12-10/a.pdf');
assert.equal(mailDates(undefined), '');
assert.equal((await import('./dates.mjs')).amountText('150 dollars a month'), '$150 a month');
console.log('dates tests passed');
