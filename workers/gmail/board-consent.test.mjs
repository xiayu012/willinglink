import assert from 'node:assert/strict';
process.env.FRETGONE_MATTER_SECRET = 'test';
const { CONSENT, consentRule, decide, KINDS, mustMeet, needText, noticeDays } = await import('./board-consent-states.mjs');
const { approved, askMail, boardConsentReference, consentTag, consentUrl, handleConsentMail, ownerNotice, recordSections, settle } = await import('./board-consent.mjs');
const { newPersonId, personFromKey, personKey } = await import('./violation-link.mjs');
const { JURISDICTIONS, SWEEPS } = await import('./law-sweeps.mjs');

// 州表：56 个辖区一个不少，和法条扫描记录对得上（引了哪条，记录里就有哪条）
assert.deepEqual(JURISDICTIONS.filter((j) => !CONSENT[j]), []);
const sweep = SWEEPS.find((s) => s.topic.startsWith('董事会能不能不开会'));
for (const j of JURISDICTIONS) for (const k of ['hoa', 'condo']) {
  const law = CONSENT[j][k].law;
  if (law) assert.ok(sweep.where[j].has?.includes(law), `${j} ${k}: ${law}`);
  else assert.equal(consentRule(j, k).mode, 'meeting', `${j} 没读到法律，又没说章程允许，就上会`);
}

// 肯塔基：全体签才算；一个人不同意就上会；沉默到期也上会，绝不算同意
const ky = consentRule('Kentucky', 'hoa');
assert.equal(ky.law, 'KRS 273.375');
assert.equal(mustMeet(ky, 'pay'), '');
assert.equal(mustMeet(ky, 'lawyer'), '');
assert.match(mustMeet(ky, 'assessment'), /open to owners/);
assert.equal(decide(ky, ['yes', 'yes', 'yes'], 4, false), 'open');
assert.equal(decide(ky, ['yes', 'yes', 'yes'], 4, true), 'meeting');
assert.equal(decide(ky, ['yes', 'no'], 4, false), 'meeting');
assert.equal(decide(ky, ['yes', 'yes', 'yes', 'yes'], 4, false), 'signed');
assert.equal(decide(ky, [], 4, true), 'meeting');
// 加州、佛州、伊州、新泽西：一律上会
for (const s of ['California', 'Florida', 'Illinois', 'New Jersey', 'Oregon', 'Arizona', 'Virginia']) for (const k of ['hoa', 'condo']) assert.ok(mustMeet(consentRule(s, k), 'pay'), s);
// 内华达过半数、康州三分之二
assert.equal(decide(consentRule('Nevada', 'hoa'), ['yes', 'yes', 'yes'], 5, false), 'signed');
assert.equal(decide(consentRule('Nevada', 'hoa'), ['no', 'no', 'no'], 5, false), 'meeting');
assert.equal(decide(consentRule('Connecticut', 'condo'), ['yes', 'yes', 'yes'], 5, false), 'open');
assert.equal(decide(consentRule('Connecticut', 'condo'), ['yes', 'yes', 'yes', 'yes'], 5, false), 'signed');
// 科州：到点赞成过半、没人要求开会才成立；要求开会马上上会；没到点先等
const co = consentRule('Colorado', 'hoa');
assert.equal(decide(co, ['yes', 'yes', 'yes'], 5, false), 'open');
assert.equal(decide(co, ['yes', 'yes', 'yes'], 5, true), 'signed');
assert.equal(decide(co, ['yes', 'yes'], 5, true), 'meeting');
assert.equal(decide(co, ['yes', 'yes', 'yes', 'yes', 'meet'], 5, true), 'meeting');
// 田纳西：每个人都得回，过半数即可
assert.equal(decide(consentRule('Tennessee', 'hoa'), ['yes', 'yes', 'no'], 3, false), 'signed');
assert.equal(decide(consentRule('Tennessee', 'hoa'), ['yes', 'yes'], 3, true), 'meeting');
// 只能签执行性的事；特拉华、德州的例外清单
assert.equal(mustMeet(consentRule('Kansas', 'hoa'), 'done'), '');
assert.match(mustMeet(consentRule('Kansas', 'hoa'), 'pay'), /already approved/);
assert.ok(mustMeet(consentRule('Texas', 'hoa'), 'budget') && !mustMeet(consentRule('Texas', 'hoa'), 'pay') && !mustMeet(consentRule('Texas', 'condo'), 'budget') && mustMeet(consentRule('Texas', 'condo'), 'fine'));
// 麻省：章程允许才能签
assert.ok(mustMeet(consentRule('Massachusetts', 'condo'), 'pay') && !mustMeet(consentRule('Massachusetts', 'condo', true), 'pay'));
// 通知期
assert.equal(noticeDays(ky, ['pay']), 4);
assert.equal(noticeDays(ky, ['pay', 'rule']), 14);
assert.equal(noticeDays(consentRule('Louisiana', 'hoa'), ['pay']), 30);
for (const j of JURISDICTIONS) for (const k of ['hoa', 'condo']) assert.ok(needText(consentRule(j, k, true), 3).length > 10 && noticeDays(consentRule(j, k), Object.keys(KINDS)) <= 30);
assert.equal(approved(['yes', 'yes', 'abstain'], 5), false, '会上按全体董事过半数算');

