import assert from 'node:assert/strict';
import {
  callResultEmail, followUpCallResultClock, followUpClock, followUpLetter, followUpOpening, followUpReference, followUpState, followUpSystem, handleFollowUpMail,
  isBusinessHours, isCallableLine, isFollowUpOpening, managerEmail, nextBusinessDay, parseFollowUpBody, twoBusinessDaysAfter,
} from './follow-up.mjs';

const subject = 'Get the manager to answer — Rhode Island [FG-FU-ab12cd34]';
assert.equal(followUpReference(subject), 'ab12cd34');
assert.equal(isFollowUpOpening(subject), true);
assert.equal(isFollowUpOpening(`Re: ${subject}`), false);
assert.equal(followUpState(subject), 'Rhode Island');

const body = ['HOA name: Harbor View Condo', 'Manager email: Office@HarborMgmt.test', 'Manager office phone: (401) 555-0100', 'What you need (one sentence): A copy of this year\'s budget and when the parking lot will be finished.', '', 'Your name: Dana Ortiz', 'Your home (address or unit): Unit 12'].join('\n');
const p = parseFollowUpBody(body);
assert.deepEqual(p, { hoaName: 'Harbor View Condo', managerEmail: 'office@harbormgmt.test', managerPhone: '(401) 555-0100', need: "A copy of this year's budget and when the parking lot will be finished.", name: 'Dana Ortiz', home: 'Unit 12' });

// 工作日
assert.equal(twoBusinessDaysAfter('2026-12-10'), '2026-12-14'); // 周四 → 下周一
assert.equal(nextBusinessDay('2026-12-11'), '2026-12-14'); // 周五 → 周一
assert.equal(isBusinessHours('Rhode Island', new Date('2026-12-10T16:00:00Z')), true); // 东部 11 点
assert.equal(isBusinessHours('Rhode Island', new Date('2026-12-10T02:00:00Z')), false);
assert.equal(isBusinessHours('California', new Date('2026-12-12T20:00:00Z')), false); // 周六

// 话术：以业主的助理说话，不报 FretGone
const c = { owner_name: 'Dana Ortiz', home: 'Unit 12', hoa_name: 'Harbor View Condo', manager_email: 'office@harbormgmt.test', need: 'the budget', emailed_on: '2026-12-10', manager_phone: '(401) 555-0100', calls_made: 1 };
assert.equal(followUpOpening(c), "Hi, I'm calling for Dana Ortiz at Unit 12, Harbor View Condo. They emailed on December 10, 2026 and have no answer yet. When can they expect it?");
assert.doesNotMatch(followUpOpening(c) + followUpSystem(c) + managerEmail('ab12cd34', c).body, /FretGone/);
assert.match(managerEmail('ab12cd34', c).body, /Dana Ortiz \(Unit 12\) asks:\n\nthe budget\n\nPlease reply to this email/);
assert.match(callResultEmail('ab12cd34', c, [{ who: 'assistant', text: 'x' }], 'no answer').body, /No answer\. It tries once more next business day\./);
assert.match(callResultEmail('ab12cd34', c, [{ who: 'them', text: 'We will send it Friday.' }], 'answered').body, /They said:\n\n- We will send it Friday\./);

