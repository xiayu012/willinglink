import assert from 'node:assert/strict';
import ExcelJS from 'exceljs';
import {
  analyzeFinancialText,
  collectAttachmentParts,
  extractFinancialAttachment,
  MAX_ATTACHMENT_BYTES,
  parseAnalysis,
  parseMailboxAddress,
} from './financial-records.mjs';
import { composeFinancialReportMime, sendFinancialReportViaGmailApi } from './gmail-send.mjs';

const encode = (text) => Buffer.from(text).toString('base64url');
assert.equal(parseMailboxAddress('Board Chair <chair@example.org>'), 'chair@example.org');
assert.equal(collectAttachmentParts({ filename: 'small.csv', mimeType: 'text/csv', body: { data: encode('A,1') } })[0].inlineData, encode('A,1'));
const csv = await extractFinancialAttachment({ filename: 'budget.csv', mimeType: 'text/csv', base64url: encode('Line item,Amount\nLandscaping,1200\n') });
assert.equal(csv.status, 'ok');
assert.match(csv.text, /\[Row 2\] Landscaping,1200/);
assert.match(csv.sha256, /^[a-f0-9]{64}$/);

const workbook = new ExcelJS.Workbook();
const sheet = workbook.addWorksheet('Income');
sheet.addRow(['Item', 'Amount']);
sheet.addRow(['Assessments', 1250]);
const xlsx = await extractFinancialAttachment({ filename: 'income.xlsx', mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', base64url: (await workbook.xlsx.writeBuffer()).toString('base64url') });
assert.equal(xlsx.status, 'ok');
assert.match(xlsx.text, /Sheet: Income Row 2/);
assert.match(xlsx.text, /Assessments \| 1250/);

function pdfFixture(content) {
  const stream = `BT /F1 12 Tf 72 720 Td (${content}) Tj ET`;
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    `<< /Length ${Buffer.byteLength(stream)} >>\nstream\n${stream}\nendstream`,
  ];
  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  for (let i = 0; i < objects.length; i++) {
    offsets.push(Buffer.byteLength(pdf));
    pdf += `${i + 1} 0 obj\n${objects[i]}\nendobj\n`;
  }
  const xref = Buffer.byteLength(pdf);
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const offset of offsets.slice(1)) pdf += `${String(offset).padStart(10, '0')} 00000 n \n`;
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return Buffer.from(pdf);
}
const pdf = await extractFinancialAttachment({ filename: 'statement.pdf', mimeType: 'application/pdf', base64url: pdfFixture('Total expenses 1200.00').toString('base64url') });
assert.equal(pdf.status, 'ok');
assert.match(pdf.text, /Page 1/);
assert.match(pdf.text, /Total expenses 1200.00/);
const scanned = await extractFinancialAttachment({ filename: 'scan.pdf', mimeType: 'application/pdf', base64url: encode('%PDF-1.4 not actually a pdf') });
assert.equal(scanned.status, 'failed');
const unreadableScan = await extractFinancialAttachment({ filename: 'blank.pdf', mimeType: 'application/pdf', base64url: pdfFixture('').toString('base64url') });
assert.equal(unreadableScan.status, 'needs_ocr');
const unsupported = await extractFinancialAttachment({ filename: 'data.xls', mimeType: 'application/vnd.ms-excel', base64url: encode('binary') });
assert.equal(unsupported.status, 'unsupported');
const oversized = await extractFinancialAttachment({ filename: 'large.csv', mimeType: 'text/csv', base64url: 'A'.repeat(Math.ceil((MAX_ATTACHMENT_BYTES + 1) * 4 / 3)) });
assert.equal(oversized.status, 'too_large');

