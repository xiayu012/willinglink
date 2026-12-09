import assert from 'node:assert/strict';
import { filingAttachments, filingFormValues, readFormValues, usDate } from './court-forms.mjs';
import { filingEmail } from './court-records.mjs';
import { composeFinancialReportMime } from './gmail-send.mjs';

assert.equal(usDate('2026-11-02'), '11/02/2026');
assert.equal(usDate(''), '');
assert.equal(usDate(null), '');

const c = {
  reference: 'ab12cd34', hoa_name: 'Maple Court HOA', records: ['Roof repair contract 2025', 'Invoices for unit 12 subfloor'],
  request_sent_on: '2026-11-02', due10: '2026-11-16', final_sent_on: '2026-11-17', final_due: '2026-11-27',
};

// 字段映射：只填确知的事实
const v = filingFormValues(c);
const P2 = 'SC-100[0].Page2[0]';
const P3 = 'SC-100[0].Page3[0]';
assert.equal(v.sc100[`${P2}.List2[0].item2[0].DefendantName1[0]`], 'Maple Court HOA');
assert.equal(v.sc100[`${P2}.List3[0].PlaintiffClaimAmount1[0]`], '1,000.00');
assert.match(v.sc100[`${P2}.List3[0].Lia[0].FillField2[0]`], /^Maple Court HOA unreasonably denied my written requests dated 11\/02\/2026 and 11\/17\/2026 .*§5205.*§5235/);
assert.equal(v.sc100[`${P3}.List3[0].Lib[0].Date2[0]`], '11/02/2026');
assert.equal(v.sc100[`${P3}.List3[0].Lib[0].Date3[0]`], '11/27/2026');
assert.match(v.sc100[`${P3}.List3[0].Lic[0].FillField1[0]`], /2 x \$500 = \$1,000\.00/);
assert.equal(v.sc100[`${P3}.List4[0].Item4[0].Checkbox50[0]`], true);
assert.equal(v.sc100['SC-100[0].Page4[0].List10[0].li10[0].Checkbox63[1]'], true);
// 业主自己的信息、签名、法院、案号、第 9 项一律不填
for (const key of Object.keys(v.sc100)) assert.doesNotMatch(key, /Plaintiff(Name|Phone|Address|City|Zip)|EmailAdd|Sign\[0\]|CourtInfo|CaseNumber|CaseName|Checkbox62/);
for (const key of Object.keys(v.sc107)) assert.doesNotMatch(key, /Sign\[0\]|CaseNumber|Caption_sf\[0\]\.TEXT|Plaintiff\[0\]|List1\[0\]\.Lia|Field4|Field5|List4\[0\]\.Li/);
assert.equal(v.sc107['SC-107[0].Page2[0].List2[0].Lia[0]._3LineTNR[0]'], 'Copies of these association records: Roof repair contract 2025; Invoices for unit 12 subfloor.');
assert.equal(v.sc107['SC-107[0].Page1[0].Title[0].Field1[0]'], 'Custodian of Records, Maple Court HOA');
assert.equal(v.mc025, null);
assert.equal(v.sc104['SC-104[0].Page1[0].List1[0].Lib[0].FullName1[0]'], 'Maple Court HOA');

// 没有 HOA 名称：不编名字
const anon = filingFormValues({ ...c, hoa_name: '' });
assert.equal(anon.sc100[`${P2}.List2[0].item2[0].DefendantName1[0]`], undefined);
assert.match(anon.sc100[`${P2}.List3[0].Lia[0].FillField2[0]`], /^The association unreasonably denied/);
assert.equal(anon.sc107['SC-107[0].Page1[0].Title[0].Field1[0]'], undefined);
assert.doesNotMatch(JSON.stringify([anon.sc100, anon.sc107, anon.sc104]),/undefined|null|\[HOA/);

// 记录太多：SC-107 写"见附件 2a"并勾"续见附件"，清单进 MC-025
const many = filingFormValues({ ...c, records: ['A', 'B', 'C', 'D'] });
assert.equal(many.sc107['SC-107[0].Page2[0].List2[0].Lia[0].CB\\.2\\.3\\.1\\.1[0]'], true);
assert.match(many.sc107['SC-107[0].Page2[0].List2[0].Lia[0]._3LineTNR[0]'], /Attachment 2a/);
assert.match(many.mc025.FillText4, /1\. A\n2\. B\n3\. C\n4\. D$/);
assert.equal(many.mc025.FillText9, '2a');

// 真的填进官方 PDF，读回来字段值对得上
const files = await filingAttachments({ ...c, records: ['A', 'B', 'C', 'D'] });
assert.deepEqual(files.map((f) => f.filename), ['SC-100-claim.pdf', 'SC-107-subpoena.pdf', 'MC-025-attachment-2a.pdf', 'SC-104-proof-of-service.pdf', 'FW-001-fee-waiver.pdf']);
const back = await readFormValues(files[0].bytes);
assert.equal(back[`${P2}.List2[0].item2[0].DefendantName1[0]`], 'Maple Court HOA');
assert.equal(back[`${P2}.List3[0].PlaintiffClaimAmount1[0]`], '1,000.00');
assert.equal(back[`${P3}.List4[0].Item4[0].Checkbox50[0]`], '1');
assert.equal(back[`${P3}.List4[0].Item4[0].Checkbox50[1]`], 'Off');
assert.equal(back[`${P2}.List1[0].Item1[0].PlaintiffName1[0]`], '');
assert.match((await readFormValues(files[2].bytes)).FillText4, /4\. D/);
assert.equal((await readFormValues(files[3].bytes))['SC-104[0].Page1[0].List3[0].Lia[0].Filed_cb[0]'], '1');
for (const f of files) assert.equal(f.bytes.subarray(0, 5).toString(), '%PDF-');

// 邮件正文：每个附件一句用法
const mail = filingEmail('ab12cd34', c, files.map((f) => f.filename));
for (const f of files) assert.match(mail.body, new RegExp(`- ${f.filename.replace(/\./g, '\\.')}: `));
assert.match(mail.body, /sign page 4/);
assert.doesNotMatch(filingEmail('ab12cd34', c).body, /attached/);

// MIME：multipart，带 PDF 附件；坏文件名拒绝
const raw = Buffer.from(composeFinancialReportMime({ mailbox: 'contact@fretgone.com', recipient: 'owner@example.org', subject: mail.subject, body: mail.body, attachments: files.slice(0, 1) }), 'base64url').toString();
assert.match(raw, /Content-Type: multipart\/mixed; boundary="fg-/);
assert.match(raw, /Content-Disposition: attachment; filename="SC-100-claim\.pdf"/);
assert.throws(() => composeFinancialReportMime({ mailbox: 'contact@fretgone.com', recipient: 'owner@example.org', subject: 's', body: 'b', attachments: [{ filename: 'x"\r\nBcc: a@b.c.pdf', contentType: 'application/pdf', bytes: Buffer.from('x') }] }), /Invalid attachment/);
assert.doesNotMatch(Buffer.from(composeFinancialReportMime({ mailbox: 'contact@fretgone.com', recipient: 'owner@example.org', subject: 's', body: 'b' }), 'base64url').toString(), /multipart/);

console.log('court-forms tests passed');
