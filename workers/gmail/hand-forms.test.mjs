import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { californiaForms } from './court-ch100.mjs';
import { filingFormValues } from './court-form-values.mjs';
import { readFormValues } from './court-forms.mjs';
import { composeFinancialReportMime } from './gmail-send.mjs';
import { formAttachments, loadForm } from './hand-forms.mjs';
import { HARASSMENT_PDF } from './harassment-pdf-fields.mjs';
import { harassmentPdf } from './harassment-pdf.mjs';

// 测试在仓库里跑，原件从 public/forms 读（线上从网站取的就是这一份）。
const load = (file) => readFile(new URL(`../../public/forms/${file.includes('/') ? file : `ca/${file}`}`, import.meta.url));
const mime = (attachments) => composeFinancialReportMime({ mailbox: 'contact@fretgone.com', recipient: 'a@b.co', subject: 's', body: 'b', attachments });
const facts = { name: 'Ana Maria Ruiz', other: 'John Q. Sample Jr.', relation: 'neighbor', incidents: 'He banged on my door and shouted at me. '.repeat(40), latest: 'He threw a bottle at my window.', fear: 'I am afraid to go outside.', told: 'I asked him to stop.', asks: ['contact', 'away', 'property', 'family'] };

// 每个能电子填写的州都真填一遍，寄得出去。
for (const state of Object.keys(HARASSMENT_PDF)) {
  const forms = harassmentPdf(state, facts);
  const got = await formAttachments(forms, { load });
  assert.doesNotMatch(got.note, /could not fill/, state);
  assert.equal(got.attachments.length, forms.length + forms.filter((f) => f.attach).length, state);
  assert.doesNotMatch(got.note, /button below/, state);
  mime(got.attachments);
}

// 写上去的字读得回来。
{
  const forms = harassmentPdf('Washington', facts);
  const got = await formAttachments(forms, { load });
  const values = await readFormValues(got.attachments[0].bytes);
  const [name, value] = Object.entries(forms[0].values).find(([, v]) => typeof v === 'string');
  assert.equal(values[name], value);
}

// 加州禁止令一套、加州查账一套。
{
  const ca = californiaForms({ ...facts, county: 'Alameda', others: 'Luis Ruiz, 9, son' });
  const got = await formAttachments(ca, { load });
  assert.ok(got.attachments.some((a) => a.filename === 'CH-100-Request.pdf'));
  assert.ok(got.attachments.length <= 10);
  mime(got.attachments);
  const v = filingFormValues({ hoa_name: 'Oak Owners Association', records: ['bank statements'], request_sent_on: '2026-10-01' });
  const records = ['sc100', 'sc107', 'sc104'].map((k) => ({ file: `${k}.pdf`, name: `${k.toUpperCase()}.pdf`, title: k, values: v[k] }));
  // 默认的读法：收信程序镜像里带着这几张，不用联网。
  const offline = await formAttachments(records, { load: (f) => loadForm(f, () => { throw new Error('no network'); }) });
  assert.equal(offline.attachments.length, 3);
}

// 别的表从网站取；取不到、路径不对都照实说，不抛错。
{
  const asked = [];
  await loadForm('harassment/wa.pdf', async (url) => { asked.push(url); return { ok: true, arrayBuffer: async () => new ArrayBuffer(1) }; });
  assert.deepEqual(asked, ['https://fretgone.com/forms/harassment/wa.pdf']);
  await assert.rejects(loadForm('../secret.pdf'));
  const got = await formAttachments([{ file: 'harassment/wa.pdf', name: 'x.pdf', title: 'PO 001', values: {} }], { load: async () => { throw new Error('down'); } });
  assert.equal(got.attachments.length, 0);
  assert.match(got.note, /could not fill[\s\S]*https:\/\/fretgone\.com\/forms\/harassment\/wa\.pdf/);
  assert.deepEqual(await formAttachments(undefined), { attachments: [], note: '' });
}

// 超过十个附件的，多出来的给原件地址。
{
  const one = { file: 'fw001.pdf', name: 'FW.pdf', title: 'fw', values: {} };
  const got = await formAttachments(Array(12).fill(one), { load });
  assert.equal(got.attachments.length, 10);
  assert.equal(new Set(got.attachments.map((a) => a.filename)).size, 10);
  assert.match(got.note, /could not fill/);
}

console.log('hand-forms: ok');
