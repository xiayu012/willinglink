import assert from 'node:assert/strict';
import { answerDue, handlePresuitMail, impasseMail, meetBy, oregonProgram, parsePresuitStart, PRESUIT_STATES, presuitAck, presuitBlanks, presuitClock, presuitCommand, presuitLetter, presuitNext, presuitRecord, presuitReference, presuitStartMail, presuitStepMail, settledMail, agreedMail } from './presuit-offer.mjs';

const P = { state: 'Florida', topic: 'parcel', name: 'Dana Holt', home: '12 Sandpiper Way, Tampa, FL 33602', hoaName: 'Sandpiper Cove HOA, Inc.', hoaAddress: '1 Main St, Tampa, FL 33602', dispute: 'The committee denied my patio cover on May 2, 2026 without a reason', want: 'Approve the patio cover' };
const flat = (x) => x.replace(/\s+/g, ' ');

// 佛州：法条格式的原句一字不差
const fl = flat(presuitLetter(P));
for (const s of [
  'The alleged aggrieved party, Dana Holt, hereby demands that Sandpiper Cove HOA, Inc., as the responding party, engage in mandatory presuit mediation in connection with the following disputes, which by statute are of a type that are subject to presuit mediation:',
  'Pursuant to section 720.311, Florida Statutes, this demand to resolve the dispute through presuit mediation is required before a lawsuit can be filed concerning the dispute.',
  'If you have failed or refused to participate in the entire mediation process, you will not be entitled to recover attorney\'s fees, even if you prevail.',
  'The aggrieved party has selected and hereby lists five certified mediators who we believe to be neutral and qualified to mediate the dispute.',
  'The mediation conference must be held within ninety (90) days of this date, unless extended by mutual written agreement. In the event that you fail to respond within 20 days from the date of this letter,',
  'By law, your response must be mailed by certified mail, return receipt requested, and by first-class mail to the address shown on this demand.',
  'RESPONDING PARTY: YOUR SIGNATURE INDICATES YOUR AGREEMENT TO THAT CHOICE. AGREEMENT TO MEDIATE The undersigned hereby agrees to participate in presuit mediation',
  'I/we further agree to pay or prepay one-half of the mediator\'s fees',
]) assert.ok(fl.includes(s), s);
assert.match(fl, /^By certified mail, return receipt requested, and by first-class mail/);
assert.match(fl, /720\.3035\(1\)/);
assert.match(flat(presuitLetter({ ...P, condo: true, condoTopic: 'unit' })), /Pursuant to sections 718\.1255\(5\) and 720\.311, Florida Statutes/);
// 协会一方发：名字对调，不引限制协会自己的那条
const board = flat(presuitLetter({ ...P, party: 'association', signer: 'Pat Roe, President' }));
assert.match(board, /aggrieved party, Sandpiper Cove HOA, Inc\., hereby demands that Dana Holt, as/);
assert.doesNotMatch(board, /720\.3035/);
assert.match(board, /Name and title: Pat Roe, President/);
// 调解员不够五位：填几位算几位，其余留横线，不编
const two = presuitLetter({ ...P, mediators: '1. Ann Lee, 5 Bay St, 813-555-0100, $300\n- Bo Diaz, 9 Oak St, 813-555-0111, $250' });
assert.match(two, /1\. Ann Lee[^\n]*\n2\. Bo Diaz[^\n]*\n3\. Name: ____/);
assert.deepEqual(presuitBlanks({ ...P, mediators: 'a\nb' }), ['3 more certified mediators']);
assert.deepEqual(presuitBlanks({ ...P, mediators: 'a\nb\nc\nd\ne' }), []);

// 各州必须写明的内容
const ca = flat(presuitLetter({ ...P, state: 'California' }));
assert.match(ca, /You are required to respond within 30 days of receipt/);
assert.doesNotMatch(ca, /Enclosed/);
assert.match(flat(presuitLetter({ ...P, state: 'California', party: 'association' })), /Enclosed: a copy of Civil Code sections 5925 through 5965/);
const or = flat(presuitLetter({ ...P, state: 'Oregon', county: 'lane county' }));
assert.match(or, /ORS 94\.630\(4\).*Center for Dialogue and Resolution, telephone 541-344-5366.*within 10 days after you receive.*name, address and telephone number/);
assert.match(presuitLetter({ ...P, state: 'Oregon', condo: true }), /ORS 100\.405\(11\)/);
assert.equal(oregonProgram('Baker').program, 'Resolution Oregon');
assert.equal(oregonProgram('Hillsborough'), null);
const wi = flat(presuitLetter({ ...P, state: 'Wisconsin', dates: 'a\nb\nc' }));
assert.match(wi, /§703\.245\(3\).*What happened, with the dates.*basis of the claim.*What would resolve it.*direct negotiation conference.*Deliver the request to Dana Holt.*the association must take part/);
const ind = flat(presuitLetter({ ...P, state: 'Indiana' }));
assert.match(ind, /§32-25\.5-5-10.*right to meet with me if you make a written request.*10 business days after the date of this notice.*has been cured, contact Dana Holt/);
assert.match(presuitLetter({ ...P, state: 'Indiana', condo: true }), /§32-25-8\.5-11/);
assert.equal(presuitLetter({ ...P, state: 'Texas' }), '');
// 回应：佛州用法条那张同意书，填上选中的调解员；俄勒冈写项目名称地址电话
const yes = flat(presuitLetter({ ...P, role: 'reply', demandDate: '2026-12-01', accept: 'Ann Lee' }));
assert.match(yes, /dated December 1, 2026.*listed above as someone who would be acceptable to mediate this dispute: Ann Lee I\/we further agree/);
assert.match(presuitLetter({ ...P, state: 'Wisconsin', role: 'reply' }), /3\) Date: ____/);
assert.match(presuitLetter({ ...P, state: 'Oregon', role: 'reply', county: 'Lane' }), /Name: Center for Dialogue and Resolution\nAddress: ____/);