// 问的是文件、一直没给：给“问问每一户”的链接；问别的事、还要再打一次、电话里已经答了话的不给
{
  const link = /owner-survey\?key=FU-ab12cd34\./;
  const last = { ...c, calls_made: 2 };
  assert.doesNotMatch(followUpLetter('ab12cd34', c).body, link, '没有密钥就不写这一步');
  process.env.FRETGONE_MATTER_SECRET = 'test';
  assert.match(followUpLetter('ab12cd34', c).body, link);
  assert.match(callResultEmail('ab12cd34', last, [], 'no answer').body, link);
  assert.doesNotMatch(callResultEmail('ab12cd34', c, [], 'no answer').body, link);
  assert.doesNotMatch(callResultEmail('ab12cd34', last, [{ who: 'them', text: 'Friday.' }], 'answered').body, link);
  assert.doesNotMatch(followUpLetter('ab12cd34', { ...c, need: 'when the parking lot will be finished' }).body, link);
  // 随口的一句也认得出要的是文件；要修东西、问事情的不算
  for (const need of ['I need a copy of the bylaws.', 'I want to see the contract with the roofing company by January 10', 'Where is the budget? Nobody has sent it since July', 'I have been asking for the financial statements since October; please send them', 'Tell me why my fee went up and send the invoice', "Where's the reserve study?", 'We are still waiting on the insurance certificate', 'Email me the minutes of the last three board meetings']) assert.match(followUpLetter('ab12cd34', { ...c, need }).body, link, need);
  for (const need of ['Please repair the leak under the contract', 'Fix the broken gate by July 30', 'What are the rules on parking?', 'I need the leak repaired under the contract', 'I need to know when the parking lot will be finished', 'Tell me how the budget was set', 'Enforce the rules on barking dogs', 'Send someone to look at the roof']) assert.doesNotMatch(followUpLetter('ab12cd34', { ...c, need }).body, link, need);
  delete process.env.FRETGONE_MATTER_SECRET;
}

// 线路类型：只打座机一类
process.env.TWILIO_ACCOUNT_SID = 'ACx'; process.env.TWILIO_AUTH_TOKEN = 'y';
const lookup = (type) => async () => ({ ok: true, json: async () => ({ line_type_intelligence: { type } }) });
assert.equal(await isCallableLine('401-555-0100', lookup('landline')), true);
assert.equal(await isCallableLine('401-555-0100', lookup('mobile')), false);
assert.equal(await isCallableLine('401-555-0100', async () => ({ ok: false })), false);

// 流程：发起 → 发给物业 + 回业主 → 物业回信转给业主
const cases = new Map(), sent = [];
const db = (strings, ...v) => {
  const q = strings.join('?').replace(/\s+/g, ' ').trim();
  if (q.startsWith('insert into fretgone.funnel_event')) return Promise.resolve([]);
  if (q.startsWith('insert into fretgone.follow_up_case')) {
    if (cases.has(v[0])) return Promise.resolve([]);
    cases.set(v[0], { reference: v[0], owner_email: v[1], owner_name: v[2], home: v[3], state: v[4], hoa_name: v[5], manager_email: v[6], manager_phone: v[7], need: v[8], callable: v[9], call_due: v[10], emailed_on: v[11], stage: v[12], calls_made: 0 });
    return Promise.resolve([{ reference: v[0] }]);
  }
  if (q.startsWith('select * from fretgone.follow_up_case where reference')) return Promise.resolve([cases.get(v[0])].filter(x => x && x.stage !== 'closed'));
  if (q.startsWith("update fretgone.follow_up_case set stage='answered'")) { cases.get(v[0]).stage = 'answered'; return Promise.resolve([]); }
  if (q.startsWith("update fretgone.follow_up_case set stage='closed'")) { cases.get(v[0]).stage = 'closed'; return Promise.resolve([]); }
  throw new Error(q);
};
const deps = { db, mailbox: 'contact@fretgone.com', replyText: (b) => b, sendPlain: async (to, m) => sent.push({ to, ...m }), today: '2026-12-10', checkLine: async () => true };
await handleFollowUpMail({ ref: 'ab12cd34', subject, body, sender: 'dana@example.com' }, deps);
assert.deepEqual(sent.map(m => m.to), ['office@harbormgmt.test', 'dana@example.com']);
assert.match(sent[1].body, /your assistant will call their office \(\(401\) 555-0100\) during business hours/);
assert.equal(cases.get('ab12cd34').state, 'Rhode Island');
assert.equal(cases.get('ab12cd34').call_due, '2026-12-14');
await handleFollowUpMail({ ref: 'ab12cd34', subject: `Re: ${managerEmail('ab12cd34', c).subject}`, body: 'Budget attached. Paving finishes next week.', sender: 'office@harbormgmt.test' }, deps);
assert.equal(sent.at(-1).to, 'dana@example.com');
assert.match(sent.at(-1).body, /Your manager replied:\n\nBudget attached/);
assert.equal(cases.get('ab12cd34').stage, 'answered');

