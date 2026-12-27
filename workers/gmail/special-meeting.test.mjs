import assert from 'node:assert/strict';
import { MEETING_RULES, MEETING_STATES, hasSeparateCondoMeetingRule, meetingRule, petitionNeedLine, signaturesNeeded } from './special-meeting-states.mjs';
import {
  boardSilentEmail, buildOpeningEmail, effectivePct, handleSpecialMeetingMail, homeKey, invitationText, isWithdraw, meetingReminder,
  neededFor, parseOrganizerReply, parseSignature, parseSpecialMeetingBody, parseSpecialMeetingSubject, petitionReadyEmail,
  petitionText, signLink, specialMeetingReference, statusEmail,
} from './special-meeting.mjs';

// 50 州 + DC 都有一条；有数字的都有条文。
assert.equal(MEETING_STATES.length, 56);
for (const s of MEETING_STATES) {
  assert.ok(MEETING_RULES[s], s);
  for (const k of ['hoa', 'condo']) {
    const r = meetingRule(s, k);
    if (r.pct) assert.ok(r.cite, `${s} ${k}`);
    assert.ok(petitionNeedLine(r).length > 20);
  }
}
assert.equal(meetingRule('California').pct, 5);
assert.equal(meetingRule('California').boardDays, 20);
assert.equal(hasSeparateCondoMeetingRule('Florida'), true);
assert.equal(meetingRule('Florida', 'condo').pct, null);
assert.equal(hasSeparateCondoMeetingRule('North Carolina'), true);
assert.equal(hasSeparateCondoMeetingRule('Ohio'), false);
assert.match(petitionNeedLine(meetingRule('Colorado')), /20% of the votes must sign, or fewer if your bylaws allow it \(C\.R\.S\. §38-33\.3-308\)/);
assert.match(petitionNeedLine(meetingRule('Ohio')), /Your bylaws set/);
assert.equal(signaturesNeeded(48, 5), 3);
assert.equal(signaturesNeeded(40, 5), 2);
assert.equal(signaturesNeeded(50, 10), 5);
assert.equal(signaturesNeeded(4, 25), 1);
assert.equal(signaturesNeeded(null, 10), null);
assert.equal(signaturesNeeded(10, 0), null);

// 主题
const subject = 'Special meeting petition — North Carolina condo [FG-SM-ab12cd34]';
assert.equal(specialMeetingReference(subject), 'ab12cd34');
assert.deepEqual(parseSpecialMeetingSubject(subject), { state: 'North Carolina', kind: 'condo', mode: 'meeting' });
assert.deepEqual(parseSpecialMeetingSubject('Special meeting petition — Ohio HOA [FG-SM-ab12cd34]'), { state: 'Ohio', kind: 'hoa', mode: 'meeting' });
assert.deepEqual(parseSpecialMeetingSubject('Joint letter to the board — Texas HOA [FG-SM-ab12cd34]'), { state: 'Texas', kind: 'hoa', mode: 'letter' });
assert.equal(parseSpecialMeetingSubject('Re: Special meeting petition — Ohio HOA [FG-SM-ab12cd34]'), null);
assert.equal(parseSpecialMeetingSubject('Sign: special meeting petition [FG-SM-ab12cd34]'), null);
assert.equal(parseSpecialMeetingSubject('Special meeting petition — Narnia HOA [FG-SM-ab12cd34]'), null);

// 发起人首封信（Gmail 会把长行折开）
const body = [
  'Hello FretGone,', '',
  'Community name: Easton Park Homeowners',
  'Association',
  'Number of homes (units or lots): 1,200',
  'What the meeting should decide (one per line):',
  '- Postpone the vote on the mandatory bulk internet contract until owners see',
  'the price, term and opt-out',
  '- Ask the developer directors to disclose any interest in the provider',
  '',
  'Your name: Dana Ortiz',
  'Your home (address or unit): 14 Willow Bend',
  'Percentage your bylaws require to call a special meeting (if you know): 10%',
].join('\n');
const p = parseSpecialMeetingBody(body);
assert.equal(p.community, 'Easton Park Homeowners Association');
assert.equal(p.homes, 1200);
assert.deepEqual(p.items, [
  'Postpone the vote on the mandatory bulk internet contract until owners see the price, term and opt-out',
  'Ask the developer directors to disclose any interest in the provider',
]);
assert.equal(p.name, 'Dana Ortiz');
assert.equal(p.home, '14 Willow Bend');
assert.equal(p.bylawsPct, 10);
const blank = parseSpecialMeetingBody('Community name: \nNumber of homes (units or lots): many\nWhat the meeting should decide (one per line):\n- \n\nYour name: \nPercentage your bylaws require to call a special meeting (if you know): ');
assert.equal(blank.community, '');
assert.equal(blank.homes, null);
assert.deepEqual(blank.items, []);
assert.equal(blank.bylawsPct, null);

