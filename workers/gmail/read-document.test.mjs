/* 要装收信程序自己的依赖才跑得了：cd workers/gmail && npm install && node read-document.test.mjs */
import assert from 'node:assert/strict';
import { createCanvas } from '@napi-rs/canvas';
import ExcelJS from 'exceljs';
import JSZip from 'jszip';
import { PDFDocument, StandardFonts } from 'pdf-lib';
import { readDocument } from './read-document.mjs';

const pdf = await PDFDocument.create();
const font = await pdf.embedFont(StandardFonts.Helvetica);
const typed = pdf.addPage([612, 792]);
typed.drawText('Oak Ridge HOA', { x: 72, y: 720, font, size: 12 });
typed.drawText('2026 Operating Budget with every line item for the coming year', { x: 72, y: 700, font, size: 12 });
/** 一页“扫描件”：一张图，没有可选的字。 */
const scan = async (words) => {
  const c = createCanvas(850, 1100);
  const x = c.getContext('2d');
  x.fillStyle = '#fff'; x.fillRect(0, 0, 850, 1100); x.fillStyle = '#111'; x.font = '28px sans-serif';
  words.forEach((w, i) => x.fillText(w, 80, 120 + i * 50));
  if (words.length) x.fillRect(80, 60, 600, 6);
  const image = await pdf.embedJpg(await c.encode('jpeg', 80));
  pdf.addPage([612, 792]).drawImage(image, { x: 0, y: 0, width: 612, height: 792 });
};
await scan(['INVOICE 1021', 'Roof repair $4,200.00']);
await scan([]);
await scan(['too faint']);
await scan(['over the limit']);
const bytes = Buffer.from(await pdf.save());

let calls = [];
const request = async (_url, init) => {
  const body = JSON.parse(init.body);
  calls.push(body);
  const said = calls.length === 1 ? 'INVOICE 1021\nRoof repair [unreadable] $4,200.00' : '[unreadable]';
  return { ok: true, json: async () => ({ choices: [{ message: { content: said }, finish_reason: 'stop' }], usage: { cost: 0.001 } }) };
};
const d = await readDocument({ filename: 'packet.pdf', bytes, apiKey: 'k', request, scansLeft: 3 });
assert.equal(d.status, 'read');
assert.equal(d.total, 5);
assert.deepEqual(d.blank, [3], '空白页不花钱去读');
assert.equal(calls.length, 2);
assert.match(calls[0].messages[0].content[1].image_url.url, /^data:image\/jpeg;base64,/);
assert.equal(d.pages[0].how, 'text');
assert.match(d.pages[0].text, /Oak Ridge HOA\n2026 Operating Budget/);
assert.deepEqual(d.unread.at(-1), { page: 5, why: 'limit' });
/* 两页是同时读的，谁先回来不一定：一页读到、一页没读到。 */
assert.equal(d.pages.filter((p) => p.how === 'scan').length, 1);
assert.equal(d.pages.find((p) => p.how === 'scan').unclear, 1);
assert.equal(d.unread.filter((u) => u.why === 'unclear').length, 1);
assert.ok(d.usd > 0.0019);

const photo = createCanvas(400, 300);
photo.getContext('2d').fillRect(0, 0, 400, 300);
calls = [];
const p = await readDocument({ filename: 'wrong-name.pdf', bytes: await photo.encode('png'), apiKey: 'k', request });
assert.equal(p.pages[0].page, 1, '看文件开头认格式，不信扩展名');
assert.equal((await readDocument({ filename: 'a.jpg', bytes: await photo.encode('jpeg'), apiKey: 'k', request, scansLeft: 0 })).why, 'limit');

const zip = new JSZip();
zip.file('word/document.xml', '<w:document><w:body><w:p><w:r><w:t>MINUTES of the Board</w:t></w:r></w:p><w:p><w:r><w:t>Smith &amp; Sons approved</w:t></w:r><w:del><w:r><w:delText>gone</w:delText></w:r></w:del></w:p></w:body></w:document>');
assert.equal((await readDocument({ filename: 'm.docx', bytes: await zip.generateAsync({ type: 'nodebuffer' }) })).pages[0].text, 'MINUTES of the Board\nSmith & Sons approved');

const book = new ExcelJS.Workbook();
book.addWorksheet('Ledger').addRow(['Roof LLC', 4200]);
assert.match((await readDocument({ filename: 'l.xlsx', bytes: Buffer.from(await book.xlsx.writeBuffer()) })).pages[0].text, /\[Sheet: Ledger Row 1\] Roof LLC \| 4200/);
assert.equal((await readDocument({ filename: 'big.csv', bytes: Buffer.from('a,1\n'.repeat(40_000)) })).pages[0].cut, true, '太长没读完要记下来');

assert.equal((await readDocument({ filename: 'x.pdf', bytes: Buffer.from('%PDF-1.4 broken') })).why, 'damaged');
assert.equal((await readDocument({ filename: 'x.pdf', bytes: Buffer.alloc(0) })).why, 'empty');
assert.equal((await readDocument({ filename: 'i.heic', bytes: Buffer.from('0000001c6674797068656963', 'hex') })).why, 'heic');
assert.equal((await readDocument({ filename: 'z.zip', bytes: Buffer.from('PK\x03\x04') })).why, 'zip');
await assert.rejects(readDocument({ filename: 'a.png', bytes: await photo.encode('png'), apiKey: 'k', request: async () => ({ ok: false, status: 503, text: async () => '' }) }), /gateway 503/, '网关不通要往外抛，留着重试');
console.log('read document tests passed');