// 缺物业邮箱：不发，告诉业主缺什么
sent.length = 0;
await handleFollowUpMail({ ref: 'zz12cd34', subject: 'Get the manager to answer — Texas [FG-FU-zz12cd34]', body: 'What you need: budget', sender: 'x@example.com' }, deps);
assert.deepEqual(sent.map(m => m.to), ['x@example.com']);
assert.match(sent[0].body, /Missing: the manager's email/);

// 时钟：不能打 → 跟进信；能打且在工作时间 → 打（只打一次）
{
  const rows = [
    { reference: 'a1', owner_email: 'o1@x', callable: false, stage: 'waiting', state: 'Texas', emailed_on: '2026-12-08', manager_email: 'm@x', need: 'n' },
    { reference: 'a2', owner_email: 'o2@x', callable: true, stage: 'waiting', state: 'Texas', emailed_on: '2026-12-08' },
  ];
  const out = [], calls = [], counts = [];
  const sql = (strings, ...v) => {
    const q = strings.join('?').replace(/\s+/g, ' ').trim();
    if (q.startsWith('select * from fretgone.follow_up_case where stage=')) return Promise.resolve(rows.filter(r => r.stage === 'waiting'));
    if (q.startsWith('insert into fretgone.funnel_event')) { counts.push(`${v[1]} ${v[2]} ${v[0]}`); return Promise.resolve([]); }
    if (q.startsWith("update fretgone.follow_up_case set stage='letter_sent'")) { const r = rows.find(x => x.reference === v[0]); if (r.stage !== 'waiting') return Promise.resolve([]); r.stage = 'letter_sent'; return Promise.resolve([r]); }
    if (q.startsWith("update fretgone.follow_up_case set stage='calling'")) { const r = rows.find(x => x.reference === v[0]); if (r.stage !== 'waiting') return Promise.resolve([]); r.stage = 'calling'; return Promise.resolve([r]); }
    throw new Error(q);
  };
  const realNow = Date.now;
  Date.now = () => new Date('2026-12-14T17:00:00Z').getTime();
  const RealDate = Date;
  globalThis.Date = class extends RealDate { constructor(...a) { super(...(a.length ? a : [new RealDate('2026-12-14T17:00:00Z')])); } static now() { return new RealDate('2026-12-14T17:00:00Z').getTime(); } };
  await followUpClock({ sql, sendPlain: async (to, m) => out.push({ to, ...m }), today: '2026-12-14', call: async (c) => calls.push(c.reference) });
  await followUpClock({ sql, sendPlain: async (to, m) => out.push({ to, ...m }), today: '2026-12-14', call: async (c) => calls.push(c.reference) });
  globalThis.Date = RealDate; Date.now = realNow;
  assert.deepEqual(out.map(m => m.to), ['o1@x']);
  assert.match(out[0].subject, /No reply yet: send this/);
  assert.deepEqual(calls, ['a2']);
  assert.deepEqual(counts, ['a1 office/email ignored', 'a1 office/second-email reached', 'a2 office/email ignored', 'a2 office/call reached']);
}

// 电话结果：发给业主；没人接且只打过一次 → 下个工作日再打
{
  const out = [], updates = [];
  const sql = (strings, ...v) => {
    const q = strings.join('?').replace(/\s+/g, ' ').trim();
    if (q.startsWith('update fretgone.follow_up_call set owner_told_at')) return Promise.resolve([{ token: 't', reference: 'a2', result: 'no answer', turns: [{ who: 'assistant', text: 'hi' }] }]);
    if (q.startsWith('select * from fretgone.follow_up_case where reference')) return Promise.resolve([{ reference: 'a2', owner_email: 'o2@x', calls_made: 1, manager_phone: '401', emailed_on: '2026-12-10' }]);
    if (q.startsWith('update fretgone.follow_up_case')) { updates.push({ q, v }); return Promise.resolve([]); }
    throw new Error(q);
  };
  await followUpCallResultClock({ sql, sendPlain: async (to, m) => out.push({ to, ...m }), today: '2026-12-14' });
  assert.match(updates[0].q, /stage='waiting', call_due=/);
  assert.equal(updates[0].v[0], '2026-12-15');
  assert.match(out[0].subject, /Called your manager: no answer/);
}

// 业主直接写给物业、抄送我们
{
  const { isDirectOpening, directState, parseDirectBody } = await import('./follow-up.mjs');
  const subj2 = 'Owner request — Rhode Island [FG-FU-dd12cd34]';
  assert.equal(isDirectOpening(subj2), true);
  assert.equal(directState(subj2), 'Rhode Island');
  const letter = ['Hello,', '', 'I own Unit 12 in Harbor View Condo.', '', "My request: A copy of this year's budget by Friday.", '', 'I tried your office at (401) 555-0100 and have not heard back.', 'Please reply by email (Reply All) with an answer or a date.', '', 'Thank you,', 'Dana Ortiz'].join('\n');
  const d = parseDirectBody(letter, { sender: 'dana@example.com', recipients: ['office@harbormgmt.test', 'contact@fretgone.com'] });
  assert.deepEqual(d, { managerEmail: 'office@harbormgmt.test', managerPhone: '(401) 555-0100', need: "A copy of this year's budget by Friday.", name: 'Dana Ortiz', home: 'Unit 12', hoaName: 'Harbor View Condo' });
  // 没填的占位不算
  assert.equal(parseDirectBody('My request: [one sentence: what you need, and by when]\nI tried your office at [office phone]', { recipients: [] }).need, '');
  const cases2 = new Map(), sent2 = [];
  const db2 = (strings, ...v) => {
    const q = strings.join('?').replace(/\s+/g, ' ').trim();
    if (q.startsWith('insert into fretgone.funnel_event')) return Promise.resolve([]);
    if (q.startsWith('insert into fretgone.follow_up_case')) { cases2.set(v[0], { reference: v[0], owner_email: v[1], manager_email: v[6], stage: v[12], direct: true }); return Promise.resolve([{ reference: v[0] }]); }
    if (q.startsWith('select * from fretgone.follow_up_case where reference')) return Promise.resolve([cases2.get(v[0])].filter(Boolean));
    if (q.startsWith("update fretgone.follow_up_case set stage='answered'")) { cases2.get(v[0]).stage = 'answered'; return Promise.resolve([]); }
    throw new Error(q);
  };
  const deps2 = { ...deps, db: db2, sendPlain: async (to, m) => sent2.push({ to, ...m }) };
  await handleFollowUpMail({ ref: 'dd12cd34', subject: subj2, body: letter, sender: 'dana@example.com', recipients: ['office@harbormgmt.test', 'contact@fretgone.com'] }, deps2);
  assert.deepEqual(sent2.map(m => m.to), ['dana@example.com']); // 不替业主发给物业
  assert.match(sent2[0].body, /Our AI calls \(401\) 555-0100/);
  assert.match(sent2[0].body, /reply DONE so we don't call/);
  await handleFollowUpMail({ ref: 'dd12cd34', subject: `Re: ${subj2}`, body: 'Budget attached.', sender: 'office@harbormgmt.test' }, deps2);
  assert.equal(cases2.get('dd12cd34').stage, 'answered');
  assert.equal(sent2.length, 1); // 业主已经收到 Reply All，不再转一遍
}

console.log('follow-up tests passed');

// 功能写出来的信，收信程序照样读得出要什么、电话、名字
{
  const { parseDirectBody } = await import('./follow-up.mjs');
  const { ownerRequestLetter } = await import('./owner-request-letter.mjs');
  const l = ownerRequestLetter({ request: 'a date to fix the broken gate, by Friday.', asked: 'by email on July 9', phone: '(401) 555-0142', home: '73 Sycamore Court', hoaName: 'Sycamore Court HOA', name: 'Janet Fowler' });
  const p = parseDirectBody(l, { sender: 'janet@example.com', recipients: ['office@pm.example', 'contact@fretgone.com'] });
  if (p.managerEmail !== 'office@pm.example' || p.managerPhone !== '(401) 555-0142' || p.name !== 'Janet Fowler' || p.home !== '73 Sycamore Court' || !/broken gate, by Friday/.test(p.need)) throw new Error(JSON.stringify(p));
  if (!/I asked before: by email on July 9\./.test(l) || /undefined/.test(ownerRequestLetter({}))) throw new Error(l);
}

// 通话结果和物业回信接回点出那封信的网页对话（假的通话结果，不拨电话）
{
  const { noAnswerNote } = await import('./follow-up.mjs');
  const run = async ({ turns, calls = 1, tapped = true, mail }) => {
    const due = [], outbox = [], steps = [], seen = new Set();
    const kase = { reference: 'ee12cd34', owner_email: 'o@x', manager_email: 'office@x', manager_phone: '(401) 555-0100', need: 'the budget', home: 'Unit 12', hoa_name: 'Harbor View', owner_name: 'Dana', calls_made: calls, emailed_on: '2026-12-10', stage: 'calling', direct: true };
    const sql = (strings, ...v) => {
      const q = strings.join('?').replace(/\s+/g, ' ').trim();
      if (q.startsWith('update fretgone.follow_up_call set owner_told_at')) return Promise.resolve([{ token: 'tk', reference: kase.reference, result: 'answered', turns }]);
      if (q.startsWith('select * from fretgone.follow_up_case where reference')) return Promise.resolve([kase]);
      if (q.startsWith('update fretgone.follow_up_case')) return Promise.resolve([]);
      if (q.includes("flow='hand_letter'")) return Promise.resolve([]);
      if (q.startsWith('select vid from fretgone.funnel_event')) return Promise.resolve(tapped ? [{ vid: 'v1' }] : []);
      if (/step='reply_ai'/.test(q) && q.startsWith('select detail')) return Promise.resolve([...seen].map((detail) => ({ detail })));
      if (q.startsWith('select 1 as seen')) return Promise.resolve(seen.has(v[1]) ? [{ seen: 1 }] : []);
      if (q.startsWith("insert into fretgone.funnel_event (flow, step, ref, detail) values ('escalation', 'reply_ai'")) { seen.add(v[1]); return Promise.resolve([]); }
      if (q.startsWith("insert into fretgone.funnel_event (flow, step, ref, detail) values ('due_step'")) { due.push({ key: v[0], ...JSON.parse(v[1]) }); return Promise.resolve([{ id: 7 }]); }
      if (q.startsWith('insert into fretgone.funnel_event')) return Promise.resolve([]);
      if (q.startsWith('insert into fretgone.outbox')) { outbox.push(v); return Promise.resolve([]); }
      throw new Error(q);
    };
    const step = (d) => steps.push(d);
    if (mail) await handleFollowUpMail({ ref: kase.reference, subject: 'Re: Owner request', body: mail.body, sender: mail.sender, signed: mail.signed }, { db: sql, sendPlain: async () => {}, replyText: (b) => b, mailbox: 'contact@fretgone.com', today: '2026-12-14', step });
    else await followUpCallResultClock({ sql, sendPlain: async () => {}, today: '2026-12-14', step });
    return { due, outbox, steps };
  };
  const answered = await run({ turns: [{ who: 'assistant', text: 'When?' }, { who: 'them', text: 'We will send it Friday.' }] });
  assert.equal(answered.due[0].key, 'web:v1');
  assert.equal(answered.due[0].reply, '- We will send it Friday.');
  assert.match(answered.due[0].letter, /My request: the budget\./);
  assert.deepEqual(answered.steps, [{ vid: 'v1', id: 7 }]);
  assert.equal(answered.outbox.length, 0);
  const once = await run({ turns: [], calls: 1 });
  assert.equal(once.due.length + once.outbox.length, 0, '第一次没人接不说话');
  const twice = await run({ turns: [], calls: 2 });
  assert.deepEqual(twice.outbox, [['web:v1', noAnswerNote({ manager_phone: '(401) 555-0100' }), 'call_no_answer:ee12cd34']]);
  assert.equal(twice.due.length, 0);
  assert.equal((await run({ turns: [], calls: 2, tapped: false })).outbox.length, 0);
  const mailed = await run({ mail: { body: 'Budget attached.', sender: 'office@x', signed: true } });
  assert.equal(mailed.due[0].reply, 'Budget attached.');
  assert.equal((await run({ mail: { body: 'Budget attached.', sender: 'office@x', signed: false } })).due.length, 0);
  assert.equal((await run({ mail: { body: 'Budget attached.', sender: 'neighbor@x', signed: true } })).due.length, 0);
}
console.log('follow-up chat return ok');
