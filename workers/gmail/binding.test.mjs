import assert from 'node:assert/strict';
import { bindCaseMail, bindKeys, signedBySender } from './binding.mjs';

const msg = (value) => ({ payload: { headers: [{ name: 'Authentication-Results', value }, { name: 'Authentication-Results', value: 'mx.google.com; dmarc=pass header.from=evil.com' }] } });
assert.equal(signedBySender(msg('mx.google.com;\r\n dkim=pass header.i=@gmail.com; dmarc=pass (p=NONE) header.from=gmail.com'), 'Ana@Gmail.com'), true);
assert.equal(signedBySender(msg('mx.google.com; dkim=pass header.i=@town.org header.s=x; dmarc=none'), 'ana@town.org'), true);
assert.equal(signedBySender(msg('mx.google.com; dkim=pass header.i=@sender.net; dmarc=fail header.from=gmail.com'), 'ana@gmail.com'), false);
assert.equal(signedBySender(msg('mx.google.com; dmarc=pass header.from=gmail.com.evil.net'), 'ana@gmail.com'), false);
assert.equal(signedBySender(msg('other.host; dmarc=pass header.from=gmail.com'), 'ana@gmail.com'), false);
assert.equal(signedBySender(msg('mx.google.com; dmarc=fail header.from=evil.com'), 'a@evil.com'), false);
assert.equal(signedBySender({}, 'ana@gmail.com'), false);

const rows = [];
const fake = (vid) => async (s, ...v) => { if (s[0].startsWith('select vid')) return vid ? [{ vid }] : []; rows.push(v); return []; };
await bindCaseMail(fake('abc12345'), 'x0xabc123', 'Ana@x.com');
assert.deepEqual(rows, [['email:ana@x.com', 'web:abc12345', 'case_mail']]);
await bindCaseMail(fake(null), 'x0xabc123', 'ana@x.com');
await bindKeys(fake('v'), 'email:a@x.com', 'email:A@x.com', 'case_mail');
assert.equal(rows.length, 1);
// 表还没建：收信照走
await bindCaseMail(async (s) => { if (s[0].startsWith('select vid')) return [{ vid: 'v' }]; throw new Error('relation does not exist'); }, 'r', 'a@x.com');
console.log('binding tests passed');