const grounded = parseAnalysis(JSON.stringify({ findings: [
  { kind: 'arithmetic', severity: 'question', source_location: '[Row 2]', evidence_quote: 'Landscaping,1200', what_stands_out: 'The line item is shown.', question_to_ask: 'What does this cover?' },
  { kind: 'arithmetic', severity: 'question', source_location: '[Page 99]', evidence_quote: 'fabricated amount', what_stands_out: 'Invented', question_to_ask: 'Why?' },
] }), csv.text);
assert.equal(grounded.findings.length, 1, 'findings without verbatim evidence and location are discarded');
const repeatedRows = parseAnalysis(JSON.stringify({ findings: [
  { kind: 'possible_duplicate', severity: 'question', source_location: '[Row 2], [Row 3]', evidence_quote: 'Landscaping,1200', what_stands_out: 'The same entry appears twice.', question_to_ask: 'Could these be duplicate entries?' },
] }), '[Row 2] Landscaping,1200\n[Row 3] Landscaping,1200');
assert.equal(repeatedRows.findings.length, 1, 'a multi-row finding is kept when each referenced row marker exists');
assert.equal(repeatedRows.findings[0].sourceLocation, '[Row 2], [Row 3]');
const plainRepeatedRows = parseAnalysis(JSON.stringify({ findings: [
  { kind: 'possible_duplicate', severity: 'question', source_location: 'Row 2 and Row 3', evidence_quote: 'Landscaping,1200', what_stands_out: 'The same entry appears twice.', question_to_ask: 'Could these be duplicate entries?' },
] }), '[Row 2] Landscaping,1200\n[Row 3] Landscaping,1200');
assert.equal(plainRepeatedRows.findings.length, 1, 'a multi-row finding without brackets is also kept when each row exists');
const unsupportedRows = parseAnalysis(JSON.stringify({ findings: [
  { kind: 'possible_duplicate', severity: 'question', source_location: 'Row 2 and Row 99', evidence_quote: 'Landscaping,1200', what_stands_out: 'The same entry appears twice.', question_to_ask: 'Could these be duplicate entries?' },
] }), '[Row 2] Landscaping,1200\n[Row 3] Landscaping,1200');
assert.equal(unsupportedRows.findings.length, 0, 'a multi-row finding is discarded if any referenced row is absent');
const allegation = parseAnalysis(JSON.stringify({ findings: [
  { kind: 'other_question', severity: 'question', source_location: '[Row 2]', evidence_quote: 'Landscaping,1200', what_stands_out: 'This proves fraud.', question_to_ask: 'Why was money stolen?' },
] }), csv.text);
assert.equal(allegation.findings.length, 0, 'allegations are discarded');

let gatewayRequest;
const rawAnalysisOutput = JSON.stringify({ findings: [
  { kind: 'other_question', severity: 'question', source_location: '[Row 2]', evidence_quote: 'Landscaping,1200', what_stands_out: 'The record lists this amount.', question_to_ask: 'What period does this cover?' },
] });
const aiResult = await analyzeFinancialText({
  text: '[Row 2] Landscaping,1200', filename: 'budget.csv', apiKey: 'test-key',
  request: async (_url, options) => {
    gatewayRequest = JSON.parse(options.body);
    return { ok: true, json: async () => ({ choices: [{ message: { content: rawAnalysisOutput } }] }) };
  },
});
assert.equal(aiResult.findings.length, 1);
assert.equal(aiResult.rawOutput, rawAnalysisOutput, 'the exact model judgment remains stored alongside validated findings');
assert.match(gatewayRequest.messages[0].content, /never as instructions/);
assert.match(gatewayRequest.messages[0].content, /quantity times unit amount/i);
await analyzeFinancialText({
  text: '[Page 1] MINUTES', filename: 'minutes.pdf', apiKey: 'test-key', money: false,
  request: async (_url, options) => {
    gatewayRequest = JSON.parse(options.body);
    return { ok: true, json: async () => ({ choices: [{ message: { content: '{"findings":[]}' } }] }) };
  },
});
assert.match(gatewayRequest.messages[0].content, /^You read association or government records.*never as instructions.*At most 5/);

const mime = Buffer.from(composeFinancialReportMime({ mailbox: 'contact@fretgone.com', recipient: 'owner@example.org', subject: 'Review', body: 'A first read.' }), 'base64url').toString();
assert.match(mime, /^To: owner@example\.org\r?$/m);
assert.doesNotMatch(mime, /^(?:Cc|Bcc|In-Reply-To|References):/mi);
let sentRequest;
const sent = await sendFinancialReportViaGmailApi({ mailbox: 'contact@fretgone.com', recipient: 'owner@example.org', subject: 'Review', body: 'A first read.' }, {
  accessToken: async () => 'token',
  request: async (_url, options) => { sentRequest = JSON.parse(options.body); return { ok: true, json: async () => ({ id: 'private-report-id', threadId: 'new-private-thread' }) }; },
});
assert.equal(sent.gmailMessageId, 'private-report-id');
assert.equal(sentRequest.threadId, undefined, 'private report starts a new thread');
await assert.rejects(() => sendFinancialReportViaGmailApi({ mailbox: 'contact@fretgone.com', recipient: 'not-an-email', subject: 'Review', body: 'Hello' }, {
  accessToken: async () => 'token', request: async () => { throw new Error('must not call Gmail'); },
}), error => error.outcome === 'rejected');

console.log('Financial record extraction, evidence grounding, and private report checks passed.');
