import assert from 'node:assert/strict';
import { financialDuties, dutyLine, obligationsLetterDraft, obligationsLetterSubject, injunctiveDraft, injunctiveRoute, injunctiveSubject } from './financial-obligations.mjs';
import { buildOpeningEmail, doneReply, parseSpecialMeetingBody, parseSpecialMeetingSubject, petitionReadyEmail, statusEmail, withdrawAck } from './special-meeting.mjs';
import { buildCaseFile, handleInjunctiveMail, injunctiveReference, mergeOrders, parseInjunctiveBody, parseInjunctiveSubject } from './injunctive-relief.mjs';

// 财务义务：加州四项都带条文；其它州不编条文号。
const ca = financialDuties('California');
assert.equal(ca.duties.length, 4);
assert.deepEqual(ca.duties.map(d => d.cite), ['Civil Code §5550', 'Civil Code §5560', 'Civil Code §5300', 'Civil Code §5565']);
const oh = financialDuties('Ohio');
assert.ok(oh.duties.every(d => !d.cite));
assert.match(oh.intro, /may require/);
for (const d of [...ca.duties, ...oh.duties]) assert.ok(dutyLine(d).length <= 300, d.id);

// 联名信草稿照旧能被联名信收信程序读懂（事项、社区、名字都在）。
const letterSubject = obligationsLetterSubject('California', 'ab12cd34');
assert.deepEqual(parseSpecialMeetingSubject(letterSubject), { state: 'California', kind: 'hoa', mode: 'letter' });
const letter = parseSpecialMeetingBody(obligationsLetterDraft({ community: 'Maple Court', items: ca.duties.map(dutyLine), name: 'Ana Ruiz', home: 'Unit 4B' }));
assert.equal(letter.community, 'Maple Court');
assert.equal(letter.items.length, 4);
assert.match(letter.items[1], /funding plan.*§5560/);
assert.equal(letter.name, 'Ana Ruiz');
assert.equal(letter.home, 'Unit 4B');
// 没填的标签留空，不把下一行当成值。
assert.equal(parseSpecialMeetingBody(obligationsLetterDraft({ items: ['x'] })).community, '');

// 步骤：加州先 ADR（§5930/§5935/§5950），其它州不写条文号。
assert.match(JSON.stringify(injunctiveRoute('California')), /§5930.*§5935.*§5950/);
assert.doesNotMatch(JSON.stringify(injunctiveRoute('Texas')), /§/);

// 主题：只认首页草稿的原始主题。
const subject = injunctiveSubject('California', 'zz9yy8xx');
assert.equal(injunctiveReference(subject), 'zz9yy8xx');
assert.deepEqual(parseInjunctiveSubject(subject), { state: 'California' });
assert.deepEqual(parseInjunctiveSubject('Injunctive relief — new york [FG-IR-zz9yy8xx]'), { state: 'New York' });
assert.equal(parseInjunctiveSubject(`Re: ${subject}`), null);
assert.equal(parseInjunctiveSubject('Injunctive relief — Narnia [FG-IR-zz9yy8xx]'), null);
assert.equal(parseInjunctiveSubject('Your injunctive relief case file: Maple [FG-IR-zz9yy8xx]'), null);

// 正文
const body = injunctiveDraft({ hoa: 'Maple Court HOA', orders: ['Adopt a reserve funding plan', 'Hold the annual election'], earlier: 'fg-sm-ab12cd34', tried: 'Joint letter in November', name: 'Ana Ruiz', home: 'Unit 4B' });
const p = parseInjunctiveBody(body);
assert.equal(p.hoaName, 'Maple Court HOA');
assert.deepEqual(p.orders, ['Adopt a reserve funding plan', 'Hold the annual election']);
assert.deepEqual(p.earlier, { kind: 'SM', ref: 'ab12cd34', raw: 'FG-SM-ab12cd34' });
assert.equal(p.tried, 'Joint letter in November');
const blank = parseInjunctiveBody(injunctiveDraft());
assert.deepEqual(blank.orders, []);
assert.equal(blank.earlier, null);
assert.equal(blank.hoaName, '');
assert.equal(parseInjunctiveBody(injunctiveDraft({ earlier: 'my letter from May' })).earlier, null);

