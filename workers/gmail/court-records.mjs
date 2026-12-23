// 加州"靠法院让 HOA 交出记录"：业主从首页浮层发来带 [FG-CR-xxxx] 的邮件，
// 收信程序回一封完整的材料包（给 HOA 的书面申请、期限、最后通知、SC-100 和 SC-107 怎么填）。
// 全部是确定性模板，只填业主自己写的内容，不调模型、不替业主给 HOA 发信（jimmy 2026-12-09）。
// 法条已核对：Civil Code §5205（申请方式）、§5210（10 个工作日 / 30 天）、§5235（每次最高 $500，可走小额）。

const TAG = /\[FG-CR-([a-z0-9]{6,12})\]/i;

export function courtRecordsReference(subject) {
  return String(subject || '').match(TAG)?.[1]?.toLowerCase() || null;
}

// 只认首页草稿的原始主题；业主回复材料包（"Re: Your California records packet [FG-CR-…]"）
// 不能再触发一份材料包，否则每回一次信就收到一封重复的长邮件。
export function isCaliforniaCourtRecords(subject, body) {
  const s = String(subject || '').trim();
  return Boolean(courtRecordsReference(s))
    && /^court-backed hoa records request\b/i.test(s)
    && /california/i.test(`${s}\n${String(body || '').slice(0, 400)}`);
}

// 只取业主在模板里填的部分；没填就用通用措辞，绝不编。
export function parseCourtRecordsBody(body) {
  const text = String(body || '').replace(/\r\n?/g, '\n');
  const block = text.match(/Records I want[^\n]*\n([\s\S]*?)(?:\n\s*\n|\nHOA name:)/i)?.[1] || '';
  const records = block.split('\n').map(line => line.replace(/^\s*[-*•\d.)]+\s*/, '').trim())
    .filter(line => line && line.length <= 300).slice(0, 20);
  const field = (label) => {
    const value = text.match(new RegExp(`^\\s*${label}:[ \\t]*(.*)$`, 'im'))?.[1]?.trim() || '';
    return value.length > 200 ? '' : value;
  };
  return { records, hoaName: field('HOA name'), firstAsked: field('Date I first asked the HOA in writing[^:]*') };
}

export function addBusinessDays(date, days) {
  const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  while (days > 0) {
    d.setUTCDate(d.getUTCDate() + 1);
    const w = d.getUTCDay();
    if (w !== 0 && w !== 6) days--;
  }
  return d;
}
const day = (d) => d.toISOString().slice(0, 10);

const FORMS = [
  'SC-100 (start the case): https://www.courts.ca.gov/documents/sc100.pdf',
  'SC-104 (proof of service): https://www.courts.ca.gov/documents/sc104.pdf',
  'SC-107 (subpoena for records): https://www.courts.ca.gov/documents/sc107.pdf',
  'FW-001 (fee waiver): https://www.courts.ca.gov/documents/fw001.pdf',
  'Court self-help on subpoenas: https://selfhelp.courts.ca.gov/small-claims/trial/supoenas',
  "Find your HOA's agent for service: https://bizfileonline.sos.ca.gov/search/business",
];

export function buildCaliforniaPacket({ records, hoaName, firstAsked }, now = new Date()) {
  const hoa = hoaName || '[HOA name]';
  const list = records.length ? records.map(r => `- ${r}`).join('\n') : '- [the records you want, one per line]';
  const due10 = day(addBusinessDays(now, 10));
  const due30 = day(new Date(now.getTime() + 30 * 864e5));
  return [
    'Here is your California packet. Follow it in order. Every step uses your own words and official court forms.',
    '',
    'STEP 1. Send this written request to your HOA (from your own email, and keep a copy):',
    '',
    '---',
    `To the Board of Directors, ${hoa}`,
    '',
    'Under California Civil Code §5205, I request copies of the following association records. Please send electronic copies to this email address, or tell me the direct cost of copying and mailing before you copy them.',
    '',
    list,
    '',
    'Records from the current fiscal year are due within 10 business days, and records from the two prior fiscal years within 30 calendar days (Civil Code §5210).',
    '',
    'Thank you,',
    '[Your name, address, and unit]',
    '---',
    '',
    firstAsked ? `You said you first asked in writing on ${firstAsked}. That request counts too; keep proof of it.` : 'Each separate written request counts on its own later, so keep proof of the date each one was delivered.',
    '',
    `STEP 2. Wait. If you send it today, current-year records are due by ${due10} and older records by ${due30}. (Court holidays can add a day or two.)`,
    '',
    'STEP 3. If nothing arrives, send one final notice:',
    '',
    '---',
    `To the Board of Directors, ${hoa}`,
    '',
    'You have not provided the records I requested in writing on [date(s)]. If I do not receive them within 10 days, I will file in small claims court under Civil Code §5235, which allows a civil penalty of up to $500 for each denied written request, plus costs.',
    '---',
    '',
    'STEP 4. File in small claims court with form SC-100.',
    `- Defendant: ${hoa}. Serve its agent for service of process (look it up on the Secretary of State site below).`,
    '- Amount: $500 times the number of written requests the HOA ignored or refused.',
    `- Why: "${hoa} unreasonably denied my written requests dated [dates] to inspect and copy association records under Civil Code §5205. I ask for a civil penalty of up to $500 per denied request and costs under Civil Code §5235."`,
    '- Filing fee is usually $30 to $75. If money is tight, file FW-001 to ask for a waiver.',
    '- After the HOA is served, file SC-104 (proof of service).',
    '',
    'STEP 5. Subpoena the records with form SC-107.',
    '- Ask the clerk to issue it after you file. Fill in pages 1 and 2 for documents only.',
    '- Records to list:',
    list,
    '- Serve it in person on whoever holds the records (the HOA or its management company). Anyone 18 or older can serve it, including you. Mail does not count.',
    '- Witnesses can ask for $35 a day plus 20 cents a mile, so be ready to pay that.',
    '',
    'STEP 6. At the hearing, bring your requests, proof of delivery, the final notice, and a one-page timeline.',
    '',
    'Official forms:',
    ...FORMS.map(f => `- ${f}`),
    '',
    'Your county also has a free small claims advisor. This is general information, not legal advice.',
    '',
    'When you have sent the STEP 1 request, reply SENT (add the date if it was not today, like SENT 2026-12-10). If nothing arrives, we will email you the day after the deadline with your final notice ready to send. Reply GOT THEM any time the records arrive.',
    '',
    'FretGone',
  ].join('\n');
}

