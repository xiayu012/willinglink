import assert from 'node:assert/strict';
import { claimReference, claimTag, handleClaimConfirm } from './claim-confirm.mjs';

const id = '0f0e0d0c-1111-4222-8333-944445555666', subject = `Re: Your damage claim file ${claimTag(id)}`;
assert.equal(claimReference(subject), id);
let verified = false;
const sent = [];
const db = async (strings) => {
  const q = strings.join('?');
  if (q.startsWith('select owner_email')) return [{ owner_email: 'ana@example.com', done: verified ? 'true' : null }];
  if (q.startsWith('update')) verified = true;
  return [];
};
const go = (body, more = {}) => handleClaimConfirm({ db, send: async (to, m) => { sent.push({ to, ...m }); }, subject, body, sender: 'ana@example.com', signed: true, ...more });
assert.equal(await go('Here are the photos.'), false);
assert.equal(await go('YES', { sender: 'board@example.org' }), false);
assert.equal(await go('YES', { signed: false }), true);
assert.equal(verified, false);
assert.equal(await go('yes\n\n> quoted'), true);
assert.equal(verified, true);
assert.match(sent.at(-1).body, /has not been contacted/);
assert.equal(await go('YES'), true);
assert.equal(sent.length, 2);
console.log('claim-confirm ok');
