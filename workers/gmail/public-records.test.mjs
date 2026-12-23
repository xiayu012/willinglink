import assert from 'node:assert/strict';
import { JURISDICTIONS } from './law-sweeps.mjs';
import { addWorkingDays, answerBy, appealBy, appealLetter, askedAck, checkMail, factsOfLetter, federalHolidays, feeMail, gotMail, handlePublicRecordsMail, lateMail, publicRecordsClock, publicRecordsCommand, publicRecordsLetter, publicRecordsNote, publicRecordsReference, publicRecordsStartMail, publicRecordsSubject, RECORDS_STAGES, RECORDS_STATES, stateOfLetter } from './public-records.mjs';
import { RECORDS_LAW } from './public-records-rules.mjs';

assert.deepEqual([...RECORDS_STATES].sort(), [...JURISDICTIONS].sort());

// 日子：不算收到那天，跳过周末和联邦假日
assert.ok(federalHolidays(2026).includes('2026-11-26') && federalHolidays(2026).includes('2026-07-03') && federalHolidays(2026).includes('2026-05-25'));
assert.equal(addWorkingDays('2026-12-23', 2), '2026-12-28'); // 圣诞和周末不算
assert.equal(addWorkingDays('2021-12-30', 1), '2022-01-03'); // 2022 年元旦的补假在 2021-12-31
assert.deepEqual(answerBy('Virginia', '2026-12-01'), { due: '2026-12-08', fixed: true });
assert.deepEqual(answerBy('Virginia', '2026-12-05'), { due: '2026-12-14', fixed: true }); // 周六发，周一算收到
assert.deepEqual(answerBy('California', '2026-12-01'), { due: '2026-12-11', fixed: true });
assert.equal(answerBy('Florida', '2026-12-01').fixed, false);
assert.equal(appealBy('Pennsylvania', '2026-12-08'), '2026-12-30');
assert.equal(appealBy('Florida', '2026-12-08'), null);

const P = { state: 'Virginia', office: 'Fairfax County Fire Marshal', property: 'Oak Court Condominium, 12 Oak St, Fairfax', need: ['orders', 'fees'], which: 'The fire watch order of November 3', voteDate: 'January 20, 2027', resident: true, name: 'Dana Holt', home: '12 Oak St #4', phone: '555-0100' };
const first = publicRecordsLetter({ ...P, stage: 'first' });
assert.match(first, /1\. The fire watch order of November 3\.\n2\. Every order[\s\S]*3\. Every invoice/);
assert.match(first, /citizen and resident of Virginia/);
assert.doesNotMatch(publicRecordsLetter({ ...P, resident: false }), /citizen/); // 没说就不替他说
assert.doesNotMatch(publicRecordsLetter({ ...P, state: 'Texas' }), /citizen|resident of/); // 不要求身份的州不提
assert.match(publicRecordsNote({ ...P, resident: false }), /gives this right to citizens/);

// 每个辖区、每种信、每封跟进：认得出是哪个州，没有漏填的词、方括号、长横，给政府的信里不提我们
for (const state of RECORDS_STATES) for (const full of [P, {}]) {
  const p = { ...full, state };
  for (const stage of Object.keys(RECORDS_STAGES)) {
    const t = publicRecordsLetter({ ...p, stage, sent: full === P ? 'December 1, 2026' : '', due: full === P ? 'December 8, 2026' : '' });
    assert.ok(t.length > 300, `${state} ${stage}`);
    assert.doesNotMatch(t, /undefined|null|NaN|\[|\]|—|FretGone|\.\.|  | ,|\(\)/, `${state} ${stage}`);
    if (state !== 'American Samoa' || stage === 'first') assert.equal(stateOfLetter(t.replace(/(.{60}\S*) /g, '$1\n')), state, `${state} ${stage}`);
  }
  for (const silent of [true, false]) assert.doesNotMatch(appealLetter({ ...p, silent, reminded: silent }), /undefined|null|\[|\]|—|\.\./);
  const c = { reference: 'abc12345', state, recipients: [], facts: full === P ? factsOfLetter(publicRecordsLetter(p)) : {}, sent: '2026-12-01', due: '2026-12-08', stage: 'late' };
  for (const m of [askedAck(c, !!RECORDS_LAW[state].days), lateMail(c, !!RECORDS_LAW[state].days), feeMail(c, '$850'), gotMail(c), checkMail(c)]) assert.doesNotMatch(m.body, /undefined|null|NaN|—/, `${state} ${m.subject}`);
}

