import assert from 'node:assert/strict';
import { projectOversightLetter } from './project-oversight.mjs';
import { publicRecordsLetter, recordItems } from './public-records.mjs';
import { recordsRequestLetter } from './records-request.mjs';
import { askedItems, asksForRecords, bankMonths, chaseLetter, compare, datesIn, digest, gaps, findAsk, noteReceived, pointers, READING, readingMail, receivedClock, recordsTag, signature, typesAsked, typesFound } from './received-records.mjs';

const TODAY = '2026-12-23';
const page = (n, text, more = {}) => ({ page: n, text, how: 'text', unclear: 0, cut: false, ...more });
const doc = (pages, more = {}) => ({ status: 'read', why: null, pages, total: pages.length, unread: [], blank: [], usd: 0, ...more });
const row = async (filename, d, more = {}) => ({ gmail_message_id: 'm1', filename, mime_type: 'application/pdf', status: 'read', error_code: null, reading: await digest({ filename, doc: d, today: TODAY }), ...more });

/* ---- 要了什么：三种索取信都认得出，问话和“怎么给”不算 ---- */
const letter = recordsRequestLetter({ need: ['financial', 'ledger'], state: 'Texas', name: 'Ann Lee', home: '12 Oak Lane' });
const items = askedItems(letter);
assert.deepEqual(items.map((i) => i.types), [['budget', 'financials'], ['bank'], ['ledger'], ['invoices']], '“请寄电子版”“扣下的列出来”不是要的东西');
const work = askedItems(projectOversightLetter({ project: 'roof', name: 'Ann Lee', today: TODAY }));
assert.deepEqual(work.map((i) => i.types), [['contract'], ['bids'], ['license', 'insurance'], ['engineer', 'bids'], ['payments'], ['warranty'], []]);
assert.deepEqual(recordItems({ need: ['orders', 'inspections', 'fees', 'watch', 'permits', 'complaints', 'letters', 'appeal'] }).map((x) => typesAsked(x.replace(/^\d+\. /, ''))[0]), ['orders', 'inspection', 'invoices', 'watchlogs', 'permits', 'complaints', 'letters', 'appeal']);
assert.deepEqual(typesAsked('How the rule has been applied to other homes'), []);
assert.deepEqual(typesAsked('The date of the next board meeting at which the budget will be discussed'), []);
/* 邮件程序折行后还是一条。 */
assert.equal(askedItems('Please send me:\n1. The bank statements for the operating\naccount for the last 12 months.\n2. The minutes.').length, 2);
assert.equal(asksForRecords('Please fix the gate. The rules say it must close.'), false);
assert.equal(asksForRecords('Dear HOA Board,\n\nI request the current budget and financial records for review.'), true);
assert.equal(asksForRecords('By certified mail, return receipt requested. You must respond within 30 days.'), false);

/* ---- 是什么文件：看文件名和开头，正文里顺口提到的不算 ---- */
const minutes = [page(1, 'Oak Ridge HOA\nMINUTES of the Board Meeting\nMarch 3, 2026\n'.padEnd(700, 'x') + '\nThe budget was discussed. The insurance policy was renewed.')];
assert.deepEqual(typesFound('scan0001.pdf', minutes).map((f) => f.type), ['minutes']);
const short = [page(1, 'OAK RIDGE HOA\nMINUTES OF THE BOARD MEETING, DECEMBER 9, 2026\nThe board discussed the roof contract with Summit Roofing LLC.\nThe engineer’s report is attached as Exhibit B.')];
assert.deepEqual(typesFound('scan0002.pdf', short).map((f) => f.type), ['minutes'], '短纪要里顺口提到的合同和报告不算到了');
for (const [text, type] of [['This Agreement is made between Oak Ridge HOA and Summit Roofing LLC for the roof work.', 'contract'], ['The meeting was called to order at 7:02 pm by the president of the board.', 'minutes'], ['Bank statement for the period ending 12/31/2025 for the operating account', 'bank'], ['Certificate of liability insurance', 'insurance'], ['ROOF REPLACEMENT CONTRACT', 'contract']]) assert.ok(typesFound('scan.pdf', [page(1, text)]).some((f) => f.type === type), text);
assert.deepEqual(typesFound('letter.pdf', [page(1, 'Dear Ann,\nAttached please find the budget, bank statements and minutes.')]).map((f) => f.type), [], '说明信里念到的文件名不能当成都到了');
assert.equal(typesFound('2026_Operating_Budget.pdf', [page(1, 'Oak Ridge')])[0].byName, true);

