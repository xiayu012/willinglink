import assert from 'node:assert/strict';
import { COMMENT_KIND_STATES, COMMENT_LAW, commentRule } from './owner-comment-law.mjs';
import { chairScript, meetingOrderNote, meetingOrderNotice } from './meeting-order.mjs';

const every = [...Object.keys(COMMENT_LAW), 'Ohio', ''];
for (const state of every) for (const condo of [false, true]) for (const online of [false, true]) {
  const a = { state, condo, online };
  const page = meetingOrderNotice(a);
  const script = chairScript(a);
  const rule = commentRule(state, condo);
  for (const x of [page, script]) assert.doesNotMatch(x, /\[|undefined|null|\.\.|FretGone|lawyer|police/i, state);
  if (rule) assert.ok(page.includes(rule.says) && rule.says.includes(rule.cite.split(' ').at(-1)), state);
  else assert.doesNotMatch(page, /§|RCW|ORS|NRS/, state);
  // 只有条文准许的州，才写可以请人离开
  assert.equal(/asked to leave/.test(page), Boolean(rule?.out), state);
  assert.equal(/asked to leave/.test(script), Boolean(rule?.out), state);
  assert.match(page, /You may disagree with the board/);
  assert.equal(/do not need a camera/.test(page), online);
  assert.equal(/mute/.test(page), online);
}
assert.deepEqual(Object.keys(COMMENT_LAW).filter((s) => commentRule(s, false)?.out), ['Minnesota', 'Washington']);
// 说了不同的时间就用他的；写不清的用默认
assert.match(meetingOrderNotice({ each: '5 minutes', total: '45' }), /up to 45 minutes\. Each person has 5 minutes/);
assert.match(meetingOrderNotice({ each: 'a few', total: '9999' }), /up to 30 minutes\. Each person has 3 minutes/);
assert.match(chairScript({ each: '1' }), /1 minute for each speaker/);
// 公寓和独栋各引各的
assert.match(meetingOrderNotice({ state: 'Florida', condo: true }), /718\.112/);
assert.doesNotMatch(meetingOrderNotice({ state: 'Florida' }), /718\./);
assert.ok(COMMENT_KIND_STATES.includes('Florida') && !COMMENT_KIND_STATES.includes('California'));
assert.match(meetingOrderNote({ state: 'California', online: true }), /camera cannot be a condition/);
assert.match(meetingOrderNote({ state: 'Ohio', online: true }), /cites none[\s\S]*optional/);
assert.equal(meetingOrderNote({}), null);
assert.equal(meetingOrderNote({ state: 'Kansas' }), null);
console.log('meeting order tests passed');
