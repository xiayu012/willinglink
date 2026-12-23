import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
process.env.FRETGONE_MATTER_SECRET = 'test';
const { agreedMail, answeredMail, closedMail, doneMail, finalMail, followMail, handleWhoMail, inviteMail, lateMail, remindMail, sentAs, settle, startMail, stoppedMail, whoClock, whoReference, whoTag } = await import('./who-handles.mjs');
const { linesOf, loose, plainDay } = await import('./who-handles-lines.mjs');
const { personFromKey, personKey } = await import('./violation-link.mjs');

const person = (c, part, name, starter = false) => ({ id: c.repeat(20), part, name, email: `${c}@example.com`, starter, created_at: '2027-01-04T00:00:00Z' });
const S = person('a', 'the tenant', 'Dana Cole', true), L = person('b', 'the leasing company', null), H = person('c', 'the homeowners association', 'Oak Hill HOA');
const people = [S, L, H];
const items = [{ id: 'i1', n: 1, text: 'Plant the missing tree', suggest: L.id, done_at: null }, { id: 'i2', n: 2, text: 'Give us the gate code', suggest: null, done_at: null }];
const no = (p, i, note) => ({ item_id: i, person_id: p.id, mine: false, note, by_date: null });
const yes = (p, i, by, note = '') => ({ item_id: i, person_id: p.id, mine: true, note, by_date: by });
const C = { ref: '0123456789', place: '12 Oak Lane', background: 'We moved in July 30.', stage: 'open', reply_at: '2027-01-15T05:00:00Z', follow_at: '2027-01-22T05:00:00Z', tz: 'America/Los_Angeles', sent_at: '2027-01-05T00:00:00Z', created_at: '2027-01-04T00:00:00Z', marks: [] };

// 每一行算什么：发起人不答不算沉默；都说不归自己才是“没人认”
{
  const st = (a, it = items) => linesOf(it, people, a).map((l) => l.state);
  assert.deepEqual(st([]), ['waiting', 'waiting']);
  assert.deepEqual(st([no(L, 'i1', 'Ask the HOA'), no(H, 'i1', 'Owner does the yard'), yes(H, 'i2', '2027-01-20')]), ['none', 'taken']);
  assert.deepEqual(st([no(S, 'i1', 'It was missing before us'), no(L, 'i1', 'x')]), ['waiting', 'waiting']);
  assert.deepEqual(st([], [{ ...items[0], done_at: 'x' }]), ['done']);
  assert.deepEqual(linesOf(items, people, [no(L, 'i1', 'x')])[0].silent, ['Oak Hill HOA (the homeowners association)']);
}
assert.equal(plainDay('2027-01-20'), 'January 20, 2027');
assert.equal(personFromKey(personKey(S.id, 'who'), 'survey'), null);
assert.equal(whoReference(`Re: x ${whoTag('0123456789')}`), '0123456789');

