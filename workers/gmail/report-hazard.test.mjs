import assert from 'node:assert/strict';
import { fireMarshal, HAZARD_STATES, hazardOffice } from './hazard-offices.mjs';
import { JURISDICTIONS, SWEEPS } from './law-sweeps.mjs';
import { MOLD_LAW } from './mold-law.mjs';
import { OPERATOR_LAW } from './operator-law.mjs';
import { byEmail, handleHazardMail, hazardClock, hazardCommand, hazardEmail, hazardFiledMail, hazardLetter, hazardReference, hazardRoute, hazardSubject, hazardUpMail, HAZARDS, noMoldRule, parseHazard } from './report-hazard.mjs';

// 名单：56 个辖区，水和污水都有部门；每个部门至少给一条能联系上的路。
assert.deepEqual([...HAZARD_STATES].sort(), [...JURISDICTIONS].sort());
for (const state of JURISDICTIONS) for (const kind of ['water', 'sewage']) {
  const o = hazardOffice(state, kind);
  assert.ok(o && o.name && /^https:\/\//.test(o.url), `${state} ${kind}`);
  for (const n of [o.tel, o.urgent]) if (n) assert.match(n, /^(1-)?\d{3}-\d{3}-\d{4}$/, `${state} ${kind} ${n}`);
  if (o.email) assert.match(o.email, /^[^@\s]+@[^@\s]+\.(gov|us|org)$/, `${state} ${o.email}`);
}
assert.equal(JURISDICTIONS.filter((s) => !fireMarshal(s)).length, 4); // 联邦名单上没有的四个属地
for (const s of JURISDICTIONS) for (const c of Object.values(OPERATOR_LAW[s] ?? {})) assert.doesNotMatch(c, /§§|undefined/);
for (const s of Object.keys(OPERATOR_LAW)) assert.ok(JURISDICTIONS.includes(s), s);

const NC = { state: 'North Carolina', kind: 'sewage', place: 'Ashe County', hoaName: 'Cedar Hollow POA', home: '4 Mill Road', what: 'The association let the wastewater operator go. The pumps ran without a break and burned out', since: 'May 7, 2026', runs: 'association', operator: 'gone', people: 'More than 100 people, most over 60', told: 'We wrote twice. The board blames lightning', name: 'Dana Holt' };
const letter = hazardLetter(NC);
assert.match(letter, /To the North Carolina DEQ, Water Quality Regional Operations:/);
assert.match(letter, /Problem: Sewage and wastewater\nPlace: 4 Mill Road, Ashe County\nCommunity: Cedar Hollow POA\nSystem run by: Cedar Hollow POA/);
assert.match(letter, /certified operator that N\.C\.G\.S\. 90A-44 calls for/);
assert.doesNotMatch(letter, /undefined|\[|\bFretGone\b|141\.202/);
assert.match(hazardLetter({ ...NC, kind: 'water' }), /safe to drink[\s\S]*24 hours/);
// 只填了州和哪类事，信也要通顺；56 个辖区每类事都走一遍（没有霉菌规定的地方不出信）。
for (const state of JURISDICTIONS) for (const kind of Object.keys(HAZARDS)) {
  const l = hazardLetter({ state, kind });
  if (noMoldRule({ state, kind })) {
    assert.equal(l, '', state);
    assert.equal(byEmail({ state, kind }), false);
    assert.equal(hazardEmail({ state, kind }), '');
    assert.equal(parseHazard(`State: ${state}\nProblem: Mold and damp`), null);
    continue;
  }
  assert.match(l, new RegExp(`State: ${state.replace(/\./g, '\\.')}`));
  assert.doesNotMatch(l, /undefined|null|NaN|  |To the the/, `${state} ${kind}`);
  assert.deepEqual({ ...parseHazard(l), facts: null }, { state, kind, facts: null });
}
assert.match(hazardLetter({ state: 'Texas' }), /^To the office in charge:/);
assert.equal(byEmail({ state: 'Texas', kind: '' }), false); // 没选哪类事，不给发信按钮
assert.equal(hazardLetter({ state: 'Ontario' }), '');

// 收件人：有邮箱的填好；只有表格的不给发信按钮；消防和建筑归当地。
assert.equal(hazardEmail({ state: 'Texas', kind: 'water' }), 'complaint@tceq.texas.gov');
assert.equal(byEmail({ state: 'Illinois', kind: 'water' }), false);
assert.equal(byEmail({ state: 'Illinois', kind: 'fire' }), true);
assert.equal(byEmail({ state: 'North Carolina', kind: 'sewage' }), true); // 只给电话的：问到地址再发
assert.match(hazardRoute({ state: 'Illinois', kind: 'fire', place: 'Peoria' }).office.name, /^Peoria fire marshal$/);
assert.equal(hazardReference(hazardSubject(NC, 'abc12345')), 'abc12345');

// 霉菌、潮湿：引的是那个州的条文，请检查员找水源，不替他断定责任
const moldSweep = SWEEPS.find((s) => s.topic.includes('mold-law.mjs'));
assert.deepEqual(Object.keys(MOLD_LAW).sort(), JURISDICTIONS.filter((s) => moldSweep.where[s].has).sort());
for (const [s, m] of Object.entries(MOLD_LAW)) {
  assert.ok(JURISDICTIONS.includes(s) && (m.office || m.state) && !m.cite.includes('§'), s);
  const c = { state: s, kind: 'mold', facts: { place: 'Salem' }, date: '2026-12-23', due: '2027-01-07', reference: 'abc12345' };
  assert.doesNotMatch(hazardUpMail(c).body, /undefined|building department/, s);
}
const CA = hazardLetter({ state: 'California', kind: 'mold', place: 'Long Beach', what: 'Black mold on the end wall for over a year, worse in winter', told: 'It said to open a window after showers' });
assert.match(CA, /^To the Long Beach code enforcement office:/);
assert.match(CA, /17920\.3[\s\S]*where the water comes from[\s\S]*sprinklers/);
assert.match(hazardLetter({ state: 'Massachusetts', kind: 'mold', place: 'Salem' }), /^To the Salem board of health:/);
assert.equal(hazardEmail({ state: 'New Jersey', kind: 'mold' }), 'BHIInspections@dca.nj.gov');
assert.equal(hazardLetter({ state: 'Texas', kind: 'mold' }), '');

assert.equal(hazardCommand('Number: 2026-118').number, '2026-118');
assert.equal(hazardCommand('NUMBER WQ-77\n> number 1').number, 'WQ-77');
assert.equal(hazardCommand('Nothing so far').kind, 'nothing');
assert.equal(hazardCommand('They came out today').kind, 'answered');

const T = new Map();
const events = [];
const db = async (q, ...v) => {
  const s = q.join('?').replace(/\s+/g, ' ').trim();
  if (/^select .* where reference=/.test(s)) return T.has(v[0]) ? [{ ...T.get(v[0]) }] : [];
  if (/^select/.test(s)) return [...T.values()].filter((c) => c.stage !== 'closed' && c.next_on && c.next_on <= v[0]).map((c) => ({ ...c }));
  if (/insert into fretgone\.hazard_report/.test(s)) { const [reference, owner_email, state, kind, facts, date, due, next_step, next_on] = v; T.set(reference, { reference, owner_email, state, kind, facts, date, due, next_step, next_on, stage: 'open' }); return []; }
  if (/set stage=/.test(s)) { Object.assign(T.get(v[4]), { stage: v[0], facts: v[1], next_step: v[2], next_on: v[3] }); return []; }
  if (/set facts=/.test(s)) { T.get(v[1]).facts = v[0]; return []; }
  if (/set next_step=/.test(s)) { const c = T.get(v[2]); if (c.next_step !== v[3]) return []; Object.assign(c, { next_step: v[0], next_on: v[1] }); return [{ reference: c.reference }]; }
  if (/funnel_event/.test(s)) { events.push(v[0]); return []; }
  throw new Error(s);
};
db.json = (x) => x;
const out = [];
const send = async (to, m) => { out.push({ to, ...m }); };
const subject = hazardSubject(NC, 'abc12345');
const say = (body, today, sender = 'dana@example.com', s = subject) => handleHazardMail({ db, send, subject: s, body, sender, today });

// 举报抄送给我们就开始计日子：2026-12-23 起 10 个工作日，跳过元旦
await say(letter, '2026-12-23');
const ack = out.pop();
assert.equal(ack.to, 'dana@example.com');
assert.match(ack.body, /our request, not a legal deadline/);
const { due } = T.get('abc12345');
assert.ok(due >= '2027-01-06' && due <= '2027-01-08', due);
await say('We received your complaint.', '2026-12-24', 'inspector@deq.nc.gov'); // 部门的回信不当成本人的话
assert.equal(out.length, 0);
await hazardClock({ db, send, today: '2027-01-02' });
assert.match(out.pop().subject, /Do you have a report number/);
await hazardClock({ db, send, today: '2027-01-02' });
assert.equal(out.length, 0); // 不重复
await say('NUMBER WQ-77', '2027-01-02');
assert.match(out.pop().subject, /Saved: WQ-77/);
await say('NOTHING', '2027-01-04'); // 没到日子：给电话，不先升级
assert.match(out.pop().body, /919-707-9129/);
await hazardClock({ db, send, today: due });
assert.match(out.pop().subject, /Did they answer/);
await say('NOTHING', due);
const up = out.pop();
assert.match(up.body, /report number WQ-77[\s\S]*public records law[\s\S]*echo\.epa\.gov/);
assert.equal(T.get('abc12345').stage, 'up');
await hazardClock({ db, send, today: '2027-02-10' });
assert.match(out.pop().subject, /Is it fixed/);
await hazardClock({ db, send, today: '2027-04-10' });
assert.equal(out.length, 0); // 问过就停，不一直催
await say('FIXED', '2027-04-11');
assert.match(out.pop().subject, /Good/);
assert.equal(T.get('abc12345').stage, 'closed');

// 只收表格的部门：他交完把日期发来；奥克拉荷马自己写明 7 天内回信
const f = hazardFiledMail('zzz99999', { state: 'Oklahoma', kind: 'water', place: 'Tulsa' }, 'December 22, 2026', 'C-9');
await say(f.body, '2026-12-23', 'lee@example.com', f.subject);
assert.match(out.pop().body, /within 7 days[\s\S]*December 29, 2026[\s\S]*Report number: C-9/);
assert.equal(T.get('zzz99999').next_step, 'answer'); // 已经有编号，不再问编号
await say('ANSWERED', '2026-12-26', 'lee@example.com', f.subject);
assert.match(out.pop().body, /copy of the inspection report/);
// 消防没人理：上一级是州消防局
const g = hazardFiledMail('yyy88888', { state: 'Oregon', kind: 'fire', place: 'Salem' }, 'December 1, 2026');
await say(g.body, '2026-12-23', 'lee@example.com', g.subject);
out.length = 0;
await say('no answer', '2026-12-23', 'lee@example.com', g.subject);
assert.match(out.pop().body, /Oregon State Fire Marshal at 503-378-3473/);
// 回 DONE：马上停，之后不再提醒，也不再回他
const h = hazardFiledMail('xxx77777', { state: 'California', kind: 'mold', place: 'Long Beach' }, 'December 22, 2026');
await say(h.body, '2026-12-23', 'lee@example.com', h.subject);
assert.equal(T.get('xxx77777').next_step, 'number');
out.length = 0;
await say('DONE', '2026-12-24', 'lee@example.com', h.subject);
assert.equal(out.length, 1);
assert.match(out[0].subject, /^Stopped/);
assert.match(out[0].body, /will not write to you about this again/);
assert.equal(events.at(-1), 'done');
const stopped = T.get('xxx77777');
assert.deepEqual([stopped.stage, stopped.next_step, stopped.next_on], ['closed', null, null]);
out.length = 0;
await hazardClock({ db, send, today: '2027-06-01' });
await say('thanks', '2027-06-01', 'lee@example.com', h.subject);
assert.equal(out.filter((m) => m.subject.includes('xxx77777')).length, 0);
out.length = 0;
await say('hello', '2026-12-23', 'x@example.com', 'Re: [FG-RH-qqq11111]');
assert.equal(out.length, 0);
assert.equal(await handleHazardMail({ db, send, subject: 'Hello', body: 'x', sender: 'a@b.c' }), false);
console.log('report-hazard ok');

// 泳池归当地卫生部门，不归饮用水部门（1mtrstn）
{
  const p = { state: 'Arizona', kind: 'pool', place: 'Maple community pool', what: 'chlorine far below the required level', name: 'Pat' };
  const { hazardLetter, hazardRoute, parseHazard, hazardFiledMail } = await import('./report-hazard.mjs');
  assert.match(hazardRoute(p).office.name, /health department/);
  const out = hazardLetter(p);
  assert.match(out, /health department:[\s\S]*Problem: Swimming pool safety[\s\S]*may stay open/);
  assert.doesNotMatch(out, /drink|40 C\.F\.R|operator|undefined/);
  assert.equal(parseHazard(hazardFiledMail('abc123', p, '2026-12-23').body)?.kind, 'pool');
}

// 回执接回原对话：点过按钮的浏览器收到一行固定话；没点过的不写。
{
  const { filingReceipt } = await import('./filing-receipt.mjs');
  const rows = [];
  const fake = (tap) => async (q, ...v) => (q[0].trim().startsWith('select vid') ? (tap ? [tap] : []) : (rows.push(v), []));
  const words = { en: 'en words', zh: '中文' };
  assert.equal(await filingReceipt(fake(null), 'abc12345', words), false);
  assert.equal(rows.length, 0);
  assert.equal(await filingReceipt(fake({ vid: 'v1', detail: 'zh' }), 'abc12345', words), true);
  assert.deepEqual(rows[0].slice(0, 2), ['web:v1', '中文']);
  console.log('filing receipt ok');
}
