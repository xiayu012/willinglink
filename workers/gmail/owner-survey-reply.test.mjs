// 回邮件就算答问卷、发起人回 YES 就发出（2026-12-26）。假库只认用到的几句；查询本身在本地空库里按建表语句真跑过。
import assert from 'node:assert/strict';
process.env.FRETGONE_MATTER_SECRET = 'test';
const { readChoice, readGoAhead, freshLines } = await import('./owner-survey-reply.mjs');
const { handleSurveyMail, inviteMail, surveyRemindMail, surveyStartMail, surveyTag } = await import('./owner-survey.mjs');
const { homesOf } = await import('./owner-survey-count.mjs');

const three = [{ text: 'The association keeps the wall', cost: 60, per: 'year' }, { text: 'Each owner keeps their part', cost: null, per: 'once' }, { text: 'Split it' }];
const yn = [{ text: 'Yes, repaint it' }, { text: 'No, leave it' }];
const picked = (body, options = three, many = false) => readChoice(body, options, many)?.picked ?? null;

// 2. 认得出的写法
for (const [body, want] of [['2', [2]], ['2.', [2]], ['I choose 2, thanks', [2]], ['Option 3', [3]], ['#1', [1]], ['b', [2]], ['Each owner keeps their part.', [2]], ['2. Each owner keeps their part', [2]], ['none of these', [0]], ['0', [0]], ['都不选', [0]], ['我选2', [2]], ['第3个', [3]], ['Hi,\n\n2\n\nThanks,\nJane', [2]], ['1\n\nSent from my iPhone', [1]],
  ['2\n\nOn Mon, Jan 4, 2027, FretGone <contact@fretgone.com> wrote:\n> 1. The association keeps the wall', [2]], ['3\n-----Original Message-----\n1. x', [3]], ['1\n在 2027年1月4日，FretGone 写道：\n2', [1]]]) assert.deepEqual(picked(body), want, body);
assert.deepEqual(picked('1 and 3', three, true), [1, 3]);
assert.deepEqual(picked('1、2', three, true), [1, 2]);
for (const [body, want] of [['yes', [1]], ['No.', [2]], ['同意', [1]], ['不同意', [2]]]) assert.deepEqual(picked(body, yn), want, body);

// 3. 认不准就不猜：两个都提到、带条件、提问、超出范围、不能多选、都不选混着选、两个选项分不出正反
for (const body of ['1 or 2', '1 and 3', '2 if it costs less', 'What does 2 cost?', 'Can I pick 2?', '5', 'yes', 'I like the wall one', '2\nbut only if the fee stays', '1\nActually make that 2', 'Not 1', 'Thanks for asking', '', '> 2']) assert.equal(picked(body), null, body);
assert.equal(picked('0 and 1', three, true), null);
assert.equal(picked('yes', three.slice(0, 2)), null);
assert.deepEqual(readChoice('2\n\nThe wall has been leaning for years.', three), { picked: [2], extra: true });
assert.deepEqual(freshLines('yes\n> no'), ['yes']);

// 8. 发起人：单独一句才算
for (const x of ['YES', 'yes.', '是', '发出', 'Yes, send it\n\nThanks,\nAnn']) assert.equal(readGoAhead(x), 'send', x);
for (const x of ['STOP', '不发', 'stop']) assert.equal(readGoAhead(x), 'stop', x);
for (const x of ['yes but change the second choice', 'yes\nbut change choice 2', 'Is it sent?', 'sure, after Friday', '']) assert.equal(readGoAhead(x), null, x);

