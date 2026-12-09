// 加州记录个案到了"起诉"这一步：把法院官方表格（SC-100 / SC-107 / SC-104，记录清单太长时加 MC-025）
// 预先填好，作为附件随起诉邮件发给业主（jimmy 2026-12-09"继续干下一步"，选最完整的做法）。
// 表格是 courts.ca.gov 下载的原件（forms/ 目录），带加密但允许填表（权限位 256）；用 pdf.js 按"填表"写增量更新，
// 不解密、不改表格本身，XFA 数据也一起写，Acrobat 和浏览器都能看到填的内容。
// 只填我们确知的事实：HOA 名称、两次书面请求的日期、金额（$500 × 2）、理由、记录清单、明摆着的是/否题。
// 业主自己的姓名、地址、电话、签名、法院、案号、开庭信息一律留空，绝不编。
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';

const FORMS_DIR = new URL('./forms/', import.meta.url);
const FONTS_DIR = fileURLToPath(new URL('./node_modules/pdfjs-dist/standard_fonts/', import.meta.url)).replace(/\\/g, '/');

export const PENALTY_PER_REQUEST = 500;
/** SC-107 第 2a 项那个框大约三行；放不下就写 "See Attachment 2a" 并附 MC-025。 */
const ITEM_2A_MAX = 300;

/** 2026-12-09 → 12/09/2026（加州法院表格的日期写法）。 */
export function usDate(ymd) {
  const m = String(ymd || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return m ? `${m[2]}/${m[3]}/${m[1]}` : '';
}

const money = (n) => n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const SC100 = 'SC-100[0]';
const SC107 = 'SC-107[0]';
const SC104 = 'SC-104[0]';

/** 纯函数：个案 → 每张表格要填的字段。键是表格里的原始字段名；true 表示勾选。 */
export function filingFormValues(c) {
  const hoa = String(c.hoa_name || '').trim();
  const who = hoa || 'The association';
  const d1 = usDate(c.request_sent_on);
  const d2 = usDate(c.final_sent_on);
  const end = usDate(c.final_due);
  const requests = [d1, d2].filter(Boolean);
  const total = PENALTY_PER_REQUEST * requests.length;
  const records = (c.records || []).map((r) => String(r).trim()).filter(Boolean);
  const dates = requests.join(' and ');

  const sc100 = {
    [`${SC100}.Page2[0].List3[0].PlaintiffClaimAmount1[0]`]: money(total),
    [`${SC100}.Page2[0].List3[0].Lia[0].FillField2[0]`]:
      `${who} unreasonably denied my written requests dated ${dates} to inspect and copy association records under Civil Code §5205. I ask for a civil penalty of up to $500 per denied request and costs under Civil Code §5235.`,
    [`${SC100}.Page3[0].List3[0].Lib[0].Date2[0]`]: d1,
    [`${SC100}.Page3[0].List3[0].Lib[0].Date3[0]`]: end,
    [`${SC100}.Page3[0].List3[0].Lic[0].FillField1[0]`]:
      `Civil Code §5235 allows a civil penalty of up to $500 for each written request the association unreasonably denied. I made ${requests.length} written requests (${dates}): ${requests.length} x $500 = $${money(total)}.`,
    // 4. 起诉前要过对方吗：最后通知就是书面要求，是。
    [`${SC100}.Page3[0].List4[0].Item4[0].Checkbox50[0]`]: true,
    // 5a. 被告住在或经营所在地（HOA 就在业主小区）。
    [`${SC100}.Page3[0].List5[0].Lia[0].Checkbox5cb[0]`]: true,
    // 7. 律师费争议：否。8. 告的是政府机关：否。10. 超过 $2,500：否。
    [`${SC100}.Page3[0].List7[0].item7[0].Checkbox60[1]`]: true,
    [`${SC100}.Page3[0].List8[0].item8[0].Checkbox61[1]`]: true,
    [`${SC100}.Page4[0].List10[0].li10[0].Checkbox63[${total > 2500 ? 0 : 1}]`]: true,
  };
  if (hoa) sc100[`${SC100}.Page2[0].List2[0].item2[0].DefendantName1[0]`] = hoa;

  const list = records.length ? records.join('; ') : '';
  const needsAttachment = list.length > ITEM_2A_MAX || records.length > 3;
  const sc107 = {
    [`${SC107}.Page2[0].List1[0].item1[0].CB\\.2\\.0[0]`]: true,
    [`${SC107}.Page2[0].List2[0].Lia[0].CB\\.2\\.3\\.1\\.0[0]`]: true,
    [`${SC107}.Page2[0].List3[0].item3[0].Field10[0]`]:
      `Civil Code §5205 gives members of the association the right to inspect and copy these association records. I asked for them in writing on ${dates}, and the association has not produced them.`,
    [`${SC107}.Page2[0].List4[0].item4[0].Field11[0]`]:
      'This case is about whether the association unreasonably withheld these records (Civil Code §5235). The records show what was withheld and whether withholding it was reasonable.',
  };
  if (list) {
    sc107[`${SC107}.Page2[0].List2[0].Lia[0]._3LineTNR[0]`] = needsAttachment ? 'Copies of the association records listed in Attachment 2a.' : `Copies of these association records: ${list}.`;
    if (needsAttachment) sc107[`${SC107}.Page2[0].List2[0].Lia[0].CB\\.2\\.3\\.1\\.1[0]`] = true;
  }
  if (hoa) {
    sc107[`${SC107}.Page1[0].Caption_sf[0].Defendant[0].Gr3[0].TEXT\\.014[0]`] = hoa;
    sc107[`${SC107}.Page1[0].Title[0].Field1[0]`] = `Custodian of Records, ${hoa}`;
    sc107[`${SC107}.Page2[0].Header[0].TitlePartyName[0].Party2_ft[0]`] = hoa;
  }

  const sc104 = { [`${SC104}.Page1[0].List3[0].Lia[0].Filed_cb[0]`]: true };
  if (hoa) sc104[`${SC104}.Page1[0].List1[0].Lib[0].FullName1[0]`] = hoa;

  const mc025 = needsAttachment ? {
    FillText9: '2a',
    FillText4: `SC-107, item 2a. Records to be produced:\n\n${records.map((r, i) => `${i + 1}. ${r}`).join('\n')}`,
    FillText8: '1',
    FillText7: '1',
  } : null;

  return { sc100, sc107, sc104, mc025 };
}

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
