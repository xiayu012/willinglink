import assert from 'node:assert/strict';
import { badCorrection, show } from './watch-chats.mjs';

const good = 'I need to correct something I told you earlier. I said you have 30 days to ask for a hearing. It is 10 days after you receive the notice.';
assert.equal(badCorrection(good), '');
assert.match(badCorrection('sorry'), /too short/);
assert.match(badCorrection(`${good} ${good} ${good} ${good} ${good} ${good} ${good} ${good}`), /too long/);
assert.match(badCorrection(`test ${good}`), /placeholder/);
assert.match(badCorrection(`${good} Call [office].`), /blank/);

const row = (id, step, more) => ({ id, step, created_at: '2026-12-21T20:00:00Z', detail: JSON.stringify({ c: 'web', u: `q${id}`, a: `a${id}`, ...more }) });
const out = show([row(1, 'web:abc', { l: [{ id: 'records', body: 'To the Board' }] }), row(2, 'email:pat@example.com'), row(3, 'web:abc', { t: 1 })]);
assert.ok(out.indexOf('#3') < out.indexOf('#2'), 'one person stays together');
assert.match(out, /Letter records:\nTo the Board/);
assert.match(out, /our own browser/);
// 认人的编号和邮箱不打印出来
assert.doesNotMatch(out, /abc|pat@example/);
console.log('watch chats tests passed');
