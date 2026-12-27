import assert from 'node:assert/strict';
import { MEETING_STATES } from './special-meeting-states.mjs';
import { signBlock, STATEMENT_RULES, NOTARY_SOURCES } from './statement-rules.mjs';

// 56 个辖区每个要么有声明句、要么有公证依据（美属萨摩亚只在 law-sweeps 里记 blocked），不能两样都有。
for (const s of MEETING_STATES) assert.equal([STATEMENT_RULES[s], NOTARY_SOURCES[s] ?? (s === 'American Samoa')].filter(Boolean).length, 1, s);
assert.ok(Object.keys(STATEMENT_RULES).every((s) => MEETING_STATES.includes(s)));
const ca = signBlock('California', 'Bob Ray');
assert.equal(ca.notary, false);
assert.match(ca.lines.join('\n'), /penalty of perjury under the laws of the State of California[\s\S]*Printed name: Bob Ray/);
assert.match(signBlock('Hawaii', 'Bob Ray').lines[0], /^I, Bob Ray, do declare/);
assert.match(signBlock('Texas', 'Bob Ray').lines.join('\n'), /date of birth[\s\S]*County/);
for (const state of ['Georgia', 'American Samoa', '']) {
  const b = signBlock(state, 'Bob Ray');
  assert.equal(b.notary, true);
  assert.match(b.lines.join('\n'), /Notary public/);
  assert.doesNotMatch(b.lines.join('\n'), /perjury/);
}
console.log('statement rules ok');
