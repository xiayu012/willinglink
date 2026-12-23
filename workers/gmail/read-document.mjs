/* 把收回来的一份材料一页一页读成文字（2026-12-23）。jimmy：“初步阅读……把自己自认为阅读的不到位的地方，就继续告诉这个用户”。
所以每一页都记下是怎么读到的、哪些页没读到、为什么；报告照实说，不装作全读了。
有文字的 PDF 直接取字；扫描页画成图，和用户自己传照片走同一个抄写（read-files.mjs，提示词一字没动，模型用更强的那个），一页一次，所以页码是代码给的。
注释不用 // 开头：// 会收给网站 AI 读。 */
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { createCanvas } from '@napi-rs/canvas';
import JSZip from 'jszip';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { extractFinancialAttachment, zipExpansionAllowed } from './financial-records.mjs';
import { copyFile } from './read-files.mjs';
import { READING } from './received-records.mjs';

/* 扫描件和照片用更强的看图模型（jimmy 2026-12-23“都按建议”）。 */
const READ_MODEL = () => process.env.FRETGONE_READ_MODEL?.trim() || 'openai/gpt-6.1-sol';
const asset = (dir) => fileURLToPath(new URL(`${dir}/`, new URL('../../', import.meta.resolve('pdfjs-dist/legacy/build/pdf.mjs'))));
const PDF_ASSETS = { wasmUrl: asset('wasm'), standardFontDataUrl: asset('standard_fonts'), cMapUrl: asset('cmaps'), cMapPacked: true, iccUrl: asset('iccs') };
/** 少于这么多字的页当扫描页：扫描件上常只有一行传真抬头或页码是真文字。 */
const THIN_PAGE = 60;
const SCAN_WIDTH = 1600;
const AT_ONCE = 4;

const none = (status, why) => ({ status, why, pages: [], total: 0, unread: [], blank: [], usd: 0 });

async function pageText(page) {
  const { items } = await page.getTextContent();
  return items.map((i) => (typeof i.str === 'string' ? i.str + (i.hasEOL ? '\n' : ' ') : '')).join('').replace(/[ \t]+/g, ' ').replace(/ ?\n ?/g, '\n').trim();
}

/** 画成图。整页几乎一个颜色就是空白页，不送去读。 */
async function pageImage(page) {
  const natural = page.getViewport({ scale: 1 });
  /* 特别长或特别宽的页（图纸、收据）也压在 1600×2400 以内，别把内存撑爆。 */
  const viewport = page.getViewport({ scale: Math.min(SCAN_WIDTH / natural.width, 2400 / natural.height) });
  const canvas = createCanvas(Math.max(1, Math.ceil(viewport.width)), Math.max(1, Math.ceil(viewport.height)));
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  await page.render({ canvas, canvasContext: ctx, viewport }).promise;
  const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
  let ink = 0;
  let seen = 0;
  for (let i = 0; i < data.length; i += 4 * 7) { seen++; if (data[i] + data[i + 1] + data[i + 2] < 600) ink++; }
  return { blank: ink / seen < 0.0003, jpeg: ink / seen < 0.0003 ? null : await canvas.encode('jpeg', 85) };
}

/** 抄下来的字里有多少读不清。没抄到字算没读到。 */
function copied(got) {
  const text = String(got.text || '').trim();
  const real = text.replace(/\[unreadable\]/gi, '').replace(/\s+/g, ' ').trim();
  return { text, how: 'scan', unclear: (text.match(/\[unreadable\]/gi) || []).length, cut: !!got.cut, ok: real.length >= 12 };
}

