import assert from 'node:assert/strict';
import { datesToWatch, filedIn, filingToWatch, filingWatchClock, filingWords } from './filing-watch.mjs';

const num = (f) => f?.number;

assert.deepEqual(num(filedIn('I filed the complaint with the state today, the confirmation number is 2026-058812. What happens next?')), '2026-058812');
assert.deepEqual(num(filedIn("We've already submitted a complaint to the Attorney General.")), '');
assert.deepEqual(num(filedIn('我今天向州里递交了投诉，编号是 2026-058812。')), '2026-058812');
for (const no of ['I filed a complaint with the board last week and they ignored it.', 'Should I file a complaint with the state?', 'If I filed a complaint with the state, what would happen?', 'My neighbor filed a complaint with the city about me.', 'I submitted my request to the manager, case number 44821.', '我该不该向州里投诉？']) assert.equal(filedIn(no), undefined, no);

const w = filingToWatch('I filed the complaint with the state today, the confirmation number is 2026-058812.', { state: 'florida', condo: true, today: '2026-12-26' });
assert.equal(w.ask, '2027-01-25');
const said = filingWords(w);
assert.ok(said.includes('Division of') && said.includes('2026-058812') && said.includes('30 days to acknowledge') && !/FretGone/.test(said), said);
// 不知道州、不是公寓：不说法律，不猜办公室。
const plain = filingWords(filingToWatch('I filed a complaint with HUD.', { state: 'Florida', condo: true, today: '2026-12-26' }));
assert.ok(!/Florida|Division|law/.test(plain), plain);
assert.ok(filingWords(filingToWatch('我今天向州里递交了投诉，编号是 A-1234。', { today: '2026-12-26' })).includes('编号 A-1234'));

