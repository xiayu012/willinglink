import assert from 'node:assert/strict';
import { JURISDICTIONS } from './law-sweeps.mjs';
import { addWeekdays, afterMail, closingLetter, dueMail, factsOfReply, handleRecordsReplyMail, itemsIn, legalDue, pagePrice, photoText, purposeText, recordsReplyClock, recordsReplyLetter, recordsReplyNote, recordsReplyReference, recordsReplySubject, REPLY_HOLDS, REPLY_ITEMS, REPLY_STATES, replyBy, replyNext, sortHolds, timeText } from './records-reply.mjs';
import { REPLY_LAW, replyRule } from './records-reply-rules.mjs';

assert.deepEqual([...REPLY_STATES].sort(), [...JURISDICTIONS].sort());

// 起因那个帖子的请求：代码认得出要哪几样
const ASK = 'Please send the last twelve months of meeting minutes, communications to owners regarding meetings, the invoices for water, copies of current contracts, all work orders and invoices beyond the standard charges, and twelve months of bank statements.';
assert.deepEqual(itemsIn(ASK), ['bank', 'invoices', 'contracts', 'minutes', 'notices']);
assert.deepEqual(itemsIn('I want the membership list and the reserve study'), ['reserve', 'owners']);
assert.deepEqual(itemsIn('Hello'), []);

// 日子：只跳周末；不算收到那天；建议的日子不晚于法定、也不晚于十个工作日
assert.equal(addWeekdays('2026-12-18', 1), '2026-12-21');
assert.equal(legalDue(replyRule('Arizona'), '2026-12-14'), '2026-12-28');
assert.equal(legalDue(replyRule('Alaska'), '2026-12-14'), null);
for (const s of REPLY_STATES) for (const condo of [true, false]) {
  const r = replyRule(s, condo);
  const by = replyBy(r, '2026-12-14');
  assert.ok(by > '2026-12-14' && by <= '2026-12-28' && (!legalDue(r, '2026-12-14') || by <= legalDue(r, '2026-12-14')), s);
}

