import assert from 'node:assert/strict';
process.env.FRETGONE_MATTER_SECRET = 'test';
const { checkNowMail, neighborMail, noticedLog, sensed, approvalsNeeded, authorityLines, claimFacts, fineTotal, handleViolationMail, ledger, ownerLetter, sc100Values, tally, violationClock, violationReference, violationTag } = await import('./violation-case.mjs');
const { fineProblem, hearingRule, SMALL_CLAIMS, smallClaimsText } = await import('./violation-rules.mjs');
const { newCaseRef, newPersonId, personFromKey, personKey, caseUrl } = await import('./violation-link.mjs');
const { JURISDICTIONS } = await import('./law-sweeps.mjs');
const { FINE_STATES } = await import('./fine-dispute-states.mjs');
const { fillForm, readFormValues } = await import('./court-forms.mjs');
const { readFile } = await import('node:fs/promises');

// 链接：别人改一个字就打不开
const id = newPersonId();
assert.equal(personFromKey(personKey(id)), id);
assert.equal(personFromKey(personKey(id).slice(0, -1) + (personKey(id).endsWith('0') ? '1' : '0')), null);
assert.equal(personFromKey(`${newPersonId()}.${personKey(id).split('.')[1]}`), null);
assert.equal(personFromKey(''), null);
const ref = newCaseRef();
assert.equal(violationReference(`Re: hello ${violationTag(ref)}`), ref);

// 州表：56 个辖区都交代了；读过原文的数字
assert.deepEqual(JURISDICTIONS.filter((j) => !SMALL_CLAIMS[j]), []);
for (const j of JURISDICTIONS) assert.ok(smallClaimsText(j).length > 30, j);
assert.equal(SMALL_CLAIMS.Illinois.by, 'lawyer');
for (const s of FINE_STATES) for (const k of ['hoa', 'condo']) { const r = hearingRule(s, k); assert.ok(r.noticeDays >= 7 && r.payDays > 0 && ['board', 'committee'].includes(r.who), s); }
assert.equal(hearingRule('Florida').who, 'committee');
assert.equal(hearingRule('Florida', 'condo').payDays, 5);
assert.equal(hearingRule('Virginia').noticeDays, 14);
assert.equal(hearingRule('Idaho').noticeDays, 30);
assert.equal(hearingRule('Texas', 'condo').read, false, '德州公寓是另一部法，没读过数字就不搬');
assert.equal(hearingRule('Illinois').noticeStated, false);
assert.match(fineProblem(hearingRule('California'), { amount: 150, per: 'once' }), /\$100/);
assert.equal(fineProblem(hearingRule('California'), { amount: 150, per: 'once', safety: true }), '');
assert.match(fineProblem(hearingRule('Colorado'), { amount: 50, per: 'day' }), /not allowed/);
assert.match(fineProblem(hearingRule('Virginia'), { amount: 25, per: 'day' }), /\$10 a day/);
assert.match(fineProblem(hearingRule('Illinois'), { amount: 0, per: 'once' }), /schedule/);
assert.equal(fineProblem(hearingRule('Illinois'), { amount: 100, per: 'day' }), '');

// 罚款账
const day = { found: true, amount: 10, per: 'day', on: '2026-01-01', startOn: '2026-01-02', payDue: '2026-02-01' };
assert.equal(fineTotal(day, '2026-01-01').total, 0);
assert.equal(fineTotal(day, '2026-01-02').total, 10);
assert.equal(fineTotal(day, '2026-01-11').total, 100);
assert.equal(fineTotal({ ...day, endOn: '2026-01-05' }, '2026-03-01').total, 40);
assert.equal(fineTotal({ ...day, maxDays: 90 }, '2027-01-01').total, 900);
assert.equal(fineTotal({ ...day, amount: 100, totalMax: 1000 }, '2026-06-01').total, 1000);
assert.equal(fineTotal({ ...day, per: 'week' }, '2026-01-16').units, 3);
assert.equal(fineTotal({ ...day, per: 'once', amount: 50 }, '2026-06-01').total, 50);
assert.equal(fineTotal({ ...day, found: false }, '2026-06-01').total, 0);
assert.equal(fineTotal({ ...day, endOn: '2025-12-20' }, '2026-06-01').total, 0, '开罚前就改好，一天都不算');
assert.equal(ledger(day, [{ on: '2026-01-05', kind: 'payment', amount: 30 }], '2026-01-11').balance, 70);

