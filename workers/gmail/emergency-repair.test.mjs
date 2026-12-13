import assert from 'node:assert/strict';
import {
  DEFAULT_DEFINITION, closedLog, emergencyClock, handleEmergencyPlanMail, handleEmergencyReportMail, isPlanOpening, majority, ownerNotice,
  parseDirectorLine, parseDirectorReply, parsePlanBody, parseReport, parseVendorLine, parseVote, planReference, planSummary, reportAckToOwner,
  reportReference, vendorFor,
} from './emergency-repair.mjs';

assert.equal(planReference('Emergency repair plan — Maple Court [FG-EP-ab12cd34]'), 'ab12cd34');
assert.equal(isPlanOpening('Emergency repair plan — Maple Court [FG-EP-ab12cd34]'), true);
assert.equal(isPlanOpening('Re: Emergency repair plan — Maple Court [FG-EP-ab12cd34]'), false);
assert.deepEqual(reportReference('Emergency [FG-EM-ab12cd34]'), { ref: 'ab12cd34', number: null });
assert.deepEqual(reportReference('Re: Emergency #3 at X [FG-EM-ab12cd34-3]'), { ref: 'ab12cd34', number: 3 });

assert.deepEqual(parseDirectorLine('- Pat Kim, pat@Example.com, (410) 555-0100'), { email: 'pat@example.com', name: 'Pat Kim', phone: '(410) 555-0100' });
assert.equal(parseDirectorLine('- '), null);
assert.equal(majority(3), 2);
assert.equal(majority(4), 3);

assert.deepEqual(parseVendorLine('- Plumbing / water leak: Harbor Plumbing, 410-555-0199, Dispatch@Harbor.test'),
  { trade: 'Plumbing / water leak', name: 'Harbor Plumbing', phone: '410-555-0199', email: 'dispatch@harbor.test' });
assert.equal(parseVendorLine('- Electrical: '), null);

const body = [
  'Community name: Maple Court Condominium',
  'Approved vendors (trade: name, 24-hour phone, email):',
  '- Plumbing / water leak: Harbor Plumbing, 410-555-0199, dispatch@harbor.test',
  '- Electrical: ',
  '- Locksmith: KeyFast, 410-555-0188',
  'Spending limit per emergency ($): 1,500',
  'Directors in call order (name, email, phone), one per line:',
  '- Pat Kim, pat@example.com, 410-555-0100',
  '- Lee Chen, lee@example.com, 410-555-0101',
  '- Ana Ruiz, ana@example.com',
  '- ',
  `What counts as an emergency: ${DEFAULT_DEFINITION}`,
].join('\n');
const p = parsePlanBody(body);
assert.equal(p.community, 'Maple Court Condominium');
assert.deepEqual(p.directors.map(d => d.email), ['pat@example.com', 'lee@example.com', 'ana@example.com']);
assert.equal(p.cap, 1500);
assert.deepEqual(p.vendors, ['Plumbing / water leak: Harbor Plumbing, 410-555-0199, dispatch@harbor.test', 'Locksmith: KeyFast, 410-555-0188']);

// 报修内容挑工种
assert.equal(vendorFor(p.vendors, 'Water coming through my ceiling').name, 'Harbor Plumbing');
assert.equal(vendorFor(p.vendors, 'Front entry door lock is broken').name, 'KeyFast');
assert.equal(vendorFor(p.vendors, 'Sparks from the hallway outlet'), null); // 没有电工
assert.equal(vendorFor(p.vendors, 'Something weird'), null);

const summary = planSummary(p, p.directors);
assert.match(summary, /Approved vendors, up to \$1,500:/);
assert.match(summary, /Harbor Plumbing, 410-555-0199/);
assert.doesNotMatch(summary, /dispatch@harbor/);
const notice = ownerNotice('ab12cd34', p, p.directors);
assert.match(notice, /Fire, gas, injury: 911\./);
assert.match(notice, /Call or text \(650\) 686-2424\ncontact@fretgone\.com/);
assert.doesNotMatch(notice, /Do not|Please/);
assert.doesNotMatch(notice, /mailto:/);
assert.doesNotMatch(notice, /pat@example\.com|dispatch@harbor/);

