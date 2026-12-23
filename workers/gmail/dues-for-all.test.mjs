import assert from 'node:assert/strict';
import { duesForAllLetter, duesJointItems, duesMeetingWords, duesPlanMotion, duesPlanNotice, manyUnpaid } from './dues-for-all.mjs';

const a = { known: 'some houses pay nothing', charge: 'annual pool assessment', reason: 'The bylaws say dues can never be raised', overspend: 'The board financed the pool', place: 'pool', meeting: 'tomorrow', mine: true, name: 'Sam', today: '2026-12-23' };
const l = duesForAllLetter(a);
assert.match(l, /January 6, 2027/);
assert.match(l, /Numbers only/);
assert.match(l, /provision that allows the annual pool assessment/);
assert.match(l, /liability policy/);
assert.deepEqual([...l.matchAll(/^(\d+)\. /gm)].map((m) => +m[1]), [1, 2, 3, 4, 5, 6, 7, 8]);
// 没说的不写
const bare = duesForAllLetter({ known: 'six homes are behind', today: '2026-12-23' });
assert.doesNotMatch(bare, /I pay my dues|assessment|pool|liability|Some owners say|undefined/);
assert.doesNotMatch(duesMeetingWords({ name: 'Sam' }), /dispute|that charge/);
assert.equal(duesJointItems({}).length, 3);
assert.equal(duesJointItems(a).length, 4);
// 董事会：先表决，再给每一户；有争议的那笔没弄清以前不催
assert.match(duesPlanMotion(a), /separate board vote for that account/);
assert.match(duesPlanNotice(a), /January 22, 2027[\s\S]*will not publish names[\s\S]*will not press anyone for that charge/);
assert.doesNotMatch(duesPlanNotice({}), /dispute|undefined/);
for (const x of [l, duesPlanMotion(a), duesPlanNotice(a)]) assert.doesNotMatch(x, /FretGone|foreclos/i);

for (const x of [
  "I've had two neighbors tell me that there are some houses that straight up refuse to pay dues ($700/Year) because they don't want to",
  'We also know that there are some people in the complex not paying HOA dues, sometimes for months',
  'About 28% of owners are behind on their assessments',
  'We have a few owners who are seriously delinquent on their monthly dues',
]) assert.ok(manyUnpaid(x), x);
for (const x of [
  'I refuse to pay my dues until they fix the roof',
  'My neighbor is behind on her dues',
  'What happens if some owners do not pay their dues?',
  'Some neighbors do not pay attention to the rules',
  'The HOA says I have not paid my dues',
]) assert.ok(!manyUnpaid(x), x);
console.log('dues for all tests passed');