// 投票：过半数；罚款票另算；平票不成立
const v = (found, fine = false) => ({ found, fine });
assert.equal(tally([v(true, true)], 3).settled, false);
assert.deepEqual([tally([v(true, true), v(true, true)], 3)].map((x) => [x.settled, x.found, x.fine])[0], [true, true, true]);
assert.equal(tally([v(true), v(true, true)], 3).settled, false, '罚款还差一票，等最后一位');
assert.equal(tally([v(true), v(true)], 3).settled, true);
assert.equal(tally([v(true), v(true)], 3).fine, false);
assert.equal(tally([v(true), v(false)], 2).found, false);
assert.equal(tally([v(true), v(false)], 2).settled, true);
assert.equal(tally([], 3).settled, false);
assert.equal(approvalsNeeded('notice', 5), 1);
assert.equal(approvalsNeeded('demand', 5), 3);

// 信
const c = { ref, state: 'Illinois', kind: 'hoa', hoa_name: 'Pine Cabins', owner_name: 'Pat Doe', owner_address: '7 Lake Rd', stage: 'noticed', cure_due: '2026-01-15',
  data: { rule: 'No rental under 30 days', section: 'Declaration section 6.2', observed: 'The cabin was listed for nightly rental', observedOn: 'December 20', unit: 'Cabin 7', name: 'Dana', role: 'President', noticedOn: '2026-01-01', adopted: true } };
const n = ownerLetter('notice', c, { ownerId: id }, '2026-01-01');
assert.equal(n.due, '2026-01-15');
assert.ok(n.body.includes(caseUrl(id)) && n.body.includes('Dear Pat Doe') && /January 15, 2026/.test(n.body) && !/undefined|null|\n\n\n|FretGone(?!\.com)/i.test(n.body), n.body);
assert.ok(!/authority here|recorded in/.test(n.body), '没给登记事实就不写');
assert.match(authorityLines({ challenged: true, recordedCounty: 'Lake County', recordedOn: 'May 1, 1998', recordedNo: '123', boughtOn: 'June 2026' }).join(''), /recorded in Lake County on May 1, 1998 as document 123\. You bought/);
assert.equal(ownerLetter('notice', { ...c, state: 'Maryland' }, { ownerId: id }, '2026-01-01').due, '2026-01-16', '马里兰至少 15 天');
const m = { ownerId: id, when: 'Monday', meetUrl: 'https://meet', amount: 100, per: 'day', due: '2026-02-01', terms: 'Stop renting', balance: 70, rows: ledger(day, [], '2026-01-08').rows, yes: 2, no: 1, text: 'Hi', why: '', decision: { ...day, amount: 100 } };
for (const k of ['hearing', 'decision', 'settlement', 'demand', 'more_time', 'no_more_time', 'not_fixed', 'reply', 'closed']) {
  const x = ownerLetter(k, { ...c, data: { ...c.data, decision: day } }, m, '2026-01-08');
  assert.ok(x.subject.includes(violationTag(ref)) && !/undefined|NaN|null|—/.test(x.subject + x.body), `${k}: ${x.body}`);
}
assert.ok(!/fine/i.test(ownerLetter('decision', c, { ...m, decision: { found: false } }, '2026-01-08').body));

// 法院材料：SC-100 的格子真的填得进去
const acc = ledger({ ...day, per: 'once', amount: 100 }, [], '2026-03-01');
const vals = sc100Values({ ...c, state: 'California', data: { ...c.data, decision: day } }, acc);
const back = await readFormValues(await fillForm(await readFile(new URL('./forms/sc100.pdf', import.meta.url)), vals));
assert.equal(back['SC-100[0].Page2[0].List1[0].Item1[0].PlaintiffName1[0]'], 'Pine Cabins');
assert.equal(back['SC-100[0].Page2[0].List3[0].PlaintiffClaimAmount1[0]'], '100.00');
assert.ok(claimFacts(c, acc).includes('$100') && !/undefined/.test(claimFacts(c, acc)));

