// 当选的董事被其他董事自己赶下台（2026-12-22，逐帖研究 1tf7kcv：当选七周被另外四位董事发邮件免职，议程上还写“查过背景”，邻居以为她有前科。
// 同类：1e1hw0v、um33gh、zsv85z、1os0es4）。写给全体董事：拿出业主投票的记录，拿不出就书面恢复席位；用同样方式向业主更正那句话；调过背景报告就说出是哪家公司。
// 对董事会也公道：业主真投过票、或她真不合资格，请拿依据来，她认。不说谁诽谤，不要钱。
// 读过原文（2026-12-22）：下面每一条；联邦 15 U.S.C. §1681b(f)（没有法定用途不得取得背景报告）、§1681g(a)(3)（本人可向报告公司查谁调过：一年内，雇用用途两年内）。
// 只写读到原文的州；没读到的州不引法条，只请董事会指出依据。公寓专用的法写明“如果是公寓”。
import { addDays, fineToday } from './fine-dispute.mjs';
import { human } from './dates.mjs';

export const REPLY_DAYS = 10;
const NO_SAY = (cite, what = 'the board') => `Under ${cite}, ${what} may not act for the association to determine the qualifications or terms of office of its members.`;
const VOTE = (cite, how) => `Under ${cite}, ${how}`;
const CONDO = 'If this is a condominium: ';
export const REMOVAL_LAW = {
  Alabama: CONDO + NO_SAY('Ala. Code §35-8A-303(b)'),
  Alaska: NO_SAY('AS §34.08.330(b)', 'the executive board'),
  Arizona: CONDO + NO_SAY('A.R.S. §33-1243(B)'),
  California: 'If the association is incorporated: California Corporations Code §7221 lets the board declare a seat vacant only in listed cases, such as a felony conviction, missed meetings when the bylaws say so, or failing a qualification that was already in effect when the term began. Otherwise removal is for the members to approve (§7222).',
  Colorado: NO_SAY('C.R.S. §38-33.3-303(3)(a)', 'the executive board'),
  Connecticut: VOTE('Conn. Gen. Stat. §47-261d', 'unit owners may remove a board member by vote at a meeting or by ballot, and only if the notice listed the subject.'),
  Delaware: NO_SAY('25 Del. C. §81-303(b)', 'the executive board'),
  Florida: 'If this is a homeowners association: under Fla. Stat. §720.303(10)(a), a director may be recalled by a majority of the total voting interests.',
  Hawaii: CONDO + NO_SAY('HRS §514B-106(b)'),
  Idaho: VOTE('Idaho Code §30-30-608', 'the members of a nonprofit corporation may remove a director they elected.'),
  Indiana: VOTE('IC §23-17-12-8', 'the members of a nonprofit corporation may remove a director they elected, unless the articles say otherwise.'),
  Kansas: VOTE('K.S.A. §58-4619', 'unit owners may remove a director by vote at a meeting, and only if the notice listed the subject.'),
  Kentucky: VOTE('KRS §381.787(6)', 'the owners of a planned community may remove a board member by vote at a meeting with a quorum.'),
  Maine: CONDO + NO_SAY('33 M.R.S. §1603-103(b)', 'the executive board'),
  Michigan: VOTE('MCL §450.2511', 'removing a director of a nonprofit corporation with members takes a majority of the members entitled to vote.'),
  Minnesota: NO_SAY('Minn. Stat. §515B.3-103(b)').replace('may not act for the association to', 'may not act unilaterally to'),
  Missouri: CONDO + NO_SAY('RSMo §448.3-103', 'the executive board'),
  Nebraska: `${CONDO}under Neb. Rev. Stat. §76-861(g), unit owners may remove a board member by a two-thirds vote at a meeting with a quorum.`,
  Nevada: VOTE('NRS §116.31036', 'a board member is removed by a removal election held among the owners.'),
  'New Hampshire': `${CONDO}under RSA §356-B:40-b, unit owners may remove a director by vote at a meeting, and only if the notice listed the subject.`,
  'New Mexico': CONDO + NO_SAY('NMSA §47-7C-3', 'the executive board'),
  'North Carolina': 'If this is a planned community: ' + NO_SAY('N.C.G.S. §47F-3-103(b)', 'the executive board').replace('may not act for the association to', 'may not act unilaterally to') + ' The lot owners may remove a member by a majority vote at a meeting with a quorum.',
  Pennsylvania: CONDO + NO_SAY('68 Pa.C.S. §3303(b)', 'the executive board'),
  'South Carolina': VOTE('S.C. Code §33-31-808', 'the members of a nonprofit corporation may remove a director they elected, only at a meeting called for that purpose.'),
  Tennessee: CONDO + NO_SAY('Tenn. Code §66-27-403(b)'),
  Texas: 'If the association is a nonprofit corporation: under Tex. Bus. Orgs. Code §22.211, a director is removed by the procedure in the certificate of formation or bylaws, and if they have none, by the people entitled to elect the director.',
  Vermont: VOTE('27A V.S.A. §3-122', 'unit owners may remove a board member by vote at a meeting, and only if the notice listed the subject.'),
  Washington: 'If this is a homeowners association: ' + NO_SAY('RCW §64.38.025(2)'),
  'West Virginia': NO_SAY('W. Va. Code §36B-3-103(b)', 'the executive board'),
};
/** 位子有争议时法院可以裁定的州（只收条文写明的；没读到的州不提这条路）。 */
export const SEAT_COURT = {
  California: { line: 'any director or member may ask the superior court to decide who holds the seat (Corporations Code §7616)', note: 'In California the court sets a hearing within five days of the filing unless there is good cause for later, and the case must be filed within nine months of the removal (Corporations Code §7616(c) and §7527). Do not let that date pass.' },
  Connecticut: { line: 'a member, a director or anyone aggrieved may ask the superior court to decide who holds the seat (Conn. Gen. Stat. §33-1089)', note: '' },
  Delaware: { line: 'a member or director may ask the Court of Chancery to decide whether a removal was valid and who holds the seat (8 Del. C. §225)', note: '' },
  Kansas: { line: 'a member or director may ask the district court to decide whether a removal was valid and who holds the seat (K.S.A. §17-6515)', note: '' },
  Oklahoma: { line: 'a member or director may ask the district court to decide whether a removal was valid and who holds the seat (18 O.S. §1070)', note: '' },
};
const t = (x) => String(x ?? '').trim().replace(/\s+/g, ' ').replace(/[.\s]+$/, '');
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