const ack = reportAckToOwner('ab12cd34', 1, { ...p, ownerMayCall: true }, vendorFor(p.vendors, 'leak'));
assert.match(ack.subject, /Emergency #1 received/);
// 2026-12-11：业主不能自己叫人（董事会没允许时）；每句按实际发生的写
{
  const v = vendorFor(p.vendors, 'leak');
  const noCall = reportAckToOwner('ab12cd34', 1, { ...p, ownerMayCall: false }, v, { calling: true, smsOk: true, emailOk: true });
  assert.match(noCall.subject, /Emergency #1 received/);
  assert.doesNotMatch(noCall.body, /Call Harbor|Other approved vendors/);
  assert.match(noCall.body, /We texted Harbor Plumbing\. Our AI calls them/);
  assert.match(noCall.body, /We sent Harbor Plumbing your report\./);
  assert.match(noCall.body, /Harbor Plumbing has not confirmed yet/);
  const failed = reportAckToOwner('ab12cd34', 1, p, v, { calling: false, smsOk: null, emailOk: false });
  assert.match(failed.body, /Our email to Harbor Plumbing could not be sent\.\nWe are asking your other repair companies\./);
  const smsFail = reportAckToOwner('ab12cd34', 1, p, v, { calling: true, smsOk: false, emailOk: true });
  assert.match(smsFail.body, /Our text to Harbor Plumbing could not be sent\. Our AI will call them in 2 minutes\./);
}
assert.match(ack.body, /shutoff valve/);

assert.equal(parseVote('APPROVE'), 'approve');
assert.equal(parseVote('No'), 'no');
assert.equal(parseVote('Can we raise the limit?'), null);
assert.deepEqual(parseDirectorReply('TAKE'), { kind: 'take' });
assert.deepEqual(parseDirectorReply('Confirmed, tech on the way'), { kind: 'confirm' });
assert.deepEqual(parseDirectorReply('On my way'), { kind: 'confirm' });
assert.deepEqual(parseDirectorReply('DONE $1,200.50'), { kind: 'done', cost: 1200.5 });
assert.equal(parseDirectorReply('Arriving at 3pm, is someone home?'), null);
assert.deepEqual(parseReport('What is happening: water through ceiling\nWhere (unit or area): 3B bathroom\nYour phone: 410-555-0123'), { what: 'water through ceiling', where: '3B bathroom', phone: '410-555-0123' });
assert.match(closedLog('ab12cd34', 2, { cap: 1500 }, { name: 'Harbor Plumbing' }, 2400).body, /above the \$1,500/);

// 假数据库：发起 → 两票生效 → 报漏水（直接派给水管工）→ 水管工确认 → 转话 → DONE；
// 报电路（没有电工）→ 董事 TAKE；30 分钟没确认 → 叫董事。
function fakeDb() {
  const plans = new Map(), directors = [], reports = [], consents = [];
  const db = (strings, ...v) => {
    const q = strings.join('?').replace(/\s+/g, ' ').trim();
    if (q.startsWith('insert into fretgone.funnel_event')) return Promise.resolve([]);
    if (q.startsWith('select reference from fretgone.emergency_owner where contact')) return Promise.resolve(/^owner\d*@example\.com$/.test(v[0]) || directors.some(d => d.email === v[0]) ? [...plans.keys()].map(reference => ({ reference })) : []);
    if (q.startsWith('select count(*)::int as n from fretgone.emergency_owner')) return Promise.resolve([{ n: 3 }]);
    if (q.startsWith('select contact from fretgone.emergency_owner')) return Promise.resolve([{ contact: 'owner@example.com' }]);
    if (q.startsWith('insert into fretgone.emergency_verify')) return Promise.resolve([{ id: 7 }]);
    if (q.startsWith('select reference, unit, text, contacts from fretgone.emergency_verify')) return Promise.resolve([{ reference: 'ab12cd34', unit: 'unit 3B', text: 'water', contacts: ['owner@example.com'] }]);
    if (q.startsWith('insert into fretgone.call_consent')) { consents.push({ token: v[0], role: v[2], email: v[4], phone: v[5] }); return Promise.resolve([{ token: v[0] }]); }
    if (q.startsWith('update fretgone.call_consent set revoked_at')) { const hit = consents.filter(c => c.email === v[1] && !c.revoked); for (const c of hit) c.revoked = v[0]; return Promise.resolve(hit); }
    if (q.startsWith('insert into fretgone.emergency_plan ')) {
      if (plans.has(v[0])) return Promise.resolve([]);
      plans.set(v[0], { reference: v[0], organizer_email: v[1], community: v[2], cap: v[3], vendors: v[5], definition: v[6], status: v[7], next_report: 1 });
      return Promise.resolve([{ reference: v[0] }]);
    }
    if (q.startsWith('insert into fretgone.emergency_plan_director')) { directors.push({ reference: v[0], email: v[1], name: v[2], phone: v[3], position: v[4], form_token: v[5], vote: null }); return Promise.resolve([]); }
    if (q.startsWith('select * from fretgone.emergency_plan ')) return Promise.resolve(plans.has(v[0]) ? [plans.get(v[0])] : []);
    if (q.startsWith('select email, name, phone, position, vote')) return Promise.resolve(directors.filter(d => d.reference === v[0]).sort((a, b) => a.position - b.position).map(d => ({ ...d })));
    if (q.startsWith('update fretgone.emergency_plan_director set vote')) { directors.find(d => d.reference === v[1] && d.email === v[2]).vote = v[0]; return Promise.resolve([]); }
    if (q.startsWith("update fretgone.emergency_plan set status='active'")) {
      const x = plans.get(v[0]);
      if (x.status !== 'proposed') return Promise.resolve([]);
      x.status = 'active';
      return Promise.resolve([{ reference: v[0] }]);
    }
    if (q.startsWith('update fretgone.emergency_plan set next_report')) { const x = plans.get(v[0]); x.next_report++; return Promise.resolve([{ n: x.next_report - 1 }]); }
    if (q.startsWith('insert into fretgone.emergency_report')) {
      reports.push({ reference: v[0], number: v[1], reporter_email: v[2], status: v[6], vendor_name: v[7], vendor_email: v[8], taken_by: null, escalated_at: null, created_at: Date.now() });
      return Promise.resolve([]);
    }
    if (q.startsWith('select * from fretgone.emergency_report')) return Promise.resolve(reports.filter(r => r.reference === v[0] && r.number === v[1]).map(r => ({ ...r })));
    if (q.startsWith("update fretgone.emergency_report set status='open'")) { const r = reports.find(x => x.reference === v[0] && x.number === v[1]); if (r.status === 'dispatched') r.status = 'open'; return Promise.resolve([]); }
    if (q.startsWith('update fretgone.emergency_report set vendor_name=null')) { const r = reports.find(x => x.reference === v[0] && x.number === v[1]); if (!r.vendor_email) return Promise.resolve([]); Object.assign(r, { vendor_name: null, vendor_email: null, status: 'dispatched' }); return Promise.resolve([{ number: r.number }]); }
    if (q.startsWith('select r.what, r.location')) return Promise.resolve([]);
    if (q.startsWith("update fretgone.emergency_report set status='confirmed'")) {
      const r = reports.find(x => x.reference === v[2] && x.number === v[3]);
      if (!['open', 'dispatched'].includes(r.status)) return Promise.resolve([]);
      Object.assign(r, { status: 'confirmed', vendor_name: v[0], vendor_email: v[1] });
      return Promise.resolve([{ number: r.number }]);
    }
    if (q.startsWith("update fretgone.emergency_report set status='taken'")) {
      const r = reports.find(x => x.reference === v[1] && x.number === v[2]);
      if (!['open', 'dispatched', 'confirmed'].includes(r.status) || r.taken_by) return Promise.resolve([]);
      Object.assign(r, { status: 'taken', taken_by: v[0] });
      return Promise.resolve([{ number: r.number }]);
    }
    if (q.startsWith("update fretgone.emergency_report set status='closed'")) { Object.assign(reports.find(x => x.reference === v[1] && x.number === v[2]), { status: 'closed', cost: v[0] }); return Promise.resolve([]); }
    if (q.startsWith('select name from fretgone.emergency_alert')) return Promise.resolve([]);
    if (q.startsWith('update fretgone.emergency_report r set escalated_at')) {
      const hit = reports.filter(r => ['open', 'dispatched'].includes(r.status) && !r.escalated_at && r.created_at < Date.now() - 30 * 60_000);
      for (const r of hit) r.escalated_at = Date.now();
      return Promise.resolve(hit.map(r => ({ reference: r.reference, number: r.number, reporter_email: r.reporter_email, vendor_name: r.vendor_name, vendor_email: r.vendor_email })));
    }
    throw new Error(`unexpected query: ${q}`);
  };
  db.array = (a) => a;
  return { db, plans, reports, consents };
}
const f = fakeDb();
const sent = [];
const deps = { db: f.db, mailbox: 'contact@fretgone.com', replyText: (b) => b, sendPlain: async (to, mail) => { sent.push({ to, ...mail }); } };
await handleEmergencyPlanMail({ ref: 'ab12cd34', subject: 'Emergency repair plan — Maple Court [FG-EP-ab12cd34]', body, sender: 'pat@example.com' }, deps);
// 2026-12-12：链接在业主的信里，开头只回业主一句
assert.deepEqual(sent, []); // 2026-12-13 jimmy：不再回"董事会收到了"
sent.length = 0;
await handleEmergencyReportMail({ ref: 'ab12cd34', number: null, body: 'leak', sender: 'owner@example.com' }, deps);
assert.equal(sent.length, 0); // 生效前不受理
await handleEmergencyPlanMail({ ref: 'ab12cd34', subject: 'Re: Approve [FG-EP-ab12cd34]', body: 'APPROVE', sender: 'pat@example.com' }, deps);
await handleEmergencyPlanMail({ ref: 'ab12cd34', subject: 'Re: Approve [FG-EP-ab12cd34]', body: 'yes', sender: 'lee@example.com' }, deps);
// 2026-12-13 jimmy：一位董事同意就开通；第二位的同意不算改功能意见
assert.equal(f.plans.get('ab12cd34').status, 'active');
// 生效后：请有电话 + 邮箱的供应商和董事同意被 AI 打电话（KeyFast 没邮箱、Ana 没电话：不请）
assert.deepEqual(f.consents.map(c => `${c.role}:${c.email}`), ['vendor:dispatch@harbor.test']); // 董事只收邮件
assert.deepEqual(f.consents.map(c => c.role), ['vendor']);
const consentMail = sent.find(m => m.to === 'dispatch@harbor.test');
assert.match(consentMail.subject, /emergency jobs: reply YES to get calls and texts \[FG-CC-[a-z0-9]{24}\]/);
// 邮件回 STOP CALLS：撤回
await handleEmergencyPlanMail({ ref: 'ab12cd34', subject: 'Re: Let our AI call you [FG-EP-ab12cd34]', body: 'STOP CALLS', sender: 'dispatch@harbor.test' }, deps);
assert.equal(f.consents.find(c => c.email === 'dispatch@harbor.test').revoked, 'email STOP CALLS');
assert.match(sent.at(-1).subject, /Calls stopped/);
sent.length = 0;

// 漏水：业主马上拿到水管工电话，水管工收到派工，董事只收抄送
await handleEmergencyReportMail({ ref: 'ab12cd34', number: null, body: 'What is happening: water through ceiling\nWhere (unit or area): 3B\nYour phone: 410-555-0123', sender: 'owner@example.com' }, deps);
// 2026-12-11：先真的发给修理公司，再按实际结果告诉业主
assert.equal(sent[0].to, 'dispatch@harbor.test');
assert.match(sent[0].body, /^Emergency job: Water leak\n\nWhere: 3B\nOwner: 410-555-0123\nApproved up to \$1,500\n/);
assert.ok(sent[0].body.split('\n').every(l => l.length <= 70)); // 不被邮件程序折行
assert.doesNotMatch(sent[0].body + sent[0].subject, /FretGone/);
assert.equal(sent[1].to, 'owner@example.com');
assert.match(sent[1].subject, /\[FG-EM-ab12cd34-1\]/);
assert.match(sent[1].body, /We sent Harbor Plumbing your report\./);
assert.match(sent[1].body, /What we sent Harbor Plumbing at/); // 回执和原件合成一封

assert.equal(sent.filter(m => /sent to Harbor Plumbing/.test(m.subject)).length, 3);
assert.equal(f.reports[0].status, 'dispatched');
sent.length = 0;
await handleEmergencyReportMail({ ref: 'ab12cd34', number: 1, body: 'Confirmed, tech there in 40 min', sender: 'dispatch@harbor.test' }, deps);
assert.equal(f.reports[0].status, 'confirmed');
assert.match(sent.at(-1).subject, /Harbor Plumbing confirmed emergency #1/);
await handleEmergencyReportMail({ ref: 'ab12cd34', number: 1, body: 'Is the building water shutoff in the garage?', sender: 'dispatch@harbor.test' }, deps);
assert.equal(sent.at(-1).to, 'owner@example.com');
assert.match(sent.at(-1).body, /Harbor Plumbing wrote:/);
await handleEmergencyReportMail({ ref: 'ab12cd34', number: 1, body: 'Yes, left of the door', sender: 'owner@example.com' }, deps);
assert.equal(sent.at(-1).to, 'dispatch@harbor.test');
sent.length = 0;
await handleEmergencyReportMail({ ref: 'ab12cd34', number: 1, body: 'DONE 2,400', sender: 'dispatch@harbor.test' }, deps);
assert.equal(f.reports[0].status, 'closed');
assert.equal(sent.filter(m => /^Closed: emergency #1/.test(m.subject)).length, 4);
assert.match(sent.find(m => m.to === 'pat@example.com').body, /closed by Harbor Plumbing.*\$2,400[\s\S]*above the \$1,500/);

// 电路：没有电工 → 董事 TAKE，抢单只有第一个成功
sent.length = 0;
await handleEmergencyReportMail({ ref: 'ab12cd34', number: null, body: 'What is happening: sparks from hallway outlet\nWhere (unit or area): 2nd floor hall\nYour phone: 410-555-0124', sender: 'owner2@example.com' }, deps);
const ack2 = sent.find(m => m.to === 'owner2@example.com');
assert.match(ack2.subject, /Emergency #2 received/);
assert.doesNotMatch(ack2.body, /Other approved vendors/); // 董事会没允许业主自己叫人时，不把修理公司名单给业主
assert.ok(sent.some(m => m.to === 'dispatch@harbor.test')); // 工种对不上：名单上全问一遍
assert.match(sent.find(m => m.to === 'owner2@example.com').body, /We are asking all your repair companies/);
assert.equal(sent.filter(m => /asking the repair companies/.test(m.subject)).length, 3);
assert.equal(sent.filter(m => /reply TAKE/i.test(m.subject + m.body)).length, 0); // 出事不找董事
sent.length = 0;
await handleEmergencyReportMail({ ref: 'ab12cd34', number: 2, body: 'TAKE', sender: 'lee@example.com' }, deps);
assert.match(sent.find(m => m.to === 'owner2@example.com').body, /Lee Chen, a director, is handling your report\. Phone: 410-555-0101/);
await handleEmergencyReportMail({ ref: 'ab12cd34', number: 2, body: 'take', sender: 'pat@example.com' }, deps);
assert.match(sent.at(-1).subject, /already taken/);

// 30 分钟没确认：叫董事
await handleEmergencyReportMail({ ref: 'ab12cd34', number: null, body: 'What is happening: toilet overflowing\nWhere (unit or area): 5A', sender: 'owner3@example.com' }, deps);
f.reports[2].created_at -= 31 * 60_000;
sent.length = 0;
await emergencyClock({ sql: f.db, sendPlain: deps.sendPlain });
assert.equal(sent.filter(m => /Still open: emergency #3/.test(m.subject) && /Harbor Plumbing has not confirmed/.test(m.body)).length, 3);
assert.match(sent.find(m => m.to === 'owner3@example.com').body, /KeyFast, 410-555-0188/);
sent.length = 0;
await emergencyClock({ sql: f.db, sendPlain: deps.sendPlain });
assert.equal(sent.length, 0); // 只提醒一次

// 一个董事邮箱就放行（很多董事会只有一个公共邮箱）；一个都没有才让业主补
const g = fakeDb();
const sent2 = [];
await handleEmergencyPlanMail({ ref: 'zz12cd34', subject: 'Emergency repair plan — X [FG-EP-zz12cd34]', body: 'Hi', sender: 'pat@example.com', recipients: ['board@example.com'] }, { ...deps, db: g.db, sendPlain: async (to, m) => { sent2.push({ to, ...m }); } });
assert.equal(sent2.length, 0);
assert.equal(g.plans.get('zz12cd34').status, 'proposed');
await handleEmergencyPlanMail({ ref: 'zy12cd34', subject: 'Emergency repair plan — X [FG-EP-zy12cd34]', body: 'Hi', sender: 'pat@example.com', recipients: [] }, { ...deps, db: g.db, sendPlain: async (to, m) => { sent2.push({ to, ...m }); } });
assert.equal(sent2.length, 1);
assert.match(sent2[0].body, /your board's email address/);

// Gmail 约 76 字折行（2026-12-10 生产实测过）
const wrapped = 'Hello FretGone,\r\n\r\nCommunity name: FretGone Test Condo\r\nApproved vendors (trade: name, 24-hour phone,\r\nemail):\r\n- Plumbing / water leak: Test Plumbing, 410-555-0199,\r\nfg-owner1@agentmail.to\r\nSpending limit per emergency ($): 1000\r\nDirectors in call order (name, email, phone), one per line:\r\n- Test Director A, a@example.test, 410-555-0100\r\n- Test Director B, b@example.test\r\n';
const w = parsePlanBody(wrapped);
assert.equal(w.cap, 1000);
assert.equal(w.directors.length, 2);
assert.equal(parseVendorLine(w.vendors[0]).email, 'fg-owner1@agentmail.to');

// 供应商邮件回 NO：问其它修理公司，不找董事
{
  const g2 = fakeDb();
  const s2 = [];
  const d2 = { ...deps, db: g2.db, sendPlain: async (to, m) => { s2.push({ to, ...m }); } };
  await handleEmergencyPlanMail({ ref: 'cd12cd34', subject: 'Emergency repair plan — Maple Court [FG-EP-cd12cd34]', body, sender: 'pat@example.com' }, d2);
  await handleEmergencyPlanMail({ ref: 'cd12cd34', subject: 'Re: Approve [FG-EP-cd12cd34]', body: 'APPROVE', sender: 'pat@example.com' }, d2);
  await handleEmergencyPlanMail({ ref: 'cd12cd34', subject: 'Re: Approve [FG-EP-cd12cd34]', body: 'APPROVE', sender: 'lee@example.com' }, d2);
  await handleEmergencyReportMail({ ref: 'cd12cd34', number: null, body: 'What is happening: pipe burst\nWhere (unit or area): 2C', sender: 'owner@example.com' }, d2);
  s2.length = 0;
  await handleEmergencyReportMail({ ref: 'cd12cd34', number: 1, body: "No, can't tonight", sender: 'dispatch@harbor.test' }, d2);
  assert.equal(g2.reports[0].status, 'dispatched');
  assert.equal(g2.reports[0].vendor_email, null); // 放开给名单上任何一家
  assert.equal(s2.filter(m => /reply TAKE/i.test(m.subject + m.body)).length, 0);
  assert.match(s2.at(-1).body, /find someone else/);
}

// 业主直接写给董事会、抄送我们：回业主一句，给每位董事发带按钮的链接；回信批准照样生效
{
  const g3 = fakeDb();
  const s3 = [];
  const d3 = { ...deps, db: g3.db, sendPlain: async (to, m) => { s3.push({ to, ...m }); } };
  const proposal = `Dear board,\n\nWe have no manager. I propose this plan.\n\nTo adopt it, please reply APPROVE (use Reply All).\n\n${body}\n\nThank you,\nDana, Unit 4`;
  await handleEmergencyPlanMail({ ref: 'ef12cd34', subject: 'Emergency repair plan — Maple Court [FG-EP-ef12cd34]', body: proposal, sender: 'dana@example.com', recipients: ['pat@example.com', 'lee@example.com', 'ana@example.com', 'contact@fretgone.com'] }, d3);
  assert.deepEqual(s3, []);
  await handleEmergencyPlanMail({ ref: 'ef12cd34', subject: 'Re: Emergency repair plan — Maple Court [FG-EP-ef12cd34]', body: 'APPROVE', sender: 'pat@example.com' }, d3);
  await handleEmergencyPlanMail({ ref: 'ef12cd34', subject: 'Re: Emergency repair plan — Maple Court [FG-EP-ef12cd34]', body: 'Approve', sender: 'lee@example.com' }, d3);
  assert.ok(s3.some(m => /repairs on/i.test(m.subject)));
  // 业主（不是董事）只被告知开通了，不给电话
  const toOwner = s3.filter(m => m.to === 'dana@example.com');
  assert.match(toOwner.at(-1).subject, /turned on emergency repairs/);
  // 只有我们自己的报修电话，没有任何修理公司电话
  assert.ok(toOwner.every(m => !/\d{3}-\d{3}-\d{4}/.test(m.body)));
}

// 供应商写在 YES / DONE 后面的话要带给业主和董事；给供应商的信以董事会名义发
{
  const m = await import('./emergency-repair.mjs');
  assert.equal(m.noteAfterFirstLine('YES\n\nOn my way, 20 minutes.'), 'On my way, 20 minutes.');
  assert.equal(m.noteAfterFirstLine('DONE 450\n\nReplaced a cracked supply line.'), 'Replaced a cracked supply line.');
  assert.equal(m.noteAfterFirstLine('Yes, there in 15'), 'there in 15');
  assert.equal(m.noteAfterFirstLine('YES'), '');
  assert.equal(m.noteAfterFirstLine('YES\n\nThere in 15 minutes.\n\n--\nSent via AgentMail'), 'There in 15 minutes.');
  assert.equal(m.noteAfterFirstLine('DONE 180\nCleared the drain.\n\nSent from my iPhone'), 'Cleared the drain.');
  assert.match(m.confirmedToOwner('ab12cd34', 1, { name: 'Harbor', phone: '410' }, 'On my way, 20 minutes.').body, /They wrote: "On my way, 20 minutes\."/);
  assert.match(m.closedLog('ab12cd34', 1, { community: 'X', cap: 1000 }, { name: 'Harbor' }, 450, 'Replaced a line.').body, /Work done: Replaced a line\./);
  assert.equal(m.vendorDispatch('ab12cd34', 1, { community: 'Maple Court', cap: 1000 }, { what: 'leak', where: '3B', phone: '410' }, { name: 'H' }).senderName, 'Maple Court board');
}

console.log('emergency-repair tests passed');

// 2026-12-11 抄送发起的业主：附原始证据
{
  const m = await import('./emergency-repair.mjs');
  const at = new Date('2026-12-11T02:01:00Z');
  const v = m.voteToOwner('ab12cd34', { name: 'Dana Lee', email: 'dana@x.com' }, 'approve', 1, 2, 'APPROVE\nLooks good to me.', at);
  assert.match(v.subject, /Dana Lee voted APPROVE \[FG-EP-ab12cd34\]/);
  assert.match(v.body, /^Dana Lee voted APPROVE\.\n1 of 2 approvals so far\. 1 more needed\./);
  assert.match(v.body, /Dana Lee's email, as we received it \(Dec 11, 2026, 2:01 AM UTC\):\n---\nFrom: dana@x.com\n\nAPPROVE\nLooks good to me\.\n---/);
  const c = m.consentToOwner({ plan_ref: 'ab12cd34', role: 'vendor', name: "Joe's Plumbing", email: 'joe@x.com', phone: '+14155550142', consent_text: 'I agree that ...', granted_at: at, method: 'email reply', evidence_from: 'joe@x.com', evidence_text: 'YES', owner_may_call: true });
  assert.match(c.body, /^Joe's Plumbing agreed to take emergency calls and texts at \+14155550142\./);
  assert.match(c.body, /When: Dec 11, 2026, 2:01 AM UTC\nHow: replied to our email from joe@x.com/);
  assert.match(c.body, /What they agreed to:\n"I agree that \.\.\."\n\nTheir reply:\nYES\n---/);
  const page = m.consentToOwner({ plan_ref: 'p', role: 'director', name: 'Mike Chen', email: 'm@x.com', phone: '+1', consent_text: 'x', granted_at: at, method: null });
  assert.match(page.body, /Mike Chen \(director\) agreed/);
  assert.match(page.body, /How: clicked Agree on their consent page/);
  const d = m.dispatchCopyToOwner('ab12cd34', 3, { name: "Joe's Plumbing", email: 'joe@x.com', phone: '+14155550142' }, { subject: 'Job [FG-EM-ab12cd34-3]', body: 'Emergency job: Water leak' }, 'Bay Vista HOA: emergency job.', at, { mayCall: true });
  assert.match(d.subject, /Copy: what we sent Joe's Plumbing/);
  assert.match(d.body, /Text to \+14155550142: sent\.\n---\nBay Vista HOA: emergency job\.\n---\n\nEmail to joe@x.com: sent\.\n---\nSubject: Job \[FG-EM-ab12cd34-3\]\n\nEmergency job: Water leak\n---/);
  const df = m.dispatchCopyToOwner('ab12cd34', 3, { name: "Joe's Plumbing", email: 'joe@x.com', phone: '+1' }, { subject: 's', body: 'b' }, 'sms', at, { smsOk: false, emailOk: false, mayCall: true });
  assert.match(df.body, /Text to \+1: could not be sent\./);
  assert.match(df.body, /Email to joe@x.com: could not be sent\./);
  const conf = m.confirmedToOwner('ab12cd34', 3, { name: "Joe's Plumbing", email: 'joe@x.com', phone: '' }, 'on my way', 'YES on my way, 20 min');
  assert.match(conf.body, /Their reply, as we received it \(.+ UTC\):\n---\nFrom: joe@x.com\n\nYES on my way, 20 min\n---\n\nReply here to reach them\./);
  console.log('owner copy tests passed');
}

// 2026-12-13 jimmy：修理公司电话不专门遮
{
  const m = await import('./emergency-repair.mjs');
  const v = { name: "Joe's Plumbing", email: 'joe@x.com', phone: '415-555-0142' };
  assert.match(m.confirmedToOwner('ab12cd34', 1, v, 'on my way').body, /415-555-0142/);
  console.log('owner phone tests passed');
}

// 2026-12-12：首页草稿是一封大白话的信
{
  const m = await import('./emergency-repair.mjs');
  const body = "Hi everyone,\n\nOur plumber (name, phone, email): Joe's Plumbing 415-555-0142 joe@x.com\nSpending limit per emergency: $1500\n\nThanks,";
  const fake = async () => ({ ok: true, json: async () => ({ choices: [{ message: { content: JSON.stringify({ vendors: [{ trade: 'Plumbing', name: "Joe's Plumbing", phone: '415-555-0142', email: 'joe@x.com' }, { trade: 'x', name: 'Invented', phone: '999-999-9999' }], cap: 1500 }) } }] }) });
  const p = await m.readPlanLetter(m.parsePlanBody(body), { body, sender: 'ana@x.com', recipients: ['dana@x.com', 'mike@x.com', 'contact@fretgone.com'], mailbox: 'contact@fretgone.com', apiKey: 'k', request: fake });
  assert.deepEqual(p.directors.map(d => d.email), ['dana@x.com', 'mike@x.com']);
  assert.equal(p.cap, 1500);
  assert.equal(p.vendors.length, 1);
  assert.equal(m.parseVendorLine(p.vendors[0]).phone, '415-555-0142');
  console.log('plain letter tests passed');
}

// 2026-12-12：董事点链接填表
{
  const m = await import('./emergency-repair.mjs');
  const link = m.boardLinkEmail('ab12cd34', 'Dana', 'abc123');
  assert.match(link.html, /href="https:\/\/fretgone\.com\/board\/abc123"/);
  assert.match(link.body, /\/board\/abc123/);
  assert.deepEqual(m.mergeVendors(['Plumbing: Old, 410-555-0000'], ['Plumbing: New, 410-555-1111', 'Electrical: Bright, 410-555-2222', 'Locksmith: nophone']), ['Plumbing: Old, 410-555-0000', 'Plumbing: New, 410-555-1111', 'Electrical: Bright, 410-555-2222']);
  assert.deepEqual(m.mergeVendors(['Plumbing: Old, 410-555-0000'], ['Plumbing: Old Co, 410-555-0000']), ['Plumbing: Old Co, 410-555-0000']);
  const v = m.voteToOwner('ab12cd34', { name: 'Dana' }, 'approve', 1, 2);
  assert.doesNotMatch(v.body, /\d{3}-\d{4}/);
  assert.doesNotMatch(m.ownerNotice('ab12cd34', { definition: 'x', vendors: ['Plumbing: Joe, 415-555-0142'], cap: null }, []), /415-555-0142/);
  console.log('board form tests passed');
}

// 2026-12-12 jimmy：别预设水管工和电工；可能就一个维修电话
{
  const m = await import('./emergency-repair.mjs');
  assert.equal(m.vendorFor(['Plumbing: Joe, 415-555-0142'], 'sparks from an outlet').name, 'Joe');
  assert.equal(m.vendorFor(['All repairs: Fix-It, 415-555-0100', 'Plumbing: Joe, 415-555-0142'], 'the lights are out').name, 'Fix-It');
  assert.equal(m.vendorFor(['All repairs: Fix-It, 415-555-0100', 'Plumbing: Joe, 415-555-0142'], 'pipe leak').name, 'Joe');
  assert.equal(m.vendorFor(['Plumbing: Joe, 415-555-0142', 'Electrical: Bright, 415-555-0188'], 'something odd'), null);
  console.log('single repair line tests passed');
}

// 2026-12-12：没设花费上限时不写 "no limit set"
{
  const m = await import('./emergency-repair.mjs');
  assert.doesNotMatch(m.planSummary({ definition: 'x', vendors: [], cap: null }, []), /no limit set/);
  console.log('no cap wording tests passed');
}

// 2026-12-13 jimmy：只认熟面孔。小区名、地址谁都说得出，不能凭它派人
{
  const m = await import('./emergency-intake.mjs');
  const plans = [{ reference: 'aa', community: 'Maple Court HOA', address: '120 Oak Street' }, { reference: 'bb', community: 'Bay Vista', address: null }];
  assert.equal(m.matchPlace(plans, 'leak at maple court unit 3'), 'aa');
  assert.equal(m.isHappening('how does emergency repair work?'), false);
  assert.equal(m.isHappening('the pipe burst in the garage'), true);
  assert.deepEqual(m.parseOwnerLines('unit,name,phone,email\n3B, Ana Diaz, (415) 555-0101, Ana@X.com\n'), [
    { contact: 'ana@x.com', unit: '3b', name: 'Ana Diaz' }, { contact: '+14155550101', unit: '3b', name: 'Ana Diaz' }]);
  const inbox = [], verifies = [];
  const owners = [{ reference: 'aa', contact: '+14105550111', unit: '3b' }];
  const sql = (strings, ...v) => {
    const q = strings.join('?').replace(/\s+/g, ' ').trim();
    if (q.startsWith('update fretgone.emergency_verify set confirmed_by')) {
      const hit = verifies.find(x => x.contacts.includes(v[1]) && !x.done);
      if (!hit) return Promise.resolve([]);
      hit.done = true;
      return Promise.resolve([hit]);
    }
    if (q.startsWith('select id, text from fretgone.emergency_inbox')) return Promise.resolve(inbox.filter(r => r.sender === v[0] && !r.reference));
    if (q.startsWith('select reference, community, address')) return Promise.resolve(plans);
    if (q.startsWith('select reference from fretgone.emergency_owner')) return Promise.resolve(owners.filter(o => o.contact === v[0]));
    if (q.startsWith('select contact from fretgone.emergency_owner')) return Promise.resolve(owners.filter(o => o.reference === v[0] && o.unit === v[1]));
    if (q.startsWith('insert into fretgone.emergency_verify')) { verifies.push({ reference: v[0], unit: v[1], reporter: v[2], text: v[3], contacts: v[4] }); return Promise.resolve([{ id: verifies.length }]); }
    if (q.startsWith('insert into fretgone.emergency_inbox')) {
      const channel = q.includes("'verify_ok'") ? 'verify_ok' : q.includes("'verify'") ? 'verify' : v[0];
      inbox.push(channel === 'verify_ok' ? { channel, sender: v[0], text: v[1], reference: v[2] } : channel === 'verify' ? { channel, sender: v[0], text: v[1], reference: v[2] } : { channel, sender: v[1], text: v[2], reference: v[3] });
      return Promise.resolve([]);
    }
    if (q.startsWith('update fretgone.emergency_inbox set reference')) { for (const r of inbox) if (r.sender === v[1] && !r.reference) r.reference = v[0]; return Promise.resolve([]); }
    throw new Error('unexpected query: ' + q);
  };
  sql.array = (a) => a;
  const say = (sender, text, extra = {}) => m.takeEmergency(sql, { channel: 'sms', sender, text, ...extra });
  assert.equal(await say('+14105550100', 'what is your price?'), null);
  assert.equal(await say('+14105550100', 'my sink is leaking', { isOtherCustomer: async () => true }), null); // 合租房住户不抢
  // 名单上的号码：直接派
  const listed = await say('+14105550111', 'pipe burst!');
  assert.equal(listed.reference, 'aa');
  assert.equal(listed.reply, m.GOT_IT);
  // 陌生号码说得出小区名和单元：不派，去问名单上那个单元
  inbox.length = 0;
  const stranger = await say('+14105550999', 'pipe burst at Maple Court unit 3B');
  assert.equal(stranger.reference, null);
  assert.equal(stranger.reply, m.ASKED_UNIT_CONTACT);
  assert.deepEqual(verifies[0].contacts, ['+14105550111']);
  assert.ok(!inbox.some(r => r.channel === 'sms' && r.reference)); // 没有直接派工的记录
  assert.ok(inbox.some(r => r.channel === 'verify'));
  // 陌生人自己回 YES 没用；名单上那个号码回 YES 才放行
  assert.equal(await say('+14105550999', 'YES'), null);
  const ok = await say('+14105550111', 'YES');
  assert.equal(ok.reference, 'aa');
  assert.ok(inbox.some(r => r.channel === 'verify_ok' && r.sender === '+14105550999'));
  // 名单上没有这个单元
  inbox.length = 0;
  assert.equal((await say('+14105550998', 'flood at Maple Court unit 9')).reply, m.NOT_LISTED);
  // 没说单元：先问单元
  inbox.length = 0;
  assert.equal((await say('+14105550997', 'flood at Maple Court')).reply, m.ASK_UNIT);
  console.log('emergency intake tests passed');
}

// 不认识的邮箱走网页或带编号的信：总闸同样拦下
{
  const g = fakeDb();
  const out = [];
  const d = { ...deps, db: g.db, sendPlain: async (to, mm) => { out.push({ to, ...mm }); } };
  await handleEmergencyPlanMail({ ref: 'gg12cd34', subject: 'Emergency repair plan — Maple Court [FG-EP-gg12cd34]', body, sender: 'pat@example.com' }, d);
  await handleEmergencyPlanMail({ ref: 'gg12cd34', subject: 'Re: Approve [FG-EP-gg12cd34]', body: 'APPROVE', sender: 'pat@example.com' }, d);
  out.length = 0;
  await handleEmergencyReportMail({ ref: 'gg12cd34', number: null, body: 'What is happening: pipe burst\nWhere (unit or area): unit 3B', sender: 'stranger@evil.test' }, d);
  assert.equal(g.reports.length, 0);
  assert.ok(!out.some(x => x.to === 'dispatch@harbor.test'));
  assert.match(out.find(x => x.to === 'owner@example.com').subject, /is this repair real\? \[FG-VR-7\]/);
  assert.match(out.find(x => x.to === 'stranger@evil.test').body, /isn't on the community's list/);
  console.log('stranger gate tests passed');
}

// 邮件签名不带进派工单
{
  const { stripSignature } = await import('./emergency-intake.mjs');
  assert.equal(stripSignature('Water leak in 3B\n\n--\nSent via AgentMail'), 'Water leak in 3B');
  assert.equal(stripSignature('Burst pipe\nSent from my iPhone'), 'Burst pipe');
  console.log('signature tests passed');
}

// 2026-12-13：单元号进地点；开通邮件先请转发、直说谁还打不通；业主只收一封
{
  const m = await import('./emergency-repair.mjs');
  assert.equal(m.unitIn('Water leaking in unit 3B under the sink'), 'unit 3B');
  assert.equal(m.unitIn('Burst pipe'), '');
  const mail = m.adoptedEmail('ab12cd34', { community: 'X', definition: 'x', vendors: ['Plumbing: Joe, 415-555-0142, joe@x.com', 'Locks: Key, 415-555-0188'], cap: null }, [{ name: 'Pat', vote: 'approve' }], 1);
  assert.match(mail.body, /^For all owners:/);
  assert.doesNotMatch(mail.body, /Please|Do not/);
  assert.doesNotMatch(mail.body, /board vote|Nothing you need/);
  assert.match(mail.body, /Email only until they reply YES: Joe\./);
  assert.match(mail.body, /Email only, no way to ask: Key\./);
  const one = m.withEvidence(m.reportAckToOwner('ab12cd34', 1, { vendors: [] }, { name: 'Joe' }, { emailOk: true }), m.dispatchCopyToOwner('ab12cd34', 1, { name: 'Joe' }, { subject: 's', body: 'b' }, ''));
  assert.match(one.body, /We sent Joe your report\.[\s\S]*What we sent Joe at/);
  assert.equal(one.body.match(/has not confirmed yet/g).length, 1);
  assert.equal(one.body.match(/FretGone/g).length, 1);
  console.log('one-mail tests passed');
}

// 问"紧急维修怎么办"不是报修
{
  const { emergencyMail } = await import('./emergency-intake.mjs');
  assert.equal(emergencyMail('Question about emergency repairs', 'If the plumber does not answer at night, what happens next?'), false);
  assert.equal(emergencyMail('Emergency: water in the hall', ''), true);
  assert.equal(emergencyMail('Help', 'A pipe burst in the garage'), true);
  console.log('mail intake tests passed');
}
