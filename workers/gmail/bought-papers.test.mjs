import assert from 'node:assert/strict';
import { boughtPapersJointItems, boughtPapersLetter, closingFileLetter, notInMyPapers } from './bought-papers.mjs';
import { JURISDICTIONS } from './law-sweeps.mjs';

const said = 'I bought my house in Florida in January 2021. For the approval the manager gave me one 36-page document from 2000. The HOA is now trying to enforce restrictions that were not in that document, like where garbage cans go.';
assert.ok(notInMyPapers(said));
for (const x of ['I bought my house in 2021 and the HOA is trying to enforce a rule about trash cans.', 'The board changed a rule without a vote and the bylaws do not mention it.', 'I bought last year. The HOA sent the wrong documents to my lender.']) assert.ok(!notInMyPapers(x), x);
const a = { rule: 'where garbage cans are kept and whether I may fly a pride flag', boughtWhen: 'January 2021', documents: 'the manager gave me one 36-page document from 2000', found: 'In June 2022 the county website listed nothing after 2000.', state: 'Florida', name: 'Ana', home: '12 Elm St', today: '2026-12-23' };
const l = boughtPapersLetter(a);
assert.match(l, /\(January 2021\) after reading[\s\S]*The manager gave me one 36-page[\s\S]*were not in those documents: where garbage cans[\s\S]*listed nothing after 2000\./);
assert.match(l, /§720\.306\(1\)\(e\)[\s\S]*by January 6, 2027:[\s\S]*recording number and date[\s\S]*every owner one complete set[\s\S]*do not fine me/);
assert.match(boughtPapersLetter({ ...a, state: 'Texas' }), /§202\.006[\s\S]*Please also tell me the recording date/);
const c = closingFileLetter(a);
assert.match(c, /^Hello,[\s\S]*closing on my home at 12 Elm St \(January 2021\)[\s\S]*title search found/);
assert.doesNotMatch(c + closingFileLetter({}), /undefined|\[|\.\.| {2}|FretGone|§/);
for (const state of ['', ...JURISDICTIONS]) for (const condo of [true, false]) assert.doesNotMatch(boughtPapersLetter({ ...a, state, condo }) + boughtPapersLetter({ state, condo }), /undefined|null|\[|\.\.| {2}|\n\n\n|FretGone|—|fraud/, state);
for (const x of boughtPapersJointItems) assert.ok(x.length <= 300 && !x.includes(':'), x);
console.log('bought-papers tests passed');