// 折过行、带 > 的信也能取回清单和落款
const wrapped = first.replace(/(.{60}\S*) /g, '$1\n');
const f = factsOfLetter(wrapped);
assert.equal(f.office, 'Fairfax County Fire Marshal');
assert.equal(f.items.length, 3);
assert.match(f.items[1], /relies on\.$/);
assert.deepEqual([f.name, f.home, f.phone], ['Dana Holt', '12 Oak St #4', '555-0100']);
// 邮箱自动加的签名档不当成地址电话
const noPhone = publicRecordsLetter({ ...P, phone: '' });
for (const tail of ['\n\n--\nSent via AgentMail', '\n--\nDana', '\n\nSent from my iPhone', '']) assert.deepEqual([factsOfLetter(noPhone + tail).name, factsOfLetter(noPhone + tail).home, factsOfLetter(noPhone + tail).phone], ['Dana Holt', '12 Oak St #4', '']);
assert.equal(factsOfLetter(noPhone.replace('Sincerely,\n', 'Sincerely,\n\n')).name, 'Dana Holt');
assert.equal(factsOfLetter('Sincerely,').name, '');

for (const [t, kind] of [['GOT THEM', 'got'], ['Refused: open investigation', 'refused'], ['fee $850', 'fee'], ['No reply', 'noreply'], ['EXTENDED January 20, 2027', 'extended'], ['> DONE\nhello', 'other'], ['done', 'done']]) assert.equal(publicRecordsCommand(t).kind, kind, t);
assert.equal(publicRecordsCommand('Refused: open investigation').rest, 'open investigation');

// 走一遍。假数据库只认这几句。
const T = new Map();
const db = async (q, ...v) => {
  const s = q.join('?');
  if (/^select .* where reference=/.test(s)) return T.has(v[0]) ? [structuredClone(T.get(v[0]))] : [];
  if (/^select/.test(s)) return [...T.values()].filter((c) => c.stage !== 'closed' && c.next_on && c.next_on <= v[0]).map((c) => structuredClone(c));
  if (/insert into fretgone\.public_records_case/.test(s)) { const [reference, owner_email, state, recipients, facts, sent, due, stage, next_step, next_on] = v; T.set(reference, { reference, owner_email, state, recipients, facts, sent, due, stage, next_step, next_on }); return []; }
  if (/set facts=/.test(s)) { T.get(v[1]).facts = v[0]; return []; }
  if (/returning reference/.test(s)) { const c = T.get(v[3]); if (c.next_step !== v[4]) return []; Object.assign(c, { stage: v[0], next_step: v[1], next_on: v[2] }); return [{ reference: c.reference }]; }
  if (/set stage=/.test(s)) { Object.assign(T.get(v[4]), { stage: v[0], next_step: v[1], next_on: v[2], due: v[3] }); return []; }
  if (/funnel_event/.test(s)) return [];
  throw new Error(s);
};
db.json = (x) => x;
db.array = (x) => x;
const out = [];
const send = async (to, m) => { out.push({ to, ...m }); };
const US = 'contact@fretgone.com';
const FIRE = 'records@fire.example.gov';
const subject = publicRecordsSubject('Virginia', 'first', 'abc12345');
assert.equal(publicRecordsReference(`Re: ${subject}`), 'abc12345');
const say = (body, today, { sender = 'dana@example.com', subj = subject, recipients = [US] } = {}) => handlePublicRecordsMail({ db, send, subject: subj, body, sender, recipients, today });

