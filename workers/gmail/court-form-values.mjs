// 加州小额诉讼那几张表里每一格写什么：只有文字，不碰文件和 pdfjs，网站和收信程序都能引（2026-12-27 从 court-forms.mjs 拆出，网站打包不了那边）。
export const PENALTY_PER_REQUEST = 500;
/** SC-107 第 2a 项那个框大约三行；放不下就写 "See Attachment 2a" 并附 MC-025。 */
const ITEM_2A_MAX = 300;

/** 2026-12-09 → 12/09/2026（加州法院表格的日期写法）。 */
export function usDate(ymd) {
  if (/^\[~\w+~\]$/.test(ymd || '')) return ymd; // 还不知道的日子占位的记号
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