// 信：对外的一封都不提牌子、不断言该谁办、不引法条；答之前就写明大家都看得到
const mixed = linesOf(items, people, [no(L, 'i1', 'The HOA fined you, so ask them'), no(H, 'i1', 'Section 4 puts the yard on the owner'), yes(L, 'i2', '2027-01-20', 'We will email it')]);
const inv = inviteMail(C, L, people, items);
for (const part of ['Dana Cole (the tenant) is asking everyone involved at 12 Oak Lane to say', '1. Plant the missing tree. Dana Cole thinks this is for you.', '2. Give us the gate code.', 'by Thursday, January 14, 2027', 'Everyone on this list sees every answer', 'If someone else has to answer', 'the lines no one took']) assert.ok(inv.body.includes(part), part);
assert.ok(inviteMail(C, H, people, items).body.includes('Dana Cole thinks this is for the leasing company.'));
assert.ok(inviteMail(C, H, people, items, L).body.includes('The leasing company says you have to answer some of this'));
const fol = followMail(C, H, people, mixed);
for (const part of ['No one has taken:\n1. Plant the missing tree.', 'The leasing company: not mine. The HOA fined you, so ask them.', 'Oak Hill HOA (the homeowners association): not mine. Section 4 puts the yard on the owner.', 'The leasing company will handle it by January 20, 2027. We will email it.', 'By Thursday, January 21, 2027', 'gets the full record']) assert.ok(fol.body.includes(part), part);
const out = [inv, fol, remindMail(C, L, people, mixed), agreedMail(C, L, people, mixed), closedMail(C, L, people, mixed), doneMail(C, L, people, mixed[1]), stoppedMail(C, L, people)];
for (const m of out) {
  const seen = `${m.subject}\n${m.body}`.replace(/https?:\/\/\S+/g, '').replace(/\[FG-WH-\w+\]/g, '');
  assert.doesNotMatch(seen, /fretgone|§|undefined|null|\.\.|\blaw\b|lawyer/i, m.subject);
}
for (const m of [startMail(C, S), followMail(C, S, people, mixed), finalMail(C, S, mixed), answeredMail(C, S, L, mixed), lateMail(C, S, mixed[1])]) assert.doesNotMatch(`${m.subject}\n${m.body}`, /undefined|null|Sent for/, m.subject);
assert.equal(whoReference(finalMail(C, S, mixed).subject), null);

