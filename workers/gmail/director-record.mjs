// 董事写给全体董事的备忘（2026-12-18，读董事一侧没办成的帖子发现；露娜碾 600 帖，办成 43，全部是别的功能没管的）。
// 场景：会长或多数不经表决就办事、把这位董事排除在外、不给文件或账户权限。信只做三件事：要求上会表决、要董事履职需要的文件、把异议记进会议记录。
// 不引法条，不下结论（不说“违法”“无效”）。信不留 [方括号]，没填的整句省掉。
// 2026-12-19 读会议选举的帖子：董事自己想开会开不成（11b8du9 五位董事里三位要开、主席和财务不回；124tps7 三年没开过董事会，全靠邮件，要给业主听证却没有会；
// 10ffoe9 加州新董事，非紧急的事全用邮件表决）。加一项“开董事会”：提一个日期，不行请给两个别的；写了章程哪条允许董事召集才提那一步，不说主席违规。
// 2026-12-19 jimmy：光请大家定日期太弱。要开会的备忘录写明开不成的法律后果（court-step.mjs），过期就发给全体业主。
import { callersNeeded, callStep } from './board-call.mjs';
import { courtStep } from './court-step.mjs';
import { assentLaw, relyLaw } from './director-duty.mjs';
import { addDays, fineToday } from './fine-dispute.mjs';

export const DIRECTOR_ASKS = {
  vote: 'Decide it by a vote at a board meeting',
  meeting: 'Hold a board meeting',
  documents: 'Send me the documents',
  access: 'Give me the same access as other directors',
  minutes: 'Record my objection in the minutes',
  figures: 'Check the manager\'s figures before we rely on them',
  closed: 'Explain the closed session I was kept out of',
};
const DIRECTOR_RIGHT = {
  'Washington': { cite: 'Wash. Rev. Code §24.03A.235', says: 'a director of a nonprofit corporation may inspect and copy the books, records, and documents of the corporation at any reasonable time to the extent reasonably related to the performance of the director\'s duties' },
  'Iowa': { cite: 'Iowa Code §504.1606', says: 'a director is entitled to inspect and copy the books, records, and documents of the corporation at any reasonable time to the extent reasonably related to the performance of the director\'s duties' },
  'Minnesota': { cite: 'Minn. Stat. §317A.461', says: 'a member or a director may inspect the corporation\'s documents for any proper purpose at any reasonable time, a proper purpose being one reasonably related to the person\'s interest as a member or director' },
  'Nevada': { cite: 'Nev. Rev. Stat. §82.186', says: 'a director, on at least 5 days\' written demand, is entitled to inspect the corporation\'s books of account and all financial records during normal business hours and to make extracts' },
  'Michigan': { cite: 'Mich. Comp. Laws §450.2487(4)', says: 'a director may examine any of the corporation\'s books and records for a purpose reasonably related to the director\'s position as a director' },
  'Tennessee': { cite: 'Tenn. Code §48-66-108', says: 'a director is entitled to inspect and copy the books, records and documents of the corporation at any reasonable time, but not for any purpose or in any manner that would violate a duty to the corporation' },
  'Virginia': { cite: 'Va. Code §13.1-935.1', says: 'a director is entitled to inspect and copy the books, records, and documents of the corporation at any reasonable time to the extent reasonably related to the performance of the director\'s duties' },
  'Hawaii': { cite: 'Haw. Rev. Stat. §414D-306.5', says: 'a director is entitled to inspect and copy the books, records, and documents of the corporation at any reasonable time to the extent reasonably related to the performance of the director\'s duties' },
  'Maine': { cite: '13-B M.R.S. §715', says: 'any director may inspect the corporation\'s books and records for any proper purpose at any reasonable time, on written notice at least 5 business days before the inspection' },
  'Utah': { cite: 'Utah Code §16-6a-1602', says: 'a director or member is entitled to inspect and copy the nonprofit corporation\'s records during regular business hours, on written demand at least five business days before the date of inspection' },
  'California': { cite: 'Cal. Corp. Code §8334', says: 'every director has the absolute right at any reasonable time to inspect and copy all books, records and documents of every kind' },
  'West Virginia': { cite: 'W. Va. Code §31E-15-1505', says: 'a director is entitled to inspect and copy the books, records and documents of the corporation at any reasonable time to the extent reasonably related to the performance of the director\'s duties' },
  'Connecticut': { cite: 'Conn. Gen. Stat. §33-1239', says: 'a director is entitled to inspect and copy the books, records and documents of the corporation at any reasonable time to the extent reasonably related to the performance of the director\'s duties' },
  'North Dakota': { cite: 'N.D. Cent. Code §10-33-80', says: 'a member or a director may inspect the corporation\'s records for any proper purpose at any reasonable time, a proper purpose being one reasonably related to the person\'s interest as a member or director' },
  'Pennsylvania': { cite: '15 Pa.C.S. §5512', says: 'to the extent reasonably related to the performance of the director\'s duties, a director of a nonprofit corporation is entitled to inspect and copy corporate books, records and documents at any reasonable time' },
  'Ohio': { cite: 'Ohio Rev. Code §1702.15', says: 'a corporation\'s books and records may be examined by any member or director for any reasonable and proper purpose and at any reasonable time' },
  'Oregon': { cite: 'Or. Rev. Stat. §65.771(6)', says: 'a director of the corporation has a right to inspect any records the corporation keeps under that section' },
  'Texas': { cite: 'Tex. Bus. Orgs. Code §3.152', says: 'a director, as a governing person, may examine the entity\'s books and records for a purpose reasonably related to service as a director' },
};
// 董事自己有没有法定的查阅权（2026-12-20，查遍 56 个辖区，见 law-sweeps.mjs“董事查阅公司账簿和记录的法定权利”；条文原句都读过）。
// 只在“要文件”或“要同等权限”时加一句；说的是“如果协会是非营利公司”，因为不是所有协会都注册成公司。没有成文条款的州不写，也不说“董事无权”。
const directorRight = (state) => { const r = DIRECTOR_RIGHT[String(state ?? '').trim()]; return r ? `If the association is incorporated as a nonprofit corporation, ${r.cite} provides that ${r.says}.` : ''; };

