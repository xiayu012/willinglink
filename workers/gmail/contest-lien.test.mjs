import assert from 'node:assert/strict';
import { handleLienMail, lastDay, lienBlanks, lienClock, lienCommand, lienNext, lienNotice, lienReference, lienStartMail, lienStepMail, noSuitMail, parseLienStart, suedMail } from './contest-lien.mjs';

const P = { state: 'Florida', condo: false, county: 'Hillsborough County', hoaName: 'Sandpiper Cove HOA, Inc.', hoaAddress: '1 Main St, Tampa, FL 33602', filedOn: 'July 29, 2026', book: '1234', page: '567', name: 'Dana Holt', home: '12 Sandpiper Way, Tampa, FL 33602' };
const flat = (x) => x.replace(/\s+/g, ' ');

// 佛州两种格式照抄法条，HOA 和公寓的用词不同
const fl = flat(lienNotice(P));
assert.match(fl, /NOTICE OF CONTEST OF LIEN/);
assert.match(fl, /You are notified that the undersigned contests the claim of lien filed by you on July 29, 2026, and recorded in Official Records Book 1234 at Page 567, of the public records of Hillsborough County, Florida, and that the time within which you may file suit to enforce your lien is limited to 90 days following the date of service of this notice\./);
assert.match(flat(lienNotice({ ...P, condo: true })), /limited to 90 days from the date of service/);
assert.match(flat(lienNotice({ ...P, state: 'Indiana' })), /§32-28-14-9.*one \(1\) year/);
assert.match(flat(lienNotice({ ...P, state: 'Indiana', condo: true })), /§32-28-3-10.*thirty \(30\) days/);
assert.equal(lienNotice({ ...P, state: 'Texas' }), '');
assert.match(lienNotice({ ...P, book: '', page: '', instrument: 'Instrument # 2026-0099' }), /recorded in Instrument No\. 2026-0099, of/);
assert.deepEqual(lienBlanks(P), []);
assert.equal(lienBlanks({ state: 'Florida' }).length, 7);

assert.equal(lastDay('Florida', false, '2026-12-23'), '2027-03-23');
assert.equal(lastDay('Indiana', false, '2028-02-29'), '2029-03-01');
assert.equal(lastDay('Indiana', true, '2026-12-23'), '2027-01-22');
assert.deepEqual(lienNext({ state: 'Florida', condo: false, due: '2027-03-23' }, '', '2026-12-23'), { step: 'near', on: '2027-02-21' });
assert.deepEqual(lienNext({ state: 'Florida', condo: false, due: '2027-03-23' }, 'near', '2027-02-21'), { step: 'after', on: '2027-03-28' });
assert.deepEqual(lienNext({ state: 'Florida', condo: false, due: '2026-01-01' }, '', '2026-12-23'), { step: 'after', on: '2026-12-24' });
assert.equal(lienNext({ state: 'Florida', condo: false, due: '2027-03-23' }, 'after', '2027-03-28'), null);

assert.deepEqual(lienCommand('SERVED January 20, 2027\nState: Florida'), { kind: 'served', date: '2027-01-20' });
assert.equal(lienCommand('No suit').kind, 'nosuit');
assert.equal(lienCommand('\n> SUED\nSued').kind, 'sued');
assert.equal(lienCommand('what now?').kind, 'other');
assert.equal(lienReference('Re: Lien deadline [FG-LN-abc12345]'), 'abc12345');

const start = lienStartMail('abc12345', P, 'December 23, 2026');
const parsed = parseLienStart(start.body.replace('Official Records Book 1234', 'Official Records\nBook 1234').replaceAll('\n', '\r\n'));
assert.deepEqual(parsed, { state: 'Florida', condo: false, facts: { hoa: 'Sandpiper Cove HOA, Inc', name: 'Dana Holt', home: P.home, county: 'Hillsborough', filed: 'July 29, 2026', lien: 'Official Records Book 1234 at Page 567' } });
assert.equal(parseLienStart('SERVED December 23, 2026\nState: Texas'), null);