await say(wrapped, '2026-12-01', { recipients: [FIRE, US] });
let m = out.pop();
assert.equal(m.to, 'dana@example.com'); // 只回本人，绝不回给政府
assert.match(m.subject, /They have until December 8, 2026/);
assert.deepEqual(T.get('abc12345').recipients, [FIRE]);
await publicRecordsClock({ db, send, today: '2026-12-08' });
assert.equal(out.length, 0);
await say('No reply', '2026-12-08');
assert.match(out.pop().subject, /Not yet/); // 最后一天还没过
await say('We received your request.', '2026-12-04', { sender: FIRE, recipients: ['dana@example.com', US] });
assert.equal(out.length, 0);
await say('REFUSED', '2026-12-04', { sender: 'stranger@example.com' });
assert.equal(T.get('abc12345').stage, 'asked'); // 别人改不了进度
await publicRecordsClock({ db, send, today: '2026-12-09' });
m = out.pop();
assert.match(m.subject, /Time is up for Fairfax County Fire Marshal/);
assert.match(m.body, /wrote on this thread on December 4, 2026|stranger@example\.com wrote/);
assert.match(m.body, /mailto:records@fire\.example\.gov\?cc=contact%40fretgone\.com/);
assert.match(m.body, /failure to respond is deemed a denial/);
await publicRecordsClock({ db, send, today: '2026-12-09' });
assert.equal(out.length, 0); // 不重复
// 他照着发了催复信，抄送回来：不插嘴，从那天再等 7 天
await say(publicRecordsLetter({ ...P, stage: 'late', sent: 'December 1, 2026' }), '2026-12-11', { subj: publicRecordsSubject('Virginia', 'late', 'abc12345'), recipients: [FIRE, US] });
assert.equal(out.length, 0);
assert.equal(T.get('abc12345').next_on, '2026-12-18');
await say('Thanks, can you call me?', '2026-12-12', { recipients: [FIRE, US] }); // 他跟部门说话
assert.equal(out.length, 0);
await publicRecordsClock({ db, send, today: '2026-12-18' });
m = out.pop();
assert.match(m.subject, /last letter before court/);
assert.match(m.body, /I wrote again and still have none/);
await say('GOT THEM', '2026-12-20');
assert.match(out.pop().body, /last day to appeal/);
assert.equal(T.get('abc12345').stage, 'closed');
await publicRecordsClock({ db, send, today: '2027-02-01' });
assert.equal(out.length, 0);

// 网页表格提交；伊利诺伊被拒后去公共查阅顾问，60 天，不替他填收件人
const start = publicRecordsStartMail('zzz99999', 'Illinois', 'December 1, 2026', publicRecordsLetter({ ...P, state: 'Illinois' }));
await say(start.body, '2026-12-02', { subj: start.subject });
assert.match(out.pop().subject, /until December 8, 2026/);
assert.equal(T.get('zzz99999').facts.items.length, 3);
await say('REFUSED they say it is under investigation', '2026-12-04', { subj: start.subject });
m = out.pop();
assert.match(m.subject, /Public Access Counselor/);
assert.match(m.body, /Send it by February 2, 2027[\s\S]*mailto:\?cc=[\s\S]*The answer I got: they say it is under investigation\./);
await say('FEE $850', '2026-12-05', { subj: start.subject });
assert.match(out.pop().body, /Your office wants \$850 for it/);
await say('EXTENDED January 15, 2027', '2026-12-06', { subj: start.subject });
out.length = 0;
assert.equal(T.get('zzz99999').next_on, '2027-01-19'); // 1 月 18 日是假日
// 认不出州：请他重发，不建案
await say('hello there', '2026-12-02', { subj: 'Public records request [FG-PR-nnn11111]' });
assert.match(out.pop().subject, /could not read/);
assert.ok(!T.has('nnn11111'));
assert.equal(await handlePublicRecordsMail({ db, send, subject: 'Hello', body: 'x', sender: 'a@b.c' }), false);
console.log('public-records ok');