// 期限
assert.equal(answerDue('Florida', false, '2026-12-23'), '2027-01-12');
assert.equal(answerDue('California', false, '2026-12-23'), '2027-01-22');
assert.equal(answerDue('Oregon', false, '2026-12-23'), '2027-01-02');
assert.equal(answerDue('Indiana', false, '2026-12-23'), '2027-01-06');
assert.equal(answerDue('Wisconsin', true, '2026-12-23', true), '2027-01-22');
assert.equal(meetBy({ state: 'Florida', date: '2026-12-23' }, '2027-01-05'), '2027-03-23');
assert.equal(meetBy({ state: 'California', date: '2026-12-23' }, '2027-01-05'), '2027-04-05');
const N = { state: 'Florida', condo: false, role: 'send', stage: 'open', due: '2027-01-12' };
assert.deepEqual(presuitNext(N, '', '2026-12-23'), { step: 'answer', on: '2027-01-18' });
assert.equal(presuitNext(N, 'answer', '2027-01-18'), null);
assert.deepEqual(presuitNext({ ...N, role: 'reply' }, '', '2026-12-23'), { step: 'near', on: '2027-01-05' });
assert.deepEqual(presuitNext({ ...N, role: 'reply' }, '', '2027-01-10'), { step: 'near', on: '2027-01-11' });
assert.equal(presuitNext({ ...N, role: 'reply' }, '', '2027-01-12'), null);
assert.deepEqual(presuitNext({ ...N, stage: 'agreed', due: '2027-03-23' }, 'soon', '2027-03-02'), { step: 'outcome', on: '2027-03-24' });

for (const [text, kind] of [['NO REPLY', 'noreply'], ['No deal', 'nodeal'], ['not held yet', 'notheld'], ['Agreed!', 'agreed'], ['> DONE\nrefused', 'refused'], ['hello', 'other'], ['Settled', 'settled']]) assert.equal(presuitCommand(text).kind, kind, text);
assert.deepEqual(presuitCommand('DATE December 23, 2026\nState: Florida'), { kind: 'date', date: '2026-12-23' });
assert.equal(presuitReference('Re: x [FG-PS-abc12345]'), 'abc12345');
const start = presuitStartMail('abc12345', P, 'December 23, 2026');
assert.doesNotMatch(start.body, /patio/); // 争议内容不进这封
assert.deepEqual(parsePresuitStart(start.body.replaceAll('\n', '\r\n')), { state: 'Florida', condo: false, role: 'send', facts: { us: 'Dana Holt', them: 'Sandpiper Cove HOA, Inc', board: false, asked: false } });
assert.equal(parsePresuitStart('DATE December 23, 2026\nState: Texas'), null);

// 每个州、每种身份、每封信：没有漏填的词、方括号、长横
for (const state of PRESUIT_STATES) for (const condo of [false, true]) for (const role of ['send', 'reply']) for (const party of ['owner', 'association']) for (const full of [P, {}]) {
  const p = { ...full, state, condo, role, party };
  const c = { reference: 'abc12345', state, condo: condo || state === 'Wisconsin', role, date: '2026-12-23', due: '2027-01-12', facts: full === P ? { us: 'Dana Holt', them: 'Sandpiper Cove HOA', board: party === 'association' } : {} };
  const all = [presuitLetter(p), ...[presuitAck(c), agreedMail(c), settledMail(c), ...['near', 'answer', 'soon', 'outcome'].map((s) => presuitStepMail(c, s)), ...['noreply', 'refused', 'nodeal', 'notheld'].map((w) => impasseMail(c, w, '2027-01-18'))].map((m) => m.body)];
  for (const body of all) { assert.ok(body.length > 40); assert.doesNotMatch(body, /undefined|null|NaN|\[|\]|—/); }
}
// 加州起诉要附的证明：没接受和做完了是两种说法；没做完不给证明
const C = { state: 'California', condo: false, role: 'send', date: '2026-12-23', due: '2027-01-22', facts: { us: 'Dana Holt', them: 'Sandpiper Cove HOA' } };
assert.match(presuitRecord(C, 'noreply'), /did not accept the terms offered/);
assert.match(presuitRecord(C, 'nodeal'), /has been completed/);
assert.doesNotMatch(presuitRecord(C, 'notheld'), /CERTIFICATE|completed/);

