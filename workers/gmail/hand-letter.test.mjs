// 第二只手的收信这一头：回 YES 才寄、只寄一次、回信转给寄信人、通用邮件 AI 不回收信人。
import assert from 'node:assert/strict';
import { confirmMail, forwardHandReply, handleHandLetterMail, handLetterReference, newHandRef, outgoingMail } from './hand-letter.mjs';
import { composeFinancialReportMime } from './gmail-send.mjs';

// 只够这里用的假库：记下每条语句和参数，按语句开头回数据。
function fakeDb(draft) {
  const state = { step: 'draft', detail: JSON.stringify(draft), cases: [], events: [], stage: '', updates: [] };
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
    if (q.startsWith('select stage from fretgone.escalation_case')) return state.stage ? [{ stage: state.stage }] : [];
    if (q.startsWith('update fretgone.escalation_case set subject')) { state.updates.push(v); return []; }
    if (q.startsWith("update fretgone.escalation_case set stage = 'closed'")) { state.stage = 'closed'; return []; }
    if (q.startsWith('insert into fretgone.escalation_case')) { state.cases.push(v); return []; }
    if (q.startsWith('delete from fretgone.escalation_case')) { state.cases.pop(); return []; }
    if (q.startsWith('insert into fretgone.funnel_event')) { state.events.push({ q, v }); return []; }
    if (q.startsWith("select detail from fretgone.funnel_event where flow = 'hand_letter_case' and step = 'open'")) return state.events.filter((e) => e.q.includes("'open'")).slice(0, 1).map((e) => ({ detail: e.v[1] }));
    if (q.includes("step = 'forwarded'")) return state.events.filter((e) => e.q.includes("'forwarded'")).map((e) => ({ detail: e.v[1] }));
    return [];
  };
  db.array = (x) => x;
  return { db, state };
}

const draft = { key: 'web:v1', name: 'Ana Li', email: 'ana@example.com', to: ['board@example.org', 'mgr@example.org'], subject: 'The broken gate', letter: 'Dear Board,\n\nPlease fix the gate and reply by January 20, 2027.\n\nAna Li', outside: false };
const ref = newHandRef(), subject = `Re: Please check: The broken gate [FG-SL-${ref}]`;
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
assert.equal(sent.length, 1);
assert.deepEqual([sent[0].to, sent[0].alsoTo, sent[0].cc, sent[0].senderName], ['board@example.org', ['mgr@example.org'], ['ana@example.com'], 'Assistant for Ana Li']);
assert.ok(!/fretgone/i.test(sent[0].body));
assert.equal(state.cases[0][6], '2027-01-20');
assert.ok(state.events.some((e) => e.q.includes("'letter_ref'") && e.v[1] === 'v1'));
await mail('YES');
assert.match(sent.at(-1).subject, /already sent/);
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
// 跟进的那一封：回 YES 寄出，还是原来那个案号，不立新案；回过 DONE 的不寄。
{
  const next = { ...draft, case: 'abc12345', subject: 'The gate, again', letter: 'Dear Board,\n\nPlease send the rule you rely on.\n\nAna Li' };
  assert.match(confirmMail(ref, next, 'They said no.').subject, /^Please check: The gate, again \[FG-SL-/);
  const run = async (body, stage) => {
    const f = fakeDb(next), out = [];
    f.state.stage = stage;
    await handleHandLetterMail({ db: f.db, send: async (to, m) => { out.push({ to, ...m }); }, subject, body, sender: draft.email, signed: true, today: '2026-12-27' });
    return { ...f.state, out };
  };
  const ok = await run('YES', 'reminded');
  assert.equal(ok.cases.length, 0);
  assert.match(ok.out[0].subject, /The gate, again \[FG-ES-abc12345\]/);
  assert.equal(ok.out.length, 1);
  assert.equal(ok.updates.length, 1);
  assert.equal(ok.updates[0].at(-1), 'abc12345');
  assert.ok(!ok.events.some((e) => e.q.includes("'letter_ref'")));
  const closed = await run('YES', 'closed');
  assert.deepEqual([closed.updates.length, closed.out.length], [0, 1]);
  assert.match(closed.out[0].subject, /: not sent/);
  const done = await run('DONE', 'waiting');
  assert.deepEqual([done.stage, done.step, done.updates.length], ['closed', 'dropped', 0]);
}
console.log('hand-letter ok');

// 把关列出的句子放在 YES 说明正上方。
{
  const line = 'I have dated photographs and will send them on request.';
  const body = confirmMail(ref, draft, '', [line]).body;
  assert.ok(body.indexOf(`- ${line}`) > body.indexOf(draft.letter.slice(0, 20)) && body.indexOf(`- ${line}`) < body.indexOf('Reply yes'));
  console.log('hand-letter check lines ok');
}
