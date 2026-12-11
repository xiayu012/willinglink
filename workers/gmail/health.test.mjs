import assert from 'node:assert/strict';
import { checkinClock, checkinEmail, drillResultText, drillScript, handleHealthMail, healthReference, healthSubject, opsAlertText, parseTestText } from './health.mjs';
import { vendorList } from './emergency-repair.mjs';

assert.equal(healthReference(healthSubject('ab12cd34ef56')), 'ab12cd34ef56');
assert.equal(healthReference(`OK ${healthSubject('ab12cd34ef56')}`), 'ab12cd34ef56');
assert.equal(healthReference('Emergency [FG-EM-ab12cd34]'), null);

assert.deepEqual(parseTestText('TEST'), { ref: null });
assert.deepEqual(parseTestText(' test 7Q2K9X4M '), { ref: '7q2k9x4m' });
assert.equal(parseTestText('testing the water heater'), null);
assert.equal(parseTestText('YES'), null);

// 演练电话：说明是演练、真出事会打给谁、对外不报 FretGone
const script = drillScript({ community: 'Bay Vista', vendorName: "Joe's Plumbing" });
assert.match(script, /Bay Vista HOA board/);
assert.match(script, /only a test/);
assert.match(script, /call Joe's Plumbing right away/);
assert.doesNotMatch(script, /FretGone/);
assert.match(drillResultText({ community: 'Bay Vista', status: 'completed' }), /^Test passed\./);
assert.match(drillResultText({ status: 'no-answer' }), /not answered/);

// 演练邮件：只认指定邮箱，收到后回 OK
{
  const rows = new Map([['ab12cd34ef56', { seen_at: null }]]), out = [];
  const db = (strings, ...v) => {
    const q = strings.join('?');
    if (q.includes('set seen_at')) { const r = rows.get(v[0]); if (!r || r.seen_at) return Promise.resolve([]); r.seen_at = 1; return Promise.resolve([{ id: v[0] }]); }
    if (q.includes('set replied_at')) { rows.get(v[0]).replied_at = 1; return Promise.resolve([]); }
    throw new Error(q);
  };
  const sendPlain = async (to, m) => out.push({ to, ...m });
  await handleHealthMail({ ref: 'ab12cd34ef56', sender: 'someone@else.com' }, { db, sendPlain });
  assert.equal(out.length, 0);
  await handleHealthMail({ ref: 'ab12cd34ef56', sender: 'fg-vendor1@agentmail.to' }, { db, sendPlain });
  assert.equal(out[0].subject, 'OK Health check [FG-HC-ab12cd34ef56]');
  assert.equal(rows.get('ab12cd34ef56').replied_at, 1);
  await handleHealthMail({ ref: 'ab12cd34ef56', sender: 'fg-vendor1@agentmail.to' }, { db, sendPlain });
  assert.equal(out.length, 1); // 同一封不重复回
}

// 每月体检邮件
{
  const m = checkinEmail('ab12cd34', { community: 'Bay Vista HOA', cap: 2000 }, {
    vendors: [{ trade: 'Plumber', name: "Joe's Plumbing", phone: '555-0100', phoneOk: true }, { trade: 'Electrician', name: 'Volt Co', phone: '555-0199', phoneOk: false }, { name: 'Lock Pros', phone: '' }],
    drills: { total: 120, passed: 120 }, reports: { count: 1, medianMinutes: 9 }, number: '+14155550123',
  });
  assert.equal(m.subject, 'Monthly check: your emergency plan [FG-EP-ab12cd34]');
  assert.match(m.body, /Approved companies, up to \$2,000:/);
  assert.match(m.body, /Plumber: Joe's Plumbing, 555-0100\. Number works\./);
  assert.match(m.body, /Electrician: Volt Co, 555-0199\. This number does not work\./);
  assert.match(m.body, /Please send us a new number for Volt Co\./);
  assert.match(m.body, /tested the email and call system 120 times\. All passed\./);
  assert.match(m.body, /1 emergency was reported\. Someone took it within 9 minutes\./);
  assert.match(m.body, /Text TEST to \+14155550123\./);
  assert.match(m.body, /Owners can do the same: text TEST ab12cd34 to \+14155550123\./);
  assert.doesNotMatch(m.body, /\[(?!FG)/);
}

// 体检时钟：到期的方案发给全体董事，并记下时间
{
  const out = [];
  const sql = (strings, ...v) => {
    const q = strings.join('?');
    if (q.includes('select reference, community, cap, vendors')) return Promise.resolve([{ reference: 'p1', community: 'Bay Vista', cap: 1000, vendors: ["Plumber: Joe's Plumbing 555-010-0100 joe@x.com"] }]);
    if (q.includes('set checkin_at')) return Promise.resolve([{ reference: 'p1' }]);
    if (q.includes('from fretgone.health_drill')) return Promise.resolve([{ total: 4, passed: 4 }]);
    if (q.includes('from fretgone.emergency_report')) return Promise.resolve([{ count: 0, median: null }]);
    if (q.includes('emergency_plan_director')) return Promise.resolve([{ email: 'd1@x.com' }, { email: 'd2@x.com' }]);
    throw new Error(q);
  };
  await checkinClock({ sql, sendPlain: async (to, m) => out.push({ to, ...m }), lookup: async () => true, number: '+14155550123', vendorList });
  assert.deepEqual(out.map(x => x.to), ['d1@x.com', 'd2@x.com']);
  assert.match(out[0].body, /Number works\./);
  assert.match(out[0].body, /No emergencies were reported\./);
}

assert.match(opsAlertText('poller_down', 'Last heartbeat 12 minutes ago.'), /^FretGone check: The email program has stopped\./);
console.log('health tests passed');