// 州法有数字用州法，没有用章程里抄的
const tx = { state: 'Texas', kind: 'hoa', ...p };
assert.equal(effectivePct(tx), 10);
assert.equal(neededFor(tx), 120);
assert.equal(effectivePct({ state: 'Texas', kind: 'hoa', bylaws_pct: '25' }), 25);
assert.equal(effectivePct({ state: 'California', kind: 'hoa', bylaws_pct: 25 }), 5);

const opening = buildOpeningEmail('ab12cd34', tx);
assert.match(opening.subject, /^Your special meeting petition: Easton Park Homeowners Association \[FG-SM-ab12cd34\]$/);
assert.match(opening.body, /bylaws require owners holding 10% of the votes to sign\. With 1200 homes, that is 120 homes\./);
assert.match(opening.body, /You are the first signature/);
assert.doesNotMatch(opening.body, /Missing:/);
assert.match(opening.body, /https:\/\/fretgone\.com\/petition\/ab12cd34/);
assert.doesNotMatch(opening.body, /mailto:/);
const missing = buildOpeningEmail('ab12cd34', { state: 'Ohio', kind: 'hoa', ...blank });
assert.match(missing.body, /Missing: the community name, the number of homes, what the meeting should decide, the percentage your bylaws require/);

// 邀请里不带任何邮箱（除了我们的收件地址）
const invite = invitationText('ab12cd34', { state: 'California', kind: 'hoa', ...p });
assert.match(invite, /Under Cal\. Corp\. Code §7510\(e\), owners with 5% of the votes can require it\./);
assert.match(invite, /It.s not a vote/);
assert.deepEqual([...invite.matchAll(/[\w.+-]+@[\w-]+\.[\w.]+/g)].map(m => m[0]), []);
assert.match(decodeURIComponent(signLink('ab12cd34', p)), /Typing my name above is my signature/);

// 签名信与房屋去重
const sig = parseSignature(['Name: Lee Chen', 'Home (address or unit): Unit 4-B', '', 'I sign the petition...'].join('\n'));
assert.deepEqual(sig, { name: 'Lee Chen', home: 'Unit 4-B' });
assert.equal(homeKey('Unit 4-B'), homeKey('#4b'));
assert.equal(homeKey('Apt. 4B'), homeKey('4B'));
assert.notEqual(homeKey('4B'), homeKey('4C'));
assert.equal(isWithdraw('Withdraw\n\n> quoted'), true);
assert.equal(isWithdraw('I support this'), false);

// 发起人回信
const today = '2026-12-10';
assert.deepEqual(parseOrganizerReply('STATUS', today), { kind: 'status' });
assert.deepEqual(parseOrganizerReply('ready please', today), { kind: 'ready' });
assert.deepEqual(parseOrganizerReply('SENT', today), { kind: 'sent', date: today });
assert.deepEqual(parseOrganizerReply('sent 12/8', today), { kind: 'sent', date: '2026-12-08' });
assert.deepEqual(parseOrganizerReply('SENT 2026-12-30', today), { kind: 'bad_date', what: 'SENT' });
assert.deepEqual(parseOrganizerReply('Meeting 2027-01-15', today), { kind: 'meeting', date: '2027-01-15' });
assert.deepEqual(parseOrganizerReply('MEETING soon', today), { kind: 'bad_date', what: 'MEETING' });
assert.deepEqual(parseOrganizerReply('Done', today), { kind: 'done' });
assert.deepEqual(parseOrganizerReply('SEND board@Lakeview.org, mgr@acme.test\nthanks', today), { kind: 'send', emails: ['board@lakeview.org', 'mgr@acme.test'] });
assert.deepEqual(parseOrganizerReply('send it', today), { kind: 'send_missing' });
assert.equal(parseOrganizerReply('Thanks!', today), null);

