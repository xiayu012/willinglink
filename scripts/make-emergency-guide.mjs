// 紧急维修功能的一页说明（给董事会看；2026-12-12 jimmy：董事会收到业主的信还是很懵，附一份按美国常见样子写的步骤说明）。
// 改文字后跑 node scripts/make-emergency-guide.mjs，两份拷贝（网站下载、邮件附件）一起更新。
import { writeFile } from 'node:fs/promises';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';

const TITLE = 'Emergency repairs: how it works';
const INTRO = 'FretGone helps your board get repairs started at night, without waiting for a volunteer to pick up the phone. You decide who is called and how much may be spent.';
const SECTIONS = [
  ['Setting it up', [
    '1. An owner or director sends the board a short email with your repair companies and a spending limit.',
    '2. Directors who agree reply APPROVE, using Reply All.',
    '3. When a majority approves, the plan is on. We email the directors a notice to share with owners.',
  ]],
  ['When something breaks', [
    '4. An owner reports it on a web page or by email.',
    '5. Our AI assistant emails, texts and calls your approved company, where we have the number and its consent.',
    '6. The owner is told what was sent. Every director gets a copy.',
    "7. The company's reply is passed on in its own words. If it cannot come, the directors are told.",
  ]],
  ['Staying in control', [
    'Turn it off at any time: a director replies OFF. Turn it back on with ON.',
    'Change the spending limit: a director replies LIMIT and the amount, for example LIMIT 2000.',
    'Every report, message and reply is kept by email as your record.',
  ]],
  ['What it does not do', [
    'It does not pay anyone, sign contracts or decide for the board.',
    'It cannot promise that a company will answer or when it will arrive.',
    'Fire, gas smell or someone hurt: call 911 first.',
  ]],
];

const doc = await PDFDocument.create();
doc.setTitle(TITLE);
doc.setCreationDate(new Date('2026-12-12T00:00:00Z'));
doc.setModificationDate(new Date('2026-12-12T00:00:00Z'));
const page = doc.addPage([612, 792]);
const font = await doc.embedFont(StandardFonts.Helvetica);
const bold = await doc.embedFont(StandardFonts.HelveticaBold);
const ink = rgb(0.08, 0.1, 0.09);
let y = 730;
const write = (text, { f = font, size = 11.5, gap = 5, indent = 0 } = {}) => {
  let line = '';
  const flush = () => { page.drawText(line, { x: 64 + indent, y, size, font: f, color: ink }); y -= size + gap; line = ''; };
  for (const word of text.split(' ')) {
    const next = line ? `${line} ${word}` : word;
    if (line && f.widthOfTextAtSize(next, size) > 484 - indent) flush();
    line = line ? `${line} ${word}` : word;
  }
  flush();
};
write(TITLE, { f: bold, size: 20, gap: 14 });
write(INTRO);
for (const [head, lines] of SECTIONS) {
  y -= 14;
  write(head, { f: bold, size: 13, gap: 8 });
  for (const l of lines) { write(l); y -= 3; }
}
y -= 18;
write('Questions: contact@fretgone.com   fretgone.com', { size: 10.5 });
const bytes = await doc.save();
await writeFile('public/emergency-repairs.pdf', bytes);
await writeFile('workers/gmail/emergency-repairs.pdf', bytes);
console.log('wrote', bytes.length, 'bytes, lowest y', Math.round(y));
