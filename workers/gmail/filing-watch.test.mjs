import assert from 'node:assert/strict';
import { filedIn, filingToWatch, filingWatchClock, filingWords } from './filing-watch.mjs';

assert.deepEqual(filedIn('I filed the complaint with the state today, the confirmation number is 2026-058812. What happens next?'), { number: '2026-058812' });
assert.deepEqual(filedIn("We've already submitted a complaint to the Attorney General."), { number: '' });
assert.deepEqual(filedIn('我今天向州里递交了投诉，编号是 2026-058812。'), { number: '2026-058812' });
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
console.log('filing watch ok');
