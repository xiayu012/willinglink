import assert from 'node:assert/strict';
import { storeSettlementMail } from './settlement.mjs';

const key = 'a'.repeat(32);
const record = { id: 'test-case', owner_email: 'owner@example.invalid', hoa_email: 'board@example.invalid', gmail_thread_id: 'test-thread' };
const pendingMessageId = '<pending@example.invalid>';
const stored = new Set();
const evidence = [];
const mail = [];
let versions = 0;
async function db(strings, ...values) {
  const query = strings.join('?');
  if (query.includes('select id,owner_email')) {
    assert.match(query, /order by case\s+when forward_key=\? and owner_email=\? then 0\s+when gmail_thread_id=\? then 1/);
    const [forwardKey, forwardSender, threadId, threadOwner, threadHoa, replyTo, replySender] = values;
    return ((forwardKey === key && forwardSender === record.owner_email) ||
      (threadId === record.gmail_thread_id && (threadOwner === record.owner_email || threadHoa === record.hoa_email)) ||
      (record.gmail_thread_id === null && replyTo === pendingMessageId && replySender === record.hoa_email)) ? [record] : [];
  }
  if (query.includes('select 1')) return stored.has(values[0]) ? [1] : [];
  if (query.includes('insert into fretgone.settlement_mail')) {
    if (stored.has(values[0])) return [];
    stored.add(values[0]);
    mail.push(values);
    return [{ gmail_message_id: values[0] }];
  }
  if (query.includes('insert into fretgone.settlement_evidence')) {
    evidence.push(values);
    return [];
  }
  if (query.includes('update fretgone.settlement_case')) {
    versions++;
    return [];
  }
  throw new Error('Unexpected fixture query');
}
db.savepoint = (fn) => fn(db);

const raw = Buffer.from('%PDF- fake repair quote fixture');
const mailbox = 'contact@example.invalid';
const run = (id, sender, threadId, to, payload = {}, replyTo = '') => storeSettlementMail(db, {
  message: { id, threadId, payload },
  headers: new Map([['from', sender], ['to', to], ['message-id', '<sample@example.invalid>'], ['in-reply-to', replyTo]]),
  body: 'Test case message',
  mailbox,
  api: async () => { throw new Error('Inline file must not be fetched from Gmail'); },
});

assert.equal(await run('1', record.owner_email, 'forward-thread', `contact+settlement-${key}@example.invalid`, {
  parts: [
    { filename: 'quote.pdf', mimeType: 'application/octet-stream', body: { data: raw.toString('base64url'), size: raw.length } },
    { filename: 'invalid.pdf', mimeType: 'application/octet-stream', body: { data: Buffer.from('invalid').toString('base64url'), size: 7 } },
  ],
}), true);
assert.equal(await run('2', record.hoa_email, record.gmail_thread_id, mailbox), true);
assert.equal(await run('2', record.hoa_email, record.gmail_thread_id, mailbox), true);
assert.equal(await run('3', 'stranger@example.invalid', record.gmail_thread_id, mailbox), false);
assert.equal(await run('4', record.hoa_email, 'other-thread', mailbox), false);
assert.equal(await run('5', record.hoa_email, 'new-thread', mailbox, {}, pendingMessageId), false);
record.gmail_thread_id = null;
assert.equal(await run('2', record.hoa_email, 'test-thread', mailbox), true);
assert.equal(await run('5', record.hoa_email, 'new-thread', mailbox, {}, pendingMessageId), true);
assert.equal(await run('6', 'stranger@example.invalid', 'new-thread', mailbox, {}, pendingMessageId), false);
assert.deepEqual(mail.map((row) => row[2]), ['owner', 'hoa', 'hoa']);
assert.deepEqual(evidence[0][4], raw);
assert.equal(evidence[0][3], 'application/pdf');
assert.equal(evidence.length, 1);
assert.equal(versions, 3);
console.log('Settlement Gmail fixture passed: forward alias, HOA thread, original attachment, rejection and deduplication.');
