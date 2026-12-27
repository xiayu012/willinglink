import assert from 'node:assert/strict';
import { handleSpecialMeetingMail, specialMeetingClock } from './special-meeting.mjs';

const ref = 'ab12cd34';
const petition = { reference: ref, organizer_email: 'dana@example.com', organizer_name: 'Dana', state: 'California', kind: 'hoa', community: 'Lakeview', homes: 20, items: ['Fix the gate'], bylaws_pct: null, stage: 'collecting', notified_at: null, mode: 'meeting', board_sent_on: '2026-11-01' };
let rows, sigs, late;
const db = Object.assign((first, ...v) => {
  if (!first?.raw) return first;
  const q = first.join('?');
  const found = (f) => Promise.resolve(rows.filter(f));
  const ok = Promise.resolve([]);
  if (q.includes("where flow='letter_ref'")) return found((r) => r.flow === 'letter_ref' && r.ref === v[0]);
  if (q.includes('where flow in')) return found((r) => v[0].includes(r.flow) && r.step === v[1]);
  if (q.includes("step='opened'")) return found((r) => r.step === 'opened' && r.ref === v[0] && r.detail === v[1]);
  if (q.includes("step='board'")) return found((r) => r.step === 'board' && r.ref === v[0] && r.detail === v[1]);
  if (q.includes("step='reply_ai' and ref=")) return found((r) => r.step === 'reply_ai' && r.ref === v[0]);
  if (q.includes("step in ('bound', 'opened')")) return found((r) => r.flow === 'starter_talk' && r.ref === v[0] && r.detail === v[1]);
  if (q.includes("flow = 'starter_talk'")) return found((r) => r.step === 'answers' && r.ref === v[0] && r.detail === v[1]);
  if (q.includes("values ('starter_talk'")) { const step = q.match(/'starter_talk', '(\w+)'/)[1]; rows.push({ flow: 'starter_talk', step, ref: v[0], detail: v[1] }); return ok; }
  if (q.includes("values ('escalation', 'reply_ai'")) { rows.push({ flow: 'escalation', step: 'reply_ai', ref: v[0], detail: v[1] }); return ok; }
  if (q.includes("'ready', ")) { rows.push({ flow: 'special_meeting', step: 'ready', ref: v[0], detail: v[1] }); return ok; }
  if (q.includes('select step, detail')) return found((r) => r.step === 'ready' && r.ref === v[0]).then((x) => x.slice(-1));
  if (q.includes("values ('due_step'")) { rows.push({ flow: 'due_step', step: v[0], detail: v[1] }); return Promise.resolve([{ id: rows.length }]); }
  if (q.includes('insert into fretgone.special_meeting_petition')) return Promise.resolve([{ reference: ref }]);
  if (q.includes('select') && q.includes('from fretgone.special_meeting_petition where reference=')) return Promise.resolve([petition]);
  if (q.includes('insert into fretgone.special_meeting_signature')) { sigs = [...sigs.filter((s) => s.email !== v[1]), { email: v[1], name: v[2], home: v[3], home_key: v[4] }]; return ok; }
  if (q.includes('select name, home')) return Promise.resolve(sigs);
  if (q.includes("stage='followup_sent'")) return Promise.resolve(late.splice(0));
  return ok;
}, { array: (a) => a });
const sent = [];
const steps = [];
const deps = (signed) => ({ db, sendPlain: async (to, m) => { sent.push({ to, ...m }); }, replyText: (b) => b, mailbox: 'contact@fretgone.com', signed, step: (d) => steps.push(d) });
const open = (signed = true) => handleSpecialMeetingMail({ ref, subject: `Special meeting petition — California HOA [FG-SM-${ref}]`, body: 'Community name: Lakeview\nNumber of homes: 20', sender: 'dana@example.com' }, deps(signed));
const reply = (sender, body, signed = true) => handleSpecialMeetingMail({ ref, subject: `Re: [FG-SM-${ref}]`, body, sender }, deps(signed));
const reset = () => { rows = [{ flow: 'letter_ref', ref, vid: 'vid-dana-1' }, { flow: 'starter_talk', step: 'opened', ref, detail: 'vid-dana-1' }, { flow: 'trial_state_live', step: 'web:vid-dana-1' }]; sigs = []; late = []; sent.length = 0; steps.length = 0; };
const signature = 'Name: Kim Lee\nHome (address or unit): 4 Oak\n\nplease keep this private';

reset(); await open();
await reply('kim@example.com', signature);
await reply('kim@example.com', signature);
assert.equal(steps.length, 1);
const got = JSON.parse(rows.find((r) => r.flow === 'due_step').detail);
assert.equal(got.reply, 'Name: Kim Lee\nHome: 4 Oak');

// 回信人没核验过：不接。
await reply('pat@example.com', 'Name: Pat\nHome (address or unit): 5 Oak', false);
assert.equal(steps.length, 1);

// 投给董事会后，董事回到我们这里的话接回去，不再向他要签名。
await reply('dana@example.com', 'board@example.com');
await reply('dana@example.com', 'YES');
sent.length = 0;
await reply('board@example.com', 'We will call the meeting.');
assert.equal(steps.length, 2);
assert.equal(sent.length, 0);

// 董事会到期没动静：接回去，写好的跟进信照发。
late = [{ ...petition }]; sent.length = 0;
await specialMeetingClock({ sql: db, sendPlain: deps().sendPlain, step: (d) => steps.push(d) });
assert.equal(steps.length, 3);
assert.equal(sent.length, 1);

// 找不到对话、或发起时还没有点击：照旧。后来冒出的点击也不认。
reset(); rows = []; await open();
rows.push({ flow: 'letter_ref', ref, vid: 'vid-other-1' }, { flow: 'trial_state_live', step: 'web:vid-other-1' });
await reply('kim@example.com', signature);
assert.equal(steps.length, 0);
assert.equal(sent.at(-1).to, 'kim@example.com');
console.log('special-meeting talk ok');