// 走一遍。假数据库只认这几句。
const T = new Map();
const events = [];
const db = async (q, ...v) => {
  const s = q.join('?');
  if (/^select .* where reference=/.test(s)) return T.has(v[0]) ? [{ ...T.get(v[0]) }] : [];
  if (/^select/.test(s)) return [...T.values()].filter((c) => c.stage !== 'closed' && c.next_on && c.next_on <= v[0]).map((c) => ({ ...c }));
  if (/insert into fretgone\.presuit_case/.test(s)) { const [reference, owner_email, state, condo, role, facts, date, due, next_step, next_on] = v; T.set(reference, { reference, owner_email, state, condo, role, facts, date, due, next_step, next_on, stage: 'open' }); return []; }
  if (/set stage='closed'/.test(s)) { Object.assign(T.get(v[0]), { stage: 'closed', next_step: null, next_on: null }); return []; }
  if (/set stage='agreed'/.test(s)) { Object.assign(T.get(v[3]), { stage: 'agreed', due: v[0], next_step: v[1], next_on: v[2] }); return []; }
  if (/set next_step=/.test(s)) { const c = T.get(v[2]); if (c.next_step !== v[3]) return []; Object.assign(c, { next_step: v[0], next_on: v[1] }); return [{ reference: c.reference }]; }
  if (/funnel_event/.test(s)) { events.push(v[0]); return []; }
  throw new Error(s);
};
db.json = (x) => x;
const out = [];
const send = async (to, m) => { out.push({ to, ...m }); };
const say = (body, today, sender = 'dana@example.com', subject = start.subject) => handlePresuitMail({ db, send, subject, body, sender, today });

await say(start.body, '2026-12-22');
assert.match(out.pop().subject, /Which day was it/); // 还没到的日子不收
await say(start.body, '2026-12-23');
assert.match(out.pop().subject, /has until January 12, 2027/);
await say('REFUSED', '2026-12-24', 'other@example.com'); // 别人发的不算
assert.equal(out.length, 0);
await say('no reply', '2027-01-12');
assert.match(out.pop().subject, /Not yet/); // 最后一天还没过
await presuitClock({ db, send, today: '2027-01-17' });
assert.equal(out.length, 0);
await presuitClock({ db, send, today: '2027-01-18' });
assert.match(out.pop().subject, /Did Sandpiper Cove HOA, Inc answer/);
await presuitClock({ db, send, today: '2027-01-18' });
assert.equal(out.length, 0); // 不重复
await say('NO REPLY', '2027-01-18');
const end = out.pop();
assert.match(end.body, /impasse.*cannot recover attorney's fees[\s\S]*RECORD OF THE STEP[\s\S]*Mailed: December 23, 2026[\s\S]*No answer was received/);
assert.equal(T.get('abc12345').stage, 'closed');

// 另一条路：对方同意，90 天内要开成
await say(start.body, '2026-12-23');
out.length = 0;
await say('AGREED', '2027-01-04');
assert.match(out.pop().subject, /Hold it by March 23, 2027/);
await say('AGREED', '2027-02-04'); // 再说一次不改日子
assert.equal(T.get('abc12345').due, '2027-03-23');
out.length = 0;
await presuitClock({ db, send, today: '2027-03-02' });
assert.match(out.pop().subject, /It has to happen by March 23, 2027/);
await say('NOT HELD', '2027-03-03');
assert.match(out.pop().subject, /still time/);
await presuitClock({ db, send, today: '2027-03-24' });
assert.match(out.pop().subject, /How did it end/);
await say('NO DEAL', '2027-03-25');
assert.match(out.pop().body, /Whoever wins may also ask for the costs/);

// 收到要约的一方：提醒回应，不给“可以起诉”的纸
const got = presuitStartMail('zzz99999', { ...P, role: 'reply' }, 'December 23, 2026');
await say(got.body, '2026-12-24', 'dana@example.com', got.subject);
assert.match(out.pop().subject, /Your answer is due by January 12, 2027/);
await presuitClock({ db, send, today: '2027-01-05' });
assert.match(out.pop().subject, /Send your answer by/);
await say('no deal', '2027-01-20', 'dana@example.com', got.subject);
assert.doesNotMatch(out.pop().body, /RECORD OF THE STEP/);
assert.equal(await handlePresuitMail({ db, send, subject: 'Hello', body: 'x', sender: 'a@b.c' }), false);
console.log('presuit-offer ok');
