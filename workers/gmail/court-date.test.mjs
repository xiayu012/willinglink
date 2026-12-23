import assert from 'node:assert/strict';
import { command, courtDateClock, handleCourtDateMail, nextStep, parseDate, stepMail, storedBody } from './court-date.mjs';

assert.equal(parseDate('January 20, 2027'), '2027-01-20');
assert.equal(parseDate('Sept 3rd 2027'), '2027-09-03');
assert.equal(parseDate('1/20/2027'), '2027-01-20');
assert.equal(parseDate('February 30, 2027'), null);
assert.equal(parseDate('January 20'), null);
assert.deepEqual(command('\n> old\nORDER January 20, 2030'), { kind: 'order', date: '2030-01-20' });
assert.equal(command('No order').kind, 'denied');
// 受害经过不入库
assert.equal(storedBody('He came with an axe on March 3'), '(not kept)');
assert.equal(storedBody('DATE January 20, 2027\nHe came with an axe'), 'DATE 2027-01-20');
assert.deepEqual(nextStep({ hearing: '2027-01-20' }, '2026-12-22'), { step: 'serve', on: '2027-01-12' });
assert.deepEqual(nextStep({ hearing: '2027-01-20', served: true }, '2027-01-13'), { step: 'ready', on: '2027-01-18' });
assert.deepEqual(nextStep({ hearing: '2027-01-20' }, '2027-01-19'), { step: 'after', on: '2027-01-21' });

const rows = new Map(); const out = [];
const db = async (s, ...v) => {
  const q = s.join('?').replace(/\s+/g, ' ').trim();
  if (q.startsWith('select reference, owner_email, stage')) return rows.has(v[0]) ? [{ ...rows.get(v[0]) }] : [];
  if (q.startsWith('insert into fretgone.court_date_case')) { const [reference, owner_email, hearing, served, next_step, next_on] = v; rows.set(reference, { reference, owner_email, hearing, served, stage: 'open', next_step, next_on }); return []; }
  if (q.startsWith('select reference, owner_email, served')) return [...rows.values()].filter((r) => r.next_on && r.next_on <= v[0] && r.stage !== 'closed').map((r) => ({ ...r }));
  if (q.includes('returning reference')) { const r = rows.get(v[2]); if (r.next_step !== v[3]) return []; r.next_step = v[0]; r.next_on = v[1]; return [{ reference: v[2] }]; }
  if (q.includes('set served=true')) { Object.assign(rows.get(v[2]), { served: true, next_step: v[0], next_on: v[1] }); return []; }
  if (q.includes("stage='ordered'")) { Object.assign(rows.get(v[2]), { stage: 'ordered', hearing: v[0], next_step: 'renew', next_on: v[1] }); return []; }
  if (q.includes("stage='closed'")) { Object.assign(rows.get(v[0]), { stage: 'closed', next_step: null, next_on: null }); return []; }
  if (q.startsWith('insert into fretgone.funnel_event')) return [];
  throw new Error(q);
};
const send = async (to, m) => { out.push({ to, ...m }); };
const say = (body, today, sender = 'dana@example.com') => handleCourtDateMail({ db, send, subject: 'Re: Court date [FG-CD-abc12345]', body, sender, today });
const tick = (today) => courtDateClock({ db, send, today });
await say('DATE January 20, 2027', '2026-12-22');
assert.match(out.at(-1).body, /January 15, 2027/);
await say('DONE', '2026-12-22', 'someone@else.com'); // 别人停不了
assert.equal(rows.get('abc12345').stage, 'open');
await tick('2027-01-11'); assert.equal(out.length, 1);
await tick('2027-01-12'); assert.match(out.at(-1).subject, /handed over/);
await tick('2027-01-12'); assert.equal(out.length, 2); // 不重复发
await tick('2027-01-16'); assert.match(out.at(-1).body, /CH-115/);
await say('SERVED', '2027-01-16'); assert.match(out.at(-1).body, /CH-200/);
await tick('2027-01-18'); assert.match(out.at(-1).subject, /what to bring/);
await tick('2027-01-21'); assert.match(out.at(-1).subject, /decide/);
await say('ORDER January 20, 2030', '2027-01-21'); assert.match(out.at(-1).body, /January 20, 2030/);
await tick('2029-10-22'); assert.doesNotMatch(out.at(-1).body, /CH-700/);
await tick('2029-10-23'); assert.match(out.at(-1).body, /CH-700/);
await say('He came back', '2029-10-24'); assert.match(out.at(-1).body, /911/);
await say('DONE', '2029-10-25'); assert.equal(rows.get('abc12345').stage, 'closed');
const n = out.length; await tick('2031-01-01'); assert.equal(out.length, n);
for (const m of out) assert.doesNotMatch(`${m.subject}${m.body}`, /undefined|NaN|harass(?!ment\.)|—/i, m.subject);
for (const s of ['serve', 'unserved', 'ready', 'after', 'renew']) assert.ok(stepMail('abc12345', s, '2027-01-20').body.length > 100);
// 答辩期限（编号 answ 开头）：同一张表，步子不同，FILED 结案；别人停不了，旧的开庭那套词不会混进来
{
  const from = out.length;
  const ans = (body, today, sender = 'lan@example.com') => handleCourtDateMail({ db, send, subject: 'Answer deadline [FG-CD-answabc12345]', body, sender, today });
  await ans('DATE December 30, 2026', '2026-12-31'); assert.match(out.at(-1).subject, /Which day is your answer due/);
  await ans('DATE January 15, 2027', '2026-12-31'); assert.match(out.at(-1).body, /January 15, 2027/);
  assert.equal(rows.get('answabc12345').next_on, '2027-01-05');
  await tick('2027-01-05'); assert.match(out.at(-1).subject, /Get your answer ready: due January 15, 2027/);
  await ans('SERVED', '2027-01-06'); assert.match(out.at(-1).body, /FILED/); assert.equal(rows.get('answabc12345').served, false);
  await tick('2027-01-12'); assert.match(out.at(-1).subject, /File it now/);
  await tick('2027-01-14'); assert.match(out.at(-1).subject, /Last call/);
  await tick('2027-01-16'); assert.match(out.at(-1).body, /default/);
  await ans('FILED', '2027-01-16', 'x@else.com'); assert.equal(rows.get('answabc12345').stage, 'open');
  await ans('FILED', '2027-01-16'); assert.equal(rows.get('answabc12345').stage, 'closed');
  assert.equal(storedBody('FILED today, my father is ill'), 'FILED');
  for (const m of out.slice(from)) assert.doesNotMatch(`${m.subject}${m.body}`, /undefined|NaN|harass|CH-\d|hearing is|—/i, m.subject);
}
console.log('court date tests passed');
