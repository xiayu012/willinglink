import assert from 'node:assert/strict';
import { bindStarter, tellAnswers, tellStarter } from './starter-talk.mjs';

// 内存里的 funnel_event，只认本模块和 replyStep 用到的那几句。
const rows = [];
const db = (first, ...v) => {
  if (!first.raw) return first;
  const q = first.join('?');
  const where = (f) => Promise.resolve(rows.filter(f));
  if (q.startsWith('select 1 as seen from fretgone.funnel_event where flow in')) return where((r) => v[0].includes(r.flow) && r.step === v[1]);
  if (q.includes("where flow='letter_ref'")) return where((r) => r.flow === 'letter_ref' && r.ref === v[0] && r.vid);
  if (q.includes("step='reply_ai' and ref=")) return where((r) => r.step === 'reply_ai' && r.ref === v[0]);
  if (q.includes("step in ('bound', 'opened')")) return where((r) => r.flow === 'starter_talk' && r.ref === v[0] && r.detail === v[1]);
  if (q.includes("flow = 'starter_talk'")) return where((r) => r.flow === 'starter_talk' && r.ref === v[0] && r.detail === v[1]);
  if (q.includes("values ('letter_ref'")) rows.push({ flow: 'letter_ref', step: 'tap', ref: v[0], vid: v[1] });
  else if (q.includes("values ('escalation', 'reply_ai'")) rows.push({ flow: 'escalation', step: 'reply_ai', ref: v[0], detail: v[1] });
  else if (q.includes("values ('starter_talk', 'bound'")) rows.push({ flow: 'starter_talk', step: 'bound', ref: v[0], detail: v[1] });
  else if (q.includes("values ('starter_talk'")) rows.push({ flow: 'starter_talk', step: 'answers', ref: v[0], detail: v[1] });
  else if (q.includes("values ('due_step'")) { rows.push({ flow: 'due_step', step: v[0], detail: v[1] }); return Promise.resolve([{ id: rows.length }]); }
  return Promise.resolve([]);
};
const c = { reference: 'abcdef1234', letter: 'Please answer.' };
const steps = [];
const step = (due) => steps.push(due);

// 找不到对话：照旧。
assert.equal(await tellStarter(db, c, 'a@example.com', 'Yes', step), false);
// 浏览器没有对话底稿：不记。
assert.equal(await bindStarter(db, c.reference, 'vid-none-1', 's@example.com'), false);
rows.push({ flow: 'trial_state_live', step: 'web:vid-one-1' }, { flow: 'trial_state_live', step: 'web:vid-two-2' });
assert.equal(await bindStarter(db, c.reference, 'vid-one-1', 's@example.com'), true);
// 后来的点击不能改认。
assert.equal(await bindStarter(db, c.reference, 'vid-two-2', 's@example.com'), false);
assert.equal(await tellStarter(db, c, 'a@example.com', 'Yes', step), true);
// 别人从网页端记的点击，没有服务器那一条，不认。
rows.push({ flow: 'letter_ref', ref: 'zzzzzz9999', vid: 'vid-two-2' });
assert.equal(await tellStarter(db, { reference: 'zzzzzz9999', letter: 'x' }, 'a@example.com', 'Yes', step), false);
assert.equal(await tellStarter(db, c, 'a@example.com', 'Yes', step), false);
assert.equal(await tellAnswers(db, { ...c, answers: 'Yes: 3' }, 'done', step), true);
assert.equal(await tellAnswers(db, { ...c, answers: 'Yes: 3' }, 'done', step), false);
assert.equal(steps.length, 2);
assert.equal(steps[0].vid, 'vid-one-1');
console.log('starter-talk ok');
