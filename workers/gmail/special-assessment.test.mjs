import assert from 'node:assert/strict';
import { addMonths, assessmentNoticeLetter, engineerLetter, hasQuietOwner, quietOwnerLetter, ballotText, countText, homeAccount, homesOf, loanOf, owed, rowsOf, schedule, split, tally, thresholdLines, voteHomes } from './special-assessment-letter.mjs';
import { HALF, loanCost, loanLaw } from './loan-rules.mjs';
import { assessmentUrl, newPersonId, personFromKey } from './special-assessment-link.mjs';
import { assessmentPlan, homesNeeded, planNotes } from './special-assessment-rules.mjs';
import { approvalsNeeded, assessmentClock, assessmentReference, assessmentTag, handleAssessmentMail, ownerLetter } from './special-assessment.mjs';
import { MEETING_STATES } from './special-meeting-states.mjs';

process.env.FRETGONE_MATTER_SECRET = 'test-only';

// 链接：改一个字就不认；违规案那边的链接不能拿来用。
const id = newPersonId();
const key = assessmentUrl(id).split('/').pop();
assert.equal(personFromKey(key), id);
assert.equal(personFromKey(`${id}.${'0'.repeat(32)}`), null);
assert.equal(personFromKey(''), null);

// 帖主的情形：伊州 8 户公寓、9000 美元、章程写全体的 67%。
const ask = { state: 'Illinois', kind: 'condo', total: 9000, budget: 0, homes: 8, docs: 'vote', docsPct: 67, docsBase: 'all' };
const il = assessmentPlan(ask);
assert.deepEqual([il.mode, il.base, il.pct, il.fromDocs, homesNeeded(8, il.pct)], ['approve', 'all', 67, true, 6]);
assert.equal(il.emergency.law, '765 ILCS 605/18(a)(8)');
assert.match(planNotes(ask, il).join(' '), /ask a lawyer whether the vote/);
const eight = Array.from({ length: 8 }, (_, i) => ({ home: `u${i}`, unit: `Unit ${i + 1}`, weight: 1 }));
const vote = (yes, no) => [...Array.from({ length: yes }, (_, i) => ({ home: `u${i}`, yes: true })), ...Array.from({ length: no }, (_, i) => ({ home: `u${7 - i}`, yes: false }))];
assert.equal(tally(il, eight, vote(5, 0)).outcome, 'open');
assert.equal(tally(il, eight, vote(5, 0), true).outcome, 'failed', '到场的全同意，但全体不到 67%');
assert.equal(tally(il, eight, vote(6, 0)).outcome, 'passed');
assert.equal(tally(il, eight, vote(0, 3)).outcome, 'failed', '3 户反对，已经不可能了');
// 同样 5 比 0，按投票的算就过了。
const voting = assessmentPlan({ ...ask, docsBase: 'voting' });
assert.equal(tally(voting, eight, vote(5, 0)).outcome, 'open', '没结束不提前宣布');
assert.equal(tally(voting, eight, vote(5, 0), true).outcome, 'passed');
assert.equal(tally(voting, eight, [], true).outcome, 'failed');
assert.match(countText(eight, tally(il, eight, vote(5, 1))), /^5 for, 1 against, 2 not voting, out of 8 homes$/);
// 刚好一半不算过半数；不在名单上的户不算。
assert.equal(homesNeeded(8, 50), 5);
assert.equal(tally(il, eight, [{ home: 'nobody', yes: true }]).cast, 0);
// 法定人数。
assert.equal(tally(assessmentPlan({ ...ask, docsPct: 50, docsBase: 'voting', quorumPct: 50 }), eight, vote(4, 0), true).outcome, 'failed');