// 链接和违规案的互相打不开
const id = newPersonId();
assert.equal(personFromKey(personKey(id, 'consent'), 'consent'), id);
assert.equal(personFromKey(personKey(id, 'consent')), null);
assert.equal(boardConsentReference(`Re: x ${consentTag('0123456789')}`), '0123456789');

// 一个够用的假库：只认 settle 和收信用到的几句
function fake({ stage = 'signing', state = 'Kentucky', votes = [], signBy = '2027-01-08T00:00:00Z', items = [{ id: 'i1', n: 1, kind: 'pay', text: 'Reimburse Pat $240', status: 'open' }] } = {}) {
  const c = { ref: '0123456789', state, kind: 'hoa', hoa_name: 'Oak Hill HOA', bylaws_allow: false, stage, sign_by: signBy, sign_by_text: 'Friday', meet_at: '2027-01-15T00:00:00Z', when_text: 'January 14 at 7:00 PM EST', meet_url: 'https://meet.example/x', phone: null, marks: [] };
  const people = ['a', 'b', 'c'].map((x, i) => ({ id: x.repeat(20), email: `${x}@example.com`, name: i ? null : 'Pat Lee', starter: !i }));
  const db = async (s, ...v) => {
    const q = s.join('?').replace(/\s+/g, ' ');
    if (q.startsWith('select * from fretgone.board_consent where')) return [c];
    if (q.includes('from fretgone.board_consent_person where')) return people;
    if (q.startsWith('select a.item_id')) return votes.map(([p, item_id, phase, answer]) => ({ person_id: p.repeat(20), item_id, phase, answer }));
    if (q.startsWith('select * from fretgone.board_consent_item')) return items.map((i) => ({ ...i }));
    if (q.startsWith('update fretgone.board_consent_item')) { const i = items.find((x) => x.id === v.at(-1)); i.status = v[0]; if (v.length === 3) i.why = v[1]; return []; }
    if (q.includes("set stage=") ) { const next = q.includes("stage='done'") ? 'done' : v[0]; if (c.stage === next) return []; c.stage = next; return [{ ref: c.ref }]; }
    if (q.includes('array_append(marks')) { if (c.marks.includes(v[0])) return []; c.marks.push(v[0]); return [{ ref: c.ref }]; }
    throw new Error(q);
  };
  return { db, c, items, people };
}
const run = async (f, now) => { const out = []; await settle({ db: f.db, send: async (to, m) => { out.push({ to, ...m }); }, ref: f.c.ref, now: new Date(now) }); return out; };