/* ---- 日期和对账单月份 ---- */
assert.deepEqual(datesIn('Statement period 12/01/2025 through 12/31/25; Jan 5, 2026'), ['2025-12-01', '2025-12-31', '2026-01-05']);
assert.deepEqual(bankMonths([page(1, 'Statement period 12/01/2025 through 12/31/2025\n01/04/2026 CHECK 1021'), page(4, 'Statement ending January 31, 2026')]), ['2025-12', '2026-01']);

/* ---- 看点：原文照摘，带页码，不下结论 ---- */
const order = [page(2, 'You may appeal this order in writing within 30 days of the date of service.\nTotal due: $4,200.00\nThe pool opens in May.'), page(3, 'License 12345 expires 01/31/2026', { how: 'scan' })];
const seen = pointers(order, TODAY);
assert.deepEqual(seen.map((x) => [x.kind, x.where]), [['deadline', 'page 2'], ['expired', 'page 3'], ['due', 'page 2']]);
for (const x of seen) assert.ok(order.some((p) => p.text.includes(x.quote)), '引文必须是原文');
assert.equal(pointers([page(1, 'License 12345 expires 01/31/2030')], TODAY).length, 0);
assert.equal(pointers([page(0, '[Row 7] Roof LLC, balance due $900.00')], TODAY)[0].where, 'Row 7');

/* ---- 对照：累计所有来信；只有名字对得上的说明白；对账单月份不够算只到一部分 ---- */
const files = [
  await row('2026 budget.pdf', doc([page(1, 'Oak Ridge HOA\n2026 Operating Budget\nLandscaping 1,200.00')])),
  await row('bank.pdf', doc([page(1, 'First Bank\nStatement period 11/01/2026 through 11/30/2026\nBeginning balance 100.00')])),
  { gmail_message_id: 'm1', filename: 'General Ledger.pdf', mime_type: 'application/pdf', status: 'unread', error_code: 'password', reading: null },
];
const rows = compare(items, files);
assert.deepEqual(rows.map((r) => r.status), ['part', 'part', 'came', 'missing']);
assert.deepEqual(rows[0].missing, ['financials']);
assert.deepEqual(rows[1].months, { want: 12, have: ['2026-11'] });
assert.equal(rows[2].sources[0].byName, true);

/* ---- 催件信：只要缺的，不引法条，落款照原信 ---- */
const c = { case_key: 'ES:abc12345', owner_email: 'ann@example.org', to_emails: ['board@example.org'], subject: 'HOA records request', letter, items, sent: '2026-12-01', last_from: 'board@example.org' };
const chase = chaseLetter(c, rows, files);
assert.match(chase, /^On December 1, 2026 I asked for records in writing\. Thank you for sending 2026 budget\.pdf, bank\.pdf\./);
assert.match(chase, /1\. Financial statements\.\n2\. The bank statements for the other months \(I have November 2026\)\.\n3\. The invoices and receipts/);
assert.doesNotMatch(chase, /current budget|§|FretGone|lawsuit/);
assert.match(chase, /clear copy:\n\n- General Ledger\.pdf/);
assert.match(chase, /Ann Lee\n12 Oak Lane$/);
assert.deepEqual(signature('no closing here'), ['_'.repeat(28)]);

