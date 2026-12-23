// 董事会写给管理公司（2026-12-18，读董事一侧没办成的帖子发现的缺口；露娜各碾 600 帖：书面整改通知 27、交接清单 15，全部是别的功能没管的）。
// 两种信：notice = 列出没做到的事，要书面整改计划；handover = 合同结束，限期交还资金、记录、钥匙和账号。
// 不引法条，不替董事会下结论（不说“违约”）；合同怎么写以合同为准。信不留 [方括号]，没填的整句省掉。
import { addDays, fineToday } from './fine-dispute.mjs';
import { human } from './dates.mjs';

export const MANAGER_KINDS = { notice: 'The manager is not doing the job', nonrenew: 'Stop the contract from renewing, or end it', handover: 'The contract is ending: get everything back', former: 'Former directors will not hand over' };
export const MANAGER_DAYS = 10;
const sentence = (s) => { const t = String(s ?? '').trim().replace(/\s+/g, ' '); return t ? (/[.!?]$/.test(t) ? t : `${t}.`) : ''; };
const t = (x) => String(x ?? '').trim().replace(/[.\s]+$/, '');

// 新董事会对卸任但不交接的前董事（2026-12-19，读帖：前主席和司库清掉邮箱、不交银行账户和公司卡；旧董事会拖着不交接）。不引法条。
function formerDirectorsLetter({ company, problems, endDate, hoaName, name, role, due }) {
  const sign = [name, role, hoaName].filter(Boolean);
  // “November 12 election”接在 as of 后面不通（2026-12-21 线上抽查）：只取日期；没有日期就放进括号。
  const left = t(endDate).replace(/^(?:since|as of|on|after) (?:the )?/i, '');
  const day = left.match(/^(?:January|February|March|April|May|June|July|August|September|October|November|December) \d{1,2}(?:, \d{4})?/)?.[0];
  return [
    t(company) ? `To ${t(company)}` : 'To the former directors and officers',
    '',
    `I am writing on behalf of the current Board of Directors${hoaName ? ` of ${hoaName}` : ''}. You no longer hold office${day || /^[\d-]+$/.test(left) ? ` as of ${day || left}` : left ? ` (${left})` : ''}, and the association's property, records and accounts belong to the association.`,
    ...(sentence(problems) ? ['', `So far: ${sentence(problems)}`] : []),
    '',
    `Please hand over to the current board by ${due}:`,
    '1. Online banking, investment and card access, all checks, debit and credit cards, and the latest statements.',
    '2. The logins and passwords for the association email, website, portal, utilities and vendor accounts, without deleting any message or file.',
    '3. Books, budgets, owner accounts, the owner roster, contracts, insurance policies, minutes and correspondence.',
    '4. Keys, fobs, gate codes and any equipment held for the association.',
    '',
    'From today, please do not use any association account, card or login, or delete any record.',
    '',
    `If this is not done by ${due}, the board will give the bank the record of the change in directors and ask it to remove your access, tell the owners in writing what is still missing, and may ask a court to order the return.`,
    '',
    'Please reply to this email.',
    ...(sign.length ? ['', ...sign] : []),
  ].join('\n');
}

// 董事一个人写的（2026-12-23，r/HOA 1psig51）：董事会没表决过，多数还向着物业。写成“代表董事会”、说董事会会考虑解约，都不是事实，
// 对方一转发就伤到他自己。只以董事身份要那几张纸，并说明会带到董事会。
function oneDirectorLetter({ company, problems, hoaName, name, role, due }) {
  const sign = [name, role || 'Director', hoaName].filter(Boolean);
  return [
    company ? `To ${t(company)}` : 'To our management company', '',
    `I am a director${hoaName ? ` of ${hoaName}` : ''} and I am writing in that role only. The board has not voted on this, and I am not giving you an instruction on its behalf.`,
    ...(sentence(problems) ? ['', `What I am asking about: ${sentence(problems)}`] : []),
    '',
    `Please send every director, by ${due}:`,
    '1. The paper behind each figure or charge above: the invoice, the statement, or for insurance the insurer\'s or broker\'s written quote.',
    '2. The version the board agreed to and the version you have now, with who changed it, when and why.',
    '3. For any service above: what was done, on what dates, and the section of the management agreement that covers it.',
    '',
    'There may be a good reason, and if so these papers will show it. I am asking the board to take this up at a meeting, and it will be easier for all of us to decide from the same papers.',
    'Please reply to all directors.',
    '', ...sign,
  ].join('\n');
}

export function boardManagerLetter({ kind = '', alone = false, company = '', problems = '', endDate = '', clause = '', successor = '', hoaName = '', name = '', role = '', today = fineToday() }) {
  const due = addDays(today, MANAGER_DAYS);
  if (kind === 'former') return formerDirectorsLetter({ company, problems, endDate, hoaName, name, role, due });
  if (alone && kind !== 'nonrenew' && kind !== 'handover') return oneDirectorLetter({ company, problems, hoaName, name, role, due });
  const who = hoaName ? `the Board of Directors of ${hoaName}` : 'the Board of Directors';
  const sign = [name, role, hoaName].filter(Boolean);
  // 2026-12-20 读帖：合同自动续约（1bz9mm7、17j44wb、18ml8fk、1evtsr1、1l3k3ya、1xyddt0）。过了通知期就又锁一年，
  // 所以信里要对方书面确认“不续约”和最后服务日，并先把交接清单列上。合同条款以合同为准，不引法条。
  const body = kind === 'nonrenew'
    ? [
        `${who.replace(/^t/, 'T')} gives written notice that it will not renew the management agreement${t(endDate) ? `, which ends or renews on ${t(endDate)}` : ''}, and that the agreement ends on that date or on the earliest date the agreement allows.`,
        ...(t(clause) ? ['', `This notice is given under the agreement's notice provision: ${t(clause)}.`] : []),
        '',
        `Please confirm in writing by ${due}:`,
        '1. That you received this notice, and on what date.',
        '2. The last day of service you calculate, and the exact contract language it rests on.',
        '3. That the agreement will not renew automatically and no new term, fee increase or termination charge applies. If you say one does, send the clause and the amount.',
        '',
        'By the last day of service, please turn over the association funds and bank access, the financial records and owner accounts, the owner roster, contracts and insurance, minutes and correspondence, and every key, login and password, with a final accounting.',
        'The board is not agreeing to any renewal by paying for services already received.',
      ]
    : kind === 'handover'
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
        'The board will review your reply, and the agreement, at its next meeting. If these are not corrected, the board will consider its remedies under the agreement, including ending it.',
      ];
  return [
    company ? `To ${t(company)}` : 'To our management company', '',
    ...body,
    '', 'Please reply to this email.',
    ...(sign.length ? ['', ...sign] : []),
  ].join('\n');
}
