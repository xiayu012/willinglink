// 董事会写给管理公司（2026-12-18，读董事一侧没办成的帖子发现的缺口；露娜各碾 600 帖：书面整改通知 27、交接清单 15，全部是别的功能没管的）。
// 两种信：notice = 列出没做到的事，要书面整改计划；handover = 合同结束，限期交还资金、记录、钥匙和账号。
// 不引法条，不替董事会下结论（不说“违约”）；合同怎么写以合同为准。信不留 [方括号]，没填的整句省掉。
import { addDays, fineToday } from './fine-dispute.mjs';

export const MANAGER_KINDS = { notice: 'The manager is not doing the job', handover: 'The contract is ending: get everything back' };
export const MANAGER_DAYS = 10;
const sentence = (s) => { const t = String(s ?? '').trim().replace(/\s+/g, ' '); return t ? (/[.!?]$/.test(t) ? t : `${t}.`) : ''; };
const t = (x) => String(x ?? '').trim().replace(/[.\s]+$/, '');

export function boardManagerLetter({ kind = '', company = '', problems = '', endDate = '', successor = '', hoaName = '', name = '', role = '', today = fineToday() }) {
  const due = addDays(today, MANAGER_DAYS);
  const who = hoaName ? `the Board of Directors of ${hoaName}` : 'the Board of Directors';
  const sign = [name, role, hoaName].filter(Boolean);
  const body = kind === 'handover'
    ? [
        `I am writing on behalf of ${who} about the end of the management agreement${t(endDate) ? ` on ${t(endDate)}` : ''}.`,
        '',
        `Please turn over the following${t(successor) ? ` to ${t(successor)}` : ' to the board'} by ${due}, or by any earlier date the agreement sets:`,
        '1. All association funds: operating and reserve accounts, with current statements and reconciliations, and the removal of your signature authority and online access.',
        '2. The financial records: general ledger, budgets, bank statements, invoices paid and unpaid, tax filings, and each owner\'s account history and current balance.',
        '3. The owner roster with mailing addresses and contact details, and the files on open violations, collections, liens and payment plans.',
        '4. Contracts, insurance policies and certificates, vendor contacts, warranties, open work orders and bids.',
        '5. Governing documents, minutes, resolutions, and correspondence kept for the association.',
        '6. Keys, fobs, gate codes, and the logins and passwords for the portal, website, email, utilities and any other account held for the association.',
        '',
        'Please also send a final accounting of all funds received and paid out through the last day of service, and tell us in writing of anything on this list you do not hold.',
        'Until the turnover is complete, please make no payment from association funds without the board\'s written approval.',
      ]
    : [
        `I am writing on behalf of ${who} about the services under our management agreement.`,
        ...(sentence(problems) ? ['', `What has not been done: ${sentence(problems)}`] : []),
        '',
        `Please send the board, by ${due}:`,
        '1. A written plan to correct each item above, with a date for each.',
        '2. For any charge or payment in question: the invoice, the approval, and a credit for anything billed in error.',
        '3. The section of the management agreement that covers each service, and any fee you say applies to this work.',
        '4. The name and direct contact of the person responsible for our account.',
        '',
        'The board will review your reply, and the agreement, at its next meeting.',
      ];
  return [
    company ? `To ${t(company)}` : 'To our management company', '',
    ...body,
    '', 'Please reply to this email.',
    ...(sign.length ? ['', ...sign] : []),
  ].join('\n');
}
