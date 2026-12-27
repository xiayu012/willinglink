import assert from 'node:assert/strict';
process.env.FRETGONE_MATTER_SECRET = 'test';
const { costText, countHomes, homesOf, resultLine, resultLines } = await import('./owner-survey-count.mjs');
const { directorMail, handleSurveyMail, inviteMail, surveyRemindMail, surveyResultMail, surveyStartMail, withdrawnMail, withDues, sharedMail, surveyClock, surveyReference, surveyTag } = await import('./owner-survey.mjs');
const { newPersonId, personFromKey, personKey } = await import('./violation-link.mjs');

// 每户费用
assert.equal(costText({ cost: null, per: 'once' }, 60), '');
assert.equal(costText({ cost: 0, per: 'year' }, 60), 'No extra cost');
assert.equal(costText({ cost: 1250.5, per: 'year' }, 60), '$1,250.50 per home, each year');
assert.equal(costText({ cost: 10000, per: 'total' }, 60), 'About $167 per home, once ($10,000 split equally across 60 homes)');

// 按户计票：一户两位业主算一户；不在名单上的户、超出范围的选项不算；没回的单列
const owner = (id, home, email) => ({ id: id.repeat(20), role: 'owner', name: `Owner ${id}`, email, unit: `Lot ${home}`, home, starter: false });
const people = [{ id: 'z'.repeat(20), role: 'board', name: 'Pat Lee', email: 'pat@example.com', starter: true }, owner('a', '1', 'a@example.com'), owner('b', '1', 'b@example.com'), owner('c', '2', 'c@example.com'), owner('d', '3', null), owner('e', '4', 'e@example.com')];
const homes = homesOf(people);
assert.deepEqual(homes.map((h) => [h.home, h.people.length]), [['1', 2], ['2', 1], ['3', 1], ['4', 1]]);
const options = [{ text: 'The association keeps the wall', cost: 60, per: 'year' }, { text: 'Each owner keeps their part', cost: null, per: 'once' }];
const count = (list) => countHomes(options, homes, list.map(([home, choice]) => ({ home, choice })));
const c = count([['1', 1], ['2', 1], ['3', 0], ['99', 2], ['4', 7]]);
assert.deepEqual(c.rows.map((r) => r.count), [2, 0, 1]);
assert.deepEqual([c.answered, c.homes, c.missing], [3, 4, 1]);
assert.equal(resultLine(c), 'Most chose “The association keeps the wall”: 2 of the 3 homes that answered.');
assert.match(resultLine(count([['1', 1], ['2', 2]])), /^It is a tie, with 1 home each/);
assert.equal(resultLine(count([])), 'No home answered, out of 4.');
{ // 最多但没过半，不说成“多数”
  const many = homesOf(Array.from({ length: 5 }, (_, i) => owner(String(i), String(i), null)));
  assert.match(resultLine(countHomes(options, many, [[0, 1], [1, 1], [2, 2], [3, 0], [4, 2]].map(([h, choice]) => ({ home: String(h), choice })).slice(0, 4))), /^Half chose “The association keeps the wall”: 2 of the 4/);
  assert.match(resultLine(countHomes([...options, { text: 'Third' }], many, [[0, 1], [1, 1], [2, 2], [3, 0], [4, 3]].map(([h, choice]) => ({ home: String(h), choice })))), /^The largest group, but less than half, chose “The association/);
}
assert.ok(resultLines(c).includes('Did not answer: 1'));

// 可以选多个：一户对一个选项最多算一次，结果说多少户接受；没开的征询不看 also
{
  const list = [{ home: '1', choice: 1, also: [2, 1] }, { home: '2', choice: 2, also: [] }, { home: '3', choice: 0, also: [] }];
  const m = countHomes(options, homes, list, true);
  assert.deepEqual([m.rows.map((r) => r.count), m.answered, m.missing], [[1, 2, 1], 3, 1]);
  assert.equal(resultLine(m), '“Each owner keeps their part” is accepted by 2 of the 3 homes that answered, more than any other choice.');
  assert.ok(resultLines(m).includes('Each owner keeps their part: 2 homes would accept it') && resultLines(m).includes('None of these: 1'));
  assert.match(resultLine(countHomes(options, homes, [{ home: '1', choice: 1, also: [2] }], true)), /^“The association keeps the wall” and “Each owner keeps their part” are each accepted by 1 of the 1 home that answered\.$/);
  assert.match(resultLine(countHomes(options, homes, [{ home: '1', choice: 0, also: [] }], true)), /^None of the choices was accepted by any of the 1 home/);
  assert.deepEqual(countHomes(options, homes, list).rows.map((r) => r.count), [1, 1, 1]);
}

