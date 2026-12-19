import assert from 'node:assert/strict';
import { human, humanDates } from './dates.mjs';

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
console.log('dates tests passed');
