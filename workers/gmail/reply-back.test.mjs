import assert from 'node:assert/strict';
import { handleAccountDisputeMail } from './account-dispute.mjs';
import { handlePublicRecordsMail } from './public-records.mjs';
import { handleRecordsReplyMail } from './records-reply.mjs';
import { fineReplyBack, replyBack } from './reply-back.mjs';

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
assert.equal(detail.reply, 'We meet on January 5.');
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
console.log('ok: reply-back');