async function readPdf(bytes, { scansLeft, copy }) {
  if (bytes.subarray(0, 1024).indexOf('%PDF-') < 0) return none('failed', 'damaged');
  const task = getDocument({ data: new Uint8Array(bytes), useSystemFonts: true, isEvalSupported: false, verbosity: 0, ...PDF_ASSETS });
  let doc;
  try { doc = await task.promise; } catch (e) {
    await task.destroy().catch(() => {});
    return none('failed', e?.name === 'PasswordException' ? 'password' : 'damaged');
  }
  const out = { status: 'read', why: null, pages: [], total: doc.numPages, unread: [], blank: [], usd: 0 };
  try {
    const scans = [];
    for (let n = 1; n <= doc.numPages; n++) {
      if (n > READING.maxTextPages) { out.unread.push({ page: n, why: 'limit' }); continue; }
      const text = await pageText(await doc.getPage(n)).catch(() => '');
      if (text.replace(/\s/g, '').length >= THIN_PAGE) out.pages.push({ page: n, text, how: 'text', unclear: 0, cut: false });
      else scans.push({ n, text });
    }
    let left = scansLeft;
    const work = [];
    for (const s of scans) {
      if (left <= 0) { out.unread.push({ page: s.n, why: 'limit' }); continue; }
      left--;
      work.push(s);
    }
    const one = async ({ n, text }) => {
      const page = await doc.getPage(n);
      const image = await pageImage(page).catch((e) => { console.error('page not drawn:', n, e.message); return null; });
      page.cleanup();
      if (image?.blank && !text) { out.blank.push(n); return; }
      if (!image?.jpeg) { if (text) out.pages.push({ page: n, text, how: 'text', unclear: 0, cut: false }); else out.unread.push({ page: n, why: 'unclear' }); return; }
      const got = await copy({ name: `page-${n}.jpg`, type: 'image/jpeg', data: image.jpeg.toString('base64') });
      out.usd += got.usd || 0;
      const c = copied(got);
      if (c.ok) out.pages.push({ page: n, text: c.text, how: 'scan', unclear: c.unclear, cut: c.cut });
      else if (text) out.pages.push({ page: n, text, how: 'text', unclear: 0, cut: false });
      else out.unread.push({ page: n, why: 'unclear' });
    };
    await Promise.all(Array.from({ length: AT_ONCE }, async () => { for (let s = work.shift(); s; s = work.shift()) await one(s); }));
  } finally { await task.destroy().catch(() => {}); }
  out.pages.sort((a, b) => a.page - b.page);
  out.unread.sort((a, b) => a.page - b.page);
  out.blank.sort((a, b) => a - b);
  if (!out.pages.length) Object.assign(out, { status: 'failed', why: out.unread.length ? 'unclear' : 'empty' });
  return out;
}