// ---- 收信这一层 ----
const people = [{ id: 'z'.repeat(20), role: 'board', name: 'Pat', email: 'pat@example.com', starter: true }, { id: 'a'.repeat(20), role: 'owner', name: 'Al', email: 'a@example.com', unit: 'Lot 1', home: '1' }, { id: 'c'.repeat(20), role: 'owner', name: 'Cy', email: 'c@example.com', unit: 'Lot 2', home: '2' }];
const base = { ref: '0123456789', hoa_name: 'The Oak Hill HOA', question: 'Who keeps the wall?', background: '', options: three, stage: 'open', close_at: '2027-01-15T05:00:00Z', close_text: 'Thursday, January 14', sent_at: '2027-01-05T05:00:00Z', marks: [] };
const now = new Date('2027-01-10T12:00:00Z');
function fake(over = {}) {
  const s = { ...base, marks: [], ...over };
  const ran = [], sent = [];
  const db = async (st, ...v) => {
    const q = st.join('?').replace(/\s+/g, ' ').trim();
    ran.push({ q, v });
    if (q.startsWith('select * from fretgone.owner_survey where')) return [{ ...s }];
    if (q.startsWith('select data from fretgone.owner_dues')) return [];
    if (q.startsWith('select id, role')) return people;
    if (q.startsWith('select home, choice')) return [];
    if (q.includes('array_append(marks')) { if (s.marks.includes(v[0])) return []; s.marks.push(v[0]); return [{ ref: s.ref }]; }
    if (q.startsWith('insert into fretgone.owner_survey_answer')) return [{ home: '1' }];
    if (q.includes("set stage='open'")) { if (s.stage !== 'draft') return []; s.stage = 'open'; return [{ ...s }]; }
    if (q.includes("set stage='cancelled'")) { if (s.stage !== 'draft') return []; s.stage = 'cancelled'; return [{ ref: s.ref }]; }
    return [];
  };
  db.begin = (fn) => fn(db);
  const get = async (sender, body, extra = {}) => { const from = sent.length; const role = await handleSurveyMail({ db, send: async (to, m) => { sent.push({ to, ...m }); }, subject: `Re: q ${surveyTag(s.ref)}`, body, sender, mailbox: 'contact@fretgone.com', signed: true, now, ...extra }); return { role, out: sent.slice(from) }; };
  const wrote = (start) => ran.filter((r) => r.q.startsWith(start));
  return { s, ran, get, wrote };
}

{ // 1 和 4：记下、回一句写明记成哪个；只发给本人
  const f = fake();
  const { out } = await f.get('a@example.com', '2');
  assert.equal(f.wrote('insert into fretgone.owner_survey_answer').length, 1);
  assert.ok(f.wrote('insert into fretgone.owner_survey_answer')[0].q.includes("stage='open' and close_at > now()") && f.wrote('insert into fretgone.owner_survey_answer')[0].q.includes('by_board=false'));
  assert.deepEqual(out.map((m) => m.to), ['a@example.com']);
  assert.ok(out[0].body.includes('2. Each owner keeps their part.') && out[0].body.includes('reply to this email with the right number') && out[0].subject.includes(surveyTag(base.ref)));
  const extra = await f.get('a@example.com', '1\n\nIt has been leaning for years.');
  assert.deepEqual(extra.out.map((m) => m.to), ['pat@example.com', 'a@example.com']);
}
{ // 3：认不准，问一次，每次都转给董事
  const f = fake();
  const first = await f.get('a@example.com', '1 or 2?');
  assert.deepEqual(first.out.map((m) => m.to), ['pat@example.com', 'a@example.com']);
  assert.ok(first.out[1].body.includes('Reply with just the number') && first.out[1].body.includes('0. None of these.'));
  assert.deepEqual((await f.get('a@example.com', 'hmm')).out.map((m) => m.to), ['pat@example.com']);
  assert.equal(f.wrote('insert into fretgone.owner_survey_answer').length, 0);
}
{ // 6：发件地址没核验过、自动回复、名单外、截止后，都不记
  const f = fake();
  const unverified = await f.get('a@example.com', '2', { signed: false });
  assert.ok(unverified.out.at(-1).body.includes('choose on your page'));
  assert.deepEqual((await f.get('c@example.com', 'Automatic reply: 2', { auto: true })).out.map((m) => m.to), ['pat@example.com']);
  assert.equal((await f.get('who@example.com', '2')).role, 'stranger');
  const late = await f.get('c@example.com', '2', { now: new Date('2027-01-16T00:00:00Z') });
  assert.ok(late.out.at(-1).body.includes('not counted'));
  assert.equal(f.wrote('insert into fretgone.owner_survey_answer').length, 0);
}
{ // 8：草稿只认发起人本人核验过的邮箱
  const draft = () => fake({ stage: 'draft', close_at: '2027-01-20T05:00:00Z' });
  let f = draft();
  assert.equal((await f.get('a@example.com', 'YES')).role, null);
  assert.ok((await f.get('pat@example.com', 'YES', { signed: false })).out[0].body.includes('nothing has been sent'));
  assert.deepEqual((await f.get('pat@example.com', 'YES', { auto: true })).out, []);
  assert.equal(f.s.stage, 'draft');
  const unsure = await f.get('pat@example.com', 'yes but change the second choice');
  assert.ok(unsure.out[0].body.includes('nothing has been sent') && f.s.stage === 'draft');
  const sent = await f.get('pat@example.com', 'Yes');
  assert.equal(f.s.stage, 'open');
  assert.equal(f.wrote('insert into fretgone.owner_survey_mail').length, 2);
  assert.ok(sent.out[0].subject.includes('on its way'));
  // 发起人本人回 YES 发出的记下来：结果那一步 AI 的话才另寄到这个邮箱（outbox.mjs）。
  assert.ok(f.s.marks.includes('starter_sent'));
  f = draft();
  await f.get('pat@example.com', 'STOP');
  assert.equal(f.s.stage, 'cancelled');
  assert.equal(f.wrote('insert into fretgone.owner_survey_mail').length, 0);
  f = fake({ stage: 'draft', close_at: '2027-01-11T05:00:00Z' });
  assert.ok((await f.get('pat@example.com', 'yes')).out[0].body.includes('too close'));
  assert.equal(f.s.stage, 'draft');
}

