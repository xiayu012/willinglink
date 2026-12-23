import assert from 'node:assert/strict';
import { finedAmount, violationResponseLetter } from './violation-response.mjs';

const blank = violationResponseLetter({ today: '2026-12-18' });
assert.doesNotMatch(blank, /\[|\.\.|§/);
assert.match(blank, /^To the Board of Directors and the manager\n\nI am replying to the violation notice I received\.\n\nPlease send me, by January 1, 2027:/);
assert.match(blank, /3\. Exactly what I am expected to do, and by what date\.\n4\. What happens next/);
assert.match(blank, /please do not fine me/);

const full = violationResponseLetter({ stance: 'disagree', about: 'weeds in my front yard.', noticeDate: 'December 3, 2026', side: 'The plants are native wildflowers I planted in the bed, not weeds', hoaName: 'Oak HOA', name: 'Ana', home: '12 Elm St', today: '2026-12-18' });
assert.match(full, /I am replying to the violation notice dated December 3, 2026 about weeds in my front yard\.\nI do not believe I have broken a rule\.\nThe plants are native wildflowers I planted in the bed, not weeds\./);
assert.match(full, /2\. The evidence: any photo/);
assert.match(full, /\n\nAna\n12 Elm St$/);

const fixed = violationResponseLetter({ stance: 'fixed', hold: false, today: '2026-12-18' });
assert.match(fixed, /has already been corrected\./);
assert.match(fixed, /3\. Written confirmation that the matter is closed/);
assert.doesNotMatch(fixed, /4\. |do not fine me/);
assert.match(violationResponseLetter({ stance: 'unclear' }), /does not tell me clearly/);
const tx = violationResponseLetter({ stance: 'unclear', state: 'Texas', today: '2026-12-18' });
assert.match(tx, /in Texas, notice and a hearing before a fine are governed by Tex\. Prop\. Code §§209\.006, 209\.007\./);
assert.match(violationResponseLetter({ state: 'Texas', condo: true }), /Tex\. Prop\. Code §82\.102\(d\)/);
const scv = violationResponseLetter({ state: 'South Carolina', today: '2026-12-18' });
assert.match(scv, /S\.C\. Code §27-30-130\(A\)\(1\)[\s\S]*book and page or instrument number/);
assert.doesNotMatch(scv, /governed by/);
assert.doesNotMatch(violationResponseLetter({ state: 'South Dakota' }), /§|governed by/);
assert.doesNotMatch(violationResponseLetter({ state: 'Texas', stance: 'fixed' }), /I understand that in/);
const azv = violationResponseLetter({ state: 'Arizona', today: '2026-12-18' });
assert.match(azv, /§33-1803\(C\)[\s\S]*within ten business days/);
assert.doesNotMatch(azv, /are governed by/);
assert.doesNotMatch(violationResponseLetter({ state: 'Arizona', condo: true, today: '2026-12-18' }), /33-1803\(C\)/);
assert.match(violationResponseLetter({ state: 'Arizona', condo: true, today: '2026-12-18' }), /chapter 9, §33-1242\(B\)[\s\S]*§33-1242\(D\)/);
const was = violationResponseLetter({ stance: 'before', about: 'the roof color', bought: 'March 2021', today: '2026-12-18' });
assert.match(was, /already like this when I bought the home\. I did not make this change\.\nI bought it in March 2021\./);
assert.match(was, /5\. What your file for this address shows[\s\S]*6\. Whether the board will leave it as it is/);
const ok = violationResponseLetter({ stance: 'approved', approvedOn: 'June 4, 2024', today: '2026-12-18' });
assert.match(ok, /The approval is dated June 4, 2024\. I attach a copy, in case it is not in your files\.[\s\S]*5\. Exactly how what was done differs/);
assert.doesNotMatch(violationResponseLetter({ stance: 'approved' }), /send you a copy/);
assert.match(violationResponseLetter({ stance: 'notme', state: 'Arizona' }), /This was not me or anyone in my home\.[\s\S]*5\. How this was connected to my home\./);
// 一张通知四件事，认两件、不认两件，罚款已经开了（inrqty）
{
  const out = violationResponseLetter({ stance: 'disagree', fine: '50', side: 'I do not smoke and I do not feed wildlife. I had one sandbag, it broke, and I have fixed it. I will comply with the leash rule' });
  assert.doesNotMatch(out, /do not believe I have broken a rule|please do not fine me/);
  assert.match(out, /5\. Waive the \$50 fine\.[\s\S]*cannot connect to my home or that has been corrected[\s\S]*please hold the \$50 fine/);
  assert.match(violationResponseLetter({ stance: 'disagree', side: 'They are native flowers' }), /do not believe I have broken a rule[\s\S]*please do not fine me/);
  assert.equal(finedAmount('Then letter 2: a $50 fine for sandbags'), '50');
  assert.equal(finedAmount('They fined me $1,200 last week'), '1,200');
  for (const x of ['They threaten a $50 fine', 'Fix it or face a $100 fine', 'I could get a $25 fine', 'I paid $50 for the fence']) assert.equal(finedAmount(x), '', x);
}
// 批给前任业主的围栏（1vgesik）
{
  const { violationResponseLetter: v, earlierApproval: e } = await import('./violation-response.mjs');
  const x = v({ stance: 'approved', earlierOwner: true, reapplied: true, ordered: true, bought: '2024', about: 'the patio fence', today: '2026-12-23' });
  for (const y of ['approved this for an earlier owner', 'I bought it in 2024.', 'only because the association asked me to', 'Put the order to remove it on hold', 'when it next needs replacing']) if (!x.includes(y)) throw new Error(y);
  if (v({ stance: 'approved', about: 'the fence', today: '2026-12-23' }).includes('earlier owner')) throw new Error('own approval');
  const s = e('The paperwork shows the fence was applied for by the previous owner in 2017, approved and erected in 2017. I was told to remove the fence. I was asked to submit an architectural application for it.');
  if (!s?.ordered || !s.reapplied) throw new Error('said');
  if (e('The previous owner never got approval for the fence, and the ARC approved others.')) throw new Error('never approved');
}
// 结了又翻出来，还换了件事（1xmduss）
{
  const { violationResponseLetter: v, reopenedParts: r } = await import('./violation-response.mjs');
  const x = v({ about: 'plants along my property line', resolvedOn: 'May', nowAbout: 'the trim paint', state: 'Florida', today: '2026-12-23' });
  if (!/resolved in May and later opened[\s\S]*something else: the trim paint[\s\S]*its own notice/.test(x)) throw new Error(x);
  if (!r({ resolvedOn: 'yes' }).say[0].includes('resolved and later') || !r({ resolvedOn: 'May 12' }).say[0].includes('on May 12') || !r({ resolvedOn: 'May 2026' }).say[0].includes('in May 2026')) throw new Error('when');
}
// 屋里的灯（7x6sha）、夹着优惠券的重刷通知（awqqha）
{
  const { violationResponseLetter: v } = await import('./violation-response.mjs');
  const x = v({ about: 'the lights inside my home', stance: 'disagree', inside: true, today: '2026-12-23' });
  if (!/seen through a window[\s\S]*dimmer setting/.test(x)) throw new Error(x);
  const y = v({ about: 'my exterior paint', stance: 'unclear', vendor: true, today: '2026-12-23' });
  if (!/marked on a dated photo[\s\S]*choose my own contractor/.test(y) || /kickback/i.test(y)) throw new Error(y);
}
// 叫他恢复原设计（cxz3bt）
{
  const { violationResponseLetter: v } = await import('./violation-response.mjs');
  if (!/original plan or photo/.test(v({ about: 'the wood fence under my carport', stance: 'before', restore: true, today: '2026-12-23' }))) throw new Error('restore');
}
// 另一条明写可以种（dymoh5）
{
  const { violationResponseLetter: v } = await import('./violation-response.mjs');
  const x = v({ about: 'shrubs in my front yard', stance: 'disagree', allows: 'section 2.9 allows shrubbery in the front', today: '2026-12-23' });
  if (!/section 2\.9[\s\S]*withdraw the notice in writing/.test(x)) throw new Error(x);
}
// 开发商留下的（i486hj）、什么都没固定的（i8p1g9）
{
  const { leftByLetter, violationResponseLetter: v } = await import('./violation-response.mjs');
  const l = leftByLetter({ leftBy: 'The builder', about: 'an unstained fence', bought: 'March 2026', today: '2026-12-23' });
  assert.match(l, /^To the builder\n/);
  assert.match(l, /bought in March 2026/);
  assert.match(l, /pay what the correction costs/);
  assert.equal(leftByLetter({ about: 'x' }), null);
  assert.match(v({ stance: 'unclear', about: 'string lights in planters', loose: true, today: '2026-12-23' }), /attached to nothing/);
}
{
  const { violationResponseLetter: v } = await import('./violation-response.mjs');
  assert.match(v({ stance: 'time', about: 'roof shingles', defer: 'The next roof replacement or the sale of the home', today: '2026-12-23' }), /may stay until the next roof replacement/);
}
{
  const { violationResponseLetter: v } = await import('./violation-response.mjs');
  const today = '2026-12-23';
  assert.match(v({ stance: 'disagree', about: 'a roof repair', likeKind: true, today }), /same material and color as before[\s\S]*treat this letter/);
  assert.match(v({ stance: 'disagree', about: 'my door lock', toldOk: 'the building superintendent said yes in January', today }), /I asked before I did it[\s\S]*who repairs the original/);
  assert.match(v({ stance: 'time', about: 'the shed color', anyOk: true, today }), /One color or product you would accept/);
}
{
  const { violationResponseLetter: v } = await import('./violation-response.mjs');
  const x = v({ stance: 'approved', about: 'painting my house', deemed: true, state: 'Texas', today: '2026-12-23' });
  assert.match(x, /received no answer[\s\S]*counts as approved[\s\S]*what shows when and how it was sent/);
  assert.doesNotMatch(x, /The association approved this/);
}
console.log('violation-response tests passed');
assert.match(violationResponseLetter({ stance: 'theirs' }), /association's to maintain[\s\S]*5\. The provision of the governing documents that makes this my responsibility/);

{
  const out = violationResponseLetter({ stance: 'disagree', side: "I hold the developer's certificate of compliance for the home. I have not changed the tank" });
  assert.match(out, /I attach a copy, in case it is not in your files\. If it covers what the notice describes, please withdraw/);
  assert.doesNotMatch(violationResponseLetter({ stance: 'disagree', side: 'The tank was always there' }), /I attach a copy/);
}

// 1fw6dvl：听证到场才知道说的是另一件事；说得出以后怎么防的，请董事会据此结案。
{
  const x = violationResponseLetter({ about: 'my dog not being controlled', heard: true, plan: 'Only an adult will walk the dog, on a short leash', name: 'Joe', today: '2026-12-23' });
  assert.match(x, /without being told beforehand which incident[\s\S]*does not come up again: only an adult will walk[\s\S]*5\. The one incident now under review[\s\S]*6\. A copy of any video[\s\S]*7\. How the hearing works[\s\S]*8\. Whether the steps above settle/);
  assert.doesNotMatch(x, /\[|\.\.|undefined|§/);
  assert.doesNotMatch(violationResponseLetter({ about: 'weeds' }), /hearing without|come up again|incident/);
  assert.match(violationResponseLetter({ stance: 'fixed', plan: 'I will keep the gate shut' }), /4\. Whether the steps above settle/);
}
// 14yb2zk：佛州，过户前来的锈迹通知，听证排在过户以后。
{
  const base = { stance: 'fixed', about: 'rust on the side of the house', side: 'We had the house pressure washed after the first notice', closing: 'August 1', state: 'Florida' };
  const x = violationResponseLetter({ ...base, today: '2026-07-11' });
  assert.match(x, /closing is on August 1\. An open notice can stop the sale/);
  assert.match(x, /Please send me, by July 25, 2026:/);
  assert.match(x, /\n4\. A new inspection within five business days[\s\S]*\n5\. If nothing is left to fix[\s\S]*\n6\. If the board cannot close it without a hearing/);
  assert.match(x, /§720\.305\(2\)\(e\) provides that if a violation has been cured before the hearing/);
  assert.doesNotMatch(x, /\[|\.\./);
  assert.match(violationResponseLetter({ ...base, today: '2026-07-22' }), /by July 25, 2026:/, '过户近了，答复日期提前');
  assert.match(violationResponseLetter({ ...base, closing: 'the first of next month', today: '2026-07-11' }), /closing is the first of next month\.[\s\S]*by July 25, 2026:/);
  assert.doesNotMatch(violationResponseLetter({ ...base, condo: true }), /720\.305\(2\)\(e\)/, '佛州这条不管公寓');
  assert.doesNotMatch(violationResponseLetter({ stance: 'disagree', about: 'weeds', state: 'Florida' }), /cured before|closing/);
  const { closingLetter } = await import('./violation-response.mjs');
  const y = closingLetter({ ...base, home: '12 Elm Street' }) ?? '';
  assert.match(y, /The sale of 12 Elm Street closes on August 1\.[\s\S]*The work has been done[\s\S]*held back from my proceeds/);
  assert.doesNotMatch(y, /FretGone|§|fine|\[|\.\./);
  assert.equal(closingLetter({ about: 'weeds' }), null);
  const { CURED_STATES, curedLines } = await import('./cured-first.mjs');
  const sweep = (await import('./law-sweeps/cured-before-fine.mjs')).default;
  assert.deepEqual(Object.keys(sweep.where).filter((k) => sweep.where[k].has).sort(), [...CURED_STATES].sort());
  assert.deepEqual(curedLines('Iowa'), []);
}

// 1k5o19i：八片瓦坏了，协会要整个屋顶换新、走保险，说不出损坏日期；好几家都一样。
{
  const { opinionLetter, biggerJointItems } = await import('./violation-response.mjs');
  const base = { stance: 'bigger', about: 'replacing my whole roof over 8 damaged shingles', others: 'several townhouses in our row', home: '12 Elm St' };
  const x = violationResponseLetter({ ...base, claim: true, state: 'North Carolina', side: 'The roof has never leaked', today: '2026-12-23' });
  assert.match(x, /association's request about replacing my whole roof[\s\S]*willing to repair what is actually damaged/);
  assert.match(x, /\n5\. The inspection report[\s\S]*\n6\. Whether the board accepts a repair[\s\S]*\n7\. The date and the cause[\s\S]*\n8\. A meeting with the inspector/);
  assert.doesNotMatch(x, /violation notice I|this notice|fraud|\[|\.\.|undefined/);
  assert.doesNotMatch(violationResponseLetter({ ...base, others: '' }), /date and the cause|meeting with the inspector/);
  const y = opinionLetter(base) ?? '';
  assert.match(y, /If you cannot tell, please say so\.[\s\S]*several townhouses in our row/);
  assert.doesNotMatch(y, /FretGone|\[|\.\.|§/);
  assert.equal(opinionLetter({ stance: 'disagree', about: 'weeds' }), null);
  assert.equal(biggerJointItems(base).length, 4);
  assert.deepEqual(biggerJointItems({ ...base, others: '' }), []);
}
