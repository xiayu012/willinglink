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
    'FretGone',
  ].join('\n');
}
