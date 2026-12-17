import assert from 'node:assert/strict';
import { matterKey, matterLine, matterRefFromKey, matterUrl, timelineText } from './matter-link.mjs';

delete process.env.FRETGONE_MATTER_SECRET;
delete process.env.GOOGLE_GMAIL_CLIENT_SECRET;
assert.equal(matterKey('abc12345'), '', 'no secret, no link');
assert.equal(matterUrl('abc12345'), '');
assert.equal(matterLine('abc12345'), '');

process.env.FRETGONE_MATTER_SECRET = 'test-secret';
const key = matterKey('abc12345');
assert.match(key, /^abc12345\.[0-9a-f]{24}$/);
assert.equal(matterRefFromKey(key), 'abc12345');
assert.equal(matterRefFromKey('abc12345.' + '0'.repeat(24)), null);
assert.equal(matterRefFromKey('xyz98765.' + key.split('.')[1]), null, 'a signature for one matter does not open another');
assert.equal(matterRefFromKey('abc12345'), null);
assert.equal(matterRefFromKey(''), null);
assert.equal(matterRefFromKey('../etc.passwd'), null);
assert.equal(matterKey('bad ref!'), '');
assert.equal(matterUrl('abc12345'), `https://fretgone.com/matter/${key}`);
assert.match(matterLine('abc12345'), /^Everyone on this thread can follow it and add a comment here: https:\/\/fretgone\.com\/matter\/abc12345\./);

// 密钥换了，旧链接失效
process.env.FRETGONE_MATTER_SECRET = 'other-secret';
assert.equal(matterRefFromKey(key), null);

assert.equal(timelineText('We will fix it next week.\n\nOn Mon, Dec 1, Ana wrote:\n> Dear Board'), 'We will fix it next week.');
assert.equal(timelineText('Yes, count me in.\n\n--\nSent via AgentMail'), 'Yes, count me in.');
assert.equal(timelineText('x'.repeat(3000)).length, 1500);
console.log('matter-link tests passed');
