import assert from 'node:assert/strict';
import { letterText, parseDirectFineLetter } from './fine-dispute.mjs';
import { fineRule } from './fine-dispute-states.mjs';
import { JURISDICTIONS, SWEEPS } from './law-sweeps.mjs';
import { boardMadeRule, ruleFiling, ruleFilingLines, RULE_FILING_STATES } from './rules-recorded.mjs';
import { rulesVoteLetter } from './rules-vote.mjs';
import { violationResponseLetter } from './violation-response.mjs';

const today = '2026-12-23';
const fines = ['$100, 2026-11-02, trash cans', '$50, 2026-11-09, parking'];
const sweep = SWEEPS.find((s) => s.topic.startsWith('协会定的规则要不要先登记'));

// 有规定的州三封信都引、都问；没有的辖区一个字不多
for (const s of JURISDICTIONS) for (const condo of [false, true]) {
  const f = ruleFiling(s, condo);
  assert.equal(Boolean(f), RULE_FILING_STATES.includes(s), s);
  assert.equal(Boolean(sweep.where[s].has), Boolean(f), `${s}: 扫查记录和规则表不一致`);
  const kind = condo ? 'condo' : 'hoa';
  const vr = violationResponseLetter({ state: s, condo, today });
  const rv = rulesVoteLetter({ state: s, condo, today });
  const fd = fineRule(s, kind) ? letterText({ state: s, kind, fines, hoaName: 'Lakeview' }) : '';
  for (const l of [vr, rv, fd]) assert.doesNotMatch(l, /undefined|\.\.|\[/, `${s} ${kind}`);
  // 收信程序照样读得出罚款
  if (fd) assert.deepEqual(parseDirectFineLetter(fd), { hoaName: 'Lakeview', fines }, s);
  if (!f) {
    assert.deepEqual(ruleFilingLines(s, condo), []);
    assert.equal(rv, rulesVoteLetter({ today }), s);
    continue;
  }
  assert.match(f.url, /^https:\/\//);
  assert.ok(vr.includes(`${f.law} Please tell me ${f.ask('the rule the notice relies on')}.`), s);
  assert.ok(rv.includes(f.law) && rv.toLowerCase().includes(f.ask('this rule').toLowerCase()), s);
  if (fd) assert.ok(fd.includes(`${f.law} Please tell me ${f.ask('the rule each fine is based on')}.`), s);
  assert.doesNotMatch(violationResponseLetter({ state: s, condo, stance: 'fixed', today }), new RegExp(f.law.slice(0, 40)), s);
}

// 起因那个帖子：得州
assert.match(rulesVoteLetter({ state: 'Texas', today }), /5\. The recording date and the book and page or instrument number of this rule, and a copy as filed\.\n\nUnder Tex\. Prop\. Code §202\.006[\s\S]*no effect until it is filed/);
assert.match(rulesVoteLetter({ state: 'Georgia', today }), /5\. The recorded copy, if it has been recorded[\s\S]*6\. The date this rule was provided to the owners, and how\./);
assert.match(letterText({ state: 'Texas', kind: 'hoa', noticeOnly: true }), /instrument number of the rule the notice relies on\./);
// 马里兰独栋和公寓是两部法
assert.match(ruleFiling('Maryland').cite, /11B-112/);
assert.match(ruleFiling('Maryland', true).cite, /11-111/);
// 佛州：登记才生效的那条不管董事会定的规则，不收
assert.equal(ruleFiling('Florida'), null);

for (const s of ['Rules section 4.2', '', 'section 4.2', 'Parking policy', 'Rules adopted under the Declaration']) assert.ok(boardMadeRule(s), s);
for (const s of ['Declaration, Article VI', 'CC&Rs 4.2', 'CCRs section 3', 'Bylaws 7', 'restrictive covenants 5']) assert.ok(!boardMadeRule(s), s);
console.log('rules-recorded tests passed');