// 回信和时钟：假数据库，按语句里的字认是哪一句
function fake(over = {}) {
  const kase = { ...c, marks: [], ...over };
  const people = [{ id, role: 'owner', name: 'Pat', email: 'pat@x.test' }, { id: newPersonId(), role: 'board', name: 'Dana', email: 'dana@x.test' }, { id: newPersonId(), role: 'neighbor', name: null, email: 'nel@x.test' }];
  const events = [];
  const db = async (s, ...a) => {
    const q = s.join('?');
    if (/array_append/.test(q)) { if (kase.marks.includes(a[0])) return []; kase.marks.push(a[0]); return [{}]; }
    if (/from fretgone.violation_case/.test(q)) return [kase];
    if (/from fretgone.violation_person/.test(q)) return people;
    if (/insert into fretgone.violation_event/.test(q)) { events.push([q, ...a]); return []; }
    return [];
  };
  const mails = [];
  return { db, mails, events, send: async (to, mail) => { mails.push({ to, ...mail }); } };
}
let f = fake();
assert.equal(await handleViolationMail({ ...f, subject: `Re: x ${violationTag(ref)}`, body: 'I will stop.\n\nOn Mon, someone wrote:\n> old', sender: 'pat@x.test', mailbox: 'contact@fretgone.com' }), 'owner');
assert.equal(f.mails.length, 1); assert.equal(f.mails[0].to, 'dana@x.test'); assert.ok(f.mails[0].body.includes('I will stop.') && !f.mails[0].body.includes('> old'));
f = fake();
assert.equal(await handleViolationMail({ ...f, subject: violationTag(ref), body: 'hello', sender: 'who@x.test', mailbox: 'contact@fretgone.com' }), 'stranger');
assert.equal(f.events.length, 0);
f = fake();
await violationClock({ ...f, today: '2026-01-12' });
await violationClock({ ...f, today: '2026-01-13' });
assert.deepEqual(f.mails.map((x) => x.to), ['pat@x.test'], '到期前只提醒业主一次');
await violationClock({ ...f, today: '2026-01-16' });
assert.equal(f.mails.length, 2); assert.equal(f.mails[1].to, 'dana@x.test');
f = fake({ data: { ...c.data, askedHearing: '2026-01-05' } });
await violationClock({ ...f, today: '2026-01-13' });
assert.equal(f.mails.length, 0, '业主已经回应过，不再催');
f = fake({ stage: 'decided', data: { ...c.data, decision: { ...day, payDue: '2026-02-01' } } });
await violationClock({ ...f, today: '2026-02-02' });
assert.equal(f.mails.length, 1); assert.match(f.mails[0].body, /unpaid/);
// 拍不到的事：邻居当场点一下，不点名是哪一户；拍得到的照旧开镜头
const smoke = { ...c, data: { ...c.data, rule: 'No smoking in units', observed: 'Marijuana smoke in the third floor hallway' } };
for (const o of ['Loud music after midnight', 'A dog barking all day', 'Cooking odors', 'Parties on weeknights']) assert.ok(sensed({ data: { rule: 'x', observed: o } }), o);
for (const o of ['Trash cans left out', 'No smoke detector installed', 'Tall weeds', 'Rented to a third-party company']) assert.ok(!sensed({ data: { rule: 'x', observed: o } }), o);
const near = neighborMail(smoke, id);
assert.ok(near.body.includes(caseUrl(id)) && !near.body.includes(`${caseUrl(id)}/photo`) && !near.body.includes('Cabin 7') && !/undefined|FretGone(?!\.com)/i.test(near.body), near.body);
assert.ok(neighborMail(c, id).body.includes('/photo'));
assert.match(checkNowMail(smoke, id).body, /noticed nothing/);
const log = [{ kind: 'noticed', at: new Date(0), text: 'Noticed it. I live right above' }, { kind: 'checked', at: new Date(1), text: 'Checked and did not notice it: hallway' }, { kind: 'asked', at: new Date(2), text: '2 neighbors asked' }];
assert.equal(noticedLog(log, false).length, 2);
assert.ok(!JSON.stringify(noticedLog(log, false)).includes('above') && JSON.stringify(noticedLog(log, false)).includes('did not notice'), '业主看得到没发现的核实，看不到邻居的话');
assert.ok(noticedLog(log, true)[0].text.includes('above'));
f = fake({ stage: 'draft' });
assert.equal(await handleViolationMail({ ...f, subject: violationTag(ref), body: 'I will stop', sender: 'pat@x.test', mailbox: 'contact@fretgone.com' }), null);
f = fake({ stage: 'draft' });
await handleViolationMail({ ...f, subject: violationTag(ref), body: 'I smell it now', sender: 'nel@x.test', mailbox: 'contact@fretgone.com' });
assert.deepEqual(f.mails.map((x) => x.to), ['dana@x.test'], '通知还没发，邻居的回信也要到董事手里');
console.log('violation case tests passed');
