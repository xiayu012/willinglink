import assert from 'node:assert/strict';
import { accountDisputeClock, handleAccountDisputeMail } from './account-dispute.mjs';
import { handlePublicRecordsMail } from './public-records.mjs';
import { handleRecordsReplyMail } from './records-reply.mjs';
import { fineReplyBack, heardEmail, heardFrom, replyBack } from './reply-back.mjs';

const US = 'contact@fretgone.com', OWNER = 'dana@example.com', BOARD = 'board@example.org', OTHER = 'neighbor@example.net';
const REF = 'abc12345';

// 假库：收件表、各个案表、funnel_event（只认这几句）。
function world({ tapped = true, stage = 'waiting' } = {}) {
  const funnel = tapped ? [{ flow: 'letter_ref', step: 'tap', ref: REF, vid: 'v1' }] : [];
  const inbound = [
    { sender: `Dana <${OWNER}>`, recipients: [`Board <${BOARD}>`, US], body: 'Dear Board,\nPlease correct my account.\nSincerely,\nDana' },
    { sender: OTHER, recipients: [OTHER, US], body: 'not the owner' },
  ];
  const asked = [];
  const db = async (q, ...v) => {
    const s = q.join('?');
    asked.push(s);
    if (/from fretgone\.gmail_inbound_email/.test(s)) return inbound;
    if (/select vid from fretgone\.funnel_event where flow='letter_ref'/.test(s)) return funnel.filter((r) => r.flow === 'letter_ref' && r.ref === v[0]);
    if (/select detail from fretgone\.funnel_event/.test(s)) return funnel.filter((r) => r.step === 'reply_ai');
    if (/insert into fretgone\.funnel_event \(flow, step, ref, detail\) values \('escalation'/.test(s)) { funnel.push({ flow: 'escalation', step: 'reply_ai', ref: v[0], detail: v[1] }); return []; }
    if (/values \('due_step'/.test(s)) { funnel.push({ flow: 'due_step', step: v[0], detail: v[1] }); return [{ id: funnel.length }]; }
    if (/from fretgone\.\w+_case/.test(s)) return [{ reference: REF, owner_email: OWNER, board_email: OWNER, stage, facts: {}, due: '2026-12-30' }];
    if (/update fretgone\.public_records_case set facts/.test(s)) return [];
    throw new Error(s);
  };
  db.json = (x) => x;
  return { db, funnel, asked, due: () => funnel.filter((r) => r.flow === 'due_step') };
}
const ran = [], sent = [];
const step = (d) => ran.push(d);
const mail = (over = {}) => ({ reference: REF, code: 'AC', owner: OWNER, sender: BOARD, body: 'We meet on January 5.\n> Please correct my account.', signed: true, step, ...over });

// 接上：记一条待办，带原信和对方这次写的话；同一封不接两遍，换一封照接。
let w = world();
assert.equal(await replyBack(w.db, mail()), true);
assert.equal(w.due()[0].step, 'web:v1');
const detail = JSON.parse(w.due()[0].detail);
assert.match(detail.letter, /Please correct my account/);
assert.equal(detail.reply, 'board@example.org wrote:\nWe meet on January 5.');
assert.equal(await replyBack(w.db, mail()), false);
assert.equal(await replyBack(w.db, mail({ body: 'We moved it to January 9.' })), true);
assert.equal(w.due().length, 2);
assert.equal(ran.length, 2);

// 没核验、不是收信人、自动回复、业主自己：不接。
for (const over of [{ signed: false }, { sender: OTHER }, { body: 'Out of office until Monday.' }, { sender: OWNER }]) {
  w = world();
  assert.equal(await replyBack(w.db, mail(over)), false, JSON.stringify(over));
  assert.equal(w.due().length, 0);
}
// 同一公司域名的同事接手回的也接；公共邮箱的不接。
w = world();
assert.equal(await replyBack(w.db, mail({ sender: 'clerk@example.org', from: 'Kim Lee <clerk@example.org>' })), true);
assert.equal(JSON.parse(w.due()[0].detail).reply, 'Kim Lee (clerk@example.org) wrote:\nWe meet on January 5.');
assert.match(JSON.parse(w.due()[0].detail).letter, /Please correct my account/);
w = world();
assert.equal(await replyBack(w.db, mail({ sender: 'clerk@gmail.com' })), false);
// 找不到对话：不接。
w = world({ tapped: false });
assert.equal(await replyBack(w.db, mail()), false);
assert.equal(w.due().length, 0);

// 四个功能各走一遍；都不因为对方回信另发固定邮件。
const deps = (db, signed = true) => ({ db, signed, relay: replyBack, step, sendPlain: async (to, m) => sent.push(m), replyText: (b) => b, mailbox: US });
const reply = 'We received it and will answer by Friday.';
w = world();
await handleAccountDisputeMail({ ref: REF, subject: `Re: Account dispute — Tennessee HOA [FG-AC-${REF}]`, body: reply, sender: BOARD }, deps(w.db));
assert.equal(w.due().length, 1, 'account');
w = world();
await handlePublicRecordsMail({ ...deps(w.db), send: async (to, m) => sent.push(m), subject: `Re: x [FG-PR-${REF}]`, body: reply, sender: BOARD });
assert.equal(w.due().length, 1, 'public records');
w = world({ stage: 'open' });
assert.equal(await handleRecordsReplyMail({ ...deps(w.db), send: async (to, m) => sent.push(m), subject: `Re: x [FG-BR-${REF}]`, body: reply, sender: BOARD }), true);
assert.equal(w.due().length, 1, 'records reply');
w = world();
assert.equal(await fineReplyBack(w.db, mail()), true);
assert.equal(w.due().length, 1, 'fine');
assert.equal(sent.length, 0);

// 业主停掉的个案不再接；没核验的回信连查都不查。
w = world({ stage: 'closed' });
assert.equal(await fineReplyBack(w.db, mail()), true);
assert.equal(w.due().length, 0);
w = world();
assert.equal(await fineReplyBack(w.db, mail({ signed: false })), false);
assert.equal(w.asked.length, 0);
// 到期那天：对方本人回过的，不说“没答复”。
const letterRow = { sender: OWNER, recipients: [BOARD, US], body: 'Please correct my account.', received_at: '2026-12-01T18:00:00Z' };
function due({ replies = [], taken = false } = {}) {
  const out = [], events = [];
  const sql = async (q, ...v) => {
    const s = q.join('?');
    if (/update fretgone\.account_dispute_case/.test(s)) return [{ reference: REF, owner_email: OWNER, state: 'Tennessee', kind: 'hoa', problems: ['fees'], letter_sent_on: '2026-12-01' }];
    if (/gmail_inbound_email/.test(s)) return [letterRow, ...replies];
    if (/step='reply_ai'/.test(s)) return taken ? [{ seen: 1 }] : [];
    if (/insert into fretgone\.funnel_event/.test(s)) { events.push(s); return []; }
    throw new Error(s);
  };
  return { out, events, run: () => accountDisputeClock({ sql, sendPlain: async (to, m) => out.push({ to, ...m }), heard: heardFrom, heardMail: heardEmail }) };
}
const answer = { sender: `Board <${BOARD}>`, recipients: [US], body: 'We are looking into it.', received_at: '2026-12-05T02:00:00Z' };
let d = due();
await d.run();
assert.match(d.out[0].subject, /No answer|follow-up/i);
d = due({ replies: [answer] });
await d.run();
assert.match(d.out[0].subject, /They wrote back on 2026-12-04/);
assert.doesNotMatch(d.out[0].body, /no (written )?answer|looking into it/i);
d = due({ replies: [answer], taken: true });
await d.run();
assert.equal(d.out.length, 0);
assert.equal(d.events.length, 0);
// 自动回复、外人来信不算回过。
d = due({ replies: [{ ...answer, body: 'Out of office.' }, { ...answer, sender: OTHER }] });
await d.run();
assert.doesNotMatch(d.out[0].subject, /wrote back/);
assert.match(heardEmail('FN', REF, '2026-12-01', '2026-12-04').body, /HEARING/);
console.log('ok: reply-back');