// 合并：联名信在前，去重。
assert.deepEqual(mergeOrders(['Adopt a plan', 'B'], ['adopt  a plan', 'C']), ['Adopt a plan', 'B', 'C']);

// 案卷：加州带 Request for Resolution 和 30 天期限；联名信的事实只写库里有的。
const row = { reference: 'ab12cd34', community: 'Maple Court', items: ['Adopt a reserve funding plan'], stage: 'followup_sent', board_sent_on: '2026-11-01', board_due: '2026-11-16', homes_signed: 23 };
const file = buildCaseFile('zz9yy8xx', { state: 'California', ...p }, row, '2026-12-12');
assert.match(file.subject, /Maple Court HOA \[FG-IR-zz9yy8xx\]/);
assert.match(file.body, /Request for Resolution under California Civil Code §5935/);
assert.match(file.body, /until 2027-01-11 to accept/);
assert.match(file.body, /§5950/);
assert.match(file.body, /23 homes signed/);
assert.match(file.body, /Delivered to the board on 2026-11-01/);
assert.match(file.body, /No written answer by 2026-11-16/);
assert.equal((file.body.match(/Adopt a reserve funding plan/g) || []).length, 3); // 去重后：信里一次、案卷里一次；这次另写了一条没人签过的，所以再写明他们签的是哪条
assert.match(file.body, /cannot order your HOA/);
assert.doesNotMatch(file.body, /\[HOA name\]/);
const other = buildCaseFile('zz9yy8xx', { state: 'Texas', ...blank, orders: ['Fix the pool gate'] }, null, '2026-12-12');
assert.doesNotMatch(other.body, /§/);
assert.match(other.body, /Texas/);
assert.match(other.body, /1\. Fix the pool gate/);