const wrote = [];
const sql = async (q, ...v) => { const t = q.join('?'); if (t.startsWith('update')) { assert.ok(t.includes("ref = 'waiting'") && v[0] === '2027-01-25'); return [{ id: 7, step: 'web:abc', detail: JSON.stringify(w) }]; } wrote.push(v); return []; };
assert.equal(await filingWatchClock({ sql, today: '2027-01-25' }), 1);
assert.deepEqual(wrote, [['web:abc', said, 'filing_watch:7']]);
// 别的几种：[话, 种类, 日子, 哪天提醒]。2026-12-26 是星期六。
const today = '2026-12-26';
const kinds = (text) => datesToWatch(text, { today }).map((x) => x.kind);
const yes = [
  ['I sent the letter by certified mail yesterday.', 'mail_sent', '2026-12-25', '2027-01-08'],
  ['I mailed it certified on December 22.', 'mail_sent', '2026-12-22', '2027-01-05'],
  ["We've just sent the certified letter.", 'mail_sent', '2026-12-26', '2027-01-09'],
  ['I sent a certified letter to the board on 12/21, return receipt and all.', 'mail_sent', '2026-12-21', '2027-01-04'],
  ['They signed for my certified letter on Dec. 23.', 'mail_signed', '2026-12-23', '2027-01-06'],
  ['我昨天寄了挂号信给董事会。', 'mail_sent', '2026-12-25', '2027-01-08'],
  ['对方12月23号签收了挂号信。', 'mail_signed', '2026-12-23', '2027-01-06'],
  ['I filed in small claims court today, case number SC-2026-4411.', 'court', '2026-12-26', '2027-01-25'],
  ['We filed a small claims case on December 24.', 'court', '2026-12-24', '2027-01-23'],
  ['I just filed my small claims case.', 'court', '2026-12-26', '2027-01-25'],
  ['I sued them in small claims on Monday.', 'court', '2026-12-21', '2027-01-20'],
  ['我12月24日在小额法庭立了案。', 'court', '2026-12-24', '2027-01-23'],
  ['My hearing is on January 15.', 'hearing_before', '2027-01-15', '2027-01-12'],
  ['I have a court date on 1/20.', 'hearing_before', '2027-01-20', '2027-01-17'],
  ['The hearing is scheduled for February 3, 2027.', 'hearing_before', '2027-02-03', '2027-01-31'],
  ['We got a violation hearing next Friday.', 'hearing_before', '2027-01-01', '2026-12-29'],
  ['开庭定在1月15号。', 'hearing_before', '2027-01-15', '2027-01-12'],
  ['我下周三要开听证会。', 'hearing_before', '2026-12-30', '2026-12-27'],
  ['The board promised to respond by January 5.', 'promise', '2027-01-05', '2027-01-06'],
  ['They said they would get back to me by Friday.', 'promise', '2027-01-01', '2027-01-02'],
  ['The property manager told me she will answer on 12/30.', 'promise', '2026-12-30', '2026-12-31'],
  ['My insurer said they would let me know in 10 days.', 'promise', undefined],
  ['协会答应1月5号前给我答复。', 'promise', '2027-01-05', '2027-01-06'],
  ['物业说下周二回复我。', 'promise', '2026-12-29', '2026-12-30'],
  ['董事会承诺12月31日给结果。', 'promise', '2026-12-31', '2027-01-01'],
];
for (const [text, kind, date, ask] of yes) {
  if (!date) continue;
  const got = datesToWatch(text, { today }).find((x) => x.kind === kind);
  assert.ok(got, `${text} → ${JSON.stringify(datesToWatch(text, { today }))}`);
  assert.deepEqual([got.date, got.ask], [date, ask], text);
  const words = filingWords(got);
  assert.ok(words.length > 20 && !/undefined|NaN|FretGone/.test(words) && /[\u4e00-\u9fff]/.test(words) === got.zh, words);
}
assert.deepEqual(kinds('My hearing is on January 15.'), ['hearing_before', 'hearing_after']);
// 明天开庭：来不及提前提醒，只问结果。
assert.deepEqual(kinds('My hearing is tomorrow.'), ['hearing_after']);
assert.deepEqual(kinds('I filed in small claims today and my hearing is January 20.'), ['court', 'hearing_before', 'hearing_after']);
assert.deepEqual(kinds('I sent it certified on Dec 20. They signed for my certified letter on Dec 23.'), ['mail_signed']);
assert.equal(datesToWatch('My hearing was moved from January 15 to February 2.', { today })[0].date, '2027-02-02');
assert.equal(datesToWatch('I filed a complaint with the county court in small claims today.', { today })[0].kind, 'court');
const no = [
  // 挂号信
  'Should I send it by certified mail today?', 'I am going to mail the certified letter tomorrow.', 'I sent the board a certified letter.', 'My neighbor sent me a certified letter yesterday.', 'I sent a certified letter last year.', 'I sent them an email yesterday.', '我明天打算寄挂号信。', '我邻居昨天给我寄了挂号信。', '我还没寄挂号信。',
  // 小额法庭
  'Should I file in small claims court?', 'If I filed in small claims today, how long would it take?', 'My neighbor filed a small claims case on Monday.', 'I filed a small claims case last month.', "I haven't filed in small claims yet.", '我想去小额法庭告他。', '如果我今天在小额法庭立案会怎样？',
  // 听证、开庭
  'What happens at a hearing?', 'His hearing is on January 15.', 'My hearing was on January 15 last year.', 'Do I need a hearing by Friday?', 'My hearing is sometime next month.', '邻居的听证会在1月15号。', '开庭一般要等多久？',
  // 对方答应答复
  'They never said they would respond by Friday.', 'The board should respond by January 5.', 'They said they would get back to me soon.', 'I told them to respond by January 5.', '我要求他们1月5号前答复。', '协会说会尽快回复。',
];
for (const text of no) assert.deepEqual(kinds(text), [], text);

// 句子里别的事的日子不算数。
assert.equal(datesToWatch('I mailed a certified letter about the Dec 2 incident yesterday.', { today })[0].date, '2026-12-25');
assert.equal(datesToWatch('I filed a complaint with the state about the January 5 meeting.', { today })[0].filed, today);
assert.ok(filingWords(filingToWatch('I filed the complaint with the state on December 20.', { today })).startsWith('You told me you filed your complaint on December 20'));

console.log('filing watch ok');