// 全签：成立，每人一封，附可存档的链接；再跑一次不重发
let f = fake({ votes: [['a', 'i1', 'sign', 'yes'], ['b', 'i1', 'sign', 'yes'], ['c', 'i1', 'sign', 'yes']] });
let out = await run(f, '2027-01-02T00:00:00Z');
assert.equal(out.length, 3);
assert.equal(f.c.stage, 'done');
assert.match(out[0].body, /signed consent is ready[\s\S]*\/record/);
assert.equal((await run(f, '2027-01-02T00:10:00Z')).length, 0);
// 一个人一直不回：到期前等，到期自动发会议通知和议程
f = fake({ votes: [['a', 'i1', 'sign', 'yes'], ['b', 'i1', 'sign', 'yes']] });
assert.equal((await run(f, '2027-01-07T00:00:00Z')).length, 0);
out = await run(f, '2027-01-08T00:01:00Z');
assert.equal(f.c.stage, 'meeting');
assert.match(out[1].subject, /Notice of a board meeting, January 14/);
assert.match(out[1].body, /Agenda:\n1\. Reimburse Pat \$240\. Not every director answered in time\./);
assert.match(out[0].body, /notice to owners today/);
assert.doesNotMatch(out[1].body, /notice to owners today/);
// 会上：两票赞成过半，三小时后收票出记录
f = fake({ stage: 'meeting', items: [{ id: 'i1', n: 1, kind: 'pay', text: 'Reimburse Pat $240', status: 'meeting' }], votes: [['a', 'i1', 'vote', 'yes'], ['b', 'i1', 'vote', 'yes']] });
assert.equal((await run(f, '2027-01-15T01:00:00Z')).length, 0);
const early = fake({ stage: 'meeting', items: [{ id: 'i1', n: 1, kind: 'pay', text: 'x', status: 'meeting' }], votes: ['a', 'b', 'c'].map((x) => [x, 'i1', 'vote', 'yes']) });
assert.equal((await run(early, '2027-01-14T23:55:00Z')).length, 0, '开会前投完也不提前定');
assert.equal((await run(early, '2027-01-15T00:20:00Z')).length, 3);
out = await run(f, '2027-01-15T03:01:00Z');
assert.match(out[2].body, /Approved\./);
assert.equal(f.items[0].status, 'approved');

// 信：科州必须写明不回的后果；肯塔基写明沉默不算同意
const p = f.people[1];
const items = [{ n: 1, text: 'Pay the lawyer $900' }];
assert.match(askMail({ ...f.c, state: 'Colorado' }, p, items, f.people[0], co).body, /treated as abstaining and as not demanding/);
const ask = askMail(f.c, p, items, f.people[0], ky);
assert.match(ask.body, /Not answering does not count as yes/);
assert.ok(ask.body.endsWith(consentUrl(p.id)));
assert.match(ownerNotice(f.c, [{ n: 1, text: 'Pay', status: 'meeting' }, { n: 2, text: 'Hire', status: 'signed' }]), /Owners may attend[\s\S]*written consent, without a meeting:\n2\. Hire\./);
assert.match(ownerNotice(f.c, [{ n: 1, text: 'Pay', status: 'signed' }, { n: 2, text: 'Hire', status: 'approved' }]), /written consent[\s\S]*Votes at the meeting[\s\S]*2\. Hire\. Approved\./);

// 回邮件说同意：不算签名，告诉他一次，转给其他人；陌生人和我们自己的信不理
f = fake();
out = [];
const got = (sender, body = 'Approved, fine by me') => handleConsentMail({ db: f.db, send: async (to, m) => { out.push({ to, ...m }); }, subject: `Re: ${consentTag(f.c.ref)}`, body, sender, mailbox: 'contact@fretgone.com' });
assert.equal(await got('b@example.com'), 'director');
assert.deepEqual(out.map((m) => m.to), ['b@example.com', 'a@example.com', 'c@example.com']);
assert.match(out[0].subject, /not a signature yet/);
out = [];
await got('b@example.com');
assert.equal(out.length, 2, '第二封回信不再提醒');
assert.equal(await got('x@example.com'), null);
assert.equal(await got('contact@fretgone.com'), null);

// 存档文件：同意书每个人一行；会议记录点名，没到过半数写明没有法定人数
const people = f.people;
const doc = recordSections(f.c, people, [{ id: 'i1', n: 1, text: 'Pay', status: 'signed', decided_text: 'January 3' }, { id: 'i2', n: 2, text: 'Hire', status: 'rejected' }],
  [...people.map((x) => ({ item_id: 'i1', person_id: x.id, phase: 'sign', answer: 'yes', signed_name: x.name || 'Ann', at_text: 'January 2' })), { item_id: 'i2', person_id: people[0].id, phase: 'vote', answer: 'yes', signed_name: 'Pat Lee', at_text: 'x' }]);