const P = { state: 'Pennsylvania', today: '2026-12-15', reader: 'requester', received: 'December 14, 2026', request: ASK, period: 'the last 12 months', how: 'visit', visit: 'December 22, 2026, 10 am, at the manager\'s office', hold: ['counsel'], purpose: 'no', requester: 'Pat Moore', hoaName: 'Mill Run HOA', name: 'Dana Holt', role: 'President' };
const pa = recordsReplyLetter(P);
assert.match(pa, /received your request for records on December 14, 2026\. We answer it under 68 Pa\.C\.S\. §5316\./);
assert.match(pa, /take photos/);
assert.match(pa, /Bank statements\./);
// 宾州条文没点名可以不给律师信：不拒绝，说另行书面答复，并且不拖住其余的
assert.doesNotMatch(pa, /hold back/);
assert.match(pa, /Not decided yet: messages with the association's lawyer/);
assert.doesNotMatch(pa, /what the records are for/);
assert.match(purposeText(replyRule('Pennsylvania')), /does not ask/);
assert.match(recordsReplyNote(P, '2026-12-16'), /Answer by December 28, 2026: 12 days left\. That is our advice.*Ask a lawyer about that part only/);

// 条文点名的才说"不给"，并带上法条；必须保密的说法不同
const fl = recordsReplyLetter({ ...P, state: 'Florida', condo: true, hold: ['counsel', 'others'] });
assert.match(fl, /What we hold back: messages with the association's lawyer\. Fla\. Stat\. §718\.111\(12\) allows this/);
assert.match(fl, /Not decided yet: the accounts and files of other owners/);
assert.match(recordsReplyLetter({ ...P, state: 'Colorado', hold: ['staff'] }), /tells us to keep these private/);
assert.deepEqual(sortHolds(replyRule('West Virginia'), Object.keys(REPLY_HOLDS)).held, []);

// 能不能问理由
assert.match(purposeText(replyRule('Florida')), /cannot make/);
assert.match(recordsReplyLetter({ ...P, state: 'Georgia' }), /when they are financial or board records\. One sentence/);
assert.doesNotMatch(recordsReplyLetter({ ...P, state: 'Georgia', purpose: 'yes' }), /One thing from you/);
assert.doesNotMatch(recordsReplyLetter({ ...P, state: 'Georgia', request: '', need: ['governing'] }), /One thing from you/);
assert.match(photoText(replyRule('Utah')), /The law says so/);

// 每页价格超过法定上限就按上限写，并告诉董事会
assert.deepEqual(pagePrice(replyRule('Arizona'), '25 cents'), { price: 0.15, over: true });
assert.deepEqual(pagePrice(replyRule('Arizona'), '$0.10'), { price: 0.1, over: false });
assert.match(recordsReplyLetter({ ...P, state: 'Arizona', rate: '$1' }), /Copies cost 15 cents a page/);
assert.match(recordsReplyNote({ ...P, state: 'Arizona', rate: '$1' }, '2026-12-16'), /over the legal limit/);
assert.match(recordsReplyLetter({ ...P, state: 'Indiana', rate: '$1' }), /no charge for copies/);
// 看的日子晚于法定期限、日子已过
assert.match(recordsReplyNote({ ...P, state: 'Arizona', visit: 'January 6, 2027' }, '2026-12-16'), /after the legal date, December 28, 2026/);
assert.match(recordsReplyNote(P, '2027-01-04'), /has passed\. Send this today/);
// 普通小区在只有公寓法的州：不引法条
assert.equal(replyRule('Massachusetts').cite, undefined);
assert.doesNotMatch(recordsReplyLetter({ ...P, state: 'Massachusetts' }), /§/);

// 物业备料单：不许物业去拒绝，扣下的只交给董事会
const mg = recordsReplyLetter({ ...P, reader: 'manager', manager: 'Lee Park' });
assert.match(mg, /^To: Lee Park\nAssociation: Mill Run HOA\n\nThe board received a request for association records from Pat Moore on December 14, 2026/);
assert.match(mg, /separate folder for the board.*lawyer/);
assert.match(mg, /by December 17, 2026/);

// 期限已过：不再向对方许一个过去的日子
const lateOne = recordsReplyLetter({ ...P, visit: '', today: '2027-02-01', reader: 'manager' });
assert.match(lateOne, /Please this week:/);
assert.doesNotMatch(recordsReplyLetter({ ...P, visit: '', today: '2027-02-01' }), /December 28/);

// 每个辖区、两类小区、两封信、填满和全空：没有漏填的词、方括号、长横，信里不提我们；发出后认得回来
const BAD = /undefined|null|NaN|\[|\]|—|FretGone|\.\.|  | ,|\(\)|the the /;
for (const state of REPLY_STATES) for (const condo of [true, false]) for (const full of [true, false]) for (const reader of ['requester', 'manager']) for (const how of ['visit', 'copies', 'both']) {
  const p = full ? { ...P, state, condo, reader, how, need: Object.keys(REPLY_ITEMS), hold: Object.keys(REPLY_HOLDS), other: 'the pool logs\nthe roof report', missing: 'the 2019 minutes', rate: '20 cents', present: 'our treasurer', manager: 'Lee Park' } : { state, condo, reader, how, today: '2027-02-01', received: 'December 14, 2026' };
  const t = recordsReplyLetter(p);
  const at = `${state} ${condo} ${full} ${reader} ${how}`;
  assert.ok(t.length > 300, at);
  assert.doesNotMatch(t, BAD, at);
  const f = factsOfReply(t.replace(/(.{60}\S*) /g, '$1\n'));
  const cite = replyRule(state, condo).cite;
  assert.equal(f.received, '2026-12-14', at);
  assert.equal(f.state, cite ? state : null, at);
  if (cite) assert.equal(replyRule(f.state, f.condo).cite, cite, at);
  assert.ok(f.items.length, at);
  assert.equal(f.manager, reader === 'manager', at);
  for (const today of ['2026-12-16', '2027-02-01']) assert.doesNotMatch(recordsReplyNote(p, today) || '', BAD, at);
  for (const x of [timeText(state, replyRule(state, condo)), purposeText(replyRule(state, condo)), photoText(replyRule(state, condo))]) assert.doesNotMatch(x, BAD, at);
  // 条文没点名的，绝不说成依法扣下
  const { unsure } = sortHolds(replyRule(state, condo), p.hold);
  if (unsure.length && reader === 'requester') assert.match(t, /Not decided yet/, at);
  if (!cite) assert.doesNotMatch(t, /hold back:/, at);
}
for (const [s, r] of Object.entries(REPLY_LAW).flatMap(([s, x]) => Object.values(x).map((r) => [s, r]))) for (const v of [r.time, r.place, r.more, r.late, r.fee]) if (v) assert.doesNotMatch(v, BAD, s);

// 走一遍。假数据库只认这几句。
const T = new Map();
const db = async (q, ...v) => {
  const s = q.join('?');
  if (/^select .* where reference=/.test(s)) return T.has(v[0]) ? [structuredClone(T.get(v[0]))] : [];
  if (/^select/.test(s)) return [...T.values()].filter((c) => c.stage !== 'closed' && c.next_on && c.next_on <= v[0]).map((c) => structuredClone(c));
  if (/insert into fretgone\.records_reply_case/.test(s)) { const [reference, board_email, state, condo, recipients, facts, received, due, next_step, next_on] = v; if (!T.has(reference)) T.set(reference, { reference, board_email, state, condo, recipients, facts, received, due, stage: 'open', next_step, next_on }); return []; }
  if (/set recipients=/.test(s)) { Object.assign(T.get(v[2]), { recipients: v[0], facts: v[1] }); return []; }
  if (/returning reference/.test(s)) { const c = T.get(v[2]); if (c.next_step !== v[3]) return []; Object.assign(c, { next_step: v[0], next_on: v[1] }); return [{ reference: c.reference }]; }
  if (/set stage=/.test(s)) { Object.assign(T.get(v[4]), { stage: v[0], next_step: v[1], next_on: v[2], due: v[3] }); return []; }
  if (/funnel_event/.test(s)) return [];
  throw new Error(s);
};
db.json = (x) => x;
db.array = (x) => x;
const out = [];
const send = async (to, m) => { out.push({ to, ...m }); };
const US = 'contact@fretgone.com', BOARD = 'board@example.com', PAT = 'pat@example.com', MGR = 'lee@example.com';
const az = { ...P, state: 'Arizona' };
const subject = recordsReplySubject('requester', 'abc12345');
assert.equal(recordsReplyReference(`Re: ${subject}`), 'abc12345');
const mail = (sender, body, recipients = [US], today = '2026-12-15', sub = `Re: ${subject}`) => handleRecordsReplyMail({ db, send, subject: sub, body, sender, recipients, today });

// 先发物业，再发请求人：同一个案子，地址以请求人的为准，只确认一次
await mail(BOARD, recordsReplyLetter({ ...az, reader: 'manager' }), [MGR, US], '2026-12-15', recordsReplySubject('manager', 'abc12345'));
assert.deepEqual(T.get('abc12345').recipients, []);
await mail(BOARD, recordsReplyLetter(az), [PAT, US], '2026-12-15', subject);
assert.deepEqual(T.get('abc12345').recipients, [PAT]);
assert.equal(T.get('abc12345').facts.requester, 'Pat Moore');
assert.equal(out.length, 1);
assert.match(out[0].subject, /legal date is December 28, 2026/);
assert.equal(T.get('abc12345').next_on, '2026-12-24');
// 请求人回复全部、董事会在线上跟请求人说话：都不插嘴
await mail(PAT, 'DONE', [BOARD, US]);
await mail(BOARD, 'See you then', [PAT, US]);
assert.equal(out.length, 1);
assert.equal(T.get('abc12345').stage, 'open');
// 到期前、到期后各一次，然后停
await recordsReplyClock({ db, send, today: '2026-12-23' });
assert.equal(out.length, 1);
await recordsReplyClock({ db, send, today: '2026-12-24' });
await recordsReplyClock({ db, send, today: '2026-12-24' });
assert.equal(out.length, 2);
assert.match(out[1].subject, /due December 28/);
await mail(BOARD, 'moved', [US], '2026-12-24');
assert.match(out.at(-1).subject, /Which day/);
await mail(BOARD, 'MOVED January 6, 2027', [US], '2026-12-24');
assert.match(out.at(-1).body, /after December 28, 2026, the date your state's law sets/);
await recordsReplyClock({ db, send, today: '2027-01-04' });
await recordsReplyClock({ db, send, today: '2027-01-07' });
assert.match(out.at(-1).subject, /Did the owner get/);
const n = out.length;
await recordsReplyClock({ db, send, today: '2027-03-01' });
assert.equal(out.length, n);
await mail(BOARD, 'done', [US], '2027-01-08');
assert.match(out.at(-1).body, /As of January 8, 2027 you have seen or received/);
assert.match(out.at(-1).body, /mailto:pat@example\.com\?subject=/);
assert.equal(T.get('abc12345').stage, 'closed');
// 读不出日期的不建案；每封都只写给董事会
await mail(BOARD, 'hello', [US], '2026-12-15', recordsReplySubject('requester', 'zzz12345'));
assert.ok(!T.has('zzz12345'));
assert.ok(out.every((m) => m.to === BOARD && !/undefined|null|NaN|—/.test(m.body + m.subject)));
assert.deepEqual(replyNext('2026-12-15', '2026-12-15'), ['after', '2026-12-16']);
for (const state of REPLY_STATES) for (const m of [dueMail, afterMail]) assert.doesNotMatch(m({ reference: 'abc12345', state, condo: true, due: '2026-12-28' }).body, /undefined|null|—/);
assert.doesNotMatch(closingLetter({}, '2026-12-28'), BAD);
// 2026-12-23 线上实测：other 把已选的又说了一遍，不再多列一条；真多出来的照列
{
  const base = { state: 'Michigan', received: 'December 14, 2026', need: ['financial', 'bank', 'invoices'] };
  const same = recordsReplyLetter({ ...base, other: 'Financial statements and bank statements for the period requested Receipts and invoices for the large repairs' });
  assert.doesNotMatch(same, /^4\. /m);
  assert.match(recordsReplyLetter({ ...base, other: 'Invoices from the elevator company' }), /^4\. Invoices from the elevator company\.$/m);
  assert.match(recordsReplyLetter({ ...base, other: 'The parking map' }), /^4\. The parking map\.$/m);
}
console.log('records reply tests passed');
