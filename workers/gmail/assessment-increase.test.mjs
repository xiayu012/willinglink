import assert from 'node:assert/strict';
import { budgetTableLetter, othersPay, assessmentIncreaseLetter, increasePercent } from './assessment-increase.mjs';
import { DUES } from './dues-rules.mjs';

assert.equal(increasePercent('$300', '$390'), 30);
assert.equal(increasePercent('300', '315'), 5);
assert.equal(increasePercent('', '315'), null);
assert.equal(increasePercent('0', '315'), null);
assert.equal(increasePercent('1,000', '1,250.5'), 25.1);

const blank = assessmentIncreaseLetter({ today: '2026-12-16' });
assert.doesNotMatch(blank, /\[/);
assert.doesNotMatch(blank, /\.\./);
assert.match(blank, /^To the Board of Directors and the manager\n\nI am writing about the increase in the regular assessment\./);
assert.match(blank, /Please send me, by 2026-12-30:/);
assert.doesNotMatch(blank, /§|4\. Whether/);

const reg = assessmentIncreaseLetter({ oldAmount: '300', newAmount: '390', period: 'month', state: 'California', hoaName: 'Oak HOA', name: 'Ana', home: 'Unit 3', today: '2026-12-16' });
assert.match(reg, /from \$300 to \$390 per month, which is 30%\./);
assert.match(reg, /§5605\(b\)/);
assert.match(reg, /20 percent/);
assert.match(reg, /4\. Whether the members approved it\./);
assert.match(reg, /§5610/);
assert.match(reg, /\n\nAna\nUnit 3$/);

const sp = assessmentIncreaseLetter({ kind: 'special', special: '6000', state: 'Texas', today: '2026-12-16' });
assert.match(sp, /the special assessment of \$6,000\./);
assert.match(sp, /If this is a homeowners association, under Tex\. Prop\. Code § 209\.0051, the board votes on a special assessment only in an open meeting[^]*do not collect this assessment until it is\./);
assert.doesNotMatch(assessmentIncreaseLetter({ kind: 'special', special: 'about 6k', today: '2026-12-16' }), /of \$/);
const fl = assessmentIncreaseLetter({ kind: 'special', special: '15000', state: 'Florida', today: '2026-12-18' });
assert.match(fl, /homeowners association, under Fla\. Stat\. § 720\.303\(2\)\(c\)2[^]*at least 14 days before the board meeting[^]*condominium, under Fla\. Stat\. § 718\.112\(2\)\(c\)/);
assert.doesNotMatch(fl, /115 percent/);
// 特别摊派不拿年度预算那一条去压（1lamfb3）
assert.match(assessmentIncreaseLetter({ kind: 'special', state: 'Connecticut' }), /§ 47-261e\(b\), owners can reject a special assessment above 15 percent[^]*47-261e\(c\) has a separate route for emergencies[^]*neither route was followed[^]*until one is\./);
for (const state of ['North Carolina', 'Arizona', 'South Carolina', 'Ohio', 'Utah']) assert.doesNotMatch(assessmentIncreaseLetter({ kind: 'special', state }), /§/, state);
for (const state of ['California', 'Illinois', 'Maryland']) assert.match(assessmentIncreaseLetter({ kind: 'special', state }), /§/, state);
assert.doesNotMatch(fl, /§5605/);
// 两张已经查过全美的表里有的州，信里要有那一步的规定；知道是公寓还是独栋就只写那一种；没有规定的州照旧不写。
{
  const w = (a) => assessmentIncreaseLetter({ today: '2026-12-23', ...a });
  assert.match(w({ state: 'Texas', homeKind: 'hoa' }), /\n\nUnder Tex\. Prop\. Code § 209\.0051, the board votes on a dues increase only in an open meeting that owners were told about beforehand\.\n\nIf this law applies here, please show me when that step was taken\. If it was not, please do not collect the increase until it is\./);
  assert.doesNotMatch(w({ state: 'Texas', homeKind: 'condo' }), /§|this law applies/);
  assert.match(w({ state: 'Vermont' }), /\n\nUnder 27A V\.S\.A\. § 3-123\(a\)/);
  assert.match(w({ state: 'Virginia' }), /homeowners association, under Va[^]*condominium, under Va[^]*tell me how the board will put that right/);
  for (const state of ['Tennessee', 'New York', 'Michigan', '']) assert.doesNotMatch(w({ state }), /§|this law applies/, state);
  // 条文没点名特别摊派的，不拿预算那条去压它
  assert.doesNotMatch(w({ state: 'Alaska', kind: 'special' }), /§|this law applies/);
  assert.doesNotMatch(w({ state: 'Virginia', kind: 'special', homeKind: 'hoa' }), /§/);
  for (const state of Object.keys(DUES)) for (const kind of ['regular', 'special']) assert.doesNotMatch(w({ state, kind }), /\byour\b|undefined|null|\.\./, `${state} ${kind}`);
}
assert.match(assessmentIncreaseLetter({ state: 'North Carolina', today: '2026-12-18' }), /§47F-3-103\(c\)[\s\S]*majority of all the lot owners/);
assert.match(assessmentIncreaseLetter({ state: 'Illinois', today: '2026-12-18' }), /§1-45\(c\)[\s\S]*exceed 115%/);
assert.match(assessmentIncreaseLetter({ state: 'Arizona', today: '2026-12-18' }), /§33-1803\(A\)[\s\S]*twenty percent greater/);
assert.match(assessmentIncreaseLetter({ state: 'South Carolina', today: '2026-12-18' }), /§27-30-140\(1\)[\s\S]*forty-eight hours/);
assert.match(assessmentIncreaseLetter({ state: 'Ohio', today: '2026-12-18' }), /§5312\.10\(A\)\(3\)/);
assert.match(assessmentIncreaseLetter({ state: 'Maryland', today: '2026-12-18' }), /§11B-112\.2\(b\)[\s\S]*at least 30 days before its adoption/);
assert.match(assessmentIncreaseLetter({ state: 'Utah', today: '2026-12-18' }), /§57-8a-215[\s\S]*within 45 days/);
assert.match(assessmentIncreaseLetter({ state: 'Connecticut', today: '2026-12-18' }), /§47-261e\(a\)\(1\)[\s\S]*majority of all unit owners/);
assert.match(assessmentIncreaseLetter({ state: 'Illinois', today: '2026-12-18' }), /\n\nIf instead this is a condominium[\s\S]*exceed 115%[\s\S]*20 percent of the votes/);
assert.match(assessmentIncreaseLetter({ state: 'North Carolina', today: '2026-12-18' }), /\n\nIf instead this is a condominium[\s\S]*§47C-3-103\(c\)/);
assert.match(assessmentIncreaseLetter({ state: 'Maryland', today: '2026-12-18' }), /\n\nIf instead this is a condominium[\s\S]*§11-109\.2\(a\)/);
assert.match(assessmentIncreaseLetter({ state: 'Florida', today: '2026-12-18' }), /720\.303[\s\S]*\n\nIf instead this is a condominium[\s\S]*§718\.112\(2\)\(e\)2\.a[\s\S]*exceed 115 percent/);
{
  const { assessmentIncreaseLetter } = await import('./assessment-increase.mjs');
  assert.match(assessmentIncreaseLetter({ kind: 'special', needsVote: true, hoaName: 'Oak HOA' }), /owners of Oak HOA[\s\S]*ballots cast[\s\S]*Reply all/);
  assert.doesNotMatch(assessmentIncreaseLetter({ kind: 'special' }), /Reply all|ballots/);
}
{
  const { assessmentIncreaseLetter } = await import('./assessment-increase.mjs');
  assert.match(assessmentIncreaseLetter({ kind: 'special' }), /loss assessment coverage/);
  assert.doesNotMatch(assessmentIncreaseLetter({ kind: 'regular' }), /loss assessment/);
}
{
  const l = assessmentIncreaseLetter({ kind: 'share', share: 'Our bylaws use square footage, but we are charged by the number of bedrooms.', state: 'California' });
  assert.match(l, /charged by the number of bedrooms\.\n[\s\S]*set the share of each home[\s\S]*not a refusal to pay/);
  assert.doesNotMatch(l, /§|the increase/);
}
assert.match(assessmentIncreaseLetter({ kind: 'special', special: '4,800 per unit', today: '2026-12-21' }), /of \$4,800 per unit/);
assert.equal(increasePercent('$300 a month', '390 per month'), 30);
assert.equal(increasePercent('$300/month', '$390 monthly.'), 30);
assert.equal(increasePercent('about 6k', '390'), null);
console.log('assessment-increase tests passed');

// 看不懂账，不是涨价（2026-12-23，zljky4）
{
  const said = 'I pay $93 a month, most pay $83. In 2019 that was in the budget.';
  assert.equal(othersPay(said, '$83'), true);
  assert.equal(othersPay(said, '93'), false);
  assert.equal(othersPay('Our dues went from $285 to $410. Most owners pay on time.', '285'), false);
  assert.equal(othersPay('Other homeowners pay only $250.', '250'), true);
  const out = budgetTableLetter({ facts: 'The reserve was $46,000 in 2021 and is over $100,000 now', today: '2026-12-23' });
  assert.match(out, /not disputing a charge\.\nThe reserve was \$46,000[^\n]*now\.\n[\s\S]*1\. A short table for each of the last five years[\s\S]*4\. The latest reserve study/);
  assert.doesNotMatch(out, /increase|§|undefined/);
  assert.match(assessmentIncreaseLetter({ oldAmount: '285', newAmount: '410', period: 'a month', state: 'Ohio' }), /to \$410 per month, which/);
}
