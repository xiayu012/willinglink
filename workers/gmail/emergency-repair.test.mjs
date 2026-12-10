import assert from 'node:assert/strict';
import {
  DEFAULT_DEFINITION, closedLog, handleEmergencyPlanMail, handleEmergencyReportMail, isPlanOpening, majority, ownerNotice,
  parseDirectorLine, parseDirectorReply, parsePlanBody, parseReport, parseVote, planReference, planSummary, reportReference, vendorsToOwner,
} from './emergency-repair.mjs';

assert.equal(planReference('Emergency repair plan — Maple Court [FG-EP-ab12cd34]'), 'ab12cd34');
assert.equal(isPlanOpening('Emergency repair plan — Maple Court [FG-EP-ab12cd34]'), true);
assert.equal(isPlanOpening('Re: Emergency repair plan — Maple Court [FG-EP-ab12cd34]'), false);
assert.deepEqual(reportReference('Emergency [FG-EM-ab12cd34]'), { ref: 'ab12cd34', number: null });
assert.deepEqual(reportReference('Re: Emergency #3 at X: reply TAKE [FG-EM-ab12cd34-3]'), { ref: 'ab12cd34', number: 3 });

assert.deepEqual(parseDirectorLine('- Pat Kim, pat@Example.com, (410) 555-0100'), { email: 'pat@example.com', name: 'Pat Kim', phone: '(410) 555-0100' });
assert.deepEqual(parseDirectorLine('lee@example.com'), { email: 'lee@example.com', name: 'lee', phone: '' });
assert.equal(parseDirectorLine('- '), null);
assert.equal(majority(3), 2);
assert.equal(majority(4), 3);
assert.equal(majority(5), 3);

const body = [
  'Community name: Maple Court Condominium',
  'Directors, in the order to reach them (name, email, phone), one per line:',
  '- Pat Kim, pat@example.com, 410-555-0100',
  '- Lee Chen, lee@example.com, 410-555-0101',
  '- Ana Ruiz, ana@example.com',
  '- ',
  'Amount one director may approve alone for an emergency ($): 1,500',
  'If no director answers within 30 minutes, an owner may call an approved vendor (yes or no): yes',
  'Approved vendors (trade, name, phone), one per line:',
  '- Plumber: Harbor Plumbing, 410-555-0199',
  '- Electrician: ',
  '- Water damage: DryRight, 410-555-0177',
  `What counts as an emergency: ${DEFAULT_DEFINITION}`,
].join('\n');
const p = parsePlanBody(body);
assert.equal(p.community, 'Maple Court Condominium');
assert.deepEqual(p.directors.map(d => d.email), ['pat@example.com', 'lee@example.com', 'ana@example.com']);
assert.equal(p.cap, 1500);
assert.equal(p.ownerMayCall, true);
assert.deepEqual(p.vendors, ['Plumber: Harbor Plumbing, 410-555-0199', 'Water damage: DryRight, 410-555-0177']);
assert.equal(p.definition, DEFAULT_DEFINITION);
assert.equal(parsePlanBody('Community name: X').definition, DEFAULT_DEFINITION);

const summary = planSummary(p, p.directors);
assert.match(summary, /may approve up to \$1,500 alone/);
assert.match(summary, /1\. Pat Kim, 410-555-0100/);
const notice = ownerNotice('ab12cd34', p, p.directors);
assert.match(notice, /^Owners of Maple Court Condominium/);
assert.match(notice, /call 911 first/);
assert.match(notice, /Emergency%20%5BFG-EM-ab12cd34%5D/);
assert.doesNotMatch(notice, /pat@example\.com/);

assert.equal(parseVote('APPROVE'), 'approve');
assert.equal(parseVote('Yes, looks good'), 'approve');
assert.equal(parseVote('No'), 'no');
assert.equal(parseVote('Can we raise the cap?'), null);
assert.deepEqual(parseDirectorReply('TAKE'), { kind: 'take' });
assert.deepEqual(parseDirectorReply("I'll take it"), { kind: 'take' });
assert.deepEqual(parseDirectorReply('DONE $1,200.50'), { kind: 'done', cost: 1200.5 });
assert.deepEqual(parseDirectorReply('done'), { kind: 'done', cost: null });
assert.equal(parseDirectorReply('Plumber arriving at 3'), null);
assert.deepEqual(parseReport('What is happening: water through ceiling\nWhere (unit or area): 3B bathroom\nYour phone: 410-555-0123'), { what: 'water through ceiling', where: '3B bathroom', phone: '410-555-0123' });
assert.equal(parseReport('Water everywhere in the garage!').what, 'Water everywhere in the garage!');
assert.match(closedLog('ab12cd34', 2, { cap: 1500 }, { name: 'Lee' }, 2400).body, /above the \$1,500/);
assert.doesNotMatch(closedLog('ab12cd34', 2, { cap: 1500 }, { name: 'Lee' }, 400).body, /above/);
assert.match(vendorsToOwner('ab12cd34', 1, { ...p, vendors: p.vendors }).body, /Harbor Plumbing/);