// 5 和 8：信里有编号、有“直接回信”、链接还在；没有邮箱的纸条不叫他回信；发起人的确认信写全
{
  const homes = homesOf(people);
  const inv = inviteMail({ ...base, options: [{ ...three[0], pic: 'x' }, three[1]] }, people[1], people[0], 2).body;
  for (const part of ['1. The association keeps the wall', '2. Each owner keeps their part.', '0. None of these.', 'reply to this email with the number', 'Open the link below to see them', '/owner-survey/']) assert.ok(inv.includes(part), part);
  assert.ok(!inviteMail(base, { ...people[1], email: null }, people[0], 2).body.includes('reply to this email'));
  assert.ok(surveyRemindMail(base, people[1], false, 2).body.includes('2. Each owner keeps their part.'));
  const start = surveyStartMail(base, people[0], homes, 1).body;
  for (const part of ['Who keeps the wall?', '1. The association keeps the wall', 'It goes to 2 homes.', '1 of them has no email', 'Thursday, January 14', 'single word YES', 'reply STOP', 'also shows in that chat']) assert.ok(start.includes(part), part);
}
// 编号带理由的算数；带条件、提到别的选项或数字的不算。
{
  const three = [{ text: 'Repaint it' }, { text: 'Replace it' }, { text: 'Get prices first' }];
  for (const [said, n] of [['2, because the old one leaks', 2], ['1. The wood is still fine', 1], ['Option 3 since we need the cost', 3], ['2，因为旧的漏水', 2], ['b - it is falling apart', 2]]) assert.deepEqual(readChoice(said, three)?.picked, [n], said);
  for (const said of ['2, but only under $500', '2, if the board pays', '1 or 2', '2, replace it unless repaint it is cheaper', '2, and 3', '2 people live here', '1, 2', '3, no idea what it costs']) assert.equal(readChoice(said, three), null, said);
}
// 开头明写了编号的：记下，后面的话算附言。
{
  const opts = [{ text: 'Repaint it' }, { text: 'Replace it' }, { text: 'Get prices first' }];
  for (const [said, n] of [['2. Not until I see the budget and the insurance bill. Did anyone get other quotes?', 2], ['2) Only if the fee stays', 2], ['Option 3: get bids first.\n\nAlso the gate is broken, please fix it.', 3], ['1. I would not spend more.\nIs there a reserve?', 1]]) assert.deepEqual(readChoice(said, opts), { picked: [n], extra: true }, said);
  for (const said of ['1. Why now?', 'Option 3: who is bidding?', '1. What is the cost\n2. Who pays', '2. or 3', '2. Actually make that 1', '1. 2. neither works', '5. Not until I see the budget', '2. Better than repaint it, maybe', '2.5 percent is too much', '2 people live here but not me']) assert.equal(readChoice(said, opts), null, said);
}
{ // 原样走收信：记下，附言转给董事，本人收到记成了哪个
  const f = fake();
  const { out } = await f.get('a@example.com', '2. Not until I see the budget and the insurance bill. Did anyone get other quotes?');
  assert.equal(f.wrote('insert into fretgone.owner_survey_answer').length, 1);
  assert.deepEqual(out.map((m) => m.to), ['pat@example.com', 'a@example.com']);
  assert.ok(out[0].body.includes('other quotes') && out[0].body.includes('It was counted as'));
}
console.log('owner survey reply tests passed');
