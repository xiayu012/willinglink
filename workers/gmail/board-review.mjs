// 董事会定期财务审查：董事会把法定审查材料作为附件发到 contact@fretgone.com，
// 我们逐项对照本州清单，回复哪些齐了、哪些缺了；齐了就平实陈述已履行该项义务。
//
// 法条（2026-12-08 打开原文核对）：
// - 加州 Civ. Code 5500：董事会每月审查 (a)-(f) 六项。
// - 内华达 NRS 116.31083(7)：至少每季度（且不超过 100 天）在董事会会议上审查 (a)-(f) 六项。
// 其它州没找到同类定期审查法条：只报告收到并核对了什么，不说"已满足法律"。
// 识别靠文件名和提取文本里的关键词（确定性，不调模型）；认不出的文件如实说认不出。

const CA_ITEMS = [
  { id: 'op_recon', label: 'Reconciliation of the operating account(s)', cite: '5500(a)' },
  { id: 'res_recon', label: 'Reconciliation of the reserve account(s)', cite: '5500(b)' },
  { id: 'budget', label: "Current year's actual operating revenues and expenses compared to budget", cite: '5500(c)' },
  { id: 'bank', label: 'Latest statements from the financial institutions for the operating and reserve accounts', cite: '5500(d)' },
  { id: 'income', label: 'Income and expense statement for the operating and reserve accounts', cite: '5500(e)' },
  { id: 'register', label: 'Check register, monthly general ledger, and delinquent assessment receivable reports', cite: '5500(f)' },
];
const NV_ITEMS = [
  { id: 'ytd', label: 'Current year-to-date financial statement', cite: '116.31083(7)(a)' },
  { id: 'budget', label: 'Year-to-date revenues and expenses for the operating and reserve accounts compared to budget', cite: '116.31083(7)(b)' },
  { id: 'op_recon', label: 'Current reconciliation of the operating account', cite: '116.31083(7)(c)' },
  { id: 'res_recon', label: 'Current reconciliation of the reserve account', cite: '116.31083(7)(d)' },
  { id: 'bank', label: 'Latest account statements from the financial institutions', cite: '116.31083(7)(e)' },
  { id: 'litigation', label: 'Current status of any civil action, arbitration, or mediation involving the association', cite: '116.31083(7)(f)' },
];

export const LAWS = {
  CA: { name: 'California', cite: 'Civil Code section 5500', period: 'monthly', items: CA_ITEMS },
  NV: { name: 'Nevada', cite: 'NRS 116.31083(7)', period: 'at least quarterly', items: NV_ITEMS },
};

const RULES = {
  op_recon: /\b(operating|checking)\b[^\n]{0,60}\breconcil|\breconcil[^\n]{0,60}\b(operating|checking)\b/i,
  res_recon: /\breserve\b[^\n]{0,60}\breconcil|\breconcil[^\n]{0,60}\breserve\b/i,
  budget: /\bbudget\b[^\n]{0,60}\b(actual|variance)\b|\b(actual|variance)\b[^\n]{0,60}\bbudget\b/i,
  bank: /\b(bank|account) statement\b|\bstatement period\b|\bbeginning balance\b[\s\S]{0,400}\bending balance\b/i,
  income: /\b(income|revenue)s? (and|&) expenses?\b|\bprofit (and|&) loss\b|\bincome statement\b/i,
  register: /\bcheck register\b|\bgeneral ledger\b|\bdelinquen|\baccounts? receivable\b|\baging\b/i,
  ytd: /\b(year[- ]to[- ]date|ytd)\b[^\n]{0,60}\b(financial statement|balance sheet)\b|\bbalance sheet\b/i,
  litigation: /\b(litigation|lawsuit|arbitration|mediation|civil action)\b/i,
};

/** 一份文件对应哪些审查项（文件名 + 提取文本，前 6000 字）。 */
export function classifyAttachment(filename, text) {
  const sample = `${filename || ''}\n${String(text || '').slice(0, 6000)}`;
  return Object.keys(RULES).filter((id) => RULES[id].test(sample));
}

const REQUEST = /\b(monthly|quarterly)\b[^\n]{0,40}\b(financial )?review\b|\b(5500|116\.31083)\b|\bboard (financial )?review\b/i;
/** 主题或正文明确写了月度/季度审查，且有附件，才当作审查请求。 */
export function isBoardReviewRequest(subject, body) {
  return REQUEST.test(`${subject || ''}\n${body || ''}`);
}

/** 州：正文或主题里写了 California/CA 5500 或 Nevada/NRS 116；认不出返回 null。 */
export function detectState(subject, body) {
  const text = `${subject || ''}\n${body || ''}`;
  const ca = /\bcalifornia\b|\b5500\b|\bdavis[- ]stirling\b/i.test(text);
  const nv = /\bnevada\b|\bNRS\b|\b116\.31083\b/i.test(text);
  if (ca && !nv) return 'CA';
  if (nv && !ca) return 'NV';
  return null;
}

/**
 * attachments: [{ filename, status, items: string[], findings?: [] }]
 * 返回回复正文。只陈述事实：齐了说已齐、缺了列出缺项；无法定清单的州不作合规结论。
 */
export function buildBoardReviewReply({ state, attachments }) {
  const law = LAWS[state] || null;
  const found = new Set(attachments.flatMap((a) => a.items || []));
  const lines = ['Thank you for sending the financial review materials. Here is what we checked.', ''];
  lines.push('Files received:');
  for (const a of attachments) {
    if (a.status !== 'ok') { lines.push(`- ${a.filename}: could not be read (${a.status === 'needs_ocr' ? 'scanned image without text' : 'unsupported or too large'}).`); continue; }
    const names = (a.items || []).map((id) => (law?.items.find((i) => i.id === id)?.label) || null).filter(Boolean);
    lines.push(`- ${a.filename}: ${names.length ? names.join('; ') : law ? 'not matched to a required item' : 'read'}`);
  }
  if (law) {
    const missing = law.items.filter((i) => !found.has(i.id));
    lines.push('');
    if (!missing.length) {
      lines.push(`${law.name} law (${law.cite}) requires the board to review these items ${law.period}. All of them are included in what you sent, so the board has the materials it needs to meet this review requirement for the period.`);
    } else {
      lines.push(`${law.name} law (${law.cite}) requires the board to review these items ${law.period}. We could not find the following in what you sent:`);
      for (const m of missing) lines.push(`- ${m.label} (${m.cite})`);
      lines.push('If they are in a file we could not identify, a reply with a clearer file name is enough.');
    }
  } else {
    lines.push('', 'We did not identify a state statute that sets a periodic board review checklist for your association, so this reply does not say whether a legal requirement was met. Your bylaws may set one.');
  }
  const findings = attachments.flatMap((a) => (a.findings || []).map((f) => ({ ...f, filename: a.filename })));
  if (findings.length) {
    lines.push('', 'Items that may be worth a second look:');
    for (const f of findings.slice(0, 12)) {
      lines.push(`- ${f.filename}, ${f.sourceLocation}: ${f.kind === 'possible_duplicate' ? 'these entries may be repeated listings; the records do not show a double payment' : f.whatStandsOut}`);
    }
  }
  lines.push('', 'This is a document check, not an audit or legal advice. Note in your board minutes that the review took place.');
  return lines.join('\n');
}