// 否决制：没人来就生效；过半数全体反对才倒。
const ct = assessmentPlan({ state: 'Connecticut', kind: 'condo', total: 9000, budget: 20000, homes: 8, docs: 'silent' });
assert.equal(ct.mode, 'reject');
assert.equal(tally(ct, eight, [], true).outcome, 'passed');
assert.equal(tally(ct, eight, vote(0, 4), true).outcome, 'passed');
assert.equal(tally(ct, eight, vote(0, 5)).outcome, 'failed');
assert.equal(assessmentPlan({ state: 'Connecticut', kind: 'condo', total: 1000, budget: 20000, homes: 8, docs: 'silent' }).mode, 'board');
// 加州：5% 以内董事会定；超过就秘密票，且压过文件。没填预算当超过。
const ca = assessmentPlan({ state: 'California', kind: 'hoa', total: 9000, budget: 0, homes: 8, docs: 'vote', docsPct: 80, docsBase: 'all' });
assert.deepEqual([ca.mode, ca.base, ca.pct, ca.quorumPct, ca.secret, ca.fromDocs, ca.noticeMin], ['approve', 'voting', 50, 50, true, false, 30]);
assert.equal(assessmentPlan({ state: 'California', kind: 'hoa', total: 900, budget: 100000, homes: 8, docs: 'silent' }).mode, 'board');
assert.equal(assessmentPlan({ state: 'Kentucky', kind: 'hoa', total: 900, homes: 8, docs: 'vote', docsPct: 67, docsBase: 'all' }).mode, 'reject');
// 没读到规定的州：不编一条法出来。
const oh = assessmentPlan({ state: 'Ohio', kind: 'hoa', total: 900, homes: 8, docs: 'silent' });
assert.deepEqual([oh.mode, oh.law], ['board', '']);
assert.match(planNotes({ state: 'Ohio', docs: 'silent' }, oh).join(' '), /found no state law/);

// 1k5qhue：新泽西 14 户公寓，章程要三分之二、30 天通知。漏水不能套承重结构那条；章程自己有紧急条款才走章程。
{
  const nj = { state: 'New Jersey', kind: 'condo', total: 415000, homes: 14, docs: 'vote', docsPct: 66.67, docsBase: 'all', docsNotice: 30 };
  const p = assessmentPlan(nj);
  assert.deepEqual([p.mode, p.law, p.noticeMin, p.noticeStated, p.emergency], ['approve', '', 30, false, null]);
  assert.match(planNotes(nj, p).join(' '), /30 days’ notice.*load-bearing/);
  assert.equal(assessmentPlan({ ...nj, docsEmergency: true }).emergency.law, '');
  assert.equal(assessmentPlan({ ...nj, docsEmergency: true, structure: true }).emergency.law, 'N.J.S.A. § 45:22A-45a');
  assert.equal(assessmentPlan({ ...nj, state: 'Illinois', docsNotice: 5 }).noticeMin, 10, '章程写得比法条短，按法条');
  assert.equal(assessmentPlan({ ...nj, state: 'Alaska', docsNotice: 45 }).noticeMin, 30, '不超过法条的上限');
  const e = engineerLetter({ project: 'the roof and the heat pump balconies', reason: 'water comes in at both', total: 415000, state: 'New Jersey', name: 'Lee' }, 'January 2, 2027');
  assert.match(e, /\$415,000[^]*cannot judge without testing[^]*primary load bearing system[^]*If nothing is urgent, please say so/);
  assert.doesNotMatch(e + engineerLetter({}, 'x'), /undefined|NaN|FretGone/);
  assert.doesNotMatch(engineerLetter({ state: 'Ohio' }, 'x'), /N\.J\.S\.A/);
}

// 钱：分文不差，月底不跳月，付的钱先抵最早一期。
assert.deepEqual(split(100, [1, 1, 1]), [33.34, 33.33, 33.33]);
for (const [sum, w] of [[9000, [12.5, 12.5, 30, 45]], [1234.57, [1, 1, 1, 1, 1, 1, 1]]]) assert.equal(Math.round(split(sum, w).reduce((a, b) => a + b, 0) * 100), Math.round(sum * 100));
assert.equal(addMonths('2027-01-31', 1), '2027-02-28');
assert.deepEqual(schedule(1000, 3, '2027-01-31').map((r) => [r.due, r.amount]), [['2027-01-31', 333.34], ['2027-02-28', 333.33], ['2027-03-31', 333.33]]);
const acc = homeAccount(schedule(1125, 3, '2027-02-01'), 400, '2027-03-05');
assert.deepEqual([acc.balance, acc.overdue, acc.lateSince, acc.next.due], [725, 350, '2027-03-01', '2027-04-01']);
assert.equal(homeAccount(schedule(1125, 3, '2027-02-01'), 1125, '2028-01-01').overdue, 0);

