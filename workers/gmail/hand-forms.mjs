// 邮件来的人也拿到填好的表（2026-12-27）：网页上 fill_form 给的 CourtForm 是在用户浏览器里画的（app/court-forms.tsx），
// 邮件里没有浏览器，所以同一份“哪一格写什么”在收信程序里填进官方原件，作为附件寄回给他本人。只寄给他，从不向任何机构递交。
// 镜像只打包 workers/gmail，看不到 public/forms：forms/ 里有的（加州查账那几张）直接读，别的从网站取同一份原件，不在仓库里存第二份。
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { markOpen } from './form-marks.mjs';

const SITE = 'https://fretgone.com';
const FONTS_DIR = fileURLToPath(new URL('./node_modules/pdfjs-dist/standard_fonts/', import.meta.url)).replace(/\\/g, '/');
const FILE = /^(?:harassment\/)?[a-z0-9-]+\.pdf$/;
/** gmail-send.mjs 一封最多带 10 个附件。 */
const MOST = 10;

/** 和网页同一个规矩：加州的表只写文件名，别处的带上文件夹。 */
const pathOf = (file) => (file.includes('/') ? file : `ca/${file}`);

export async function loadForm(file, request = fetch) {
  if (!FILE.test(file)) throw new Error(`Bad form file: ${file}`);
  if (!file.includes('/')) {
    const local = await readFile(new URL(`./forms/${file}`, import.meta.url)).catch(() => null);
    if (local) return local;
  }
  const res = await request(`${SITE}/forms/${pathOf(file)}`, { signal: AbortSignal.timeout(60_000) });
  if (!res.ok) throw new Error(`Form not available: ${file} (${res.status})`);
  return Buffer.from(await res.arrayBuffer());
}

/** 往官方原件里写。有的表同一格出现好几次（每页页头的名字），每一处都要写（和 app/court-forms.tsx 一样）。 */
export async function fill(bytes, values, open = []) {
  const task = getDocument({ data: new Uint8Array(bytes), standardFontDataUrl: FONTS_DIR, isEvalSupported: false, verbosity: 0 });
  try {
    const doc = await task.promise;
    const ids = new Map(), spots = [], blank = new Set(open);
    for (let i = 1; i <= doc.numPages; i++) {
      for (const a of await (await doc.getPage(i)).getAnnotations()) {
        if (a.subtype !== 'Widget' || !a.fieldName) continue;
        ids.set(a.fieldName, [...(ids.get(a.fieldName) ?? []), a.id]);
        if (blank.has(a.fieldName)) spots.push({ page: i - 1, rect: a.rect });
      }
    }
    for (const [name, value] of Object.entries(values)) {
      const all = ids.get(name);
      if (!all) throw new Error(`Form field not found: ${name}`);
      for (const id of all) doc.annotationStorage.setValue(id, { value });
    }
    markOpen(doc, spots);
    return Buffer.from(await doc.saveDocument());
  } finally {
    await task.destroy();
  }
}

/** 附件名只能用安全字符（gmail-send.mjs）。 */
const safe = (name, used) => {
  const stem = String(name).replace(/\.pdf$/i, '').replace(/[^A-Za-z0-9._-]+/g, '-').replace(/^[^A-Za-z0-9]+|-+$/g, '').slice(0, 80) || 'form';
  let out = stem;
  for (let n = 2; used.has(out.toLowerCase()); n++) out = `${stem}-${n}`;
  used.add(out.toLowerCase());
  return out;
};

/** 网页上的话说的是按钮，邮件里说附件。 */
const inMail = (todo) => String(todo || '').replace(/print your statement with the button below and attach it/i, 'print the attached statement and attach it to the form');

/**
 * forms 是 fill_form 给的 CourtForm[]。回 { attachments, note }：attachments 直接交给 send(收信人, 信, attachments)，
 * note 接在回信正文后面（每张表他还要自己做什么；没填成的照实说，给原件地址）。没有表就是空的。
 */
export async function formAttachments(forms, { load = loadForm } = {}) {
  const attachments = [], lines = [], missed = [], used = new Set();
  for (const f of Array.isArray(forms) ? forms : []) {
    const link = `${f.title}: ${SITE}/forms/${pathOf(String(f.file))}`;
    const extra = f.attach ? 2 : 1;
    if (attachments.length + extra > MOST) { missed.push(link); continue; }
    try {
      const bytes = await fill(await load(f.file), f.values ?? {}, f.open);
      const stem = safe(f.name || f.file, used);
      attachments.push({ filename: `${stem}.pdf`, contentType: 'application/pdf', bytes });
      if (f.attach) attachments.push({ filename: `${stem}-statement.txt`, contentType: 'text/plain', bytes: Buffer.from(f.attach, 'utf8') });
      lines.push(`- ${stem}.pdf (${f.title})${f.todo ? `: ${inMail(f.todo)}` : ''}`);
    } catch (e) {
      console.error('form not filled:', f.file, e.message);
      missed.push(link);
    }
  }
  const note = [
    ...(lines.length ? ['Attached are the official forms with what you told us written in, done on our server so we could email them to you. Read every box and correct anything that is not exactly right. We do not sign, date, swear or file anything for you.', ...(forms.some((f) => f.open?.length) ? ['The boxes still empty are marked yellow. Fill them in before you sign, or reply with what goes there and we send the forms again.'] : []), '', ...lines] : []),
    ...(missed.length ? [...(lines.length ? [''] : []), 'We could not fill these in for this email. The blank official forms are here:', ...missed] : []),
  ].join('\n');
  return { attachments, note };
}