// 链接和别的功能互相打不开
const id = newPersonId();
assert.equal(personFromKey(personKey(id, 'survey'), 'survey'), id);
assert.equal(personFromKey(personKey(id, 'survey'), 'consent'), null);
assert.equal(surveyReference(`Re: x ${surveyTag('0123456789')}`), '0123456789');

// 邀请信：写明不是表决、一户一份、谁看得到；每个方案和“都不选”都在
const now = new Date('2027-01-10T12:00:00Z');
const base = { ref: '0123456789', hoa_name: 'The Oak Hill HOA', question: 'Who should take care of the wall?', background: 'The plat gives each owner a part.', options, stage: 'open', close_at: '2027-01-15T05:00:00Z', close_text: 'Thursday, January 14, 2027 at 9:00 PM PST', sent_at: '2027-01-05T05:00:00Z', closed_at: null, shared_at: null, share_note: null, marks: [], created_at: '2027-01-04T05:00:00Z' };
const inv = inviteMail(base, people[1], people[0], 4);
for (const part of ['The board of the Oak Hill HOA', '1. The association keeps the wall. $60 per home, each year.', '2. Each owner keeps their part.', '0. None of these.', 'reply to this email with the number', 'This is a survey, not a vote.', 'One answer counts per home', 'only ever see the totals', 'Pat Lee, for the board']) assert.ok(inv.body.includes(part), part);
// 签名、写一段话、只问点名的人（2026-12-27）
{
  const { isEnough, kindOf } = await import('./owner-survey-count.mjs');
  const { readSign, readWords } = await import('./owner-survey-reply.mjs');
  assert.deepEqual(readSign('I sign, Maria Lopez\n\nOn Monday Pat wrote:\n> x'), { picked: [1], extra: false, comment: 'Maria Lopez' });
  assert.equal(readSign('I SIGN\nMaria Lopez').comment, 'Maria Lopez');
  assert.equal(readSign('我签，王小明').comment, '王小明');
  assert.deepEqual(readSign('Yes'), { need: 'name' });
  assert.deepEqual(readSign('No\nThanks').picked, [0]);
  for (const x of ['I sign if the board pays', 'What is this?', 'I sign? not sure', 'I will not']) assert.ok(!readSign(x)?.picked?.[0], x);
  assert.equal(readWords('It leaked in March.\nTwice.').comment, 'It leaked in March.\nTwice.');
  const sign = { ...base, question: 'Call a special meeting', background: 'We ask the board to call a special meeting.', options: [{ text: 'I sign this', cost: null, per: 'once' }], dues: null, asker: { by: 'owner', name: 'Ana Ruiz', how: 'sign', enough: 2 } };
  const yes = (list) => countHomes(sign.options, homes, list.map(([home, choice]) => ({ home, choice })), false, kindOf(sign));
  assert.equal(resultLine(yes([['1', 1], ['2', 0]])), '1 home signed, out of 4 asked. 2 were needed, so 1 more is missing.');
  assert.ok(!isEnough(yes([['1', 1]])) && isEnough(yes([['1', 1], ['2', 1]])));
  assert.equal(resultLine(yes([['1', 1], ['2', 1]])), '2 homes signed, out of 4 asked. 2 were needed, so that is enough.');
  const m = inviteMail(sign, people[1], people[0], 4);
  for (const part of ['Ana Ruiz, an owner in the Oak Hill HOA, asks every home to sign this:', 'We ask the board to call a special meeting.', 'I SIGN and your full name', 'your name and home go with the request']) assert.ok(m.body.includes(part), part);
  assert.ok(!/survey|None of these|number/i.test(m.body.replace(/https:.*/, '')), m.body);
  assert.ok(surveyStartMail(sign, people[0], homes, 1).body.includes('2 signatures are set as enough.'));
  const ask = { ...sign, asker: { by: 'owner', name: 'Ana Ruiz', how: 'write', named: true } };
  const w = inviteMail(ask, { ...people[1], unit: 'Bob' }, people[0], 1).body;
  assert.ok(w.includes('has a question for you:') && w.includes('in your own words') && w.includes('The others who were asked do not.') && !w.includes('every home'), w);
  // 证人陈述：信里说清只写亲眼所见、在本人页面写、打印签字，并先说清可能附进法院材料。
  const st = { ...ask, asker: { ...ask.asker, statement: 'California' } };
  const q = inviteMail(st, { ...people[1], unit: 'Bob' }, people[0], 1).body;
  assert.ok(q.includes('only what you saw or heard yourself') && q.includes('not by email') && q.includes('filed with a court') && !q.includes('just reply to this email'), q);
  assert.ok(surveyStartMail(st, people[0], homes, 0).body.includes('their own witness statement for California'));
  // 选一个的那种一个字没变。
  assert.ok(inv.body.includes('This is a survey, not a vote'));
}
{ // 董事发起、可以选多个、带图：邀请信说清楚，署名仍是董事会
  const s = await withDues(async () => [{ data: { many: true } }], { ...base, options: [{ ...options[0], pic: 'x' }, options[1]] });
  const m = inviteMail(s, people[1], people[0], 4).body;
  assert.ok(m.includes('pick every one your home would accept') && m.includes('There are pictures on your page.') && m.includes('The board of the Oak Hill HOA'));
  assert.ok(!inv.body.includes('pictures') && !inv.body.includes('pick every one'));
}
// 发给全体的结果：只有总数，没有谁选了什么
const pub = sharedMail({ ...base, share_note: 'We will draft an amendment.' }, people[1], c);
assert.ok(pub.body.includes('The association keeps the wall: 2') && pub.body.includes('We will draft an amendment.') && !pub.body.includes('Lot'));

