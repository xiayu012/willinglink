import assert from 'node:assert/strict';
import { checkinClock, checkinEmail, handleHealthMail, healthReference, healthSubject, opsAlertText, parseVendorAnswer, recordVendorAnswer, vendorCheckEmail, vendorCheckReference, vendorCheckText } from './health.mjs';
import { vendorList } from './emergency-repair.mjs';

assert.equal(healthReference(healthSubject('ab12cd34ef56')), 'ab12cd34ef56');
assert.equal(healthReference(`OK ${healthSubject('ab12cd34ef56')}`), 'ab12cd34ef56');
assert.equal(healthReference('Emergency [FG-EM-ab12cd34]'), null);

// 自检邮件：只认指定邮箱，收到后回 OK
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
  await handleHealthMail({ ref: 'ab12cd34ef56', sender: 'fg-vendor1@agentmail.to' }, { db, sendPlain });
  assert.equal(out.length, 1); // 同一封不重复回
}

// 问修理公司：以董事会名义，不报 FretGone，不出现「演练 / test」
{
  const t = vendorCheckText({ community: 'Bay Vista' });
  assert.equal(t, 'Bay Vista HOA board: are you still taking emergency repair calls for us?\nReply YES or NO.');
  const e = vendorCheckEmail('a'.repeat(24), { community: 'Bay Vista HOA', vendorName: "Joe's Plumbing" });
  assert.equal(e.subject, `Still taking emergency calls for Bay Vista HOA? [FG-VC-${'a'.repeat(24)}]`);
  assert.equal(e.senderName, 'Bay Vista HOA Board');
  assert.equal(vendorCheckReference(`Re: ${e.subject}`), 'a'.repeat(24));
  for (const x of [t, e.body]) { assert.doesNotMatch(x, /FretGone/); assert.doesNotMatch(x, /\b(test|drill)\b/i); }
  assert.equal(parseVendorAnswer('Yes, still here'), 'yes');
  assert.equal(parseVendorAnswer('no longer in business'), 'no');
  assert.equal(parseVendorAnswer('who is this?'), null);
}

// 修理公司的回答
{
  const rows = new Map([['tok1', { phone: '+14155550100', email: 'joe@x.com', via: 'text', answer: null }]]);
  const sql = (strings, ...v) => {
    const q = strings.join('?');
    if (q.includes('where token =') && q.startsWith('select')) { const r = rows.get(v[0]); return Promise.resolve(r && !r.answer && r.email === v[1] ? [{ token: v[0] }] : []); }
    if (q.includes('where phone =')) { const hit = [...rows].find(([, r]) => r.phone === v[0] && !r.answer); return Promise.resolve(hit ? [{ token: hit[0] }] : []); }
    if (q.includes('set answer')) { rows.get(v[1]).answer = v[0]; return Promise.resolve([]); }
    throw new Error(q);
  };
  assert.equal(await recordVendorAnswer(sql, { phone: '+19995550000', body: 'YES' }), null); // 不是在问的号码
  assert.equal(await recordVendorAnswer(sql, { phone: '+14155550100', body: 'huh?' }), 'Reply YES or NO.');
  assert.equal(await recordVendorAnswer(sql, { phone: '+14155550100', body: 'yes' }), 'Thank you. You stay on the list.');
  assert.equal(rows.get('tok1').answer, 'yes');
}

