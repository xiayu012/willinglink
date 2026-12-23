import assert from 'node:assert/strict';
import { JURISDICTIONS } from './law-sweeps.mjs';
import { adrText, bondText, feeText, lastsText, PAUSES, urgentStopPacket } from './urgent-stop.mjs';
import { evidenceStartMail, witnessMail } from './urgent-stop-mail.mjs';
import { URGENT_STATES } from './urgent-stop-states.mjs';
import { unauthorizedWorkLetter } from './unauthorized-work.mjs';
import { dateAck, handleCourtDateMail, isUrgentStop, nextStep, stepMail } from './court-date.mjs';
import { officialUrls, onTopic, readBody, searchBody, tripSheet } from './court-trip.mjs';
import { handleViolationMail } from './violation-case.mjs';

// 56 个辖区都有规则，每一州的四段话都写得出来、没有漏空。
assert.deepEqual(Object.keys(URGENT_STATES).sort(), [...JURISDICTIONS].sort());
for (const [s, r] of Object.entries(URGENT_STATES)) {
  assert.ok(['must', 'waive', 'may'].includes(r.bond) && !!r.waive === (r.bond === 'waive') && /^https:/.test(r.url) && r.rule, s);
  for (const x of [bondText(s), lastsText(s), adrText(s), feeText(s)]) assert.ok(x.length > 40 && !/undefined|null|\[|\.\./.test(x), `${s}: ${x}`);
  assert.match(bondText(s), /judge/); // 金额永远说由法官定
}
assert.match(lastsText('Georgia'), /30 days/);
assert.match(lastsText('California'), /15 days, or 22/);
assert.match(bondText('Alabama'), /did not find a way around/);

// 只有州名也不能出现方括号；没说过的事不出现，列进“还缺什么”。
const blank = urgentStopPacket({ state: 'Texas' });
assert.ok(!/[[\]]|undefined|null/.test(blank));
assert.match(blank, /Still missing/);
assert.doesNotMatch(blank, /What an expert said|The reason the association gives:/);

const full = urgentStopPacket({ state: 'California', place: 'Alameda County', act: 'Cutting 42 more trees along the creek', next: 'on Monday at 7 am', facts: 'On May 4 the crew came.\nOn May 11 thirty trees were gone.', harm: 'The trees are 60 years old', reasons: 'The board says roots are lifting the path', asked: 'I emailed on Tuesday. They said the contract is signed', expert: 'An arborist, Lee Tran, wrote on May 9 that the trees are healthy', proof: 'Photos of May 4\nThe May agenda', witnesses: 'Ana Bello; Tom Ruiz', hoaName: 'The Fernhill Association', name: 'Priya Raman', home: '12 Alder Court', pauses: ['work'] });
assert.match(full, /The reason the association gives: The board says roots are lifting the path\./); // 对方的理由照写
assert.match(full, /Exhibit 4: Signed statement: Tom Ruiz/);
assert.match(full, /the Fernhill Association and anyone working for it must:\n1\. Stop the work/);
assert.ok(!full.includes(PAUSES.contract));
assert.match(full, /needed at once to protect people/); // 安全口子
assert.match(full, /not asking for money/);
assert.match(full, /Would you write the complaint and the legal argument/);
assert.doesNotMatch(full, /illegal|unlawful|violated|\.\.|Still missing, I will send it:\n1\. The day/);

// 有官方表的两个州多一节，按题号排好；“凭什么会赢”留给律师；别的州没有这一节。
const ut = urgentStopPacket({ state: 'Utah', act: 'Cutting trees', next: 'on Monday', wait: 'The crew can come a week later' });
assert.match(ut, /Question 2[^\n]*The crew can come a week later\./);
assert.match(ut, /Question 4[^\n]*lawyer writes/);
assert.match(urgentStopPacket({ state: 'New Jersey', hoaName: 'Fernhill' }), /Defendant: Fernhill/);
assert.ok(!full.includes('PART 7') && !/undefined|\[/.test(ut));

// 叫停信：还在动工就要明天答复；不勾就和原来一样。
const go = { what: 'cutting trees', shared: true, state: 'Texas', today: '2027-05-04' };
assert.match(unauthorizedWorkLetter({ ...go, ongoing: true, next: 'on Monday' }), /by May 5, 2027[\s\S]*pausing it until both sides are heard|more work is planned on Monday[\s\S]*May 5, 2027/);
assert.match(unauthorizedWorkLetter({ ...go, ongoing: true, shared: false }), /intend to ask a court/);
assert.doesNotMatch(unauthorizedWorkLetter(go), /May 5, 2027|intend to ask a court/);

// 查法院：叫停工程的查法不提邻居骚扰，家暴窗口的网页不算数。
const s = JSON.stringify([searchBody('Ohio', 'Franklin County', 'urgent-stop'), readBody('Ohio', 'Franklin County', [], 'urgent-stop')]);
assert.match(s, /homeowners association/);
assert.doesNotMatch(s, /against a neighbor/);
assert.ok(onTopic('How to file an ex parte application in a civil case', 'urgent-stop') && !onTopic('How to file for a stalking order', 'urgent-stop'));
const trip = tripSheet({ state: 'New York', place: 'Kings County', items: {}, checked: '2027-01-01', kind: 'urgent-stop' });
assert.doesNotMatch(trip.head + trip.ask, /family or partners|neighbor/);
assert.match(trip.ask[0], /homeowners association/);
assert.match(tripSheet({ state: 'New York', place: 'Kings County', items: {}, checked: '' }).ask[0], /neighbor/);
assert.ok(officialUrls('https://www.occourts.org/ex-parte').length);

// 开庭提醒：stop 开头的编号走叫停那套话，不提防骚扰表格。
const ref = 'stopab12cd34';
assert.ok(isUrgentStop(ref) && !isUrgentStop('stopab12') && !isUrgentStop('ab12cd34'));
assert.deepEqual(nextStep({ hearing: '2027-01-20', urgent: true }, '2027-01-10'), { step: 'serve', on: '2027-01-15' });
assert.deepEqual(nextStep({ hearing: '2027-01-20', urgent: true, after: 'serve' }, '2027-01-15'), { step: 'ready', on: '2027-01-18' });
for (const x of ['serve', 'ready', 'after', 'renew'].map((k) => stepMail(ref, k, '2027-01-20')).concat(dateAck(ref, '2027-01-20', false, '2027-01-10'))) {
  assert.ok(x.body.length > 100 && x.subject.includes(`[FG-CD-${ref}]`));
  assert.doesNotMatch(x.body, /CH-\d|CLETS|sheriff|harass|police/i);
}
{
  let row = null; const out = [];
  const db = async (q, ...v) => {
    const sql = q.join('?');
    if (/^select/.test(sql)) return row ? [row] : [];
    if (/insert into fretgone\.court_date_case/.test(sql)) row = { reference: ref, owner_email: v[1], stage: 'open', served: v[3], hearing: v[2] };
    if (/stage='closed'/.test(sql)) row.stage = 'closed';
    if (/stage='ordered'/.test(sql)) Object.assign(row, { stage: 'ordered', hearing: v[0], next: v[1] });
    return [];
  };
  const say = (body) => handleCourtDateMail({ db, send: async (to, m) => out.push(m), subject: `Court date [FG-CD-${ref}]`, body, sender: 'a@example.com', today: '2027-01-10' });
  await say('DATE January 20, 2027');
  assert.match(out.at(-1).body, /deposit/);
  await say('ORDER February 10, 2027');
  assert.equal(row.next, '2027-02-06');
  await say('ORDER');
  assert.equal(row.stage, 'closed');
  assert.doesNotMatch(out.at(-1).body, /three years|police/);
}

// 邻居的信：说清谁在问、会给谁看；回信只转给要去法院的那位业主。
process.env.FRETGONE_MATTER_SECRET ||= 'test';
const c = { ref: 'a1b2c3d4e5', stage: 'evidence', hoa_name: 'Fernhill', data: { evidence: true, observed: 'Cutting 42 trees', name: 'Priya Raman' } };
const w = witnessMail(c, 'a'.repeat(20), 'Priya Raman');
assert.match(w.body, /may give it to a lawyer, the court and the association with your name/);
assert.match(w.body, /You do not have to answer/);
assert.match(w.body, /\/violation\/a{20}\.[0-9a-f]{32}\/photo/);
assert.match(evidenceStartMail(c, 'b'.repeat(20)).body, /Nobody else has been contacted/);
{
  const sent = [];
  const db = async (q) => (/violation_case where/.test(q.join('')) ? [c] : /violation_person/.test(q.join('')) ? [{ id: 'b'.repeat(20), role: 'owner', name: 'Priya', email: 'p@example.com' }, { id: 'a'.repeat(20), role: 'neighbor', name: null, email: 'n@example.com' }] : []);
  assert.equal(await handleViolationMail({ db, send: async (to, m) => sent.push([to, m.body]), subject: w.subject, body: 'I saw it too', sender: 'n@example.com', mailbox: 'contact@fretgone.com' }), 'neighbor');
  assert.equal(sent.length, 1);
  assert.ok(sent[0][0] === 'p@example.com' && /n@example\.com wrote:[\s\S]*I saw it too/.test(sent[0][1]));
}
console.log('urgent-stop tests passed');
