import assert from 'node:assert/strict';
import { buildBoardReviewReply, classifyAttachment, detectState, isBoardReviewRequest } from './board-review.mjs';

assert.ok(isBoardReviewRequest('Monthly financial review - November', ''));
assert.ok(isBoardReviewRequest('Docs', 'Attached for our Civil Code 5500 review'));
assert.ok(!isBoardReviewRequest('Hello', 'Please send the pool schedule'));
assert.equal(detectState('', 'California HOA, monthly review'), 'CA');
assert.equal(detectState('Quarterly review', 'per NRS 116.31083'), 'NV');
assert.equal(detectState('Monthly review', ''), null);

assert.deepEqual(classifyAttachment('Operating Account Reconciliation Nov.pdf', ''), ['op_recon']);
assert.ok(classifyAttachment('stmt.pdf', 'Statement Period 11/01 - 11/30 Beginning Balance 100 ... Ending Balance 90').includes('bank'));
assert.ok(classifyAttachment('report.xlsx', 'Budget vs Actual').includes('budget'));
assert.ok(classifyAttachment('gl.csv', 'General Ledger').includes('register'));

const all = ['op_recon', 'res_recon', 'budget', 'bank', 'income', 'register'];
const complete = buildBoardReviewReply({ state: 'CA', attachments: [{ filename: 'pack.pdf', status: 'ok', items: all }] });
assert.match(complete, /All six are covered/);
assert.match(complete, /Civil Code section 5500/);
const partial = buildBoardReviewReply({ state: 'CA', attachments: [{ filename: 'a.pdf', status: 'ok', items: ['bank'] }] });
assert.match(partial, /glad to review/);
assert.match(partial, /Reconciliation of the operating/);
assert.doesNotMatch(partial, /All six/);
const other = buildBoardReviewReply({ state: null, attachments: [{ filename: 'a.pdf', status: 'ok', items: all }] });
assert.doesNotMatch(other, /All six|completed this review/);
console.log('board-review tests passed');
