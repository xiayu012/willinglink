// 第二只手的收信这一头：回 YES 才寄、只寄一次、回信转给寄信人、通用邮件 AI 不回收信人。
import assert from 'node:assert/strict';
import { confirmMail, forwardHandReply, handleHandLetterMail, handLetterReference, newHandRef, outgoingMail } from './hand-letter.mjs';
import { composeFinancialReportMime } from './gmail-send.mjs';

// 只够这里用的假库：记下每条语句和参数，按语句开头回数据。
function fakeDb(draft) {
  const state = { step: 'draft', detail: JSON.stringify(draft), cases: [], events: [] };
  const db = async (strings, ...v) => {
    const q = strings.join('?').replace(/\s+/g, ' ');
    if (q.startsWith('select id, step, detail')) return [{ id: 1, step: state.step, detail: state.detail, created_at: new Date() }];
    if (q.includes("set step = 'dropped'") || q.includes("set step = 'sending'")) {
      if (state.step !== 'draft') return [];
      state.step = q.includes('dropped') ? 'dropped' : 'sending';
      return [{ id: 1 }];
    }
    if (q.includes("set step = 'draft'")) { state.step = 'draft'; return []; }
    if (q.includes("set step = 'sent'")) { state.step = 'sent'; state.detail = v[0]; return []; }
    if (q.startsWith('insert into fretgone.escalation_case')) { state.cases.push(v); return []; }
    if (q.startsWith('delete from fretgone.escalation_case')) { state.cases.pop(); return []; }
    if (q.startsWith('insert into fretgone.funnel_event')) { state.events.push({ q, v }); return []; }
    if (q.startsWith("select detail from fretgone.funnel_event where flow = 'hand_letter_case' and ref")) return state.events.filter((e) => e.q.includes("'open'")).slice(0, 1).map((e) => ({ detail: e.v[1] }));
    if (q.includes("step = 'forwarded'")) return state.events.filter((e) => e.q.includes("'forwarded'")).map((e) => ({ detail: e.v[1] }));
    return [];
  };
  db.array = (x) => x;
  return { db, state };
}

const draft = { key: 'web:v1', name: 'Ana Li', email: 'ana@example.com', to: ['board@example.org', 'mgr@example.org'], subject: 'The broken gate', letter: 'Dear Board,\n\nPlease fix the gate and reply by January 20, 2027.\n\nAna Li', outside: false };
const ref = newHandRef(), subject = `Re: Read your letter, then send it [FG-SL-${ref}]`;
assert.equal(handLetterReference(subject), ref);
assert.ok(confirmMail(ref, draft).body.includes(draft.letter));
const { db, state } = fakeDb(draft);
const sent = [];
const send = async (to, m) => { sent.push({ to, ...m }); };
const mail = (body, more = {}) => handleHandLetterMail({ db, send, subject, body, sender: draft.email, signed: true, today: '2026-12-27', ...more });

await mail('YES', { sender: 'board@example.org' });
await mail('YES', { signed: false });
assert.equal(sent.length, 1);
assert.match(sent[0].body, /could not confirm/);
await mail('maybe later, not sure');
assert.equal(state.step, 'draft');
sent.length = 0;

// 寄不出去：撤案、草稿放回去。
await mail('YES', { send: async (to, m) => { if (to !== draft.email) throw Object.assign(new Error('no'), { outcome: 'rejected' }); sent.push({ to, ...m }); } });
assert.equal(state.step, 'draft');
assert.equal(state.cases.length, 0);
sent.length = 0, state.events.length = 0;

await mail('YES\n\n> quoted');
assert.equal(state.step, 'sent');
assert.equal(sent.length, 2);
assert.deepEqual([sent[0].to, sent[0].alsoTo, sent[0].cc, sent[0].senderName], ['board@example.org', ['mgr@example.org'], ['ana@example.com'], 'Assistant for Ana Li']);
assert.ok(!/fretgone/i.test(sent[0].body));
assert.equal(state.cases[0][6], '2027-01-20');
assert.ok(state.events.some((e) => e.q.includes("'letter_ref'") && e.v[1] === 'v1'));
await mail('YES');
assert.match(sent.at(-1).subject, /Already sent/);
assert.equal(state.cases.length, 1);

const caseRef = state.cases[0][0];
const forward = (body, sender, more = {}) => forwardHandReply({ db, send, caseRef, body, sender, ...more });
sent.length = 0;
assert.equal(await forward('We will fix it Friday.', 'board@example.org'), true);
assert.equal(await forward('We will fix it Friday.', 'board@example.org'), true);
assert.equal(await forward('Copying everyone.', 'board@example.org', { recipients: ['ana@example.com'] }), true);
assert.equal(await forward('DONE', 'ana@example.com'), false);
assert.equal(await forward('Undeliverable', 'mailer-daemon@example.org'), false);
assert.equal(sent.length, 1);
assert.match(sent[0].body, /We will fix it Friday/);

// 发出去的信：抄送和多个收信人进得了信头。
const m = outgoingMail(caseRef, draft);
const mime = Buffer.from(composeFinancialReportMime({ mailbox: 'contact@fretgone.com', recipient: draft.to[0], alsoTo: [draft.to[1]], ...m }), 'base64url').toString();
assert.match(mime, /To: board@example\.org, mgr@example\.org\r\nCc: ana@example\.com\r\n/);
assert.throws(() => composeFinancialReportMime({ mailbox: 'contact@fretgone.com', recipient: 'a@example.org', subject: 's', body: 'b', cc: ['x@y.com\r\nBcc: z@y.com'] }));
console.log('hand-letter ok');