// 业主发起的普通征询：每封信都写他的名字，不冒充董事会；不带会费那套话；记在 owner_dues 里没有 now 的那种不当成会费
{
  const s = await withDues(async () => [{ data: { by: 'owner', name: 'Ana Ruiz' } }], { ...base });
  assert.deepEqual([s.dues, s.asker.name], [null, 'Ana Ruiz']);
  const starter = { ...people[0], name: 'Ana Ruiz' };
  const director = { ...people[0], name: null, starter: false };
  const all = [inviteMail(s, people[1], starter, 4), directorMail(s, director, starter), surveyRemindMail(s, people[1], true), surveyResultMail(s, starter, c), surveyResultMail(s, director, c), sharedMail(s, people[1], c), withdrawnMail(s, people[1]), surveyStartMail(s, starter)];
  for (const m of all) assert.doesNotMatch(`${m.subject}\n${m.body}`, /The board of|for the board|dues|undefined/, m.subject);
  for (const m of [all[0], all[1], all[2], all[5], all[6]]) assert.ok(m.body.includes('Ana Ruiz'), m.subject);
  assert.ok(all[0].body.includes('Ana Ruiz, an owner in the Oak Hill HOA,') && all[0].body.includes('Ana Ruiz and the directors who join this page see your answer') && all[0].body.includes('not a vote'));
  assert.ok(all[3].body.includes('bring it to the board') && !all[4].body.includes('bring it to the board'));
  assert.deepEqual(await withDues(async () => [], { ref: 'x' }), { ref: 'x', dues: null, asker: null });
}

// 靠邻居转链接（2026-12-23）：转出去的那段话不带发起人自己的链接；结果和给董事的信写明不是全小区
{
  const { passOnMail, passOnText, joinUrl } = await import('./owner-survey.mjs');
  const s = await withDues(async () => [{ data: { by: 'owner', name: 'Ana Ruiz', link: true } }], { ...base });
  const starter = { ...people[0], name: 'Ana Ruiz' };
  const own = personKey(starter.id, 'survey');
  assert.ok(passOnText(s, starter).includes(joinUrl(starter.id)) && !passOnMail(s, starter).body.includes(own));
  assert.equal(personFromKey(joinUrl(starter.id).split('/').at(-1), 'survey'), null, '转出去的链接打不开他自己的页面');
  assert.ok(surveyResultMail(s, starter, c).body.includes('not every home') && sharedMail(s, people[1], c).body.includes('as many homes as neighbors could reach'));
  assert.doesNotMatch(directorMail(s, { ...people[0], name: null, starter: false }, starter).body, /asked every home/);
}

