// 加州记录个案到了"起诉"这一步：把法院官方表格（SC-100 / SC-107 / SC-104，记录清单太长时加 MC-025）
// 预先填好，作为附件随起诉邮件发给业主（jimmy 2026-12-09"继续干下一步"，选最完整的做法）。
// 表格是 courts.ca.gov 下载的原件（forms/ 目录），带加密但允许填表（权限位 256）；用 pdf.js 按"填表"写增量更新，
// 不解密、不改表格本身，XFA 数据也一起写，Acrobat 和浏览器都能看到填的内容。
// 只填我们确知的事实：HOA 名称、两次书面请求的日期、金额（$500 × 2）、理由、记录清单、明摆着的是/否题。
// 业主自己的姓名、地址、电话、签名、法院、案号、开庭信息一律留空，绝不编。
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { filingFormValues } from './court-form-values.mjs';
export { filingFormValues, PENALTY_PER_REQUEST, usDate } from './court-form-values.mjs';

const FORMS_DIR = new URL('./forms/', import.meta.url);
const FONTS_DIR = fileURLToPath(new URL('./node_modules/pdfjs-dist/standard_fonts/', import.meta.url)).replace(/\\/g, '/');


/** 往一张（加密、允许填表的）官方表格里填字段，返回新 PDF 字节。字段名对不上就报错，绝不静默漏填。 */
export async function fillForm(bytes, values) {
  const task = getDocument({ data: new Uint8Array(bytes), standardFontDataUrl: FONTS_DIR, isEvalSupported: false, verbosity: 0 });
  const doc = await task.promise;
  try {
    const ids = new Map();
    for (let i = 1; i <= doc.numPages; i++) {
      for (const a of await (await doc.getPage(i)).getAnnotations()) if (a.subtype === 'Widget' && a.fieldName) ids.set(a.fieldName, a.id);
    }
    for (const [name, value] of Object.entries(values)) {
      const id = ids.get(name);
      if (!id) throw new Error(`Form field not found: ${name}`);
      doc.annotationStorage.setValue(id, { value });
    }
    return Buffer.from(await doc.saveDocument());
  } finally {
    await task.destroy();
  }
}

/** 读回一张 PDF 里所有字段的当前值（测试和自检用）。 */
export async function readFormValues(bytes) {
  const task = getDocument({ data: new Uint8Array(bytes), standardFontDataUrl: FONTS_DIR, isEvalSupported: false, verbosity: 0 });
  const doc = await task.promise;
  try {
    const out = {};
    for (let i = 1; i <= doc.numPages; i++) {
      for (const a of await (await doc.getPage(i)).getAnnotations()) if (a.subtype === 'Widget' && a.fieldName) out[a.fieldName] = a.fieldValue;
    }
    return out;
  } finally {
    await task.destroy();
  }
}

const form = (name) => readFile(new URL(name, FORMS_DIR));

/** 起诉邮件的附件：已填好的 SC-100、SC-107（必要时加 MC-025）、SC-104，外加空白 FW-001。 */
export async function filingAttachments(c) {
  const v = filingFormValues(c);
  const files = [
    { filename: 'SC-100-claim.pdf', bytes: await fillForm(await form('sc100.pdf'), v.sc100) },
    { filename: 'SC-107-subpoena.pdf', bytes: await fillForm(await form('sc107.pdf'), v.sc107) },
  ];
  if (v.mc025) files.push({ filename: 'MC-025-attachment-2a.pdf', bytes: await fillForm(await form('mc025.pdf'), v.mc025) });
  files.push({ filename: 'SC-104-proof-of-service.pdf', bytes: await fillForm(await form('sc104.pdf'), v.sc104) });
  files.push({ filename: 'FW-001-fee-waiver.pdf', bytes: await form('fw001.pdf') });
  return files.map((f) => ({ ...f, contentType: 'application/pdf' }));
}