// 往下走：假库只认用到的几句
function fake(c, answers = [], its = items) {
  const s = { ...C, ...c, marks: [] };
  let queue = [], n = 0;
  const db = async (st, ...v) => {
    const q = st.join('?').replace(/\s+/g, ' ').trim();
    if (q.startsWith("update fretgone.who_mail set status='unsure'") || q.startsWith('update fretgone.who_mail set status=?')) return [];
    if (q.startsWith('select * from fretgone.who_case where stage in')) return ['closed', 'cancelled'].includes(s.stage) ? [] : [{ ...s }];
    if (q.startsWith('select * from fretgone.who_case where ref=? and stage in')) return ['open', 'follow', 'final', 'agreed'].includes(s.stage) ? [{ ...s }] : [];
    if (q.startsWith('select * from fretgone.who_case where ref=?')) return [{ ...s }];
    if (q.startsWith('select id, name, part')) return people;
    if (q.startsWith('select id, n, text')) return its;
    if (q.startsWith('select name from')) return [{ name: S.name }];
    if (q.startsWith('select item_id')) return answers;
    if (q.includes('array_append(marks')) { if (s.marks.includes(v[0])) return []; s.marks.push(v[0]); return [{ ref: s.ref }]; }
    if (q.startsWith('update fretgone.who_case set stage=?')) { s.stage = v[0]; s.follow_at = v[1]; return []; }
    if (q.startsWith('delete from fretgone.who_mail')) { queue = []; return []; }
    if (q.startsWith('insert into fretgone.who_mail')) { queue.push({ id: ++n, email: v[2], subject: v[3], body: v[4], sender: v[5] }); return []; }
    if (q.startsWith("update fretgone.who_mail set status='sending'")) { const x = queue.shift(); return x ? [x] : []; }
    throw new Error(q);
  };
  db.begin = (fn) => fn(db);
  return { db, s };
}
const tick = async (f, at) => { const got = []; await whoClock({ db: f.db, send: async (to, m) => { got.push({ to, ...m }); }, now: new Date(at) }); return got; };
const to = (list) => list.map((m) => m.to).sort().join();
const all = 'a@example.com,b@example.com,c@example.com';
{ // 到期前两天只催没答的，只催一次；到期后给所有人；再过七天只把记录给发起人，只一次
  const f = fake({}, [no(L, 'i1', 'x'), no(L, 'i2', 'y')]);
  assert.deepEqual(await tick(f, '2027-01-10T00:00:00Z'), []);
  assert.equal(to(await tick(f, '2027-01-13T12:00:00Z')), 'c@example.com');
  assert.deepEqual(await tick(f, '2027-01-13T12:10:00Z'), []);
  const got = await tick(f, '2027-01-15T05:01:00Z');
  assert.equal(to(got), all);
  assert.deepEqual(got.map((m) => m.senderName), [undefined, 'Assistant for Dana Cole', 'Assistant for Dana Cole']);
  assert.ok(got[1].body.includes('Oak Hill HOA (the homeowners association): has not answered.'));
  assert.equal(f.s.stage, 'follow');
  assert.deepEqual(await tick(f, '2027-01-16T05:01:00Z'), []);
  assert.equal(to(await tick(f, '2027-01-22T05:02:00Z')), 'a@example.com');
  assert.equal(f.s.stage, 'final');
  assert.deepEqual(await tick(f, '2027-02-22T05:02:00Z'), []);
}
{ // 都答完了不等到期；都有人认就是 agreed；反悔了退回去重新给七天
  const now = new Date('2027-01-08T00:00:00Z');
  let f = fake({}, [no(L, 'i1', 'x'), no(H, 'i1', 'y'), yes(L, 'i2', '2027-01-20')]);
  assert.equal(await f.db.begin((d) => settle(d, C.ref, now)), 'follow');
  assert.equal(new Date(f.s.follow_at).toISOString(), '2027-01-15T00:00:00.000Z');
  // 有一行还有人没答：不提前走
  f = fake({}, [no(L, 'i1', 'x'), yes(L, 'i2', '2027-01-20')]);
  assert.equal(await f.db.begin((d) => settle(d, C.ref, now)), null);
  const a = [yes(L, 'i1', '2027-01-20'), yes(H, 'i2', '2027-01-25')];
  f = fake({}, a);
  assert.equal(await f.db.begin((d) => settle(d, C.ref, now)), 'agreed');
  // 过了日子：问认了的那位；再过三天没动静告诉发起人；各一次
  await tick(f, '2027-01-08T00:10:00Z');
  assert.deepEqual(await tick(f, '2027-01-20T20:00:00Z'), []);
  assert.equal(to(await tick(f, '2027-01-21T13:00:00Z')), 'b@example.com');
  assert.equal(to(await tick(f, '2027-01-24T13:00:00Z')), 'a@example.com');
  a[0] = no(L, 'i1', 'We no longer manage it');
  assert.equal(await f.db.begin((d) => settle(d, C.ref, now)), 'follow');
  f = fake({ stage: 'agreed' }, a, items.map((i) => ({ ...i, done_at: 'x' })));
  assert.equal(await f.db.begin((d) => settle(d, C.ref, now)), 'closed');
}
{ // 回邮件：转给发起人，请他去页面选（只一次）；发起人自己的、草稿的不接
  const f = fake({});
  const get = async (sender, x = f) => { const got = []; const r = await handleWhoMail({ db: x.db, send: async (t, m) => { got.push({ to: t, ...m }); }, subject: `Re: q ${whoTag(C.ref)}`, body: 'Not us.\n\nOn Mon, X wrote:\n> old', sender, mailbox: 'contact@fretgone.com' }); return [r, got]; };
  const [r, got] = await get('b@example.com');
  assert.deepEqual([r, got.map((m) => m.to)], ['party', ['a@example.com', 'b@example.com']]);
  assert.ok(got[0].body.includes('Not us.') && !got[0].body.includes('> old'));
  assert.equal((await get('b@example.com'))[1].length, 1);
  assert.equal((await get('who@example.com'))[0], 'stranger');
  assert.equal((await get('a@example.com'))[0], null);
  assert.equal((await get('b@example.com', fake({ stage: 'draft' })))[0], null);
}
assert.equal(loose(mixed).length, 1);
assert.deepEqual(['José Núñez', '李明', null].map(sentAs), ['Assistant for Jose Nunez', 'Automated assistant', 'Automated assistant']);
// 收信程序的镜像要带上这两个文件
for (const x of ['who-handles.mjs', 'who-handles-lines.mjs']) assert.ok(readFileSync(new URL('./Dockerfile', import.meta.url), 'utf8').includes(`COPY ${x} `), x);
console.log('who handles tests passed');
