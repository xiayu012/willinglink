import assert from 'node:assert/strict';
import { escalationClock, replyStep } from './escalation.mjs';
import { askDueStep, retryDueSteps } from './due-step-call.mjs';

process.env.FEATURE_PIPELINE_SECRET = 'test-secret';
const draft = { key: 'email:me@home.example', email: 'me@home.example', subject: 'Fence', case: 'abc123def' };
function fake({ taps = [] } = {}) {
  const due = [];
  const db = async (strings, ...v) => {
    const q = strings.join('?');
    if (q.includes("flow='hand_letter' and step='sent'")) return v[0].includes(draft.case) ? [{ detail: JSON.stringify(draft) }] : [];
    if (q.includes("flow='letter_ref'")) return taps;
    if (q.includes("flow = 'hand_letter_case'")) return [{ detail: draft.email }];
    if (q.includes('update fretgone.escalation_case')) return [{ reference: draft.case, owner_email: draft.email, recipients: ['board@hoa.example'], subject: 'Fence', letter: 'Please fix the fence.', sent_on: '2026-12-01', follow_due: '2026-12-15' }];
    if (q.includes("values ('due_step'")) { due.push({ step: v[0], ...JSON.parse(v[1]) }); return [{ id: due.length }]; }
    return [];
  };
  return { db, due };
}
const settle = () => new Promise((r) => setTimeout(r, 10));

// 回信：邮件对话里寄的信，记到寄件人的邮件键上；后来有人点过链接也不改认。
let x = fake({ taps: [{ vid: 'someone-else' }] });
const asked = [];
assert.equal(await replyStep(x.db, { reference: draft.case, letter: 'Please fix the fence.' }, 'board@hoa.example', 'We will look.', (d) => asked.push(d)), true);
assert.equal(x.due[0].step, draft.key);
assert.equal(x.due[0].thread, 'Fence');
assert.deepEqual(asked, [{ who: 'me@home.example', id: 1 }]);

// 到期：AI 那一步走成了就不发固定催办信，没走成才发。
for (const [said, mails] of [['Next letter is in your inbox.', 0], ['', 1]]) {
  x = fake();
  const sent = [];
  await escalationClock({ db: x.db, send: async (to) => sent.push(to), today: '2026-12-15', step: async () => said });
  await settle();
  assert.equal(x.due[0].step, draft.key);
  assert.equal(x.due[0].days, 14);
  assert.equal(sent.length, mails);
}

// 叫网站时带签过名的寄件地址；重试也认邮件键。
let init;
await askDueStep({ who: 'me@home.example', id: 3, request: async (_, i) => { init = i; return new Response('{"t":"done","text":"ok"}'); } });
const body = JSON.parse(init.body);
assert.equal(body.who, 'me@home.example');
assert.match(body.whoSig, /^[0-9a-f]{24}$/);
assert.equal(init.headers.cookie, 'fg_team=1');
const retried = [];
await retryDueSteps({ sql: async () => [{ step: 'email:me@home.example', ref: '4' }], step: async (d) => retried.push(d) });
assert.deepEqual(retried, [{ who: 'me@home.example', id: 4 }]);
console.log('mail follow-up ok');
