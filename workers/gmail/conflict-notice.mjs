// 董事或管理公司和承包商有利益关系（2026-12-16，覆盖地图缺口六：董事开的围栏公司、前主席当物业经理、管理公司推荐自己的姊妹公司，约 102 个帖子）。
// 业主写给董事会和物业：问清有没有关系、要合同和所有报价、要求按程序披露并列入议程。信中性，不指控，不留 [方括号]，没填的整句省掉。
// 只写 2026-12-16 读过原文的一条：佛州公寓 Fla. Stat. §718.3027（flsenate.gov 2025 版）：董事、高管及其亲属须向董事会披露可能构成利益冲突的活动；
//   与协会签合同或在和协会做生意的实体中有利益，在没有事先通知时推定为利益冲突；须列入会议议程、合同文件附在议程上、披露写入会议记录；
//   批准需要其他到场董事三分之二的赞成票；之后向全体业主披露，经任何业主动议，业主可以过半数取消该合同，且协会只付已提供货物和服务的合理价值、无终止费。
// 佛州 HOA（非公寓）Fla. Stat. §720.3033(2)（2026-12-18 读自 leg.state.fl.us，2026 年版）：协会与董事或董事有利益的实体签合同时，董事会须遵守 §617.0832、
//   把披露写入会议记录、由到场董事三分之二赞成批准、在下一次业主会议上向业主披露；经任何业主动议可付表决，到场业主过半数可取消，协会只付已提供部分的合理价值、无终止费。
// 别的州一律不写条文号（没读过）。
// 董事公开提出自己收钱来管（2026-12-23，r/HOA evmgzz：七户小楼，主席要换掉物业、自己收 $250 全包；同类 6rk7qw、1cu1muf）：
// 关系明摆着，再问“有没有利益关系”是白问，还像在指控。改成表决前先谈好的几件事：同一张清单比价、写成合同、没空或搬走谁接、两个人签字、本人不投自己的票、先试半年。
// 对他也公平：这些同样保护做事的人。要不要执照各州不一样，没逐州读过，只请董事会去问清楚，不说违法。
import { addDays, fineToday } from './fine-dispute.mjs';
import { human } from './dates.mjs';
import { CONFLICT_AZ, CONFLICT_AZ_CONDO, CONFLICT_IL, CONFLICT_IL_CONDO } from './law-notes.mjs';

export const CONFLICT_DAYS = 14;
const t = (x) => String(x || '').trim().replace(/[.\s]+$/, '');

/** AI 有时只填一个数字，信里就成了 “about 250” */
const money = (x) => (/^\d[\d,]*(\.\d+)?$/.test(t(x)) ? `$${t(x)}` : t(x));
/** 整句接在冒号或 “about” 后面时，开头小写。 */
const small = (x) => t(x).replace(/^(He|She|They|His|Her|Their|The|Our|A|An|One|My)\b/, (m) => m.toLowerCase());

/** 他说的是一位董事要自己来当物业经理（或已经在收钱管）。 */
export function directorAsManager(said) {
  const x = String(said ?? '');
  return /\b(president|vice president|directors?|board members?|treasurer|secretary)\b/i.test(x)
    && /\b(he|she|they|president|director|board member|treasurer|secretary)\b[^.!?\n]{0,80}\b(takes? over|taking over|take on|do(es)? it (himself|herself|themselves)|becom(e|es|ing) (the|our) (paid )?(property )?manager|be (the|our) (paid )?(property )?manager|manag(e|es|ing) (it|the (building|property|hoa|association|community)) (himself|herself|themselves))\b/i.test(x)
    && /\b(management company|property manag\w*|self[- ]manag\w*|(the|our) manager|manag(e|es|ing) (it|the))\b/i.test(x)
    && /\b(paid|pay|paying|\$\s?\d|salary|stipend|compensat\w*|for free|fees?)\b/i.test(x);
}

const SELF_ASKS = (due) => [
  `Send all owners, by ${due}, the written offer next to the present management contract and at least two other quotes, all for the same list of duties, with the yearly total and each home's share.`,
  'Put the arrangement in a written agreement: the duties, the pay, how either side can end it on 30 days\' notice, and who takes over if this person is away, ill, sells or moves.',
  'Keep the money in an account in the association\'s name, with a second owner approving each payment, and send every owner the bank statement each month.',
  'Ask the association\'s insurance agent in writing whether a paid owner is covered for injury, mistakes and theft, and ask the state whether a paid manager needs a license.',
  'Have the person who would be paid leave the vote on their own pay to the others, and record that in the minutes.',
  'Before ending the present contract, check its notice date and any fee, and have the records, bank access, insurance papers and keys handed over first.',
  'Start with six months, then let the owners review the costs and the work and decide again.',
];