// 协会贷款：借款的规则和摊派的规则取更严的那条，通知期取长的。
const lend = (state, kind, extra = {}) => assessmentPlan({ state, kind, total: 400000, budget: 100000, homes: 8, docs: 'silent', loan: { rate: 7, months: 120 }, ...extra });
const wa = lend('Washington', 'hoa');
assert.deepEqual([wa.mode, wa.noticeMin, wa.noticeMax, wa.loanSpend, wa.voteLaw], ['reject', 14, 50, true, 'RCW § 64.90.525(3); RCW § 64.90.405(4)']);
const ctLoan = lend('Connecticut', 'condo');
assert.deepEqual([ctLoan.mode, ctLoan.base, ctLoan.pct, ctLoan.noticeMin, ctLoan.noticeLaw], ['approve', 'all', 50, 14, 'Conn. Gen. Stat. § 47-261e(d) and (e)'], '否决制的摊派，借款要过半数点头');
const hi = lend('Hawaii', 'condo', { budget: 10000000 });
assert.deepEqual([hi.pct, hi.byShare, tally(hi, eight, vote(4, 0)).outcome, tally(hi, eight, vote(3, 0), true).outcome], [HALF, true, 'passed', 'failed'], '夏威夷刚好一半就够');
assert.equal(lend('Hawaii', 'condo').pct, 50, '超预算 20% 要过半数，比一半更严');
assert.deepEqual([lend('Ohio', 'hoa').pct, lend('Ohio', 'hoa', { loanDocs: 'none' }).mode], [75, 'board']);
assert.deepEqual([lend('Indiana', 'hoa').paper, lend('Indiana', 'hoa').noticeMin, loanLaw({ state: 'Indiana', kind: 'hoa', total: 4000 }).rule], [true, 30, undefined]);
assert.deepEqual([lend('Texas', 'condo', { loanDocs: 'vote' }).pct, lend('Texas', 'condo', { loanDocs: 'vote', loanPct: 51 }).pct, lend('Texas', 'condo').mode], [67, 51, 'board']);
const own = lend('Michigan', 'condo', { loanDocs: 'vote', loanPct: 60 });
assert.deepEqual([own.mode, own.pct, own.byDocs, own.voteLaw], ['approve', 60, true, '']);
assert.match(planNotes({ state: 'Michigan', docs: 'silent', loan: {} }, lend('Michigan', 'condo')).join(' '), /no state law on when an association in Michigan may borrow/);
assert.match(planNotes({ state: 'Nevada', kind: 'hoa', docs: 'silent' }, lend('Nevada', 'hoa')).join(' '), /only if your declaration says so/);
assert.equal(lend('California', 'hoa', { loanDocs: 'vote', loanPct: 67 }).secret, true, '加州会员投票照样是秘密票');
assert.equal(wa.emergency, null);
// 月供：各户加起来正好是协会每月要还的，利息照实写；没有利息也算得出。
assert.deepEqual(loanCost(18500, 7, 120), { monthly: 214.81, total: 25777.2, interest: 7277.2 });
assert.deepEqual(loanCost(1200, 0, 12), { monthly: 100, total: 1200, interest: 0 });
{
  const c = { ref: 'abcdefghij', data: { project: 'the well', total: 400000, reserves: 0, dueOn: '2027-04-01', installments: 120, loan: { rate: 7, months: 120, spend: 'drilling $400,000' } } };
  const all = eight.map((h) => rowsOf(c, eight, h.home));
  assert.ok(all.every((r) => r.length === 120 && r.every((x) => x.amount === r[0].amount)));
  assert.equal(Math.round(all.reduce((a, r) => a + r[0].amount, 0) * 100), Math.round(loanOf(c.data).monthly * 100));
  assert.equal(Math.round(all.flat().reduce((a, r) => a + r.amount, 0) * 100), Math.round(owed(c.data) * 100));
}

// 同一户两位业主：一票、一份钱。
const two = homesOf([{ home: 'a', unit: 'A', weight: 1 }, { home: 'a', unit: 'A', weight: 1 }, { home: 'b', unit: 'B', weight: 1 }]);
assert.equal(two.length, 2);

// 点头：真正要钱的信要过半数董事。
assert.deepEqual([approvalsNeeded('notice', 5), approvalsNeeded('levy', 5), approvalsNeeded('levy', 1), approvalsNeeded('emergency', 5, 'two-thirds'), approvalsNeeded('emergency', 3, 'two-thirds'), approvalsNeeded('emergency', 3, 'all')], [1, 3, 1, 4, 2, 3]);

