// 董事会写给管理公司（2026-12-18，读董事一侧没办成的帖子发现的缺口；露娜各碾 600 帖：书面整改通知 27、交接清单 15，全部是别的功能没管的）。
// 两种信：notice = 列出没做到的事，要书面整改计划；handover = 合同结束，限期交还资金、记录、钥匙和账号。
// 不引法条，不替董事会下结论（不说“违约”）；合同怎么写以合同为准。信不留 [方括号]，没填的整句省掉。
import { addDays, fineToday } from './fine-dispute.mjs';
import { human } from './dates.mjs';
import { claimAgentLetter, feeLetter } from './claim-fee.mjs';
import { endLines, returnLines } from './manager-law.mjs';

export const MANAGER_KINDS = { considering: 'We are thinking about switching companies', notice: 'The manager is not doing the job', fee: 'The manager wants an extra fee, or a share of an insurance claim', nonrenew: 'Stop the contract from renewing, or end it', handover: 'The contract is ending: get everything back', builder: 'The builder still owes us money, papers or a bond', former: 'Former directors will not hand over', bank: 'The bank answers only to the manager, not to the board' };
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

// 只是想换，还没决定（2026-12-23，r/HOA 1kgy1yi）：先不发解约通知。先把合同、账、记录和账号清单要到手，新公司才报得了价，旧公司走了也不怕缺东西。
// 信里不说要换：这些东西董事会本来就该有。
const FIRST = [
  'The signed management agreement with every amendment and fee schedule, the date it ends or renews, how much notice ends it, and any fee for ending it.',
  'For every association bank, reserve and loan account: the bank, the last four digits, the balance, the latest statement, and who can sign or log in.',
  'The current budget, the last 12 months of financial statements, unpaid bills, what each owner owes, and the latest reserve study.',
  'A list of every contract, insurance policy, warranty and open claim, with end dates.',
  'A list of every email, website, portal, utility and software account held for the association, and whether it is in the association\'s name or yours.',
  'What the builder handed over, what it has not, and any bond or guarantee it still has in place.',
  'Which records you keep for the association, where, and in what format.',
];

// 开发商走了，准备金、文件、保证金没有交代清楚：物业答不了，要问开发商。不引法条（各州移交清单没有逐州查）。
const BUILDER = [
  'An accounting of the association\'s money for the time you ran the board: what came in, what was paid out, and what you handed over.',
  'The reserve account: what was put in, when, what you paid on homes you had not sold yet, and the budget or study those amounts came from.',
  'Every bond, letter of credit or other guarantee still in place for our community: who holds it, the amount, what work it covers, what is unfinished, and what has to happen before it is released.',
  'The as-built plans, permits, final inspections, warranties and manuals for the common areas, with the contractors\' names.',
  'Contracts you or your appointed directors signed for the association that are still running, with end dates, and whether the other company is connected to you.',
  'A list of anything on this letter that you do not have.',
];
// 银行只认物业、不认董事会（2026-12-23，r/HOA 1xg38il，纽约合作公寓：银行把改签字人的表给了物业，叫董事会去找物业）。
// 会开了、决议有了，还差这一封：请银行说清账户在谁名下、谁有权下指令、缺什么纸。银行谨慎有它的道理，账户也可能真是物业开的，所以先问户名和开户协议，不指责。
// 第二封给物业：请它照董事会的决定书面告诉银行。日常付款照旧，别因为争权限断了电费保险。
// 退路是董事会自己能做的事：用协会自己的名字另开账户。不引法条，各家银行要什么纸由银行自己定。
function bankLetter({ bank, company, problems, us, sign, due }) {
  const mgr = t(company) ? `our management company, ${t(company)}` : 'our management company';
  return [
    bank ? `To ${t(bank)}` : 'To our bank', '',
    `I am writing on behalf of the elected Board of Directors of ${us}. The money in these accounts belongs to ${us}, and the board decides who may act on them. ${mgr[0].toUpperCase() + mgr.slice(1)}${t(company) ? ',' : ''} is a company the board hired.`,
    ...(sentence(problems) ? ['', `So far: ${sentence(problems)}`] : []), '',
    'The board has voted on who may sign on these accounts and who may view them. The resolution, the minutes and the secretary\'s certificate are attached.', '',
    `Please answer the board directly, in writing, by ${due}:`,
    ...numbered([
      `For every account that holds money of ${us}: the exact name on the account, the last four digits, and the customer named in the account agreement.`,
      'Who can sign, move money or give instructions on each account today, and the paper that gave them that authority.',
      'Every form and document you need to put the attached resolution into effect. Please send the forms to the board. If you sent them to the manager, send us the same set.',
      'View-only online access and monthly statements for the directors named in the resolution. If this can start before the signers change, please start it now.',
      'The name and direct contact of the person who will handle this. If your answer to any item is no, the reason and the section of the account agreement it rests on.',
    ]), '',
    'Please do not stop regular payments while you work on this. We will come in person with identification, or meet any other step you use to confirm who we are.', '',
    'If the accounts cannot be put under the board\'s direction, the board will consider opening accounts in the association\'s own name at another bank and moving the money there.',
    '', 'Please reply to this email.', ...(sign.length ? ['', ...sign] : []),
  ].join('\n');
}
const numbered = (/** @type {string[]} */ xs) => xs.map((x, i) => `${i + 1}. ${x}`);

