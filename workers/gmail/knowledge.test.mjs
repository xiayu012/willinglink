// 知识条目：格式对、条件里的州存在、每条法都有读到的原句（2026-12-23）。
import assert from 'node:assert/strict';
import { ENFORCEMENT_ENTRIES } from './enforcement-standard.mjs';
import { COVER_ENTRIES } from './insurance-lapse.mjs';
import { CHANGE_ENTRIES, YARD_ENTRIES, changeRequestLetter, yardKinds } from './change-request.mjs';
import { pickEntries, sayEntries } from './knowledge.mjs';
import { JURISDICTIONS } from './law-sweeps.mjs';
import { MEETING_ENTRIES } from './open-meetings.mjs';

const x = [
  { slot: 'ask', say: 'always' },
  { slot: 'ask', when: { problems: ['a', 'b'] }, say: 'a or b' },
  { slot: 'ask', when: [{ problems: ['a'] }, { problems: ['b'] }], say: 'a and b' },
  { slot: 'ask', when: { problems: ['a'] }, not: { problems: ['b'] }, say: 'a without b' },
  { slot: 'ask', when: { since: true }, say: 'since {since}' },
  { slot: 'ask', when: { since: false }, say: 'no date' },
  { slot: 'law', say: 'law' },
];
assert.deepEqual(sayEntries(x, 'ask', { problems: ['a'], since: 'May' }), ['always', 'a or b', 'a without b', 'since May']);
assert.deepEqual(sayEntries(x, 'ask', { problems: ['a', 'b'] }), ['always', 'a or b', 'a and b', 'no date']);
assert.deepEqual(sayEntries(x, 'ask', { problems: [], since: '' }), ['always', 'no date']);
assert.equal(pickEntries(x, {}).length, 3);
assert.deepEqual(sayEntries([{ slot: 'ask', when: { constructor: true }, say: 'x' }], 'ask', {}), []);

// 新的一组条目加进这里。
const ALL = { CHANGE_ENTRIES, COVER_ENTRIES, ENFORCEMENT_ENTRIES, MEETING_ENTRIES, YARD_ENTRIES };
for (const [name, entries] of Object.entries(ALL)) for (const e of entries) {
  const at = `${name}: ${e.say.slice(0, 60)}`;
  const groups = [e.when ?? {}].flat();
  const states = groups.flatMap((g) => g.state ?? []);
  for (const s of states) assert.ok(JURISDICTIONS.includes(s), `${at}: no such state ${s}`);
  assert.doesNotMatch(e.say, /undefined|\[|FretGone/, at);
  for (const [, k] of e.say.matchAll(/\{(\w+)\}/g)) assert.ok(groups.some((g) => g[k] === true), `${at}: {${k}} is used without requiring it`);
  if (/§|\bNRS\b|\bU\.S\.C\./.test(e.say)) assert.ok(e.law, `${at}: cites law without saying where it was read`);
  if (!e.law) continue;
  const sections = e.law.cite.match(/§+\s?[\w.:-]+/g) ?? [];
  assert.ok(e.law.cite && sections.every((x) => e.say.includes(x)), `${at}: the sentence does not contain ${e.law.cite}`);
  assert.ok(states.length, `${at}: a law needs a state`);
  const { where } = (await import(`./law-sweeps/${e.law.sweep}.mjs`)).default;
  // quote 是抄下的原句；早一些的清查只记了读到的条号（has）和出处。
  for (const s of states) assert.ok((where[s]?.quote || where[s]?.has) && where[s].url, `${at}: nothing read for ${s} in ${e.law.sweep}`);
}
const lawn = 'replace the grass in my back yard with shells and native plants';
assert.deepEqual(yardKinds(lawn), ['water-wise', 'unseen']);
assert.ok(yardKinds('my side and back yards').includes('unseen'));
const fl = changeRequestLetter({ change: 'exterior', details: lawn, state: 'Florida' });
assert.match(fl, /§720\.3075\(4\)\(b\)/);
assert.match(fl, /§720\.3045/);
assert.doesNotMatch(fl, /§720\.311/);
assert.match(changeRequestLetter({ change: 'exterior', details: lawn, state: 'Florida', denied: 'May 2' }), /§720\.311\(2\)\(a\)/);
assert.doesNotMatch(changeRequestLetter({ change: 'exterior', details: 'paint my front door red', state: 'Florida' }), /3075|3045/);
assert.match(changeRequestLetter({ change: 'other', details: 'install artificial turf', state: 'Arizona' }), /§33-1819/);

console.log('knowledge tests passed', Object.values(ALL).flat().length);
