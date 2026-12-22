import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { californiaForms, pagesOf, peopleOf } from './court-ch100.mjs';
import { CA_COURTS, filingStep } from './court-filing-ca.mjs';
import { getDocument, GlobalWorkerOptions } from '../../public/vendor/pdfjs/pdf.min.mjs';

GlobalWorkerOptions.workerSrc = new URL('../../public/vendor/pdfjs/pdf.worker.min.mjs', import.meta.url).href;
const full = {
  name: 'Dana Holt', other: 'Pat Doe', relation: 'An owner in our HOA; I am the president', incidents: `${'On March 3 he pounded on my door and screamed. '.repeat(30)}`, latest: 'He pounded on my door with an axe and said he would kill me.', latestWhen: 'December 1, 2026',
  fear: 'My children no longer play outside', told: 'I told him in writing to stop', police: 'Report 26-1 on March 3', witnesses: 'Lee Park', proof: 'Video', county: 'Fresno County', venue: 'happened', street: 'PO Box 12', city: 'Fresno', zip: '93650', phone: '555-0100', email: 'dana@example.com', age: '41',
  otherAddress: '9 Oak Way', otherAge: '50', otherRace: 'White', otherGender: 'male', before: 'yes', weapon: 'yes', weaponHow: 'He held an axe', harm: 'no', cameOut: 'yes', others: 'Sam Holt, 9, my son\nAnn Holt, my mother\nA, 1, x\nB, 2, y\nC, 3, z', othersWhy: 'They live with me', yards: '100 yards', guns: 'yes', gunsWhat: 'One rifle', warned: 'no', warnedWhy: 'I am afraid of him', now: true, violent: true, asks: ['contact', 'away', 'property', 'family'],
};
const forms = californiaForms(full);
// 每一格都要在官方原件里真的存在，类型也对：文字格不打勾，勾选格不写字。
for (const f of forms) {
  const task = getDocument({ data: new Uint8Array(await readFile(new URL(`../../public/forms/ca/${f.file}`, import.meta.url))), isEvalSupported: false, verbosity: 0 });
  const doc = await task.promise;
  const kinds = new Map();
  for (let i = 1; i <= doc.numPages; i++) for (const a of await (await doc.getPage(i)).getAnnotations()) if (a.subtype === 'Widget' && a.fieldName) kinds.set(a.fieldName, a.fieldType);
  for (const [k, v] of Object.entries(f.values)) {
    assert.equal(kinds.get(k), v === true ? 'Btn' : 'Tx', `${f.file}: ${k}`);
    if (v !== true) assert.equal(typeof v, 'string', k);
  }
  await task.destroy();
}
const v = forms[0].values;
const at = (s) => v[Object.keys(v).find((k) => k.endsWith(s))];
assert.match(at('FactsHarassment[0]'), /axe[\s\S]*no longer play outside[\s\S]*in writing/);
assert.equal(at('FactsPriorDesc[0]'), 'See Attachment 7b.');
assert.ok(forms.some((f) => f.title.startsWith('Attachment 3a')) && forms.some((f) => f.title.startsWith('Attachment 7b')));
assert.equal(at('PagesAttached_no[0]'), String(forms.filter((f) => f.file === 'mc025.pdf' && !f.title.endsWith('CH-110)')).length));
assert.equal(at('CourtInfo[0]'), 'Fresno');
assert.equal(at('StayawayYards2[0]'), '100');

// 没说过的绝不替他答：不勾是，也不勾否；不签名、不写日期。
const bare = californiaForms({ name: 'Dana Holt', incidents: 'He threatened me on March 3', asks: ['contact'] })[0].values;
for (const k of Object.keys(bare)) assert.doesNotMatch(k, /Weapon|Harm\[|Police|Prior|YesNo9abc|TRO|NoFee|Stayaway|SigDate|Venue|OtherCase/, k);
assert.equal(pagesOf('word '.repeat(2000)).join(' ').trim().split(/\s+/).length, 2000);
assert.deepEqual(peopleOf('Sam Holt, 9, my son'), [{ name: 'Sam Holt', age: '9', relation: 'my son' }]);
assert.equal(Object.keys(CA_COURTS).length, 58);
for (const c of Object.values(CA_COURTS)) assert.match(c.efile || c.home, /^https:\/\//);
assert.match(filingStep('Fresno County', '2026-12-31').text, /only on paper/);
assert.doesNotMatch(filingStep('Fresno', '2027-01-01').text, /only on paper/);
assert.equal(filingStep('', '2027-01-01'), null);
console.log('court CH-100 tests passed');