// 时钟：假库只认用到的几句
function fake(survey, answers = []) {
  const s = { ...base, marks: [], ...survey };
  let queue = [];
  let n = 0;
  const db = async (st, ...v) => {
    const q = st.join('?').replace(/\s+/g, ' ').trim();
    if (q.startsWith('update fretgone.owner_survey_mail set status=\'unsure\'')) return [];
    if (q.startsWith('select * from fretgone.owner_survey where')) return [{ ...s }];
    if (q.startsWith('select data from fretgone.owner_dues')) return [];
    if (q.startsWith('select id, role')) return people;
    if (q.startsWith('select home, choice')) return answers.map(([home, choice]) => ({ home, choice }));
    if (q.includes('array_append(marks')) { if (s.marks.includes(v[0])) return []; s.marks.push(v[0]); return [{ ref: s.ref }]; }
    if (q.includes("set stage='closed'")) { if (s.stage !== 'open') return []; s.stage = 'closed'; s.closed_at = now; return [{ ...s }]; }
    if (q.startsWith('delete from fretgone.owner_survey_mail')) { queue = []; return []; }
    if (q.startsWith('insert into fretgone.owner_survey_mail')) { queue.push({ id: ++n, email: v[2], subject: v[3], body: v[4] }); return []; }
    if (q.startsWith("update fretgone.owner_survey_mail set status='sending'")) { const x = queue.shift(); return x ? [x] : []; }
    if (q.startsWith('update fretgone.owner_survey_mail set status=')) return [];
    throw new Error(q);
  };
  db.begin = (fn) => fn(db);
  return { db, s, queued: (x) => queue.push(x) };
}
const tick = async (f, at) => { const out = []; await surveyClock({ db: f.db, send: async (to, m) => { out.push({ to, ...m }); }, now: new Date(at) }); return out; };
{ // 过半：只催没回的户，同一户两位业主里有一位答了就都不催；告诉董事还差谁；只一次
  const f = fake({}, [['1', 1]]);
  assert.deepEqual((await tick(f, '2027-01-08T00:00:00Z')), [], '没到一半不催');
  const out = await tick(f, '2027-01-10T12:00:00Z');
  assert.deepEqual(out.map((m) => m.to).sort(), ['c@example.com', 'e@example.com', 'pat@example.com']);
  assert.ok(out.find((m) => m.to === 'pat@example.com').body.includes('Lot 3 (no email on your list)'));
  assert.deepEqual(await tick(f, '2027-01-10T12:10:00Z'), []);
  // 最后一天再催一次，不再告诉董事
  assert.deepEqual((await tick(f, '2027-01-14T06:00:00Z')).map((m) => m.to).sort(), ['c@example.com', 'e@example.com']);
  // 到期：没寄出的提醒作废，结果只给董事，只一次
  f.queued({ id: 99, email: 'late@example.com', subject: 'x', body: 'x' });
  const end = await tick(f, '2027-01-15T05:01:00Z');
  assert.deepEqual(end.map((m) => m.to), ['pat@example.com']);
  assert.ok(end[0].body.includes('Only one home answered') && end[0].body.includes('Did not answer: 3'));
}
{ // 结束三天还没告诉业主：提醒董事一次
  const f = fake({ stage: 'closed', closed_at: '2027-01-06T00:00:00Z' });
  assert.equal((await tick(f, '2027-01-10T00:00:00Z')).length, 1);
  assert.equal((await tick(f, '2027-01-10T01:00:00Z')).length, 0);
}
{ // 回邮件：转给董事，告诉业主去页面选（只一次）；草稿时不理；自己信箱的信不理
  const f = fake({});
  const get = async (sender, x = f) => { const out = []; const r = await handleSurveyMail({ db: x.db, send: async (to, m) => { out.push({ to, ...m }); }, subject: `Re: q ${surveyTag('0123456789')}`, body: 'Keep it as it is.\n\nOn Mon, X wrote:\n> old', sender, mailbox: 'contact@fretgone.com' }); return [r, out]; };
  const [role, out] = await get('c@example.com');
  assert.equal(role, 'owner');
  assert.deepEqual(out.map((m) => m.to), ['pat@example.com', 'c@example.com']);
  assert.ok(out[0].body.includes('Keep it as it is.') && !out[0].body.includes('> old') && out[0].body.includes('write to c@example.com'));
  assert.equal((await get('c@example.com'))[1].length, 1);
  assert.equal((await get('who@example.com'))[0], 'stranger');
  assert.equal((await get('contact@fretgone.com'))[0], null);
  assert.equal((await get('c@example.com', fake({ stage: 'draft' })))[0], null);
}
{ // 发起人给出了原件：邀请信里说一声，没给就不提
  const asker = { by: 'owner', name: 'Ann Lee', records: 'ES:abc12345' };
  const say = (files) => inviteMail({ ...base, dues: null, asker: { ...asker, files } }, { id: 'p1', name: 'Ben', home: '3a' }, { name: 'Ann Lee' }, 3).body;
  assert.match(say(['1', '2']), /You can open the 2 files themselves on your page\./);
  assert.match(say(['1']), /You can open the file itself on your page\./);
  assert.doesNotMatch(say([]) + say(undefined), /open the/);
}
console.log('owner survey tests passed');