// ---- 个案往下推：业主回信 + 到期提醒（jimmy 2026-12-09"继续干下一步"）----

/** 加州日历上的"今天"（YYYY-MM-DD）。 */
export function californiaToday(now = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Los_Angeles', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
}
const asDate = (ymd) => new Date(`${ymd}T00:00:00Z`);
const addDays = (ymd, n) => day(new Date(asDate(ymd).getTime() + n * 864e5));

/** 只看回信第一行有字的内容：SENT [日期] 或 GOT THEM。别的都不算（不猜）。 */
export function parseCaseReply(text, today) {
  const first = String(text || '').split('\n').map(l => l.trim()).find(Boolean) || '';
  if (/^(got them|got it|received|records (came|arrived))\b/i.test(first)) return { kind: 'got' };
  const m = first.match(/^sent\b[\s:,-]*(.*)$/i);
  if (!m) return null;
  const rest = m[1].trim();
  let date = today;
  const iso = rest.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  const us = rest.match(/^(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?/);
  if (iso) date = `${iso[1]}-${iso[2].padStart(2, '0')}-${iso[3].padStart(2, '0')}`;
  else if (us) {
    const y = us[3] ? (us[3].length === 2 ? `20${us[3]}` : us[3]) : today.slice(0, 4);
    date = `${y}-${us[1].padStart(2, '0')}-${us[2].padStart(2, '0')}`;
  }
  const d = asDate(date);
  if (Number.isNaN(d.getTime()) || day(d) !== date) return { kind: 'bad_date' };
  if (date > today) return { kind: 'bad_date' };
  return { kind: 'sent', date };
}

export function caseDeadlines(sentOn) {
  return { due10: day(addBusinessDays(asDate(sentOn), 10)), due30: addDays(sentOn, 30) };
}

const subjectFor = (ref, what) => `${what} [FG-CR-${ref}]`;

export function sentAckEmail(ref, { sentOn, due10, due30 }) {
  return {
    subject: subjectFor(ref, 'Noted: your HOA records request'),
    body: [
      `Noted. You sent your request on ${sentOn}.`,
      '',
      `Current-year records are due by ${due10}. Older records are due by ${due30}.`,
      `If nothing arrives by ${due10}, we will email you the next day with your final notice ready to send.`,
      '',
      'Reply GOT THEM any time the records arrive.',
      '',
      'FretGone',
    ].join('\n'),
  };
}

export function gotThemEmail(ref) {
  return { subject: subjectFor(ref, 'Closed: your HOA records request'), body: 'Good. We closed this request and will not email you about it again.\n\nFretGone' };
}

export function badDateEmail(ref) {
  return { subject: subjectFor(ref, 'Which date did you send it?'), body: 'We could not read that date. Reply SENT with the date you sent the request, like SENT 2026-12-10. Leave the date off if it was today.\n\nFretGone' };
}

/** 10 个工作日过了：最后通知（已填日期），10 天后我们再发起诉材料。 */
/* every：打开“问问每一户”的链接，由收信程序给（这个文件网页也用，不能引 node:crypto）。 */
export function finalNoticeEmail(ref, c, today, every = '') {
  const hoa = c.hoa_name || '[HOA name]';
  const finalDue = addDays(today, 10);
  return {
    finalDue,
    subject: subjectFor(ref, 'Deadline passed: send your final notice'),
    body: [
      `Your HOA's deadline was ${c.due10}. If the records came, reply GOT THEM and we will stop.`,
      '',
      'If not, send this to your HOA today, from your own email, and keep a copy:',
      '',
      '---',
      `To the Board of Directors, ${hoa}`,
      '',
      `You have not provided the records I requested in writing on ${c.request_sent_on}. If I do not receive them by ${finalDue}, I will file in small claims court under Civil Code §5235, which allows a civil penalty of up to $500 for each denied written request, plus costs.`,
      '---',
      '',
      `If nothing arrives by ${finalDue}, we will email you the next day with what to file.`,
      ...(every ? ['', 'If the other owners should know too, this page says what you asked for and that no answer has come. Each home answers on its own page, and the board can see the count. Nothing goes out until you send it:', every] : []),
      '',
      'FretGone',
    ].join('\n'),
  };
}

/** 起诉邮件附件的一两句用法：这是什么、业主还要自己填什么。键是 court-forms.mjs 里的文件名。 */
const FILE_HOWTO = {
  'SC-100-claim.pdf': 'SC-100-claim.pdf: your claim. We filled in the HOA, the amount, why, and the yes/no answers we know. You add your name, address and phone, the HOA\'s street address and agent for service, the court and item 9, then sign page 4.',
  'SC-107-subpoena.pdf': 'SC-107-subpoena.pdf: makes the HOA bring the records. We filled in the records and why you need them. You add your name and phone, then sign page 2. The clerk fills in the hearing date and issues it.',
  'MC-025-attachment-2a.pdf': 'MC-025-attachment-2a.pdf: the rest of your records list for SC-107. Staple it behind SC-107 and add the case number once you have it.',
  'SC-104-proof-of-service.pdf': 'SC-104-proof-of-service.pdf: for whoever serves the HOA with your claim (not you). They fill in page 2 and sign it, then you file it.',
  'FW-001-fee-waiver.pdf': 'FW-001-fee-waiver.pdf: blank. Only if you want the court to waive the filing fee.',
};

/** 最后通知也过期：起诉材料（SC-100 原因已填好、SC-107 记录清单）；files 是随信附上的已填表格文件名。 */
export function filingEmail(ref, c, files = []) {
  const hoa = c.hoa_name || '[HOA name]';
  const list = (c.records || []).length ? c.records.map(r => `- ${r}`).join('\n') : '- [the records you want]';
  const attached = files.filter((f) => FILE_HOWTO[f]);
  return {
    subject: subjectFor(ref, 'Time to file in small claims court'),
    body: [
      `Your final notice ran out on ${c.final_due}. If the records came, reply GOT THEM and we will stop.`,
      '',
      'If not, file now. Take this to your county small claims clerk (most counties also take e-filing):',
      '',
      ...(attached.length ? [
        'The court forms are attached, already filled in with what we know. Check every filled-in line is true before you sign:',
        ...attached.map((f) => `- ${FILE_HOWTO[f]}`),
        '',
        'Details for each form:',
        '',
      ] : []),
      'SC-100 (start the case)',
      `- Defendant: ${hoa}. Serve its agent for service of process (search the HOA's name on the Secretary of State site below).`,
      '- Amount: $500 for each written request it ignored. Count both your request and your final notice if each one asked for the records.',
      `- Why: "${hoa} unreasonably denied my written requests dated ${c.request_sent_on} and ${c.final_sent_on} to inspect and copy association records under Civil Code §5205. I ask for a civil penalty of up to $500 per denied request and costs under Civil Code §5235."`,
      '- The form asks whether you asked the HOA to pay before filing. Your final notice warned it about the $500 penalty; say so, with the date.',
      '- Filing fee is usually $30 to $75. If money is tight, file FW-001 to ask for a waiver.',
      '',
      'SC-107 (make them bring the records)',
      '- Ask the clerk to issue it when you file. Fill in pages 1 and 2. Records to list:',
      list,
      '- Serve it in person on whoever holds the records (the HOA or its management company). Anyone 18 or older can serve it, including you. Mail does not count.',
      '',
      'After the HOA is served, file SC-104 (proof of service). At the hearing, bring your request, final notice, proof of delivery, and this timeline:',
      `- ${c.request_sent_on}: written request sent`,
      `- ${c.due10}: deadline passed (Civil Code §5210)`,
      `- ${c.final_sent_on}: final notice sent`,
      `- ${c.final_due}: final notice ran out`,
      '',
      'Official forms:',
      ...FORMS.map(f => `- ${f}`),
      '',
      'This is general information, not legal advice. Your county has a free small claims advisor.',
      '',
      'FretGone',
    ].join('\n'),
  };
}