/** 第二封。thinking：给每家想请的公司同一份问题；要结束或在交接：告诉每一户钱往哪交；开发商：问收着保证金的政府部门。 */
export function managerSecond({ kind = '', company = '', bank = '', successor = '', endDate = '', payFrom = '', homes = '', claim = false, alone = false, hoaName = '', name = '', role = '' } = {}) {
  const sign = [name, role, hoaName].filter(Boolean);
  const end = sign.length ? ['', ...sign] : [];
  const us = hoaName ? t(hoaName) : 'our association';
  if (kind === 'fee') return claim ? claimAgentLetter({ company, alone, hoaName, name, role }) : null;
  if (kind === 'considering') return {
    title: 'To each company you are thinking of hiring: the same questions',
    recipient: 'Each management company, separately',
    subject: 'Management proposal: please answer these questions',
    watch: false,
    body: [
      `${alone ? `I am a director of ${hoaName ? us : 'an owners\' association'} and I am collecting proposals for our board to look at. The board has not decided to change companies.` : `${hoaName ? `${us} is` : 'We are an owners\' association'} looking at management companies.`}${homes ? ` We have ${t(homes)} homes.` : ''} We send every company the same questions, so please answer each one in writing.`, '',
      ...numbered([
        'Every fee: monthly, set-up, extra meetings, letters, collections, resale papers, projects, and leaving. Which of them do owners pay, and which does the association pay?',
        'Who would be our manager, how many communities that person has now, and who covers when they are away.',
        'The bank our money would be in, whether each account is in the association\'s own name, who can move money, and what a director must approve.',
        'What the board gets each month: bank statements, reconciliations, unpaid bills, unpaid dues.',
        'Your plan for taking over from the current company, week by week: records, owner balances, payments, insurance, and what you need from us.',
        'How long the contract runs, whether it renews by itself, and how we end it without a penalty.',
        'What you hand back when we leave, how fast, and in what format.',
        'Any license your state requires, your insurance for theft of association money, and any tie to a builder, contractor, bank or insurer you would send us to.',
        'Two associations of our size you manage now, and one that left you in the last two years, that we may call.',
      ]), '',
      'Please send a sample contract and a sample monthly report with your answers.',
      ...end,
    ].join('\n'),
  };
  if (kind === 'builder') return {
    title: 'To the city or county office that holds the builder\'s bond',
    recipient: 'City or county engineering, public works or planning office',
    subject: 'Builder\'s bond for our community: is it still open?',
    watch: false,
    body: [
      `I am on the board of ${hoaName ? us : 'an owners\' association'}, which the owners now run.${company ? ` The builder was ${t(company)}.` : ''} We want to know where the builder\'s bond or other guarantee stands. Please tell us:`, '',
      ...numbered([
        'Whether your office holds a bond, letter of credit or other guarantee for our community, for how much, and until when.',
        'What work it covers, and which of that work has been inspected and accepted.',
        'What the builder still has to finish before it is released.',
        'How we can report unfinished or failing work, and how to be told before any release or reduction.',
      ]), '',
      'If another office handles this, please forward this message or give us its contact. Please send us a copy of the agreement and the latest inspection list, or tell us how to request them.',
      ...end,
    ].join('\n'),
  };
  if (kind === 'bank') return {
    title: 'To the management company: tell the bank to follow the board',
    recipient: 'Your management company',
    subject: 'From the board: our bank accounts',
    watch: true,
    body: [
      company ? `To ${t(company)}` : 'To our management company', '',
      `The board has voted on who may sign on and view the association's accounts${bank ? ` at ${t(bank)}` : ''}. The bank has told us to go through you, so please do this by ${human(addDays(fineToday(), MANAGER_DAYS))}:`, '',
      ...numbered([
        'Write to the bank, with a copy to every director, that you act for the association at the board\'s direction and that it should follow the attached resolution.',
        'Send the board every form the bank gave you for this.',
        'Send a list of every account that holds the association\'s money: the bank, the exact name on the account, the last four digits, the balance, and who can sign or log in.',
        'If any of our money is in an account under your name or together with another community\'s money, tell us which and how it is kept apart.',
      ]), '',
      'Please keep paying the regular bills as you do now. This is about the board being able to see and direct its own accounts, whoever manages the building. It is not a complaint about your work.', '',
      'If something in our agreement stands in the way, send us that section.',
      ...end,
    ].join('\n'),
  };
  if (kind !== 'nonrenew' && kind !== 'handover') return null;
  const [who, next, last, from] = [t(company), t(successor), t(endDate), t(payFrom)];
  return {
    title: 'To every owner: who manages us, and where to pay',
    recipient: 'Every owner\'s email (mail it to those without one)',
    subject: 'A change of management company: what it means for you',
    watch: false,
    body: [
      hoaName ? `To every owner in ${us}` : 'To every owner', '',
      `The board is ending the agreement with our management company${who ? `, ${who}` : ''}${last ? `. The date in the agreement is ${last}` : ''}.${next ? ` From then on, please go to ${next}.` : ' We will write to you again when the new arrangement is ready.'}`, '',
      'What does not change: what you owe, when it is due, and our rules.', '',
      'What to do about your payments:',
      ...(from
        ? [`1. ${/^(?:from|starting|as of|beginning)\b/i.test(from) ? from.charAt(0).toUpperCase() + from.slice(1) : `New payment instructions: ${from}`}.`, '2. If you pay automatically, through the old portal or through your bank, change it yourself. Those payments do not move on their own. Cancel the old one so that you do not pay twice.']
        : ['1. Keep paying the way you do now until the board sends you new instructions with a date.', '2. If you pay automatically, through the portal or through your bank, you will have to change it yourself when that date comes. It will not move on its own.']),
      '3. Before you send money to a new address or account, check it with a director you know. Do not trust a message that only looks like it comes from us.',
      '4. Keep proof of your payments for the last 12 months, in case a balance is carried over wrong.', '',
      'Please reply with any request, approval or repair you have open now, so that it is not lost in the change, and with your current email and mailing address.',
      ...end,
    ].join('\n'),
  };
}

