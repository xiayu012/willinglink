// 邻居用邮件交来的签字表格（2026-12-23，选举委托票）：照片或 PDF 扫描件，只认真的图片和 PDF（看文件开头，不信扩展名）。
// 小于 20KB 的图多半是邮件签名里的小标志，跳过。总共不超过 15MB，最多 5 个。
const TYPES = [
  { ext: 'pdf', contentType: 'application/pdf', ok: (b) => b.subarray(0, 5).toString('latin1') === '%PDF-' },
  { ext: 'jpg', contentType: 'image/jpeg', ok: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  { ext: 'png', contentType: 'image/png', ok: (b) => b.subarray(0, 4).toString('hex') === '89504e47' },
  { ext: 'heic', contentType: 'image/heic', ok: (b) => /^ftyp(heic|heix|mif1|msf1)/.test(b.subarray(4, 12).toString('latin1')) },
];
const MAX_TOTAL = 15 * 1024 * 1024;
const MIN_IMAGE = 20 * 1024;

export async function loadSignedForms(parts, download) {
  const out = [];
  let total = 0;
  for (const p of (parts || []).filter((x) => /^image\/|pdf|octet-stream/.test(x.mimeType) && Number(x.declaredSize || 0) <= MAX_TOTAL).slice(0, 8)) {
    const bytes = Buffer.from(String(p.inlineData || (await download(p.attachmentId)) || ''), 'base64url');
    const type = TYPES.find((t) => t.ok(bytes));
    if (!type || (type.ext !== 'pdf' && bytes.length < MIN_IMAGE) || total + bytes.length > MAX_TOTAL) continue;
    total += bytes.length;
    out.push({ filename: `signed-proxy-${out.length + 1}.${type.ext}`, contentType: type.contentType, bytes });
    if (out.length === 5) break;
  }
  return out;
}