// 法院下令开会、派接管人那几条管的是年会、选举、董事会凑不齐人。只是多数董事不肯为某件事开会时，那段话对不上（2026-12-23 实测：
// 科罗拉多那位要董事会谈物业合同，信里却写“年会没按时开，法院可以介入”）。没说是什么事的，照旧写，条文本身带着条件。
export const membersMeetingStalled = (x) => !String(x ?? '').trim() || /\b(annual|elections?|elected|quorum|vacan\w+|nobody serves|no one serves|(?:owners?'?|members?'?|membership|homeowners?'?) meetings?|never (?:met|meets?|holds?|held|had)|(?:has|have|had)(?: not|n'?t) (?:met|held)|no (?:board )?meetings?|stopped (?:meeting|holding)|not held (?:a|any))\b/i.test(String(x));

export const DIRECTOR_DAYS = 10;
export const MEETING_DAYS = 5;
const sentence = (s) => { const t = String(s ?? '').trim().replace(/\s+/g, ' '); return t ? (/[.!?]$/.test(t) ? t : `${t}.`) : ''; };

export function directorRecordLetter({ issue = '', asks = [], documents = '', position = '', when = '', agenda = '', bylaw = '', seats = '', joined = '', state = '', hoaName = '', name = '', role = '', today = fineToday() }) {
  const picked = (Array.isArray(asks) ? asks : []).filter((k) => k in DIRECTOR_ASKS);
  const list = picked.length ? picked : ['vote', 'minutes'];
  const due = addDays(today, list.includes('meeting') ? MEETING_DAYS : DIRECTOR_DAYS);
  const bare = (/** @type {string} */ x) => sentence(x).replace(/\.$/, '');
  const lines = {
    meeting: `Set a date for a board meeting.${bare(when) ? ` I propose ${bare(when)}.` : ''} ${bare(when) ? 'If that does not work for you, reply with two dates in the next two weeks that do.' : 'Reply with two dates in the next two weeks that work for you.'} Agenda: ${bare(agenda) || 'the matter above, and the dates of our regular board meetings for the year'}. Owners should get the notice our bylaws and state law require.${bare(bylaw) ? ` Our bylaws also let directors call a meeting${/\d/.test(bylaw) ? ` (${bare(bylaw)})` : ''}. If no date is set by then, the directors who support this plan to use that, with notice to every director.` : ''}`,
    vote: `Place this matter on the agenda of the next board meeting, or call a meeting for it, so that it is decided by a vote of the board and the vote is recorded.${list.includes('minutes') ? ' Until then, please take no further step on it.' : ''}`,
    documents: `Send every director${sentence(documents) ? ` the following: ${sentence(documents)}` : ' the contracts, invoices, bank statements, legal correspondence and other records that bear on this matter.'}`,
    access: 'Give me the same access as the other directors to the association\'s records, accounts, the manager and the association\'s attorney, or state in writing the provision of the bylaws under which it is withheld.',
    // 被请出闭门会（2026-12-23，18df650）：谈的是他本人，回避可能有道理，所以不说违规；只要主题、谁决定的、有没有表决。谈话细节不要，别让别的董事为难。
    closed: 'About the closed session I was asked to leave: tell me the general subject, who decided that I should leave and under which rule, and whether the board voted on anything about me. Note the general subject in the minutes of the next open meeting. I will step out when the board discusses its legal position toward me, and I ask to be heard before it decides anything about me.',
    figures: 'Before anyone relies on the manager\'s figure, have the manager send every director the paper behind it (for insurance, the insurer\'s or broker\'s written quote), the version we agreed and the version we have now, and who changed it, when and why. If the paper supports the new figure, we vote on it as a change.',
    // “某某提出了关切”等于没记（2026-12-23，1psig51）：把备忘录附进会议记录，读记录的人就知道提的是什么。
    minutes: 'Attach this memo to the minutes of the next meeting, so that they show what I raised and not only that I raised something. Record how each director voted, and my objection if the board proceeds.',
  };
  const sign = [name, role ? role : 'Director', hoaName].filter(Boolean);
  return [
    hoaName ? `To every member of the Board of Directors, ${hoaName}` : 'To every member of the Board of Directors', '',
    'I am writing as a director, to all of us, so that this is on the record.',
    ...(sentence(issue) ? [sentence(issue)] : []),
    ...(sentence(position) ? [`My position: ${sentence(position)}`] : []),
    '',
    `I ask the board, by ${due}, to:`,
    ...list.map((k, i) => `${i + 1}. ${lines[/** @type {keyof typeof lines} */ (k)]}`),
    ...((list.includes('documents') || list.includes('access')) && directorRight(state) ? ['', directorRight(state)] : []),
    ...(list.includes('figures') && relyLaw(state) ? ['', relyLaw(state)] : []),
    ...(list.includes('minutes') && assentLaw(state) ? ['', `Why the record matters to each of us: ${assentLaw(state).replace(/^(If|Under)/, (x) => x.toLowerCase())}`] : []),
    ...((list.includes('meeting') || list.includes('vote')) && callersNeeded({ state, role, seats, joined }) !== undefined ? ['', ...callStep({ state, role, seats, joined }, due)] : []),
    ...(list.includes('meeting') && membersMeetingStalled(`${issue} ${agenda}`) && courtStep(state).length ? [
      '',
      'What it costs if we do not:',
      ...courtStep(state),
      `If no date is set by ${due}, I will send this to every owner, because each of us would be paying.`,
    ] : []),
    '',
    'I am asking this so that the board acts as a board and each of us can meet our duty to the association. Please keep this memo with the board\'s records and reply to all.',
    '', ...sign,
  ].join('\n');
}
