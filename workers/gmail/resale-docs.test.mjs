import assert from 'node:assert/strict';
import { addBusinessDays, resaleDocsLetter } from './resale-docs.mjs';

// 工作日：2026-12-16 是周三，10 个工作日后是 2026-12-30
assert.equal(addBusinessDays('2026-12-16', 10), '2026-12-30');
assert.equal(addBusinessDays('2026-12-18', 1), '2026-12-21'); // 周五 → 下周一

const blank = resaleDocsLetter({ today: '2026-12-16' });
assert.doesNotMatch(blank, /\[/);
assert.doesNotMatch(blank, /\.\./);
assert.match(blank, /^To the Board of Directors and the manager\n\nI am selling my home\.\n/);
assert.match(blank, /1\. the governing documents/);
assert.match(blank, /Please send them by 2026-12-26\./);
assert.doesNotMatch(blank, /Civil Code|Fla\. Stat/);

const ca = resaleDocsLetter({ state: 'California', docs: ['governing', 'assessments', 'minutes'], property: '12 Oak Lane, Unit 3', closingDate: 'January 15', buyerName: 'Sam Lee', hoaName: 'Oak HOA', name: 'Ana', home: 'Unit 3', today: '2026-12-16' });
assert.match(ca, /I am selling my home at 12 Oak Lane, Unit 3 to Sam Lee\. Closing is scheduled for January 15/);
assert.match(ca, /§4530\(a\)/);
assert.match(ca, /§4530\(b\)\(2\)/);
assert.match(ca, /3\. the minutes of the regular board meetings/);
assert.match(ca, /\n\nAna\nUnit 3$/);

const fl = resaleDocsLetter({ state: 'Florida', condo: true, docs: ['governing', 'assessments'], today: '2026-12-16' });
assert.match(fl, /1\. an estoppel certificate for my unit/);
assert.match(fl, /Please send them by 2026-12-30\./);
assert.match(fl, /§718\.116\(8\)/);
assert.doesNotMatch(fl, /statement of the regular and special assessments/); // 估价证明已含欠费
assert.doesNotMatch(resaleDocsLetter({ state: 'Florida', condo: false, today: '2026-12-16' }), /718\.116/);
// 佛州非公寓 HOA：10 个工作日 estoppel
const flh = resaleDocsLetter({ state: 'Florida', condo: false, today: '2026-12-16' });
assert.match(flh, /1\. an estoppel certificate for my parcel/);
assert.match(flh, /§720\.30851/);
assert.match(flh, /Please send them by 2026-12-30\./);
assert.doesNotMatch(flh, /718\.116/);
// 德州（非公寓）：10 个工作日、resale certificate；德州公寓不引
const tx = resaleDocsLetter({ state: 'Texas', condo: false, docs: ['governing', 'assessments', 'budget'], today: '2026-12-16' });
assert.match(tx, /1\. a resale certificate prepared within the last 60 days/);
assert.match(tx, /Please send them by 2026-12-30\./);
assert.match(tx, /§207\.003\(a\)/);
assert.match(tx, /the current budget, the reserve study/);
assert.doesNotMatch(resaleDocsLetter({ state: 'Texas', condo: true, today: '2026-12-16' }), /207\.003/);
// 伊利诺伊公寓：10 个工作日；伊利诺伊非公寓不引
const il = resaleDocsLetter({ state: 'Illinois', condo: true, today: '2026-12-16' });
assert.match(il, /765 ILCS 605\/22\.1\(b\)/);
assert.match(il, /Please send them by 2026-12-30\./);
assert.doesNotMatch(resaleDocsLetter({ state: 'Illinois', condo: false, today: '2026-12-16' }), /ILCS/);
assert.doesNotMatch(resaleDocsLetter({ state: 'Ohio', condo: true, today: '2026-12-16' }), /§|ILCS/);
assert.doesNotMatch(tx + il, /\[|\.\./);
{
  const { blockedLoanLetter, REFUSALS } = await import('./resale-docs.mjs');
  for (const k of Object.keys(REFUSALS)) assert.doesNotMatch(blockedLoanLetter({ refused: k, today: '2026-12-18' }), /\[|\.\.|§|undefined/);
  assert.match(blockedLoanLetter({ refused: 'reserves', closingDate: 'January 15', hoaName: 'Oak HOA', today: '2026-12-18' }), /owners of Oak HOA[\s\S]*reserve funds are too low\. Closing is scheduled for January 15\.[\s\S]*by 2026-12-25[\s\S]*Reply all/);
}
{
  const { blockedLoanLetter: w } = await import('./resale-docs.mjs');
  if (!/owners have not been told the reason\.[\s\S]*1\. When the association learned of this[\s\S]*3\. Who at the association/.test(w({ refused: 'list' }))) throw new Error(w({ refused: 'list' }));
  if (/3\. Who/.test(w({ refused: 'reserves' }))) throw new Error('reserves');
}
{
  // 再贷款的人没有买家：信里不许说他在卖房。
  const { blockedLoanLetter: w } = await import('./resale-docs.mjs');
  const refi = w({ refused: 'insurance', state: 'California', property: '12 Oak Lane', closingDate: 'January 15', today: '2026-12-24' });
  assert.match(refi, /A lender has refused a loan on my home at 12 Oak Lane because the master insurance policy/);
  assert.doesNotMatch(refi, /sale of my home|my sale|sellers and buyers/);
  assert.match(w({ refused: 'reserves', buyerName: 'Sam Lee', today: '2026-12-24' }), /The loan for the sale of my home to Sam Lee has been refused because/);
}
console.log('resale-docs tests passed');
