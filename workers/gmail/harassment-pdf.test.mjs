import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { flow, harassmentPdf, nameParts } from './harassment-pdf.mjs';
import { HARASSMENT_PDF } from './harassment-pdf-fields.mjs';
import { HARASSMENT_FORMS } from './harassment-forms.mjs';
import { getDocument, GlobalWorkerOptions } from '../../public/vendor/pdfjs/pdf.min.mjs';

GlobalWorkerOptions.workerSrc = new URL('../../public/vendor/pdfjs/pdf.worker.min.mjs', import.meta.url).href;
const open = (bytes) => getDocument({ data: new Uint8Array(bytes), isEvalSupported: false, verbosity: 0 });
async function widgets(doc) {
  const m = new Map();
  for (let i = 1; i <= doc.numPages; i++) for (const a of await (await doc.getPage(i)).getAnnotations()) if (a.subtype === 'Widget' && a.fieldName) m.set(a.fieldName, [...(m.get(a.fieldName) || []), a]);
  return m;
}
const full = { name: 'Dana Marie Whitfield', other: 'Pat Doe', relation: 'Next door', incidents: 'On May 1 I found a note on my door. On May 4 there was another, signed with my neighbor’s name', latest: 'On June 2 the note said “you will be sorry”', fear: 'I stopped using the front door', told: 'I wrote on May 21 to ask for it to stop', asks: ['contact', 'away', 'property', 'family'] };
const long = { ...full, incidents: `${full.incidents}. `.repeat(60) };

for (const state of Object.keys(HARASSMENT_PDF)) {
  assert.ok(HARASSMENT_FORMS[state], state);
  const forms = harassmentPdf(state, full);
  for (const f of forms) {
    const task = open(await readFile(new URL(`../../public/forms/${f.file}`, import.meta.url)));
    const doc = await task.promise;
    const m = await widgets(doc);
    for (const [k, v] of Object.entries(f.values)) {
      assert.ok(m.has(k), `${f.file}: ${k}`);
      // 文字格不打勾，勾选格不写字；签名、日期、案号一格都不碰。
      for (const a of m.get(k)) {
        assert.equal(a.fieldType, v === true ? 'Btn' : 'Tx', `${f.file}: ${k}`);
        assert.ok(!a.radioButton && !a.readOnly, `${f.file}: ${k}`);
        doc.annotationStorage.setValue(a.id, { value: v });
      }
    }
    // 真的存下来，再打开读回来。
    const again = open(await doc.saveDocument());
    const back = await widgets(await again.promise);
    for (const [k, v] of Object.entries(f.values)) for (const a of back.get(k)) {
      if (v === true) assert.ok(a.fieldValue && a.fieldValue !== 'Off', `${f.file}: ${k} not ticked`);
      else assert.equal(String(a.fieldValue).replace(/\r\n?/g, '\n'), v, `${f.file}: ${k}`);
    }
    await again.destroy();
    await task.destroy();
    assert.doesNotMatch(f.todo, /undefined|\.\.|§|lawyer/, state);
  }
  const text = forms.flatMap((f) => Object.values(f.values)).join('\n').replace(/\s+/g, ' ');
  assert.match(text, /Dana Marie Whitfield|Whitfield, Dana Marie|Whitfield/, state);
  assert.match(text, /Doe/, state);
  assert.match(text, /you will be sorry/, state);
  assert.doesNotMatch(text, /[“”‘’]/, state);
  // 写不下就一定说见附件，并给一份能打印的陈述；绝不悄悄截断。
  const big = harassmentPdf(state, long);
  assert.ok(big.some((f) => /attached statement/.test(Object.values(f.values).join('\n').replace(/\s+/g, ' ')) && f.attach?.includes('What happened:') && !/FOR YOU/.test(f.attach)), state);
  // 没说过的不写、不替他答。
  const bare = harassmentPdf(state, { incidents: 'Notes on my door' });
  assert.doesNotMatch(JSON.stringify(bare.map((f) => f.values)), /undefined|null|How this has affected|What I did/, state);
}
assert.equal(Object.keys(HARASSMENT_PDF).length, 23);
assert.ok(!Object.keys(harassmentPdf('Tennessee', full)[0].values).includes('Respondent has stalked Petitioner'));
assert.deepEqual(harassmentPdf('California', full), []);
assert.deepEqual(nameParts('Sam Lee Park Jr.'), { first: 'Sam', middle: 'Lee', last: 'Park Jr' });
assert.deepEqual(nameParts('Dana'), { first: 'Dana', middle: '', last: '' });
assert.deepEqual(flow('one two three', [['a', 7], ['b', 9]]), { a: 'one two', b: 'three' });
assert.equal(flow('one two three', [['a', 7]]), null);
assert.equal(flow('unbreakablelongword', [['a', 7]]), null);
console.log('harassment-pdf tests passed');
