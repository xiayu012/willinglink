// 回 YES 确认开会、回 STOP 取消：只认发起人本人；取消以后状态不再是 scheduled，电话拨不出去。
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { handleMeetingYesMail, meetingYesReference } from './meeting-yes.mjs';

const id = '11111111-2222-3333-4444-555555555555';
const subject = `Re: Confirm your HOA board meeting [FG-MY-${id}]`;
assert.equal(meetingYesReference(subject), id);
assert.equal(meetingYesReference('Board meeting [FG-BM-11111111]'), null);

function world(status = 'pending', at = new Date(Date.now() + 30 * 864e5)) {
  const state = { status, keys: [], events: 0, sent: [], confirmed: [] };
  const db = async (strings) => {
    const q = strings.join('?');
    if (q.startsWith('select initiator_email')) return [{ initiator_email: 'ana@example.com', status: state.status, meeting_at: at }];
    if (q.startsWith('update fretgone.board_meeting')) { state.status = 'failed'; return [{ id }]; }
    if (q.startsWith('select email')) return [{ email: 'bo@example.com' }];
    if (q.includes("'meeting_yes'")) state.keys.push(1); else state.events++;
    return [];
  };
  const mail = (body, more = {}) => handleMeetingYesMail({
    db, subject, body, sender: 'ana@example.com', signed: true,
    send: async (to, m) => { state.sent.push([to, m.subject]); },
    confirm: async (mid, key) => { state.confirmed.push([mid, key.length]); return true; }, ...more,
  });
  return { state, mail };
}

// YES：记钥匙、调确认接口。
let w = world();
await w.mail('yes\n\nOn Mon, FretGone wrote:\n> Confirm here');
assert.deepEqual([w.state.confirmed, w.state.keys.length, w.state.sent.length], [[[id, 43]], 1, 0]);
// 别人、没核验过、自动回复、别的话：都不确认。
for (const [body, more] of [['yes', { sender: 'eve@example.com' }], ['yes', { signed: false }], ['yes', { auto: true }], ['what is this?', {}]]) {
  w = world();
  await w.mail(body, more);
  assert.deepEqual([w.state.confirmed.length, w.state.status], [0, 'pending'], body);
}
// 确认前撤掉：不惊动董事。
w = world();
await w.mail('stop');
assert.equal(w.state.status, 'failed');
assert.deepEqual(w.state.sent.map((x) => x[0]), ['ana@example.com']);
// 通知发出以后取消：董事也告诉一声，取消后再回 YES 不会复活。
w = world('scheduled');
await w.mail('cancel');
assert.deepEqual(w.state.sent.map((x) => x[0]), ['bo@example.com', 'ana@example.com']);
assert.match(w.state.sent[1][1], /cancelled/);
await w.mail('yes');
assert.equal(w.state.confirmed.length, 0);
// 过了开会时间：不改。
w = world('scheduled', new Date(Date.now() - 1000));
await w.mail('stop');
assert.equal(w.state.status, 'scheduled');
// 打电话的两道门都只认 scheduled；确认中途被取消的，收尾不会改回 scheduled。
const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');
assert.match(read('./poller.mjs'), /set voice_started_at=now\(\) where status='scheduled'/);
assert.match(read('../../app/api/fretgone/board-meeting/voice/start/route.ts'), /voice_call_sid is null and status='scheduled'/);
assert.match(read('../../lib/fretgone/board-meeting/store.ts'), /where id=\$\{id\} and status='sending'`/);
console.log('meeting yes test passed');