// 请愿书：只有姓名、房屋、日期，没有邮箱
const signers = [
  { name: 'Dana Ortiz', home: '14 Willow Bend', signed_on: '2026-12-10' },
  { name: 'Lee Chen', home: 'Unit 4-B', signed_on: '2026-12-11' },
];
const ca = { state: 'California', kind: 'hoa', community: 'Lakeview HOA', homes: 40, items: ['Recall directors A and B'], organizer_name: 'Dana Ortiz' };
const text = petitionText(ca, signers);
assert.match(text, /under Cal\. Corp\. Code §7510\(e\) and the association's bylaws/);
assert.match(text, /within 20 days of receiving this request/);
assert.match(text, /2\. Lee Chen \(Unit 4-B\), signed by email on 2026-12-11/);
assert.doesNotMatch(text, /@/);
const ready = petitionReadyEmail('ab12cd34', ca, signers, 2);
assert.match(ready.body, /2 homes have signed\. That meets the 2 needed\./);
assert.match(statusEmail('ab12cd34', ca, 1).body, /1 of the 2 homes needed have signed\. 1 to go\./);
assert.match(statusEmail('ab12cd34', { ...ca, state: 'Ohio' }, 3).body, /Check your bylaws/);

const silent = boardSilentEmail('ab12cd34', { ...ca, board_sent_on: '2026-12-11' }, 2);
assert.match(silent.body, /owners who signed may set the time and place and send the notice themselves \(Cal\. Corp\. Code §7511\(c\)\)/);
assert.match(silent.body, /signed by 2 homes/);
assert.match(boardSilentEmail('ab12cd34', { ...ca, state: 'Ohio', board_sent_on: '2026-12-11' }, 2).body, /nonprofit corporation law/);
assert.match(meetingReminder('ab12cd34', { ...ca, meeting_on: '2027-01-15' }).body, /tomorrow, 2027-01-15/);

// 处理流程（假数据库）：发起人开请愿 → 邻居签名到门槛 → 发起人收到请愿书一次。
function fakeDb() {
  const petitions = new Map();
  const sigs = [];
  const sent = [];
  const events = [];
  const db = (strings, ...values) => {
    const q = strings.join('?').replace(/\s+/g, ' ').trim();
    if (q.startsWith('insert into fretgone.funnel_event')) {
      if (q.includes("'ready")) events.push(q.includes("'ready_used'") ? { step: 'ready_used' } : { step: 'ready', detail: values[1] });
      return Promise.resolve([]);
    }
    if (q.startsWith('select step, detail from fretgone.funnel_event')) return Promise.resolve(events.slice(-1));
    if (q.startsWith('insert into fretgone.special_meeting_petition')) {
      const [reference, organizer_email, organizer_name, state, kind, community, homes, items, bylaws_pct, mode, deadline] = values;
      if (petitions.has(reference)) return Promise.resolve([]);
      petitions.set(reference, { reference, organizer_email, organizer_name, state, kind, community, homes, items, bylaws_pct, mode, deadline, stage: 'collecting', notified_at: null });
      return Promise.resolve([{ reference }]);
    }
    if (q.startsWith('insert into fretgone.special_meeting_signature')) {
      const [reference, email, name, home, home_key] = values;
      const old = sigs.find(s => s.reference === reference && s.email === email);
      if (old) { if (/do update/.test(q)) Object.assign(old, { name, home, home_key }); }
      else sigs.push({ reference, email, name, home, home_key, signed_on: '2026-12-10' });
      return Promise.resolve([]);
    }
    if (q.startsWith('select reference, organizer_email')) {
      const r = petitions.get(values[0]);
      return Promise.resolve(r && r.stage !== 'closed' ? [r] : []);
    }
    if (q.startsWith('select name, home')) return Promise.resolve(sigs.filter(s => s.reference === values[0]));
    if (q.startsWith('update fretgone.special_meeting_petition set notified_at')) {
      const r = petitions.get(values[0]);
      if (r.notified_at) return Promise.resolve([]);
      r.notified_at = 'now';
      return Promise.resolve([{ reference: r.reference }]);
    }
    if (q.startsWith('select 1 from fretgone.special_meeting_signature')) return Promise.resolve(sigs.filter(s => s.reference === values[0] && s.email === values[1]));
    if (q.startsWith("update fretgone.special_meeting_petition set stage='waiting'")) { Object.assign(petitions.get(values[2]), { stage: 'waiting', board_sent_on: values[0], board_due: values[1] }); return Promise.resolve([]); }
    if (q.startsWith('delete from fretgone.special_meeting_signature')) {
      const i = sigs.findIndex(s => s.reference === values[0] && s.email === values[1]);
      return Promise.resolve(i >= 0 ? sigs.splice(i, 1) : []);
    }
    throw new Error(`unexpected query: ${q}`);
  };
  db.array = (a) => a;
  return { db, sent, sigs, petitions };
}
const f = fakeDb();
const deps = { db: f.db, mailbox: 'contact@fretgone.com', replyText: (b) => b, sendPlain: async (to, mail) => { f.sent.push({ to, ...mail }); } };
const openBody = ['Community name: Lakeview HOA', 'Number of homes (units or lots): 40', 'What the meeting should decide (one per line):', '- Recall directors A and B', '', 'Your name: Dana Ortiz', 'Your home (address or unit): 14 Willow Bend'].join('\n');
await handleSpecialMeetingMail({ ref: 'ab12cd34', subject: 'Special meeting petition — California HOA [FG-SM-ab12cd34]', body: openBody, sender: 'dana@example.com' }, deps);
assert.equal(f.sent.length, 1);
assert.equal(f.sent[0].to, 'dana@example.com');
assert.equal(f.sigs.length, 1);
// 重复投递同一封首封信：不重复回
await handleSpecialMeetingMail({ ref: 'ab12cd34', subject: 'Special meeting petition — California HOA [FG-SM-ab12cd34]', body: openBody, sender: 'dana@example.com' }, deps);
assert.equal(f.sent.length, 1);
// 没写姓名的邻居：请他补
await handleSpecialMeetingMail({ ref: 'ab12cd34', subject: 'Sign: special meeting petition [FG-SM-ab12cd34]', body: 'I support this!', sender: 'kim@example.com' }, deps);
assert.match(f.sent.at(-1).subject, /Please add your name and home/);
// 同一套房第二人：仍是 1 户
await handleSpecialMeetingMail({ ref: 'ab12cd34', subject: 'Sign: special meeting petition [FG-SM-ab12cd34]', body: 'Name: Pat Ortiz\nHome (address or unit): 14 willow bend', sender: 'pat@example.com' }, deps);
assert.match(f.sent.at(-1).body, /Signed\. 1 home so far\./);
// 第二户：达到 2 户门槛 → 签名人回执 + 发起人收到请愿书
await handleSpecialMeetingMail({ ref: 'ab12cd34', subject: 'Sign: special meeting petition [FG-SM-ab12cd34]', body: 'Name: Lee Chen\nHome (address or unit): Unit 4-B', sender: 'lee@example.com' }, deps);
const toDana = f.sent.filter(m => m.to === 'dana@example.com');
assert.equal(toDana.length, 2);
assert.match(toDana[1].subject, /Your petition is ready/);
assert.doesNotMatch(toDana[1].body, /lee@example\.com|pat@example\.com/);
// 再来一户：不再重复通知发起人
await handleSpecialMeetingMail({ ref: 'ab12cd34', subject: 'Sign: special meeting petition [FG-SM-ab12cd34]', body: 'Name: Ana Ruiz\nHome (address or unit): 9 Oak', sender: 'ana@example.com' }, deps);
assert.equal(f.sent.filter(m => m.to === 'dana@example.com').length, 2);
// 撤回
await handleSpecialMeetingMail({ ref: 'ab12cd34', subject: 'Re: You signed [FG-SM-ab12cd34]', body: 'WITHDRAW', sender: 'ana@example.com' }, deps);
assert.match(f.sent.at(-1).subject, /removed/);
assert.equal(f.sigs.length, 3);

// SEND：我们替发起人投递给董事会，抄送发起人，记下投递日期；邻居邮箱不出现。
f.sent.length = 0;
await handleSpecialMeetingMail({ ref: 'ab12cd34', subject: 'Re: Your petition is ready [FG-SM-ab12cd34]', body: 'board@lakeview.org, mgr@acme.test', sender: 'dana@example.com' }, deps);
// 贴邮箱只给他看草稿，回 YES 才发。
assert.equal(f.sent.filter((m) => m.to === 'board@lakeview.org').length, 0);
assert.match(f.sent.at(-1).body, /Reply YES and we deliver[^]*board@lakeview\.org/);
f.sent.length = 0;
await handleSpecialMeetingMail({ ref: 'ab12cd34', subject: 'Re: Check before we deliver it [FG-SM-ab12cd34]', body: 'Yes', sender: 'dana@example.com' }, deps);
assert.deepEqual(f.sent.map(m => m.to), ['board@lakeview.org', 'mgr@acme.test', 'dana@example.com', 'dana@example.com']);
assert.match(f.sent[0].body, /delivering this petition on behalf of Dana Ortiz.*reply to Dana Ortiz at dana@example\.com/s);
assert.doesNotMatch(f.sent[0].body, /pat@example|lee@example|kim@example/);
assert.match(f.sent[0].body, /Pat Ortiz/);
assert.match(f.sent.at(-1).subject, /Delivered to your board/);
assert.doesNotMatch(f.sent.at(-1).body, /Noted\./);
assert.match(f.sent.at(-1).body, /^We delivered the petition on .* to: board@lakeview\.org, mgr@acme\.test\. You were copied, and we keep the delivery record\.\n\n(The board has|If the board)/);
assert.equal(f.petitions.get('ab12cd34').stage, 'waiting');

// 第二轮：按会议要决定的事附上本州现成工具
const { budgetTool, developerTool, aboutBudget } = await import('./special-meeting-states.mjs');
assert.match(budgetTool('Illinois', 'condo'), /605\/18\(a\)\(8\)/);
assert.match(budgetTool('Illinois', 'hoa'), /160\/1-45/);
assert.match(budgetTool('North Carolina', 'condo'), /47C-3-103\(c\)/);
assert.equal(budgetTool('Ohio'), null);
assert.match(budgetTool('Washington'), /14 to 50 days later.*RCW 64\.90\.525/);
assert.match(developerTool('Texas'), /209\.00591\(c\)/);
assert.equal(aboutBudget(['Reject the 20% dues increase']), true);
assert.equal(aboutBudget(['Recall directors']), false);
const ilBody = buildOpeningEmail('ab12cd34', { state: 'Illinois', kind: 'condo', ...p, items: ['Vote on the special assessment'] }).body;
assert.match(ilBody, /About the budget: If this year's assessments exceed 115%/);
assert.doesNotMatch(buildOpeningEmail('ab12cd34', { state: 'Illinois', kind: 'condo', ...p, items: ['Recall directors'] }).body, /About the budget/);
assert.match(buildOpeningEmail('ab12cd34', tx).body, /at least one-third of the board/);

// 第二轮深挖：逐州补上的比例
assert.equal(meetingRule('Connecticut').pct, 20);
assert.equal(meetingRule('Connecticut').boardDays, 15);
assert.match(meetingRule('Washington').ifIgnored, /within 30 days.*RCW 64\.90\.445/);
assert.equal(meetingRule('Georgia', 'condo').pct, 15);
assert.equal(meetingRule('Georgia', 'hoa').pct, null);
assert.equal(hasSeparateCondoMeetingRule('Texas'), true);
assert.equal(meetingRule('Texas', 'condo').pct, 20);
assert.equal(meetingRule('Illinois', 'condo').pct, 20);
assert.match(petitionNeedLine(meetingRule('Minnesota')), /20% of the votes must sign, unless your governing documents set a different number/);
const covered = MEETING_STATES.filter(s => meetingRule(s, 'hoa').pct || meetingRule(s, 'condo').pct);
assert.ok(covered.length >= 17, String(covered.length));

// 联名信（2026-12-10 重读案例：TX 投票前要求暂缓宽带合同、PA 反对预算、SC 要物业合同）
{
  const m = await import('./special-meeting.mjs');
  const g = fakeDb();
  const d2 = { db: g.db, mailbox: 'contact@fretgone.com', replyText: (b) => b, sendPlain: async (to, mail) => { g.sent.push({ to, ...mail }); } };
  const letterBody = ['Community name: Easton Park', 'What we ask the board (one per line):', '- Postpone the vote on the bulk internet contract', '- Publish the contract terms, price, length and opt-out', 'Deliver by: 2099-01-10', '', 'Your name: Sam Diaz', 'Your home (address or unit): 7 Creek Rd'].join('\n');
  await m.handleSpecialMeetingMail({ ref: 'jl12cd34', subject: 'Joint letter to the board — Texas HOA [FG-SM-jl12cd34]', body: letterBody, sender: 'sam@example.com' }, d2);
  const open = g.sent[0];
  assert.match(open.subject, /^Your joint letter: Easton Park/);
  assert.match(open.body, /^A joint letter has no legal minimum/);
  assert.doesNotMatch(open.body, /Missing:/); // 联名信不需要户数、章程比例
  assert.match(open.body, /sign a letter asking the board to:\n- Postpone the vote/);
  assert.match(open.body, /It goes to the board before 2099-01-10\./);
  assert.match(open.body, /We remind you two days before 2099-01-10/);
  assert.equal(g.petitions.get('jl12cd34').mode, 'letter');
  assert.equal(g.petitions.get('jl12cd34').deadline, '2099-01-10');
  await m.handleSpecialMeetingMail({ ref: 'jl12cd34', subject: 'Sign: joint letter to the board [FG-SM-jl12cd34]', body: 'Name: Ana Ruiz\nHome (address or unit): 9 Oak', sender: 'ana@example.com' }, d2);
  assert.match(g.sent.at(-1).subject, /You signed the joint letter/);
  assert.match(m.signBody({ mode: 'letter', community: 'Easton Park', items: ['Postpone the vote'] }), /I sign the joint letter asking the Board of Easton Park to:/);
  assert.equal(m.signSubject('jl12cd34', 'letter'), 'Sign: joint letter to the board [FG-SM-jl12cd34]');
  const text = m.petitionText({ mode: 'letter', community: 'Easton Park', items: ['Postpone the vote'], deadline: '2099-01-10', organizer_name: 'Sam Diaz' }, [{ name: 'Sam Diaz', home: '7 Creek Rd', signed_on: '2026-12-10' }]);
  assert.match(text, /We, the owners listed below, ask the board to:\n\n1\. Postpone the vote/);
  assert.match(text, /Please answer in writing within 14 days, and before acting on this matter, which we understand is planned for 2099-01-10\./);
  assert.doesNotMatch(text, /special meeting/);
  g.sent.length = 0;
  await m.handleSpecialMeetingMail({ ref: 'jl12cd34', subject: 'Re: Your joint letter [FG-SM-jl12cd34]', body: 'board@eastonpark.test', sender: 'sam@example.com' }, d2);
  await m.handleSpecialMeetingMail({ ref: 'jl12cd34', subject: 'Re: Check before we deliver it [FG-SM-jl12cd34]', body: 'YES', sender: 'sam@example.com' }, d2);
  g.sent.shift();
  assert.match(g.sent[0].subject, /Joint letter from owners of Easton Park/);
  assert.match(g.sent.at(-1).body, /We delivered the letter on .*If the board has not answered in writing by/s);
  assert.match(m.boardSilentEmail('jl12cd34', { mode: 'letter', community: 'Easton Park', items: ['Postpone the vote'], board_sent_on: '2026-12-10', organizer_name: 'Sam' }, 2).body, /sent you a letter asking the board to:[\s\S]*Please answer within 10 days/);
  assert.match(m.deadlineReminder('jl12cd34', { deadline: '2099-01-10' }).subject, /Two days to 2099-01-10/);
}

console.log('special-meeting tests passed');

// 罢免董事并进联名功能（2026-12-12）
{
  const st = await import('./special-meeting-states.mjs');
  const m = await import('./special-meeting.mjs');
  const items = ['Remove director(s): Pat Doe'];
  assert.equal(st.aboutRemoval(items), true);
  assert.equal(st.aboutRemoval(['Recall directors A and B']), true);
  assert.equal(st.aboutRemoval(['Remove the speed bumps']), false);
  const az = { state: 'Arizona', kind: 'hoa', community: 'Maple', homes: 800, items };
  assert.equal(m.neededFor(az), 100);
  assert.equal(m.neededFor({ ...az, homes: 40 }), 10);
  assert.equal(m.neededFor({ ...az, items: ['Talk about fees'] }), 200);
  assert.match(m.petitionText({ ...az, organizer_name: 'Lee' }, []), /33-1813.*within 30 days/s);
  assert.match(m.boardSilentEmail('ab12cd34', { ...az, board_sent_on: '2026-12-01' }, 100).body, /deemed removed/);
  const nv = { state: 'Nevada', kind: 'hoa', community: 'Oak', homes: 100, items, organizer_name: 'Lee' };
  assert.equal(m.neededFor(nv), 10);
  assert.match(m.petitionReadyEmail('ab12cd34', nv, [], 12).body, /mailed return receipt requested/);
  assert.match(st.floridaRecallInvite(), /state's form: https:/);
  for (const s of ['Arizona', 'California', 'Florida', 'Nevada']) for (const k of ['trigger', 'action', 'deadline', 'enforcement', 'consequence']) assert.ok(st.REMOVAL_FACTS[s].mechanism[k].length > 10, `${s} ${k}`);
  console.log('removal tests passed');
}

// 2026-12-13 PA：业主过半可否决预算；转售费上限
{
  const { budgetTool } = await import('./special-meeting-states.mjs');
  assert.match(budgetTool('Pennsylvania', 'condo'), /within 30 days[\s\S]*capital improvement fee[\s\S]*§3303[\s\S]*§5303/);
  console.log('pennsylvania budget tests passed');
}

// 2026-12-23 读帖 1xjvt1i：联名页带上聊天里说过的内容；罢免时补选单独一项。草稿要能被收信程序原样读回来。
{
  const { petitionDraft, petitionItems, aboutRemoval } = await import('./special-meeting-states.mjs');
  const seed = { hoaName: 'Maple Row HOA', homes: '45', items: 'Remove all five directors; Repeal the rule banning security cameras', bylawsPct: '10%', name: 'Lee Poe', home: '12 Maple Row' };
  const p = parseSpecialMeetingBody(petitionDraft('remove', { bylaws: true, state: 'Tennessee', seed }));
  assert.deepEqual(p.items, ['Remove all five directors', 'If any director is removed, owners elect a replacement for each open seat, at the same meeting', 'Repeal the rule banning security cameras']);
  assert.deepEqual([p.community, p.homes, p.bylawsPct, p.name, p.home], ['Maple Row HOA', 45, 10, 'Lee Poe', '12 Maple Row']);
  assert.equal(neededFor({ ...p, state: 'Tennessee', kind: 'hoa' }), 5);
  assert.match(petitionText({ ...p, state: 'Tennessee', kind: 'hoa' }, []), /1\. Remove all five directors\n2\. If any director[^\n]*same meeting\n3\. Repeal/);
  // 说了名字：名字那一项代替笼统的一项。已经写了补选：不重复。
  assert.deepEqual(petitionItems('remove', { directors: 'Pat Doe, Sam Roe', items: 'Remove the directors\n- Elect new directors to the open seats' }, 'Ohio'), ['Remove director(s): Pat Doe, Sam Roe', 'Elect new directors to the open seats']);
  // 选举各有法定步骤的州不写“同一场会”。
  for (const s of ['California', 'Arizona', 'Nevada']) assert.doesNotMatch(petitionItems('remove', {}, s).join('\n'), /same meeting/);
  assert.equal(aboutRemoval(petitionItems('remove', {}, 'Arizona')), true);
  // 开会、联名信：只写用户说的，不添项；没说就留一个空项。
  assert.deepEqual(petitionItems('meeting', { items: 'Repeal the camera rule' }), ['Repeal the camera rule']);
  const l = parseSpecialMeetingBody(petitionDraft('letter', { seed: { ...seed, items: 'Keep doorbell cameras; Publish the contract' } }));
  assert.deepEqual(l.items, ['Keep doorbell cameras', 'Publish the contract']);
  assert.match(petitionDraft('meeting', { bylaws: true }), /one per line\):\n- \n\nYour name: \n/);
  assert.ok(petitionItems('meeting', { items: 'word '.repeat(90) })[0].length <= 280);
  console.log('petition draft tests passed');
}