/* ---- 给本人的信 ---- */
const m = readingMail(c, files, files);
assert.equal(m.subject, '1 of 4 things you asked for came [FG-ES-abc12345]');
assert.match(m.body, /NOT FOUND\n- the invoices/);
assert.match(m.body, /General Ledger\.pdf: it needs a password/);
assert.match(m.body, /mailto:board@example\.org\?cc=contact%40fretgone\.com&subject=Still%20missing/);
assert.match(m.body, /reply DONE/);
assert.doesNotMatch(m.body, /undefined|null|NaN|\[object/);
const done = readingMail({ ...c, items: [items[0]] }, [await row('fin.pdf', doc([page(1, '2026 Budget'), page(2, 'Balance Sheet')]))], [await row('fin.pdf', doc([page(1, '2026 Budget'), page(2, 'Balance Sheet')]))]);
assert.match(done.subject, /^Everything you asked for seems to be here/);
assert.doesNotMatch(done.body, /YOUR NEXT LETTER/);
const blurry = await row('minutes.pdf', doc([page(1, 'MINUTES', { how: 'scan', unclear: 2 })], { total: 45, unread: [{ page: 2, why: 'unclear' }, { page: 3, why: 'unclear' }, { page: 41, why: 'limit' }] }));
const b = readingMail({ ...c, case_key: 'PR:abc12345' }, [blurry], [blurry]).body;
assert.match(b, /could not read pages 2-3\./);
assert.match(b, /did not get to page 41\./);
assert.match(b, /some words on page 1 were not clear/);
assert.match(b, /reply REFUSED/);
const bad = { gmail_message_id: 'm1', filename: 'IMG_1.heic', mime_type: 'image/heic', status: 'unread', error_code: 'heic', reading: null };
assert.match(readingMail(c, [bad], [bad]).subject, /^We could not read/);

/* ---- 模型核对：账目和别的文件分开说；没看完照实说 ---- */
const sent = [];
const check = async (x) => { sent.push(x.money); if (x.money) throw new Error('ai_gateway_http_500'); return null; };
const failed = await digest({ filename: 'budget.csv', doc: doc([page(0, '[Row 1] Budget 2026\n[Row 2] Water,1200')]), today: TODAY, check });
assert.equal(failed.checkFailed, true);
assert.equal((await digest({ filename: 'x.pdf', doc: doc([page(1, 'MINUTES')]), today: TODAY, check })).checkFailed, false);
assert.deepEqual(sent, [true, false]);
const noted = doc([page(1, 'MINUTES\nThe owner must respond no later than January 15, 2027 or the balance goes to the attorney.')]);
const found = (n) => async () => ({ findings: Array.from({ length: n }, (_, i) => ({ kind: 'other_question', sourceLocation: '[Page 1]', evidenceQuote: i ? `q${i}` : 'must respond no later than January 15, 2027', whatStandsOut: 'You have a date to meet.', questionToAsk: 'Respond to whom?' })) });
assert.equal((await digest({ filename: 'minutes.pdf', doc: noted, today: TODAY, check: null })).notes.length, 1);
const read = await digest({ filename: 'minutes.pdf', doc: noted, today: TODAY, check: found(9) });
assert.equal(read.findings.length, 5, '不是账目的文件最多五处');
assert.equal(read.notes.length, 0, '同一句不说两遍');
const down = await digest({ filename: 'minutes.pdf', doc: noted, today: TODAY, check: async () => { throw new Error('ai_gateway_http_500'); } });
assert.equal(down.notes.length, 1, '模型没答时代码挑的还在');
assert.match(gaps([{ filename: 'minutes.pdf', reading: down }]).join(), /did not look through all of it/);

/* ---- 认信 ---- */
assert.equal(recordsTag('Re: HOA records request [FG-ES-ABC12345]'), 'ES:abc12345');
assert.equal(recordsTag('Dispute of fines [FG-FN-abc12345]'), null);
const h = (o) => ({ headers: Object.entries(o).map(([name, value]) => ({ name, value })) });
const ask = { id: 'a', threadId: 't9', internalDate: '1796000000000', payload: h({ From: 'Ann <ann@example.org>', To: 'board@example.org', Cc: 'contact@fretgone.com', Subject: 'Records' }), bodyText: 'I request the current budget and financial records for review.' };
assert.equal(findAsk([ask], 'contact@fretgone.com').owner_email, 'ann@example.org');
assert.equal(findAsk([{ ...ask, payload: h({ From: 'board@example.org', To: 'contact@fretgone.com' }) }], 'contact@fretgone.com'), null, '只写给我们的不是索取');

/* 假数据库：记下每条语句，按表给预设的行。 */
function fakeDb(tables) {
  const log = [];
  const db = async (strings, ...values) => {
    const q = strings.join('?').replace(/\s+/g, ' ').trim();
    log.push({ q, values });
    for (const [match, answer] of tables) if (match.test(q)) return typeof answer === 'function' ? answer(values, q) : answer;
    return [];
  };
  db.array = (x) => x;
  db.json = (x) => x;
  return { db, log, wrote: (re) => log.filter((l) => re.test(l.q)) };
}
const CASE = { owner_email: 'ann@example.org', recipients: ['board@example.org'], subject: 'HOA records request', letter, sent: '2026-12-01' };
const attach = (...names) => ({ parts: names.map((filename) => ({ filename, mimeType: 'application/pdf', body: { attachmentId: `x-${filename}`, size: 50_000 } })) });
const note = (db, more) => noteReceived({ db, message: { id: 'm1', threadId: 't1', payload: attach('budget.pdf') }, subject: 'Re: HOA records request [FG-ES-abc12345]', body: 'Attached.', sender: 'board@example.org', to: 'ann@example.org', cc: 'contact@fretgone.com', mailbox: 'contact@fretgone.com', thread: async () => [], today: TODAY, ...more });
const es = () => fakeDb([[/from fretgone\.escalation_case where reference/, [CASE]]]);
{
  const f = es();
  assert.equal(await note(f.db), 1);
  assert.equal(f.wrote(/insert into fretgone\.received_case/)[0].values[1], 'ann@example.org', '结果只发给提出索取的本人');
}
assert.equal(await note(es().db, { sender: 'ann@example.org', to: 'contact@fretgone.com', cc: '', subject: 'Fwd: Re: HOA records request [FG-ES-abc12345]' }), 1, '本人转来的也读');
assert.equal(await note(es().db, { sender: 'ann@example.org', to: 'board@example.org' }), 0, '本人写给协会时附的是他自己的材料，不读');
assert.equal(await note(fakeDb([]).db), 0, '第一次寄出的信还没有案子，不是回信');
{
  const f = es();
  assert.equal(await note(f.db, { message: { id: 'm1', threadId: 't1', payload: attach('1.pdf', '2.pdf', '3.pdf', '4.pdf', '5.pdf', '6.pdf') } }), 6);
  assert.deepEqual(f.wrote(/insert into fretgone\.received_file/).map((l) => l.values.at(-1)), [null, null, null, null, null, 'files']);
}
{
  const f = es();
  await note(f.db, { message: { id: 'm1', threadId: 't1', payload: { parts: [{ filename: 'logo.png', mimeType: 'image/png', body: { attachmentId: 'l', size: 4000 } }] } }, body: 'Here: https://www.dropbox.com/s/abc/files.zip\nOak Mgmt https://oakmgmt.com' });
  assert.deepEqual(f.wrote(/insert into fretgone\.received_file/).map((l) => [l.values[3], l.values.at(-1)]), [['www.dropbox.com', 'link']]);
}
/* 换了标题另写一封：本人在收件人里、又刚好只有一件，才认；两件就不猜。 */
const two = (n) => fakeDb([[/from fretgone\.escalation_case where reference/, [CASE]], [/from fretgone\.escalation_case where created_at/, Array.from({ length: n }, (_, i) => ({ reference: `ref0000${i}`, subject: `Request ${i}` }))]]);
assert.equal(await note(two(1).db, { subject: 'Documents' }), 1);
assert.equal(await note(two(2).db, { subject: 'Documents' }), 0, '对得上两件就不猜');
/* 本人把催件信发出去：14 天的钟按这一封重走。 */
{
  const f = es();
  await note(f.db, { sender: 'ann@example.org', to: 'board@example.org', subject: 'Still missing: HOA records request [FG-ES-abc12345]', message: { id: 'm2', threadId: 't1', payload: {} }, body: chase });
  assert.equal(f.wrote(/update fretgone\.escalation_case/).length, 1);
}

/* ---- 读完只发一封，只发给本人；读不了也照样告诉他 ---- */
{
  const queue = [{ id: 1, case_key: 'ES:abc12345', gmail_message_id: 'm1', part: 0, filename: 'budget.pdf', mime_type: 'application/pdf', attempts: 1 }];
  const stored = [];
  const f = fakeDb([
    [/set status='reading'/, () => { const x = queue.shift(); return x ? [x] : []; }],
    [/coalesce\(sum/, [{ n: 38 }]],
    [/update fretgone\.received_file set status=\?, error_code=\?, sha256/, (v) => { stored.push({ gmail_message_id: 'm1', filename: 'budget.pdf', mime_type: 'application/pdf', status: v[0], error_code: v[1], reading: v[3] }); return []; }],
    [/^select distinct/, () => (stored.length ? [{ case_key: 'ES:abc12345', gmail_message_id: 'm1' }] : [])],
    [/insert into fretgone\.received_report/, [{ gmail_message_id: 'm1' }]],
    [/from fretgone\.received_case/, [c]],
    [/^select gmail_message_id, filename/, () => stored],
  ]);
  f.db.json = (x) => x;
  const mails = [];
  let asked;
  await receivedClock({ sql: f.db, today: TODAY, fetchPart: async () => Buffer.from('x'), check: null, send: async (to, mail) => { mails.push([to, mail]); },
    read: async (x) => { asked = x; return { ...doc([page(1, '2026 Operating Budget')]), sha256: 's', usd: 0.002 }; } });
  assert.equal(asked.scansLeft, READING.maxScannedPages - 38, '一封信的扫描页合起来不超过上限');
  assert.deepEqual(mails.map(([to]) => to), ['ann@example.org']);
  assert.equal(f.wrote(/ai_spend/).length, 1);
}
/* 网关不通：放回去等下一轮，不发“读不了”。第三次才放弃，照实说。 */
for (const [attempts, status] of [[1, 'pending'], [3, 'unread']]) {
  let given = false;
  const f = fakeDb([[/set status='reading'/, () => { if (given) return []; given = true; return [{ id: 1, case_key: 'ES:abc12345', gmail_message_id: 'm1', part: 0, filename: 'a.pdf', mime_type: 'application/pdf', attempts }]; }], [/coalesce\(sum/, [{ n: 0 }]]]);
  await receivedClock({ sql: f.db, today: TODAY, fetchPart: async () => Buffer.from('x'), check: null, send: async () => {}, read: async () => { throw new Error('gateway 500'); } });
  assert.equal(f.wrote(/set status=\?, error_code=\?, updated_at/)[0].values[0], status);
}
/* ---- 发给每一户（2026-12-23，15xszmo）：链接只认自己签的；没密钥就不写这一步 ---- */
{
  const { caseFromKey, everyHomeKey, everyHomeUrl } = await import('./every-home-link.mjs');
  const { everyHomeDraft } = await import('./received-records.mjs');
  assert.doesNotMatch(readingMail(c, files, files).body, /EVERY HOME/);
  process.env.FRETGONE_MATTER_SECRET = 'test';
  const key = everyHomeKey(c.case_key);
  assert.equal(caseFromKey(key), c.case_key);
  assert.equal(caseFromKey(key.replace('abc12345', 'abc12346')), null);
  assert.equal(caseFromKey('nope'), null);
  assert.equal(everyHomeUrl('XX:1'), '');
  assert.ok(readingMail(c, files, files).body.includes(everyHomeUrl(c.case_key)));
  assert.doesNotMatch(readingMail(c, [bad], [bad]).body, /EVERY HOME/, '一个都没读成时先别发给大家');
  const full = { ...c, letter: recordsRequestLetter({ need: ['financial', 'ledger', 'roster'], state: 'New York', purpose: 'owners are asked to vote on the loan', hoaName: 'Oak Ridge HOA', name: 'Ann Lee', home: '12 Oak Lane, Albany' }) };
  full.items = askedItems(full.letter);
  assert.ok(full.items.some((i) => i.types.includes('roster')) && typesFound('Owner list.pdf', [page(1, 'Unit 1 Ann')]).some((f) => f.type === 'roster'));
  const d = everyHomeDraft(full, [...files, await row('minutes.pdf', noted)], TODAY);
  assert.deepEqual([d.hoaName, d.name, d.home, d.email], ['Oak Ridge HOA', 'Ann Lee', '12 Oak Lane', 'ann@example.org']);
  assert.match(d.background, /What came:\n- the current budget[^\n]*\(2026 budget\.pdf[;)]/);
  assert.match(d.background, /Not found in what came:\n- the invoices/);
  assert.match(d.background, /From the documents:\n- minutes\.pdf, page 1: “The owner must respond/);
  assert.match(d.question, /vote/);
  assert.equal(new Set(d.choices).size, 3);
  assert.doesNotMatch(d.background + d.question, /FretGone|undefined|refus|ignor/i);
  const some = { ...c, letter: recordsRequestLetter({ need: ['governing', 'meetings'], state: 'New York', purpose: 'the vote', hoaName: 'Oak Ridge HOA', name: 'Ann Lee', home: '12 Oak Lane' }) };
  some.items = askedItems(some.letter);
  const partly = everyHomeDraft(some, [await row('1988 bylaws.pdf', doc([page(1, 'BYLAWS OF OAK RIDGE')]))], TODAY).background;
  assert.match(partly, /\(1988 bylaws\.pdf; only part of it, not seen: [^)]*declaration/, '只来了章程，不能对邻居说声明和规则也到了');
  assert.match(partly, /Could not tell from the files whether these came:\n- the names of the current directors/);
  const quiet = everyHomeDraft({ ...c, hoa: 'Elm Condo' }, [], '2026-12-15');
  assert.match(quiet.background, /^On December 1, 2026 I asked in writing for these records:\n- [^]*As of December 15, 2026 I have not had an answer\.$/);
  assert.equal(quiet.hoaName, 'Elm Condo');
  const long = await row('long.pdf', doc(Array.from({ length: 9 }, (_, i) => page(i + 1, `MINUTES\nThe owner must respond within ${i + 10} days ${'about the hearing '.repeat(9)}.`))));
  assert.ok(everyHomeDraft(c, Array.from({ length: 12 }, () => long), TODAY).background.endsWith('I will send them.'), '放不下时少放要点，不截断结尾');
  delete process.env.FRETGONE_MATTER_SECRET;
}
assert.ok(publicRecordsLetter({ state: 'Virginia', stage: 'first' }).length);
console.log('received records tests passed');