/** 邻居一起签：只有请求，只在董事自己要来管的时候。每项不带冒号。 */
export function conflictJointItems({ self = false }) {
  return self ? [
    'Before the vote, show all owners the offer next to the present management contract and at least two other quotes for the same duties, with each home\'s share',
    'Put the arrangement in a written agreement that says who takes over if this person is away, sells or moves, and how either side can end it',
    'Have a second owner approve each payment and send every owner the bank statement each month',
    'Have the person who would be paid leave the vote on their own pay to the others',
  ] : [];
}

export function conflictNoticeLetter({ work = '', vendor = '', connection = '', amount = '', state = '', condo = false, hoaName = '', name = '', home = '', self = false, director = false, today = fineToday() }) {
  const due = addDays(today, CONFLICT_DAYS);
  const fl = state === 'Florida' && condo;
  const flHoa = state === 'Florida' && !condo;
  const to = self ? 'To the Board of Directors' : 'To the Board of Directors and the manager';
  return [
    hoaName ? `${to}, ${hoaName}` : to,
    '',
    `I am writing about ${work ? small(work) : self ? 'the proposal that a member of the board be paid to manage the association' : 'work the association has contracted or plans to contract'}${vendor ? ` with ${t(vendor)}` : ''}${amount ? `, ${self ? 'for' : 'about'} ${money(amount)}` : ''}.`,
    ...(connection ? [self ? `As I understand it, ${small(connection)}.` : `I understand there may be a connection: ${small(connection)}.`] : []),
    ...(self ? [
      'I am not against the idea, and I am not accusing anyone. A few things settled before the vote would protect the association and the person doing the work.',
      '',
      'Before owners or the board vote on it, please:',
      ...SELF_ASKS(human(due)).map((x, n) => `${n + 1}. ${x}`),
    ] : [
    'I am not accusing anyone. I would like the association to be able to show owners that the process was clean.',
    '',
    'Please:',
    `1. Tell me in writing, by ${due}, whether any director, officer, relative of either, or the management company or its affiliates has a financial interest in the company doing this work.`,
    '2. Send me the contract and every bid or quote the association received for this work.',
    '3. Tell me who approved it, on what date, and where it is recorded in the minutes.',
    '4. Put it on the agenda of the next board meeting, with the contract attached.',
    ]),
    ...(fl ? [
      '',
      'Under Fla. Stat. §718.3027, a director or officer, or a relative of one, who has an interest in a contract with the association or in a business that deals with it must disclose it to the board. The proposed activity must be listed on the meeting agenda with the contract documents attached, the disclosure must be entered in the minutes, and approval requires a two-thirds vote of the other directors present. The existence of the contract must then be disclosed to the members, and members may vote to cancel it.',
    ] : []),
    // 伊利诺伊 HOA（非公寓）：765 ILCS 160/1-30(b)（2026-12-18 读过原文）。
    ...(state === 'Illinois' ? ['', condo ? CONFLICT_IL_CONDO : CONFLICT_IL] : []),
    // 亚利桑那 planned community（非公寓）：A.R.S. §33-1811（2026-12-18 读过原文）。
    ...(state === 'Arizona' ? ['', condo ? CONFLICT_AZ_CONDO : CONFLICT_AZ] : []),
    ...(flHoa ? [
      '',
      'If this is a homeowners\' association governed by Florida Statutes chapter 720, §720.3033(2) provides that when the association enters into a contract or other transaction with one of its directors, or with an entity in which a director is also a director or officer or is financially interested, the board must comply with §617.0832, enter the required disclosures into the written minutes of the meeting, and approve the contract by an affirmative vote of two-thirds of the directors present. At the next regular or special meeting of the members, the contract must be disclosed to the members; on the motion of any member it must be brought up for a vote and may be canceled by a majority vote of the members present, in which case the association is liable only for the reasonable value of goods and services provided up to the cancellation and not for any termination fee or penalty.',
    ] : []),
    '',
    self ? 'If these cannot be ready before the meeting, I ask that the vote wait until they are, and that the present contract stay in place until then.' : director ? `I am asking as a member of the board, so that we can settle this among ourselves. If it is not clear by ${human(addDays(today, 14))}, I ask that the connection and the contract be recorded in the minutes of the next open meeting, and that the director concerned leave any vote on it to the others.` : `If I do not have these by ${human(addDays(today, 14))}, I will send this letter to the other owners, since it is all owners' money, and ask that no further payment be approved until the board has discussed it at an open meeting.`,
    '',
    'Please reply to this email.',
    ...[name, home].filter(Boolean).length ? ['', ...[name, home].filter(Boolean)] : [],
  ].join('\n');
}