// 收齐或结束记一条事件，一份只记一次（2026-12-24）。
for (const [stage, answered, expected] of [['open', ['1', '2', '3', '4'], 1], ['open', ['1'], 0], ['closed', [], 1], ['draft', [], 0]]) {
  const noted = [];
  const marks = [];
  const due = [];
  const ran = [];
  const row = { ...base, stage, marks, closed_at: stage === 'closed' ? '2027-01-09T12:00:00Z' : null, shared_at: stage === 'closed' ? '2027-01-09T13:00:00Z' : null };
  const db = async (st, ...v) => {
    const q = st.join('?').replace(/\s+/g, ' ').trim();
    if (q.startsWith('select * from fretgone.owner_survey where')) return [{ ...row }];
    if (q.startsWith('select id, role')) return people;
    if (q.startsWith('select home, choice')) return answered.map((home) => ({ home, choice: 1 }));
    if (q.includes('array_append(marks')) { if (marks.includes(v[0])) return []; marks.push(v[0]); return [{ ref: row.ref }]; }
    if (q.startsWith('select vid')) return [{ vid: 'team-vid-12345' }];
    if (q.startsWith('insert into fretgone.case_event')) { noted.push(v); return []; }
    if (q.startsWith('insert into fretgone.funnel_event')) { due.push(JSON.parse(v[1])); return [{ id: 7 }]; }
    return [];
  };
  db.begin = async (run) => run(db);
  for (let i = 0; i < 2; i++) await surveyClock({ db, send: async () => {}, now: new Date('2027-01-10T12:00:00Z'), step: async (d) => { ran.push(d); } });
  assert.equal(noted.length, expected, `${stage} ${answered.length}`);
  if (expected) { assert.equal(noted[0][0], 'survey_done'); assert.equal(noted[0][1], `OS:${row.ref}`); assert.equal(noted[0][3], 'web:team-vid-12345'); }
  assert.deepEqual(ran, expected ? [{ vid: 'team-vid-12345', id: 7 }] : []);
  if (expected) { assert.ok(due[0].letter.startsWith(base.question)); assert.match(due[0].answers, /Did not answer/); assert.doesNotMatch(due[0].letter + due[0].answers, /https?:|@/); }
}
console.log('owner survey event tests passed');

{ // 回信里另外写的话接回发起人的对话
  const rows = [];
  const talking = (f, bound = true) => (q, ...v) => {
    if (!q.raw) return q;
    const text = q.join('?');
    if (text.includes("where flow='letter_ref'")) return Promise.resolve(bound ? [{ vid: 'vid-starter-1' }] : []);
    if (text.includes("step in ('bound', 'opened')")) return Promise.resolve([{ seen: 1 }]);
    if (text.startsWith('select 1 as seen from fretgone.funnel_event where flow in')) return Promise.resolve([{ seen: 1 }]);
    if (text.includes("step='reply_ai' and ref=")) return Promise.resolve(rows.filter((r) => r.kind === 'mark'));
    if (text.includes("values ('escalation', 'reply_ai'")) { rows.push({ kind: 'mark', detail: v[1] }); return Promise.resolve([]); }
    if (text.includes("values ('due_step'")) { rows.push({ kind: 'due', detail: v[1] }); return Promise.resolve([{ id: rows.length }]); }
    return f.db(q, ...v);
  };
  const steps = [];
  const get = async (bound, more = {}) => {
    const f = fake({});
    const out = [];
    await handleSurveyMail({ db: talking(f, bound), send: async (to) => { out.push(to); }, subject: `Re: q ${surveyTag('0123456789')}`, body: 'Please fix the gate first.', sender: 'c@example.com', mailbox: 'contact@fretgone.com', signed: true, step: (d) => steps.push(d), ...more });
    return out;
  };
  assert.ok((await get(false)).includes('pat@example.com'));
  assert.ok((await get(true, { signed: false })).includes('pat@example.com'));
  assert.equal(steps.length, 0);
  assert.ok(!(await get(true)).includes('pat@example.com'));
  assert.equal(steps.length, 1);
  assert.match(JSON.parse(rows.find((r) => r.kind === 'due').detail).reply, /Please fix the gate first/);
  assert.ok((await get(true)).includes('pat@example.com')); // 同一封不接两遍
  assert.equal(steps.length, 1);
}
console.log('owner survey talk ok');