// 月度邮件：只读，写每家修理公司的回答
{
  const m = checkinEmail('ab12cd34', { community: 'Bay Vista HOA', cap: 2000 }, {
    vendors: [
      { trade: 'Plumber', name: "Joe's Plumbing", answer: 'yes', answeredOn: '2026-12-03T10:00:00Z' },
      { trade: 'Electrician', name: 'Volt Co', answer: 'no' },
      { trade: 'Locksmith', name: 'Lock Pros', answer: null },
      { name: 'Roof Guys', answer: null, phoneOk: false },
    ],
    reports: { count: 1, medianMinutes: 9 },
  });
  assert.equal(m.subject, 'Your emergency plan this month [FG-EP-ab12cd34]');
  assert.match(m.body, /^Your emergency plan for Bay Vista HOA is active\. Repairs up to \$2,000\./);
  assert.match(m.body, /- Plumber: Joe's Plumbing: still taking our emergency calls \(replied Dec 3\)\./);
  assert.match(m.body, /- Electrician: Volt Co: no longer taking our emergency calls\./);
  assert.match(m.body, /- Locksmith: Lock Pros: did not reply this month\./);
  assert.match(m.body, /- Roof Guys: their phone number does not work/);
  assert.match(m.body, /To replace Volt Co and Roof Guys, reply with the new company's name, phone and email\./);
  assert.match(m.body, /1 emergency was reported this month\. Someone took it within 9 minutes\./);
  assert.doesNotMatch(m.body, /\b(test|tested|drill)\b/i);
  assert.doesNotMatch(m.body, /\[(?!FG)/);
}

// 时钟：先问修理公司（同意过的发短信，否则发邮件），之后给董事发月度邮件
{
  const out = [], texts = [], inserted = [];
  let phase = 'ask';
  const sql = (strings, ...v) => {
    const q = strings.join('?');
    if (q.includes('set vendor_ask_at')) return Promise.resolve(phase === 'ask' ? [{ reference: 'p1', community: 'Bay Vista', vendors: ["Plumber: Joe's Plumbing 415-555-0100 joe@x.com", 'Electrician: Volt Co volt@x.com'] }] : []);
    if (q.includes('insert into fretgone.vendor_check')) { inserted.push(v); return Promise.resolve([]); }
    if (q.includes('select p.reference')) return Promise.resolve(phase === 'report' ? [{ reference: 'p1', community: 'Bay Vista', cap: 1000, vendor_ask_at: new Date() }] : []);
    if (q.includes('set checkin_at')) return Promise.resolve([{ reference: 'p1' }]);
    if (q.includes('from fretgone.vendor_check')) return Promise.resolve([{ name: "Joe's Plumbing", trade: 'Plumber', answer: 'yes', answeredOn: new Date('2026-12-03') }, { name: 'Volt Co', trade: 'Electrician', answer: null }]);
    if (q.includes('from fretgone.emergency_report')) return Promise.resolve([{ count: 0, median: null }]);
    if (q.includes('emergency_plan_director')) return Promise.resolve([{ email: 'd1@x.com' }, { email: 'd2@x.com' }]);
    throw new Error(q);
  };
  let n = 0;
  const deps = { sql, sendPlain: async (to, m) => out.push({ to, ...m }), text: async (to, body) => texts.push({ to, body }), consent: async (ref, phone) => (phone.includes('0100') ? { phone: '+14155550100' } : null), lookup: async () => true, vendorList, newToken: () => `t${++n}`.padEnd(24, '0') };
  await checkinClock(deps);
  assert.equal(texts.length, 1); // Joe 同意过短信
  assert.equal(texts[0].to, '+14155550100');
  assert.equal(out.length, 1); // Volt 只有邮箱
  assert.equal(out[0].to, 'volt@x.com');
  assert.equal(out[0].senderName, 'Bay Vista HOA Board');
  phase = 'report';
  await checkinClock(deps);
  const monthly = out.filter(x => x.to.startsWith('d'));
  assert.deepEqual(monthly.map(x => x.to), ['d1@x.com', 'd2@x.com']);
  assert.match(monthly[0].body, /Joe's Plumbing: still taking our emergency calls \(replied Dec 3\)/);
  assert.match(monthly[0].body, /Volt Co: did not reply this month/);
}

assert.match(opsAlertText('poller_down', 'Last heartbeat 12 minutes ago.'), /^FretGone check: The email program has stopped\./);
console.log('health tests passed');