/** 他真的说过董事会决定不续约、要解约，才写解约通知；只是在想换哪家，不发。 */
export const endingDecided = (/** @type {string} */ said) => /\b(?:board|we|directors)\b[^.!?\n]{0,40}\b(?:voted|decided|agreed|resolved|approved)\b|\b(?:want|need|going|plan(?:ning)?|trying|ready|like) to (?:end|terminate|cancel|fire|drop|leave|get out of|not renew|stop|give notice)\b|\bnon-?renew|\b(?:not|never|won['’]t|don['’]t) (?:want to |going to )?renew|\b(?:stop|prevent|avoid|before)\b[^.!?\n]{0,40}\brenew|\b(?:renews? (?:itself|automatically)|auto(?:matically)?[- ]renew)|\bgiv(?:e|ing) (?:them )?notice|\bfir(?:ed|ing) (?:them|our|the)\b|决定|投票|不续约|解约/i.test(said);

export function boardManagerLetter({ kind = '', company = '', bank = '', problems = '', endDate = '', clause = '', successor = '', state = '', condo = false, builderSigned = false, claim = false, alone = false, hoaName = '', name = '', role = '', today = fineToday() }) {
  const due = addDays(today, MANAGER_DAYS);
  if (kind === 'former') return formerDirectorsLetter({ company, problems, endDate, hoaName, name, role, due });
  if (kind === 'bank') return bankLetter({ bank, company, problems, us: hoaName ? t(hoaName) : 'our association', sign: [name, role, hoaName].filter(Boolean), due: human(due) });
  if (kind === 'fee') return feeLetter({ company, problems, claim, state, alone, hoaName, name, role, due });
  if (alone && (kind === 'notice' || !kind)) return oneDirectorLetter({ company, problems, hoaName, name, role, due });
  const who = hoaName ? `the Board of Directors of ${hoaName}` : 'the Board of Directors';
  const sign = [name, role, hoaName].filter(Boolean);
  // 2026-12-20 读帖：合同自动续约（1bz9mm7、17j44wb、18ml8fk、1evtsr1、1l3k3ya、1xyddt0）。过了通知期就又锁一年，
  // 所以信里要对方书面确认“不续约”和最后服务日，并先把交接清单列上。合同条款以合同为准，不引法条。
  const body = kind === 'considering'
    ? [
        alone ? `I am a director${hoaName ? ` of ${hoaName}` : ''} and I am writing in that role only. To do that job, every director needs a complete file of the association's contracts, money and records.` : `I am writing on behalf of ${who}. The board needs its own complete file of the association's contracts, money and records.`, '',
        `Please send ${alone ? 'every director' : 'the board'}, by ${human(due)}:`,
        ...numbered(FIRST), '',
        'These are the association\'s own records. If something is missing or is held by someone else, please say so and tell us who has it. ' + (alone ? 'Please reply to all directors. I will bring what is still missing to our next board meeting.' : 'The board will go through this list, item by item, at its next meeting and write what is still missing into the minutes.'),
      ]
    : kind === 'builder'
    ? [
        `I am writing on behalf of ${who}. The owners now run the association, and we are closing the file on the time when you did.`,
        ...(sentence(problems) ? ['', `What is open: ${sentence(problems)}`] : []), '',
        `Please send the board, by ${human(due)}:`,
        ...numbered(BUILDER), '',
        'We are not saying anything was done wrong. We cannot budget or answer the owners without these. We are also asking the city or county what it still holds for our community, and until this is answered the board will not confirm to anyone that the work is complete.',
      ]
    : kind === 'nonrenew'
    ? [
        `${who.replace(/^t/, 'T')} gives written notice that it will not renew the management agreement${t(endDate) ? `, which ends or renews on ${t(endDate)}` : ''}, and that the agreement ends on ${t(endDate) ? 'that date or on ' : ''}the earliest date the agreement or the law allows.`,
        ...(t(clause) ? ['', `This notice is given under the agreement's notice provision: ${t(clause)}.`] : []),
        ...endLines(state, condo, builderSigned),
        '',
        `Please confirm in writing by ${due}:`,
        '1. That you received this notice, and on what date.',
        '2. The last day of service you calculate, and the exact contract language it rests on.',
        '3. That the agreement will not renew automatically and no new term, fee increase or termination charge applies. If you say one does, send the clause and the amount.',
        '',
        'By the last day of service, please turn over the association funds and bank access, the financial records and owner accounts, the owner roster, contracts and insurance, minutes and correspondence, and every key, login and password, with a final accounting.',
        ...returnLines(state, condo),
        ...(returnLines(state, condo).length ? [''] : []),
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
        ...returnLines(state, condo),
        ...(returnLines(state, condo).length ? [''] : []),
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
    company ? `To ${t(company)}` : kind === 'builder' ? 'To the builder' : 'To our management company', '',
    ...body,
    '', 'Please reply to this email.',
    ...(sign.length ? ['', ...sign] : []),
  ].join('\n');
}