// 假数据库走一遍：发起 → 两票批准生效 → 报修 → 两位董事抢 TAKE → 转话 → DONE。
function fakeDb() {
  const plans = new Map(), directors = [], reports = [];
  const db = (strings, ...v) => {
    const q = strings.join('?').replace(/\s+/g, ' ').trim();
    if (q.startsWith('insert into fretgone.funnel_event')) return Promise.resolve([]);
    if (q.startsWith('insert into fretgone.emergency_plan ')) {
      if (plans.has(v[0])) return Promise.resolve([]);
      plans.set(v[0], { reference: v[0], organizer_email: v[1], community: v[2], cap: v[3], owner_may_call: v[4], vendors: v[5], definition: v[6], status: v[7], next_report: 1 });
      return Promise.resolve([{ reference: v[0] }]);
    }
    if (q.startsWith('insert into fretgone.emergency_plan_director')) { directors.push({ reference: v[0], email: v[1], name: v[2], phone: v[3], position: v[4], vote: null }); return Promise.resolve([]); }
    if (q.startsWith('select * from fretgone.emergency_plan ')) return Promise.resolve(plans.has(v[0]) ? [plans.get(v[0])] : []);
    if (q.startsWith('select email, name, phone, position, vote')) return Promise.resolve(directors.filter(d => d.reference === v[0]).sort((a, b) => a.position - b.position).map(d => ({ ...d })));
    if (q.startsWith('update fretgone.emergency_plan_director set vote')) { directors.find(d => d.reference === v[1] && d.email === v[2]).vote = v[0]; return Promise.resolve([]); }
    if (q.startsWith("update fretgone.emergency_plan set status='active'")) {
      const p = plans.get(v[0]);
      if (p.status !== 'proposed') return Promise.resolve([]);
      p.status = 'active';
      return Promise.resolve([{ reference: v[0] }]);
    }
    if (q.startsWith('update fretgone.emergency_plan set next_report')) { const p = plans.get(v[0]); p.next_report++; return Promise.resolve([{ n: p.next_report - 1 }]); }
    if (q.startsWith('insert into fretgone.emergency_report')) { reports.push({ reference: v[0], number: v[1], reporter_email: v[2], status: 'open', taken_by: null }); return Promise.resolve([]); }
    if (q.startsWith('select * from fretgone.emergency_report')) return Promise.resolve(reports.filter(r => r.reference === v[0] && r.number === v[1]).map(r => ({ ...r })));
    if (q.startsWith("update fretgone.emergency_report set status='taken'")) {
      const r = reports.find(x => x.reference === v[1] && x.number === v[2]);
      if (r.status !== 'open') return Promise.resolve([]);
      Object.assign(r, { status: 'taken', taken_by: v[0] });
      return Promise.resolve([{ number: r.number }]);
    }
    if (q.startsWith("update fretgone.emergency_report set status='closed'")) { Object.assign(reports.find(x => x.reference === v[1] && x.number === v[2]), { status: 'closed', cost: v[0] }); return Promise.resolve([]); }
    throw new Error(`unexpected query: ${q}`);
  };
  db.array = (a) => a;
  return { db, plans, reports };
}
const f = fakeDb();
const sent = [];
const deps = { db: f.db, mailbox: 'contact@fretgone.com', replyText: (b) => b, sendPlain: async (to, mail) => { sent.push({ to, ...mail }); } };
await handleEmergencyPlanMail({ ref: 'ab12cd34', subject: 'Emergency repair plan — Maple Court [FG-EP-ab12cd34]', body, sender: 'pat@example.com' }, deps);
assert.deepEqual(sent.map(m => m.to), ['pat@example.com', 'pat@example.com', 'lee@example.com', 'ana@example.com']);
assert.match(sent[1].body, /Pat Kim proposes this plan/);
sent.length = 0;
// 报修在生效前不受理
await handleEmergencyReportMail({ ref: 'ab12cd34', number: null, body: 'leak', sender: 'owner@example.com' }, deps);
assert.equal(sent.length, 0);
// 意见转给发起人；投票
await handleEmergencyPlanMail({ ref: 'ab12cd34', subject: 'Re: Approve [FG-EP-ab12cd34]', body: 'Can we raise the cap to $2,000?', sender: 'ana@example.com' }, deps);
assert.equal(sent.at(-1).to, 'pat@example.com');
assert.match(sent.at(-1).body, /raise the cap/);
await handleEmergencyPlanMail({ ref: 'ab12cd34', subject: 'Re: Approve [FG-EP-ab12cd34]', body: 'APPROVE', sender: 'pat@example.com' }, deps);
assert.equal(f.plans.get('ab12cd34').status, 'proposed');
await handleEmergencyPlanMail({ ref: 'ab12cd34', subject: 'Re: Approve [FG-EP-ab12cd34]', body: 'yes', sender: 'lee@example.com' }, deps);
assert.equal(f.plans.get('ab12cd34').status, 'active');
const adopted = sent.filter(m => /^Adopted/.test(m.subject));
assert.equal(adopted.length, 3);
assert.match(adopted[0].body, /2 of 3 directors approved/);
// 外人投票没用
sent.length = 0;
await handleEmergencyPlanMail({ ref: 'ab12cd34', subject: 'Re: Approve [FG-EP-ab12cd34]', body: 'APPROVE', sender: 'stranger@example.com' }, deps);
assert.equal(sent.length, 0);
// 报修
await handleEmergencyReportMail({ ref: 'ab12cd34', number: null, body: 'What is happening: water through ceiling\nWhere (unit or area): 3B\nYour phone: 410-555-0123', sender: 'owner@example.com' }, deps);
assert.equal(sent.filter(m => /reply TAKE \[FG-EM-ab12cd34-1\]$/.test(m.subject)).length, 3);
assert.match(sent.at(-1).subject, /Emergency #1 received/);
sent.length = 0;
await handleEmergencyReportMail({ ref: 'ab12cd34', number: 1, body: 'TAKE', sender: 'lee@example.com' }, deps);
assert.match(sent.find(m => m.to === 'owner@example.com').body, /Lee Chen is handling your report\. Phone: 410-555-0101/);
assert.equal(sent.filter(m => /taken by Lee Chen/.test(m.subject)).length, 2);
sent.length = 0;
await handleEmergencyReportMail({ ref: 'ab12cd34', number: 1, body: 'take', sender: 'pat@example.com' }, deps);
assert.match(sent.at(-1).subject, /already taken/);
await handleEmergencyReportMail({ ref: 'ab12cd34', number: 1, body: 'Plumber arriving at 3pm', sender: 'lee@example.com' }, deps);
assert.equal(sent.at(-1).to, 'owner@example.com');
assert.match(sent.at(-1).body, /Lee Chen wrote:\n\nPlumber arriving at 3pm/);
await handleEmergencyReportMail({ ref: 'ab12cd34', number: 1, body: 'Thank you, I will be home', sender: 'owner@example.com' }, deps);
assert.equal(sent.at(-1).to, 'lee@example.com');
// 不是接手的董事不能结案
sent.length = 0;
await handleEmergencyReportMail({ ref: 'ab12cd34', number: 1, body: 'DONE 100', sender: 'pat@example.com' }, deps);
assert.equal(sent.length, 0);
await handleEmergencyReportMail({ ref: 'ab12cd34', number: 1, body: 'DONE 2,400', sender: 'lee@example.com' }, deps);
assert.equal(f.reports[0].status, 'closed');
assert.equal(sent.filter(m => /^Closed: emergency #1/.test(m.subject)).length, 4);
assert.match(sent.find(m => m.to === 'pat@example.com').body, /above the \$1,500/);

// 缺资料：只回发起人，不发给董事
const g = fakeDb();
const sent2 = [];
await handleEmergencyPlanMail({ ref: 'zz12cd34', subject: 'Emergency repair plan — X [FG-EP-zz12cd34]', body: 'Community name: X\nDirectors, in order:\n- Pat, pat@example.com', sender: 'pat@example.com' }, { ...deps, db: g.db, sendPlain: async (to, m) => { sent2.push({ to, ...m }); } });
assert.equal(sent2.length, 1);
assert.match(sent2[0].body, /Missing: at least two directors with email addresses and the amount one director may approve/);

// 2026-12-10 生产实测抓到：Gmail 把长标签折成两行。
const wrapped = 'Hello FretGone,\r\n\r\nCommunity name: FretGone Test Condo\r\nDirectors, in the order to reach them (name, email, phone), one per line:\r\n- Test Director A, a@example.test, 410-555-0100\r\n- Test Director B, b@example.test\r\nAmount one director may approve alone for an emergency ($): 1000\r\nIf no director answers within 30 minutes, an owner may call an approved\r\nvendor (yes or no): yes\r\nApproved vendors (trade, name, phone), one per line:\r\n- Plumber: Test Plumbing, 410-555-0199\r\n';
const w = parsePlanBody(wrapped);
assert.equal(w.cap, 1000);
assert.equal(w.ownerMayCall, true);
assert.equal(w.directors.length, 2);
assert.deepEqual(w.vendors, ['Plumber: Test Plumbing, 410-555-0199']);
const short = parsePlanBody('Community name: X\nDirectors in call order (name, email, phone), one per line:\n- A, a@x.test\n- B, b@x.test\nAmount one director may approve alone ($): $1,500\nIf nobody answers in 30 min, owner may call a vendor (yes/no): no\nApproved vendors (trade, name, phone):\n- Plumber: P 555');
assert.equal(short.cap, 1500);
assert.equal(short.ownerMayCall, false);
assert.equal(short.directors.length, 2);
assert.deepEqual(short.vendors, ['Plumber: P 555']);

console.log('emergency-repair tests passed');