assert.match(doc[0].lead[0], /under KRS 273\.375\. Each of the 3 directors has signed/);
assert.equal(doc[0].items[0].rows.length, 3);
assert.match(doc[1].lead.join(' '), /no quorum/);
assert.equal(doc[1].items[0].rows[2].answer, 'Did not vote');
// 接回发起人的对话
const talk = (f) => {
  const rows = [{ flow: 'letter_ref', step: 'tap', ref: f.c.ref, vid: 'vid-start-1' }, { flow: 'starter_talk', step: 'bound', ref: f.c.ref, detail: 'vid-start-1' }, { flow: 'trial_state_live', step: 'web:vid-start-1' }];
  const db = (s, ...v) => {
    if (!s.raw) return s;
    const q = s.join('?').replace(/\s+/g, ' ');
    if (!q.includes('funnel_event')) return f.db(s, ...v);
    const where = (x) => Promise.resolve(rows.filter(x));
    if (q.startsWith('select 1 as seen from fretgone.funnel_event where flow in')) return where((r) => v[0].includes(r.flow) && r.step === v[1]);
    if (q.includes("flow='letter_ref'")) return where((r) => r.flow === 'letter_ref' && r.ref === v[0]);
    if (q.includes("step='reply_ai' and ref=")) return where((r) => r.step === 'reply_ai' && r.ref === v[0]);
    if (q.includes("step in ('bound', 'opened')")) return where((r) => r.flow === 'starter_talk' && r.ref === v[0] && r.detail === v[1]);
    if (q.includes("flow = 'starter_talk'")) return where((r) => r.flow === 'starter_talk' && r.ref === v[0] && r.detail === v[1]);
    if (q.includes("values ('escalation', 'reply_ai'")) rows.push({ flow: 'escalation', step: 'reply_ai', ref: v[0], detail: v[1] });
    else if (q.includes("values ('starter_talk'")) rows.push({ flow: 'starter_talk', step: 'answers', ref: v[0], detail: v[1] });
    else if (q.includes("values ('due_step'")) { const d = JSON.parse(q.includes("'waiting', ?") ? v.at(-1) : '{}'); rows.push({ flow: 'due_step', step: v[0], detail: d }); return Promise.resolve([{ id: rows.length }]); }
    return Promise.resolve([]);
  };
  return { db, rows, due: () => rows.filter((r) => r.flow === 'due_step') };
};
const mailIn = async (f, k, opts, body = 'I will sign tonight') => {
  const sent = [];
  await handleConsentMail({ db: k.db, send: async (to) => { sent.push(to); }, subject: `Re: ${consentTag(f.c.ref)}`, body, sender: 'b@example.com', mailbox: 'contact@fretgone.com', ...opts });
  return sent;
};
f = fake();
let k = talk(f);
assert.deepEqual(await mailIn(f, k, { signed: true }), ['b@example.com', 'c@example.com']);
assert.equal(k.due().length, 1);
assert.match(k.due()[0].detail.reply, /I will sign tonight/);
assert.ok(!k.due()[0].detail.letter.includes('/board-consent/'));
await mailIn(f, k, { signed: true });
assert.equal(k.due().length, 1, '同一封不接两遍');
for (const opts of [{}, { signed: true, auto: true }]) {
  f = fake(); k = talk(f);
  assert.deepEqual(await mailIn(f, k, opts), ['b@example.com', 'a@example.com', 'c@example.com']);
  assert.equal(k.due().length, 0);
}
f = fake(); k = talk(f); k.rows.length = 0;
assert.deepEqual(await mailIn(f, k, { signed: true }), ['b@example.com', 'a@example.com', 'c@example.com']);
assert.equal(k.due().length, 0, '找不到对话照旧');
// 到期接一次结果，结果信照发
f = fake({ votes: [['a', 'i1', 'sign', 'yes'], ['b', 'i1', 'sign', 'yes']] });
k = talk(f);
const got2 = [];
for (let i = 0; i < 2; i++) await settle({ db: k.db, send: async (to) => { got2.push(to); }, ref: f.c.ref, now: new Date('2027-01-08T00:01:00Z') });
assert.equal(got2.length, 3);
assert.equal(k.due().length, 1);
assert.match(k.due()[0].detail.answers, /goes to the board meeting[\s\S]*Pat Lee, item 1[\s\S]*b@example.com, item 1/);
console.log('board consent ok');