// 每封信都没有漏填的词
const base = { reference: 'abc12345', served: '2026-12-23', due: '2027-03-23' };
for (const state of ['Florida', 'Indiana']) for (const condo of [false, true]) for (const facts of [parsed.facts, {}]) {
  const c = { ...base, state, condo, facts };
  for (const m of [lienStepMail(c, 'near'), lienStepMail(c, 'after'), noSuitMail(c), suedMail(c), { body: lienNotice({ state, condo }) }]) assert.doesNotMatch(m.body, /undefined|null|NaN|\[|—/);
}
assert.match(noSuitMail({ ...base, state: 'Indiana', facts: parsed.facts }).body, /under oath/);
assert.match(noSuitMail({ ...base, state: 'Florida', facts: parsed.facts }).body, /record a release of the lien within 14 days/);

// 走一遍：发日期、到期前、到期后、没起诉。假数据库只认这几句。
const T = new Map();
const events = [];
const db = async (q, ...v) => {
  const s = q.join('?');
  if (/^select reference, owner_email, state, condo, facts, stage/.test(s)) return T.has(v[0]) ? [{ ...T.get(v[0]) }] : [];
  if (/^select/.test(s)) return [...T.values()].filter((c) => c.stage === 'open' && c.next_on && c.next_on <= v[0]).map((c) => ({ ...c }));
  if (/insert into fretgone\.lien_contest_case/.test(s)) { const [reference, owner_email, state, condo, facts, served, due, next_step, next_on] = v; T.set(reference, { reference, owner_email, state, condo, facts, served, due, next_step, next_on, stage: 'open' }); return []; }
  if (/set stage='closed'/.test(s)) { Object.assign(T.get(v[0]), { stage: 'closed', next_step: null, next_on: null }); return []; }
  if (/set next_step=/.test(s)) { const c = T.get(v[2]); if (c.next_step !== v[3]) return []; Object.assign(c, { next_step: v[0], next_on: v[1] }); return [{ reference: c.reference }]; }
  if (/funnel_event/.test(s)) { events.push(v[0]); return []; }
  throw new Error(s);
};
db.json = (x) => x;
const out = [];
const send = async (to, m) => { out.push({ to, ...m }); };
const say = (body, today, sender = 'dana@example.com') => handleLienMail({ db, send, subject: start.subject, body, sender, today });

await say(start.body, '2026-12-22');
assert.match(out.pop().subject, /Which day was it/); // 还没到的日子不收
assert.equal(T.size, 0);
await say(start.body, '2026-12-23');
assert.match(out.pop().subject, /until March 23, 2027/);
await say('DONE', '2026-12-24', 'other@example.com'); // 别人发的不算
assert.equal(out.length, 0);
assert.equal(T.get('abc12345').stage, 'open');
await say('No suit', '2027-01-05');
assert.match(out.pop().subject, /Not yet/);
await lienClock({ db, send, today: '2027-02-20' });
assert.equal(out.length, 0);
await lienClock({ db, send, today: '2027-02-21' });
assert.match(out.pop().subject, /last day to sue/);
await lienClock({ db, send, today: '2027-02-21' });
assert.equal(out.length, 0); // 不重复
await lienClock({ db, send, today: '2027-03-28' });
assert.match(out.pop().subject, /Did the association sue/);
await lienClock({ db, send, today: '2027-04-30' });
assert.equal(out.length, 0);
await say('NO SUIT', '2027-03-29');
assert.match(out.pop().body, /record a release/);
assert.equal(T.get('abc12345').stage, 'closed');
await say('SERVED January 5, 2027', '2027-03-30'); // 改日期会重开
assert.equal(T.get('abc12345').due, '2027-04-05');
await say('sued', '2027-03-31');
assert.match(out.pop().subject, /They sued/);
assert.equal(events.at(-1), 'sued');
assert.equal(await handleLienMail({ db, send, subject: 'Hello', body: 'x', sender: 'a@b.c' }), false);
console.log('contest-lien ok');