export function removedDirectorLetter({ state = '', who = '', director = '', elected = '', told = '', reason = '', eligible = '', published = '', background = false, gag = false, hoaName = '', name = '', home = '', today = fineToday() }) {
  const other = who === 'other';
  const due = human(addDays(today, REPLY_DAYS));
  const d = other ? t(director) || 'the removed director' : 'me';
  const court = SEAT_COURT[state];
  const asks = [
    `Send the record of the owners' vote: the meeting notice, the minutes and the count.`,
    `If owners did not vote, confirm in writing that ${other ? `${d} is` : 'I am'} still a director, and send ${other ? 'that director' : 'me'} the notices and materials every other director gets.`,
    `If the board relies on something else, state the reason in writing, quote the full text of the provision, and tell me when the board decided this and how each director voted.`,
    `Until this is settled, please do not fill the seat.`,
    ...(published ? [`Send owners a correction the same way the first statement went out. It should state the board's actual reason. If the first statement was meant to suggest wrongdoing, tell ${other ? 'that director' : 'me'} what that is based on, or withdraw it.`] : []),
    ...(background && !other ? ['Tell me whether the board or anyone acting for it obtained a report about me from a background check company, which company, on what date and for what purpose. Under 15 U.S.C. §1681b(f), such a report may be obtained only for a purpose that law allows.'] : []),
    ...(gag ? [`Confirm that ${other ? `${d}, like any owner,` : 'I, like any owner,'} may attend meetings that are open to owners and may talk with neighbors.`] : []),
  ];
  return [
    hoaName ? `To the Board of Directors, ${t(hoaName)}` : 'To the Board of Directors',
    '',
    other
      ? `I am an owner. ${cap(d)} was elected to the board by the owners${elected ? ` (${t(elected)})` : ''}, and I understand the other directors have treated the seat as empty${told ? ` since ${t(told)}` : ''}.`
      : `The owners elected me to the board${elected ? ` (${t(elected)})` : ''}. ${told ? `On ${t(told).replace(/^on /i, '')}` : 'Since then'} I was told that I am no longer a director. I do not agree that the seat is vacant.`,
    ...(reason ? [`The reason given: ${t(reason)}.`] : []),
    ...(eligible && !other ? [`I am eligible to serve: ${t(eligible)}. If the board needs proof, tell me what document would settle it.`] : []),
    ...(published ? [`Owners were told: ${t(published)}.`] : []),
    ...(REMOVAL_LAW[state] ? ['', `${REMOVAL_LAW[state].replace(/: Under /, ': under ')} If the board believes this law does not cover our community, tell me why.`] : []),
    '',
    `Please, by ${due}:`,
    ...asks.map((a, i) => `${i + 1}. ${a}`),
    '',
    `If the owners did vote, or a rule that was in force at the election makes ${other ? 'that director' : 'me'} ineligible, show me and I will accept it.`,
    '',
    `If I have no answer by ${due}, I will share this letter with the owners and ask them to call a meeting to settle it.${court ? ` Also, if the association is a corporation, ${court.line}.` : ''}`,
    '',
    'Please keep this letter, and all messages about the removal, in the association\'s records. Please reply to this email.',
    ...([t(name), t(home)].filter(Boolean).length ? ['', ...[t(name), t(home)].filter(Boolean)] : []),
  ].join('\n');
}
