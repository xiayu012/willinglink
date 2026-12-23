import assert from 'node:assert/strict';
import { letterText } from './fine-dispute.mjs';
import { fineRule } from './fine-dispute-states.mjs';
import { FINE_LIEN_STATES, fineLienCounselLetter, fineLienLines, fineLienSteps, fineLienWorst } from './fine-lien.mjs';

const a = { state: 'North Carolina', kind: 'hoa', fines: ['$100 a day for mildew, now $12,297'], lien: true, notice: 'They were only posted on the owner website', fixed: true, name: 'Ana Reyes', today: '2026-12-23' };
const l = letterText(a);
assert.match(l, /§47F-3-116\(h\)[^\n]*only by judicial foreclosure/);
assert.match(l, /§47F-3-116\(b\) requires to be mailed to my home at least 15 days/);
assert.match(l, /only posted on the owner website\.\n/);
assert.match(l, /If there was no hearing, withdraw the fine, record a release/);
assert.match(l, /vote on closing it without the daily charges/);
assert.equal((l.match(/hearing decision it rests on/g) || []).length, 0, '听证决定只要一次');
assert.match(letterText({ ...a, kind: 'condo' }), /§47C-3-116\(h\)/);
assert.doesNotMatch(letterText({ ...a, fixed: false }), /violation is corrected/);

// 没有留置权的信一字不变
const plain = letterText({ ...a, lien: false, notice: '' });
assert.doesNotMatch(plain, /record a release|judicial foreclosure|proof of mailing/);
assert.match(plain, /which hearing decision it rests on/);
// 没读到限制的州：照样要证据，不引法
const vt = letterText({ ...a, state: 'Vermont' });
assert.match(vt, /proof of mailing/);
assert.doesNotMatch(vt, /foreclos/);

// 北卡能止赎，只是要走法院：以前写成“不能止赎”
assert.match(fineRule('North Carolina', 'hoa').worst, /only through a court case/);
assert.doesNotMatch(fineRule('North Carolina', 'condo').worst, /cannot foreclose/);
assert.match(fineRule('Arizona', 'hoa').worst, /may not be foreclosed/);
assert.match(fineRule('Illinois', 'condo').worst, /9-102\(a\)\(7\)/);
assert.deepEqual(fineLienLines('Georgia', true), []);
assert.equal(fineLienWorst('constructor'), '');
for (const s of FINE_LIEN_STATES) for (const condo of [true, false]) assert.doesNotMatch(fineLienLines(s, condo).join(' '), /undefined|(^|\s)=/, s);

const c = fineLienCounselLetter({ state: 'North Carolina', hoaName: 'Fox Run HOA', home: '12 Oak Ln' });
assert.match(c, /for Fox Run HOA/);
assert.match(c, /not an answer to any court papers/);
assert.doesNotMatch(c, /undefined/);
assert.match(fineLienSteps('North Carolina')[0].text, /answer in time/);
console.log('fine lien ok');
