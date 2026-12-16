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
for (const s of ['Texas', 'Illinois']) assert.doesNotMatch(resaleDocsLetter({ state: s, condo: true, today: '2026-12-16' }), /§/);
console.log('resale-docs tests passed');