const ENTITY = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
async function readDocx(bytes) {
  if (!zipExpansionAllowed(bytes)) return none('failed', 'damaged');
  const xml = await (await JSZip.loadAsync(bytes)).file('word/document.xml')?.async('string');
  const text = String(xml || '').replace(/<w:tab\b[^>]*\/>/g, '\t').replace(/<w:br\b[^>]*\/>|<\/w:p>/g, '\n').replace(/<\/w:tc>/g, ' | ')
    .replace(/<w:del\b[\s\S]*?<\/w:del>/g, '').replace(/<[^>]+>/g, '')
    .replace(/&(?:#(\d+)|#x([0-9a-f]+)|(\w+));/gi, (m, d, h, w) => (d ? String.fromCodePoint(Number(d)) : h ? String.fromCodePoint(parseInt(h, 16)) : ENTITY[w] ?? m)).replace(/\n{3,}/g, '\n\n').trim();
  return text ? whole(text) : none('failed', 'empty');
}

/** 没有页码的文件（表格、Word、纯文本）：整份算一段，过长的后半没读到，照实记。 */
function whole(text, cut = false) {
  const kept = text.slice(0, READING.maxChars);
  return { status: 'read', why: null, pages: [{ page: 0, text: kept, how: 'text', unclear: 0, cut: cut || kept.length < text.length }], total: 0, unread: [], blank: [], usd: 0 };
}

const kindOf = (name, mime, bytes) => {
  const start = bytes.subarray(0, 12);
  if (bytes.subarray(0, 1024).indexOf('%PDF-') >= 0) return 'pdf';
  if (start[0] === 0xff && start[1] === 0xd8) return 'image/jpeg';
  if (start.subarray(0, 4).toString('hex') === '89504e47') return 'image/png';
  if (start.subarray(0, 4).toString('latin1') === 'GIF8') return 'image/gif';
  if (start.subarray(0, 4).toString('latin1') === 'RIFF' && start.subarray(8, 12).toString('latin1') === 'WEBP') return 'image/webp';
  if (/ftyp(heic|heix|mif1|msf1|hevc)/.test(start.toString('latin1'))) return 'heic';
  if (/\.xlsx$/.test(name)) return 'xlsx';
  if (/\.docx$/.test(name)) return 'docx';
  if (/\.zip$/.test(name)) return 'zip';
  if (/\.csv$/.test(name) || mime === 'text/csv') return 'csv';
  if (/\.(txt|md)$/.test(name) || mime === 'text/plain') return 'txt';
  return /\.pdf$/.test(name) || mime === 'application/pdf' ? 'pdf' : 'other';
};

/**
 * 读一份材料。格式看文件开头，不信扩展名。scansLeft：这封信还能读几页扫描件。
 * @returns {Promise<{ status: 'read'|'failed', why: string|null, pages: {page:number,text:string,how:string,unclear:number,cut:boolean}[], total: number, unread: {page:number,why:string}[], blank: number[], usd: number, sha256: string }>}
 */
export async function readDocument({ filename = '', mimeType = '', bytes, apiKey, request = fetch, scansLeft = READING.maxScannedPages }) {
  const sha256 = createHash('sha256').update(bytes).digest('hex');
  const name = String(filename).toLowerCase();
  const mime = String(mimeType).toLowerCase().split(';')[0].trim();
  const kind = kindOf(name, mime, bytes);
  const copy = async (file) => {
    if (!apiKey) throw new Error('missing_ai_gateway_key');
    return copyFile(file, { apiKey, request, model: READ_MODEL() });
  };
  const read = async () => {
    if (!bytes.length) return none('failed', 'empty');
    if (kind === 'pdf') return readPdf(bytes, { scansLeft, copy });
    if (kind.startsWith('image/')) {
      if (scansLeft <= 0) return { ...none('failed', 'limit'), total: 1 };
      const got = await copy({ name, type: kind, data: bytes.toString('base64') });
      const c = copied(got);
      return c.ok
        ? { status: 'read', why: null, pages: [{ page: 1, text: c.text, how: 'scan', unclear: c.unclear, cut: c.cut }], total: 1, unread: [], blank: [], usd: got.usd || 0 }
        : { ...none('failed', 'unclear'), total: 1, usd: got.usd || 0 };
    }
    if (kind === 'docx') return readDocx(bytes);
    if (kind === 'txt') return whole(new TextDecoder().decode(bytes));
    if (kind === 'csv' || kind === 'xlsx') {
      const got = await extractFinancialAttachment({ filename: `x.${kind}`, mimeType: '', base64url: bytes.toString('base64url'), maxChars: READING.maxChars });
      return got.status === 'ok' ? whole(got.text, got.cut) : none('failed', got.errorCode === 'empty_spreadsheet' ? 'empty' : 'damaged');
    }
    return none('failed', kind === 'heic' || kind === 'zip' ? kind : 'type');
  };
  /* 网关暂时不通时往外抛，由收信程序重试；文件本身坏了才算读不了。 */
  const out = await read().catch((e) => {
    if (/^gateway |missing_ai_gateway_key|timeout|aborted|fetch failed/i.test(`${e?.message} ${e?.name}`)) throw e;
    console.error('document not read:', e?.message);
    return none('failed', 'damaged');
  });
  return { ...out, sha256 };
}