{ // 只通知、不用回（2026-12-27）：信里是整张说明，不问、不催、不叫 AI 接着走；只数打开过的户；回信原样转给发起人
  const asker = { by: 'owner', name: 'Ana Ruiz', how: 'read' };
  const s = { ...base, question: 'The facts so far', background: 'The roof bid came in on Monday.', options: [{ text: 'Opened', cost: null, per: 'once' }], dues: null, asker };
  const starter = { ...people[0], name: 'Ana Ruiz' };
  const director = { ...people[0], name: null, starter: false };
  const count = countHomes(s.options, homesOf(people), [{ home: '1', choice: 1 }], false, { how: 'read', named: false, enough: 0 });
  const mails = [inviteMail(s, people[1], starter, 4), surveyStartMail(s, starter, homesOf(people), 1), directorMail(s, director, starter), surveyResultMail(s, starter, count), withdrawnMail(s, people[1])];
  for (const m of mails) assert.doesNotMatch(`${m.subject}\n${m.body}`.replace(/https?:\S+/g, ''), /survey|vote|the board of|undefined/i, m.subject);
  assert.ok(mails[0].body.includes('The roof bid came in on Monday.') && mails[0].body.includes('nothing you need to answer') && mails[0].body.includes('how many homes opened this page, not which ones'));
  assert.ok(mails[1].body.includes('reply to this email with the single word YES') && mails[1].body.includes('print the note for them'));
  assert.ok(mails[3].body.includes('1 of 4 homes opened the page.') && mails[3].body.includes('only read the email is not counted') && !mails[3].body.includes('No answer'));
  const { passOnText } = await import('./owner-survey.mjs');
  const copy = passOnText(s, starter);
  assert.ok(copy.includes('The roof bid came in on Monday.') && copy.includes('I will correct it') && !/https?:/.test(copy));
  // 假时钟：中途和最后一天都不催；到期只给发起人数字，不记“接着走”的事。
  const run = (at, rows) => {
    const marks = []; const sent = []; const events = [];
    const row = { ...s, marks, stage: 'open' };
    const db = async (st, ...v) => {
      const q = st.join('?').replace(/\s+/g, ' ').trim();
      if (q.startsWith('select * from fretgone.owner_survey where')) return [{ ...row }];
      if (q.startsWith('select data from fretgone.owner_dues')) return [{ data: asker }];
      if (q.startsWith('select id, role')) return people;
      if (q.startsWith('select home, choice')) return rows;
      if (q.includes('array_append(marks')) { marks.push(v[0]); return [{ ref: row.ref }]; }
      if (q.includes("set stage='closed'")) { row.stage = 'closed'; return [{ ...row }]; }
      if (q.startsWith('insert into fretgone.owner_survey_mail')) { sent.push(v[2]); return []; }
      if (q.startsWith('insert into fretgone.case_event') || q.startsWith('insert into fretgone.funnel_event')) { events.push(q); return []; }
      return [];
    };
    db.begin = (fn) => fn(db);
    return surveyClock({ db, send: async () => {}, now: new Date(at) }).then(() => ({ sent, events }));
  };
  const all = ['1', '2', '3', '4'].map((home) => ({ home, choice: 1 }));
  assert.deepEqual(await run('2027-01-10T12:00:00Z', []), { sent: [], events: [] });
  assert.deepEqual(await run('2027-01-14T06:00:00Z', []), { sent: [], events: [] });
  assert.deepEqual(await run('2027-01-10T12:00:00Z', all), { sent: [], events: [] });
  assert.deepEqual(await run('2027-01-15T05:01:00Z', []), { sent: ['pat@example.com'], events: [] });
  // 回信：不当作回答，转给发起人，不回“怎么算数”那种信。
  const f = fake({});
  const db = async (st, ...v) => (st.join('?').includes('from fretgone.owner_dues') ? [{ data: asker }] : f.db(st, ...v));
  db.begin = f.db.begin;
  const out = [];
  await handleSurveyMail({ db, send: async (to, m) => { out.push({ to, ...m }); }, subject: `Re: q ${surveyTag('0123456789')}`, body: 'That date is wrong.', sender: 'c@example.com', mailbox: 'contact@fretgone.com', signed: true });
  assert.deepEqual(out.map((m) => m.to), ['pat@example.com']);
  assert.ok(out[0].body.includes('That date is wrong.') && out[0].body.includes('This is a reply to your note.'));
}
console.log('owner survey notice tests passed');
