// 三个计数：一封信从寄出到了结，记在哪个节点上；写不进去不影响正事（2026-12-23）。
import assert from 'node:assert/strict';
import { escalationClock, handleEscalationMail } from './escalation.mjs';
import { countNode } from './path-node.mjs';

/** 只认得这几句的假库。 */
function fake({ countsFail = false } = {}) {
  const c = { reference: 'abc12345', owner_email: 'ana@example.com', recipients: ['board@oak.org'], subject: 'Fence request', letter: 'x'.repeat(50), sent_on: '2026-12-01', stage: '' };
  const counts = []; const replies = [];
  const db = async (strings, ...v) => {
    const q = strings.join('?').replace(/\s+/g, ' ').trim();
    if (q.includes("select 'node'")) {
      if (countsFail) throw new Error('down');
      const row = `${v[2]} ${v[0]}`;
      if (!counts.includes(row)) counts.push(row);
      return [];
    }
    if (q.startsWith('select 1 as seen')) return replies.length ? [{ seen: 1 }] : [];
    if (q.startsWith('insert into fretgone.funnel_event')) { if (q.includes("'reply'")) replies.push(v[1]); return []; }
    if (q.startsWith('select reference, owner_email, stage')) return c.stage ? [{ ...c }] : [];
    if (q.startsWith('insert into fretgone.escalation_case')) { c.stage = 'waiting'; return [c]; }
    if (q.includes("set stage='closed'")) { c.stage = 'closed'; return []; }
    if (q.includes("set stage='reminded'")) { if (c.stage !== 'waiting') return []; c.stage = 'reminded'; return [{ ...c }]; }
    throw new Error(q);
  };
  db.array = (/** @type {unknown} */ x) => x;
  return { db, counts };
}
const sent = [];
const send = async (/** @type {string} */ to) => { sent.push(to); };
const mail = { send, subject: 'Fence request [FG-ES-abc12345]', body: 'Please approve the fence I asked for in October, or tell me what is missing.', sender: 'ana@example.com', recipients: ['board@oak.org', 'contact@fretgone.com'], today: '2026-12-01' };
const done = { ...mail, body: 'DONE' };

const soon = fake();
await handleEscalationMail({ ...mail, db: soon.db });
await handleEscalationMail({ ...done, db: soon.db });
assert.deepEqual(soon.counts, ['letter/first reached', 'letter/first closed']);

const late = fake();
await handleEscalationMail({ ...mail, db: late.db });
await escalationClock({ db: late.db, send, today: '2026-12-15' });
await handleEscalationMail({ ...done, db: late.db });
assert.deepEqual(late.counts, ['letter/first reached', 'letter/first ignored', 'letter/second reached', 'letter/second closed']);

// 对方回过一句、业主还没说了结：到期照样提醒，但不记成“不理”。
const replied = fake();
await handleEscalationMail({ ...mail, db: replied.db });
await handleEscalationMail({ ...mail, db: replied.db, sender: 'board@oak.org', body: 'We will look at it.' });
await escalationClock({ db: replied.db, send, today: '2026-12-15' });
assert.deepEqual(replied.counts, ['letter/first reached', 'letter/second reached']);

const quiet = console.error;
console.error = () => {};
const down = fake({ countsFail: true });
sent.length = 0;
await handleEscalationMail({ ...mail, db: down.db });
assert.equal(await escalationClock({ db: down.db, send, today: '2026-12-15' }), 1);
assert.equal(sent.length, 2);
console.error = quiet;

const odd = fake();
await countNode(odd.db, /** @type {any} */ ('letter/third'), 'reached', 'abc12345');
await countNode(odd.db, 'letter/first', 'reached', '');
assert.deepEqual(odd.counts, []);
console.log('path-node tests passed');