// 每个州、每种房、每种情形的每封信都写得出来，没有空格子。
const meeting = { at: '2027-02-10T01:00:00Z', tz: 'America/Chicago', when: 'Tuesday, February 9, 2027, 7:00 PM CST', url: 'https://meet.example/x' };
const person = { id, name: 'Sam Lee', unit: 'Unit 1', home: 'u0', email: 'sam@example.com' };
const BAD = /undefined|NaN|null|\[object|\[(?!FG-SA| {2}\])|Infinity|—/;
for (const state of MEETING_STATES) for (const kind of ['condo', 'hoa']) for (const extra of [{}, { docs: 'vote', docsPct: 67 }, { improvement: true, budget: 1000000 }, { byShare: true, reserves: 2000, installments: 3 }, { loan: { rate: 7, months: 120, spend: 'bricks $9,000' }, installments: 120 }, { loan: { rate: 0, months: 18, spend: '' }, installments: 18, loanDocs: 'vote' }]) {
  const data = { project: 'tuck-pointing the brick walls', reason: 'water is getting in', ifNot: 'the walls keep breaking down', total: 9000, reserves: 0, other: 0, budget: 0, installments: 1, dueOn: '2027-04-01', docs: 'silent', docsBase: 'all', emergencyWhy: 'bricks are falling', meeting, result: { passed: true, on: '2027-02-10', text: '6 for' }, name: 'Pat Doe', role: 'President', ...extra };
  const c = { ref: 'abcdefghij', state, kind, hoa_name: 'Oak Condo', stage: 'draft', data };
  const plan = assessmentPlan({ ...data, state, kind, homes: 8 });
  assert.ok(plan.noticeMin <= plan.noticeMax, state);
  for (const k of ['notice', 'levy', 'emergency', 'failed', 'withdrawn', 'final']) {
    if (k === 'emergency' && !plan.emergency) continue;
    const m = ownerLetter(k, c, plan, eight, person, rowsOf(c, eight, 'u0'), k === 'final' ? { spent: 8500, left: 500 } : {});
    assert.doesNotMatch(m.subject + m.body, BAD, `${state} ${kind} ${k}`);
    assert.equal(assessmentReference(`Re: ${m.subject}`), 'abcdefghij');
  }
  assert.doesNotMatch([...planNotes({ ...data, state }, plan), ...thresholdLines(plan, voteHomes(c, eight)), assessmentNoticeLetter({ ...data, state, homes: 8 }, plan), ballotText(c, plan, person, 1125)].join('\n'), BAD, `${state} ${kind}`);
}

// 收信和时钟：假数据库，只认这几句查询。
const day = (n) => new Date(Date.parse('2027-02-09T18:00:00Z') + n * 864e5);
function fake(over = {}) {
  const s = { marks: new Set(), events: [], cases: [{ ref: 'abcdefghij', state: 'Illinois', kind: 'condo', hoa_name: 'Oak Condo', stage: 'voting', data: { project: 'tuck-pointing', total: 9000, installments: 1, dueOn: '2027-04-01', docs: 'vote', docsPct: 67, docsBase: 'all', online: true, noticedOn: '2027-01-20', leviedOn: '2027-02-12', meeting, ...over.data }, ...over.case }], votes: over.votes ?? [], money: over.money ?? [] };
  const people = [{ id: 'b'.repeat(20), role: 'board', name: 'Pat', email: 'pat@example.com', unit: null, home: null, weight: 1 }, ...eight.map((h, i) => ({ id: `${i}`.repeat(20), role: 'owner', name: `Owner ${i}`, email: i === 7 ? null : `o${i}@example.com`, unit: h.unit, home: h.home, weight: 1 }))];
  const db = async (q, ...v) => {
    const text = q.join('?');
    if (/array_append\(marks/.test(text)) { if (s.marks.has(v[0])) return []; s.marks.add(v[0]); return [{ ref: v[1] }]; }
    if (/special_assessment_event/.test(text)) { s.events.push(v); return []; }
    if (/special_assessment_mail/.test(text)) return [];
    if (/special_assessment_person/.test(text)) return people;
    if (/special_assessment_letter/.test(text)) return [];
    if (/special_assessment_vote/.test(text)) return s.votes;
    if (/special_assessment_money/.test(text)) return s.money;
    if (/from fretgone\.special_assessment where/.test(text)) return s.cases;
    throw new Error(`unexpected query: ${text}`);
  };
  const sent = [];
  return { db, sent, s, send: async (to, m) => { sent.push([to, m.subject, m.body]); } };
}
{
  // 会前四天：没投票、有邮箱的各提醒一次，投过的不打扰，董事收一份名单；再跑不重发。
  const f = fake({ votes: [{ home: 'u0', yes: true, counted: true }, { home: 'u1', yes: true, counted: false }] });
  const run = () => assessmentClock({ db: f.db, send: f.send, today: '2027-02-06', now: day(-4) });
  await run();
  const to = f.sent.map((x) => x[0]);
  assert.ok(!to.includes('o0@example.com') && to.includes('o1@example.com') && to.includes('pat@example.com'), '只是打算的也要提醒');
  assert.equal(f.sent.length, 7);
  assert.match(f.sent[0][2], /6 of 8.*not voting has the same effect as voting no/s);
  await run();
  assert.equal(f.sent.length, 7, '不重发');
}
{
  // 缴款：到期前 7 天提醒；过期 3 天才催；谈了付款计划的不催。
  const f = fake({ case: { stage: 'levied' }, data: { plans: { u2: { until: '2027-12-01', text: '$100 a month' } } }, money: [{ home: 'u0', amount: 1125 }] });
  await assessmentClock({ db: f.db, send: f.send, today: '2027-03-27', now: day(46) });
  assert.deepEqual(f.sent.map((x) => x[0]), ['o1', 'o3', 'o4', 'o5', 'o6'].map((x) => `${x}@example.com`));
  f.sent.length = 0;
  await assessmentClock({ db: f.db, send: f.send, today: '2027-04-02', now: day(52) });
  assert.equal(f.sent.length, 0);
  await assessmentClock({ db: f.db, send: f.send, today: '2027-04-05', now: day(55) });
  assert.equal(f.sent.filter((x) => /^Past due: \$1,125/.test(x[1])).length, 5);
  const list = f.sent.find((x) => x[0] === 'pat@example.com');
  assert.match(list[1], /homes are past due/);
  assert.match(list[2], /Unit 8/, '没有邮箱的那户也在董事的名单里');
}
{
  // 贷款要还好几年：只提醒第一期；第三年才有人漏交，董事只收一封，不把前面各期补报一遍。
  const f = fake({ case: { stage: 'levied' }, data: { loan: { rate: 7, months: 120, spend: '' }, installments: 120 }, money: eight.map((h, i) => ({ home: h.home, amount: i ? 104.5 * 26 : 0 })) });
  await assessmentClock({ db: f.db, send: f.send, today: '2027-04-27', now: day(77) });
  assert.equal(f.sent.filter((x) => /^Due /.test(x[1])).length, 0);
  f.sent.length = 0;
  await assessmentClock({ db: f.db, send: f.send, today: '2029-04-20', now: day(800) });
  assert.equal(f.sent.filter((x) => x[0] === 'pat@example.com').length, 1);
}
{
  // 业主回信：转给董事，告诉他回信不算票；陌生人不收回信；还是草稿的案子不理。
  const f = fake();
  const subject = `Re: Proposed special assessment ${assessmentTag('abcdefghij')}`;
  const got = await handleAssessmentMail({ db: f.db, send: f.send, subject, body: 'I vote yes\n\nOn Mon, Pat wrote:\n> hi', sender: 'O1@example.com', mailbox: 'contact@example.com' });
  assert.equal(got, 'owner');
  assert.deepEqual(f.sent.map((x) => x[0]), ['pat@example.com', 'o1@example.com']);
  assert.ok(!/> hi/.test(f.sent[0][2]) && /not counted as a vote/.test(f.sent[1][2]));
  f.sent.length = 0;
  assert.equal(await handleAssessmentMail({ db: f.db, send: f.send, subject, body: 'hello', sender: 'x@example.com', mailbox: 'contact@example.com' }), 'stranger');
  assert.deepEqual(f.sent.map((x) => x[0]), ['pat@example.com']);
  assert.equal(await handleAssessmentMail({ db: f.db, send: f.send, subject: 'hello', body: 'x', sender: 'x@example.com', mailbox: 'c@example.com' }), null);
}
// 一户不回话、也不肯出钱（2026-12-23，13or285）
{
  const story = "The second-floor owner agrees. The third owner hasn't lived there for two years, balked at the cost, turned down my offer to have a contractor of their choice look at it, and now won't talk at all.";
  assert.ok(hasQuietOwner(story));
  assert.ok(hasQuietOwner('One of the owners ignores our emails about the roof.'));
  assert.ok(!hasQuietOwner('The other owner agrees and paid. The roofer has not called back yet.\nWe need a vote.'));
  assert.ok(!hasQuietOwner('We are 8 units and need $9,000 for tuck-pointing.'));
  const d = { project: 'replacing the shared roof', total: 30000, homes: 3, fronts: true };
  const ma = quietOwnerLetter(d, 'January 6, 2027');
  assert.match(ma, /share would be \$10,000[\s\S]*Send a contractor you trust[\s\S]*pay your share to the contractor first[\s\S]*agree on a plan/);
  const other = quietOwnerLetter({ ...d, total: 0, fronts: false }, 'January 6, 2027');
  assert.match(other, /\$____________/);
  assert.doesNotMatch(other, /§|\$0|contractor first|FretGone/);
  const plan = assessmentPlan({ state: 'Massachusetts', kind: 'condo', total: 0, homes: 3 });
  const notice = assessmentNoticeLetter({ project: 'the roof', total: 0, homes: 3, ifNot: 'The roof keeps leaking' }, plan);
  assert.match(notice, /The cost is \$____________\.[\s\S]*If the work is not done: the roof keeps leaking\./);
  assert.doesNotMatch(notice, /\$0/);
}

// 接回发起人的对话
{
  const talk = { by: 'b'.repeat(20), letter: 'The roof notice.' };
  const subject = `Re: Proposed special assessment ${assessmentTag('abcdefghij')}`;
  // 带对话的库：认得出 tap、有底稿，其余照 fake。
  const talking = (over = {}, tap = true) => {
    const f = fake({ ...over, data: { talk, ...over.data } });
    const rows = [];
    const db = (q, ...v) => {
      if (!q.raw) return q;
      const text = q.join('?');
      if (text.includes("where flow='letter_ref'")) return Promise.resolve(tap ? [{ vid: 'vid-starter-1' }] : []);
      if (text.startsWith('select 1 as seen from fretgone.funnel_event where flow in')) return Promise.resolve([{ seen: 1 }]);
      if (text.includes("step='reply_ai' and ref=")) return Promise.resolve(rows.filter((r) => r.kind === 'reply'));
      if (text.includes("step in ('bound', 'opened')")) return Promise.resolve(v[1] === 'vid-starter-1' ? [{ seen: 1 }] : []);
      if (text.includes("flow = 'starter_talk'")) return Promise.resolve(rows.filter((r) => r.kind === 'answers' && r.detail === v[1]));
      if (text.includes("values ('escalation', 'reply_ai'")) rows.push({ kind: 'reply', detail: v[1] });
      else if (text.includes("values ('starter_talk'")) rows.push({ kind: 'answers', detail: v[1] });
      else if (text.includes("values ('due_step'")) { rows.push({ kind: 'due', detail: v[1] }); return Promise.resolve([{ id: rows.length }]); }
      else return f.db(q, ...v);
      return Promise.resolve([]);
    };
    return { ...f, db, due: () => rows.filter((r) => r.kind === 'due').map((r) => JSON.parse(r.detail)) };
  };
  const steps = [];
  const f = talking();
  let heard = 0;
  const mail = (over) => handleAssessmentMail({ db: f.db, send: f.send, subject, body: 'Why so much?', sender: 'o1@example.com', mailbox: 'contact@example.com', signed: true, step: (d) => steps.push(d), heard: () => heard++, ...over });
  await mail();
  assert.equal(f.sent.length, 0, 'AI 接手了，发起人不再收转发');
  assert.deepEqual([steps.length, heard, f.due()[0].letter], [1, 1, 'The roof notice.']);
  assert.match(f.due()[0].reply, /Owner 1, .*wrote:\nWhy so much\?/);
  await mail();
  assert.equal(f.due().length, 1, '同一封不接两遍');
  f.sent.length = 0;
  await mail({ body: 'Another question', signed: false });
  await mail({ body: 'Out of office', auto: true });
  await mail({ body: 'hello', sender: 'x@example.com' });
  assert.equal(f.due().length, 1, '没核验、自动回复、名单外的不接');
  assert.equal(f.sent.filter((x) => x[0] === 'pat@example.com').length, 3);
  const none = talking({}, false);
  await handleAssessmentMail({ db: none.db, send: none.send, subject, body: 'Why?', sender: 'o1@example.com', mailbox: 'contact@example.com', signed: true });
  assert.deepEqual([none.due().length, none.sent.map((x) => x[0])], [0, ['pat@example.com']], '找不到对话照旧');
  // 票齐、会开完。
  const all = talking({ votes: eight.map((h) => ({ home: h.home, yes: true, counted: true })) });
  const later = async (d) => { steps.push(d); };
  steps.length = 0;
  await assessmentClock({ db: all.db, send: all.send, today: '2027-02-10', now: day(1), step: later });
  await assessmentClock({ db: all.db, send: all.send, today: '2027-02-10', now: day(1), step: later });
  assert.equal(all.due().length, 2);
  assert.match(all.due()[0].answers, /8 for/);
  assert.match(all.due()[1].answers, /meeting is over/);
  assert.ok(!all.sent.some((x) => x[0] === 'pat@example.com' && /Close the vote/.test(x[1])));
  assert.equal(steps.length, 2);
}

console.log('special assessment ok');

// 董事点头前先听到的：网上点的算不算票，和还有哪些没弄清。
{
  const { voteBrief } = await import('./special-assessment-letter.mjs');
  const { assessmentPlan } = await import('./special-assessment-rules.mjs');
  const homes = [1, 2, 3].map((n) => ({ home: String(n), weight: 1 }));
  const make = (a) => voteBrief(assessmentPlan({ kind: 'hoa', total: 9000, homes: 3, ...a }), a, homes);
  const paper = make({ state: 'Illinois', docs: 'vote', docsPct: 67 });
  assert.match(paper.counts, /only what an owner intends/);
  assert.ok(paper.unclear.some((u) => u.includes('quorum')));
  assert.match(make({ state: 'Illinois', docs: 'vote', docsPct: 67, online: true }).counts, /counted as votes/);
  assert.match(make({ state: 'California', budget: 10000 }).counts, /inspector/);
  assert.match(make({ state: 'Texas', docs: 'silent' }).counts, /not an owners/);
}

// 不涉钱的表决：门槛、秘密投票、选举计票和信。
{
  const { motionPlan, motionBody, motionBallot, electionResult } = await import('./owner-motion.mjs');
  const { thresholdLines, voteBrief } = await import('./special-assessment-letter.mjs');
  const homes = [1, 2, 3, 4, 5, 6].map((n) => ({ home: String(n), weight: 1 }));
  const make = (state, motion, extra = {}) => { const data = { motion, docs: 'silent', ...extra }; const plan = motionPlan({ ...data, state, kind: 'condo', homes: 6 }); return { data, plan, c: { hoa_name: 'Oak', data } }; };
  const am = make('Arizona', { kind: 'amendment', text: 'No short rentals.' });
  assert.match(thresholdLines(am.plan, homes)[0], /5 of 6 \(A\.R\.S\. §33-1227\(A\)\)/);
  assert.match(motionBody('levy', am.c, am.plan, homes), /recorded/);
  const ca = make('California', { kind: 'election', text: '', candidates: ['A', 'B'], seats: 1 });
  assert.equal(ca.plan.secret, true);
  assert.match(voteBrief(ca.plan, ca.data, homes).counts, /inspector/);
  const tx = make('Texas', { kind: 'removal', text: '', person: 'Dan' });
  assert.equal(tx.plan.mode, 'open');
  assert.match(voteBrief(tx.plan, tx.data, homes).unclear.join(' '), /notice period/);
  assert.match(motionBody('notice', tx.c, tx.plan, homes), /removing Dan/);
  assert.match(motionBallot(ca.c, ca.plan, { unit: '2' }), /Vote for up to 1/);
  assert.match(electionResult({ candidates: ['A', 'B', 'C'], seats: 2 }, [4, 2, 2]), /Elected: A\.[^]*tie/);
}
