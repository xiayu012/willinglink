import assert from 'node:assert/strict';
import { STANDING, STANDING_STATES, standingLetter, standingNote, standingReply, standingRule, standingSubject } from './good-standing.mjs';
import { JURISDICTIONS, SWEEPS } from './law-sweeps.mjs';

const today = '2026-12-23';
const sweep = SWEEPS.find((s) => s.topic.includes('good-standing.mjs'));
assert.deepEqual([...STANDING_STATES].sort(), [...JURISDICTIONS].sort());

const BAD = /undefined|\bnull\b|\[|\]|\.\.|\(\)|—|FretGone/;
for (const state of STANDING_STATES) {
  const r = STANDING[state];
  assert.equal(Boolean(sweep.where[state].has), Boolean(r.law), `${state}: 扫查记录和规则表不一致`);
  assert.match(r.url, /^https:\/\//);
  for (const side of ['owner', 'board']) {
    for (const facts of [{}, { status: 'dissolved in 2008', hoaName: 'Birch Court Condominium', name: 'Ana Ruiz', told: true, filer: 'Ana Ruiz', agent: 'Lee Park', asker: 'Pat Moss' }]) {
      const p = { side, state, today, ...facts };
      const letters = [standingLetter(p), standingReply(p)?.body].filter(Boolean);
      assert.equal(letters.length, side === 'board' && facts.told ? 2 : 1);
      for (const l of letters) assert.doesNotMatch(l, BAD, state);
      // 引的法条和表里一致；没读到的州一条都不引
      if (r.law) assert.ok(letters[0].includes(r.law), state);
      else assert.doesNotMatch(letters.join('\n'), /§/, state);
    }
  }
  assert.doesNotMatch(standingNote({ state }), BAD, state);
}

// 起因的帖子：密歇根，2008 年起失效，董事
const mi = { side: 'board', state: 'Michigan', status: 'dissolved since 2008', hoaName: 'Birch Court Condominium', name: 'Ana Ruiz', role: 'Secretary', told: true, today };
assert.match(standingLetter(mi), /Birch Court Condominium is not in good standing \(dissolved since 2008\)[\s\S]*§450\.2925[\s\S]*valid and enforceable[\s\S]*1\. The president, or another person[\s\S]*by December 30, 2026/);
assert.match(standingReply(mi).body, /You were right to raise[\s\S]*I have asked the board[\s\S]*§450\.2925[\s\S]*For the board of Birch Court Condominium/);
assert.equal(standingReply({ ...mi, told: false }), null);
assert.equal(standingReply({ ...mi, side: 'owner' }), null);
assert.notEqual(standingSubject('board'), standingSubject('owner'));

// 业主信：不说会费作废，给两周，后果是把公开记录发给别的业主
const owner = standingLetter({ side: 'owner', state: 'Missouri', status: 'it was administratively dissolved in 2019', today });
assert.match(owner, /\(administratively dissolved in 2019\)[\s\S]*§355\.716[\s\S]*January 6, 2027[\s\S]*I am not saying that past dues or decisions are void[\s\S]*send the state's record to the other owners/);

// 例外的州不许套用“等于没解散过”
assert.match(standingLetter({ side: 'owner', state: 'Alaska', today }), /cannot be reinstated[\s\S]*1\. File the new articles/);
assert.match(standingLetter({ side: 'board', state: 'Alaska', today }), /file new articles of incorporation, and to pay/);
for (const s of ['Alaska', 'North Dakota', 'California', 'South Dakota']) assert.doesNotMatch(standingLetter({ side: 'board', state: s, today }), /had never/, s);
// 答复业主的信不把中间那段的弱点讲给对方
assert.doesNotMatch(standingReply({ side: 'board', told: true, state: 'North Dakota' }).body, /§|in between/);
assert.match(standingLetter({ side: 'owner', state: 'Arkansas', today }), /The law gives 2 years/);
assert.equal(standingRule('Nowhere'), null);
assert.equal(standingNote({}), null);
// 加州两条线：税务局停的权不能引州务卿那条（1q6rl8a）
for (const side of ['owner', 'board']) {
  const ftb = standingLetter({ side, state: 'California', status: 'suspended by the Franchise Tax Board since April 2024', today });
  assert.match(ftb, /§23305[\s\S]*certificate of revivor[\s\S]*§23304\.1\(a\)[\s\S]*(?:1\.|authorized)/);
  assert.doesNotMatch(ftb, /5008\.6|statement of information/);
  assert.doesNotMatch(standingLetter({ side, state: 'California', status: 'suspended by the Secretary of State', today }), /23305|revivor/);
  assert.match(standingLetter({ side, state: 'California', today }), /5008\.6[\s\S]*23301[\s\S]*23305/);
}
assert.doesNotMatch(standingReply({ side: 'board', told: true, state: 'California', status: 'FTB suspended' }).body, /voided/);
console.log('good standing tests passed');