// 收信：只拿同一个发件人发起的联名信；找不到就说明没继承。
function fakeDb(rows) {
  const calls = [];
  const db = (strings, ...values) => { calls.push({ sql: strings.join('?'), values }); return Promise.resolve(/special_meeting_petition/.test(strings.join('?')) ? rows : []); };
  return { db, calls };
}
{
  const { db, calls } = fakeDb([row]);
  const sent = [];
  await handleInjunctiveMail({ ref: 'zz9yy8xx', subject, body, sender: 'ana@example.com' }, { db, sendPlain: async (to, m) => sent.push({ to, m }), mailbox: 'contact@fretgone.com' });
  assert.equal(sent.length, 1);
  assert.equal(sent[0].to, 'ana@example.com');
  const lookup = calls.find(c => /special_meeting_petition/.test(c.sql));
  assert.ok(/organizer_email=/.test(lookup.sql) && lookup.values.includes('ana@example.com') && lookup.values.includes('ab12cd34'));
  assert.match(sent[0].m.body, /23 homes signed/);
}
{
  const { db } = fakeDb([]);
  const sent = [];
  await handleInjunctiveMail({ ref: 'zz9yy8xx', subject, body, sender: 'someone@example.com' }, { db, sendPlain: async (to, m) => sent.push(m), mailbox: 'contact@fretgone.com' });
  assert.match(sent[0].body, /could not find joint letter FG-SM-ab12cd34/);
  assert.doesNotMatch(sent[0].body, /homes signed/);
}
{
  const { db } = fakeDb([]);
  const sent = [];
  await handleInjunctiveMail({ ref: 'zz9yy8xx', subject: `Re: ${subject}`, body, sender: 'ana@example.com' }, { db, sendPlain: async (to, m) => sent.push(m), mailbox: 'contact@fretgone.com' });
  await handleInjunctiveMail({ ref: 'zz9yy8xx', subject, body, sender: 'contact@fretgone.com' }, { db, sendPlain: async (to, m) => sent.push(m), mailbox: 'contact@fretgone.com' });
  assert.equal(sent.length, 0);
}
// 2026-12-12 第二轮：编号的三种情况都要在案卷里回应；信里不承诺免费。
{
  const base = { state: 'Texas', hoaName: 'Oak HOA', orders: ['Adopt a funding plan'], name: 'Ana', home: '1 A St', tried: '' };
  const adr = buildCaseFile('aa11bb22', { ...base, earlier: { kind: 'AD', ref: 'cc33dd44', raw: 'FG-AD-cc33dd44' } }, null, '2026-12-12');
  assert.match(adr.body, /Earlier FretGone case: FG-AD-cc33dd44\./);
  assert.doesNotMatch(adr.body, /could not/);
  const typo = parseInjunctiveBody('Earlier FretGone reference (joint letter, IDR or ADR), if any: my letter from June\n');
  assert.equal(typo.earlier, null);
  assert.equal(typo.earlierText, 'my letter from June');
  assert.match(buildCaseFile('aa11bb22', { ...base, ...typo }, null, '2026-12-12').body, /could not read "my letter from June" as a FretGone reference/);
  assert.equal(parseInjunctiveBody('Earlier FretGone reference: FG-SM-ab12cd34\n').earlierText, '');
  assert.doesNotMatch(buildCaseFile('aa11bb22', base, null, '2026-12-12').body, /at no cost|could not read/);
  assert.ok(injunctiveRoute('California').steps.every(s => !/earlier FretGone cases/.test(s.text)));
}
// 联名信模式：给发起人和邻居的信里不写 petition；开会请愿不变。
{
  const letter = { mode: 'letter', state: 'California', kind: 'hoa', community: 'Oak', items: ['Adopt a funding plan'], homes: null };
  assert.equal(statusEmail('ab12cd34', letter, 3).subject, 'Signatures: 3 homes [FG-SM-ab12cd34]');
  const ready = petitionReadyEmail('ab12cd34', letter, [], 1);
  assert.doesNotMatch(ready.body.split('---')[0], /petition/i);
  assert.match(withdrawAck('ab12cd34', 'letter').body, /off the letter/);
  assert.match(doneReply('ab12cd34', 'letter').subject, /Closed: joint letter/);
  assert.match(doneReply('ab12cd34').subject, /Closed: special meeting petition/);
  assert.match(statusEmail('ab12cd34', { ...letter, mode: 'meeting', homes: 10 }, 3).subject, /^Petition count/);
  const bad = buildOpeningEmail('ab12cd34', { ...letter, name: 'Ana', home: '1 A St', deadlineText: 'Jan 20', deadline: null });
  assert.match(bad.body, /could not read "Jan 20" as a future date/);
  const good = buildOpeningEmail('ab12cd34', { ...letter, name: 'Ana', home: '1 A St', deadlineText: '2027-01-20', deadline: '2027-01-20' });
  assert.doesNotMatch(good.body, /could not read/);
}
console.log('injunctive-relief tests passed');

// 签名只算在签过的那段字上（signed-texts.mjs）。
{
  const { sentences, signatureLines, signedFor, signedTexts } = await import('./signed-texts.mjs');
  const rec = { lines: sentences('Do not repaint the fences. We ask the board to repair the gate.'), homes: 1, signed: [{ name: 'Ann', home: 'Unit 1' }], text: 't' };
  assert.equal(signedFor(rec, 'repaint the fences'), false);
  assert.equal(signedFor(rec, 'Repair the gate'), true);
  assert.deepEqual(signatureLines([rec], ['Hold the election']), []);
  assert.match(signatureLines([rec], ['Hold the election', 'repair the gate']).join('\n'), /item 2 above/);
  assert.deepEqual(await signedTexts(() => { throw new Error('no query without identity'); }, ''), []);
  // 业主另写了一条没人签过的：不能说这些户提过。
  const more = buildCaseFile('r', { state: 'Ohio', orders: ['Something new'] }, row, '2026-12-27', []);
  assert.doesNotMatch(more.body, /asked the board for this/);
  assert.match(more.body, /What they signed: Adopt a reserve funding plan\./);
}
