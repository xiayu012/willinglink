// 董事或管理公司和承包商有利益关系（2026-12-16，覆盖地图缺口六：董事开的围栏公司、前主席当物业经理、管理公司推荐自己的姊妹公司，约 102 个帖子）。
// 业主写给董事会和物业：问清有没有关系、要合同和所有报价、要求按程序披露并列入议程。信中性，不指控，不留 [方括号]，没填的整句省掉。
// 只写 2026-12-16 读过原文的一条：佛州公寓 Fla. Stat. §718.3027（flsenate.gov 2025 版）：董事、高管及其亲属须向董事会披露可能构成利益冲突的活动；
//   与协会签合同或在和协会做生意的实体中有利益，在没有事先通知时推定为利益冲突；须列入会议议程、合同文件附在议程上、披露写入会议记录；
//   批准需要其他到场董事三分之二的赞成票；之后向全体业主披露，经任何业主动议，业主可以过半数取消该合同，且协会只付已提供货物和服务的合理价值、无终止费。
// 佛州 HOA（非公寓）Fla. Stat. §720.3033(2)（2026-12-18 读自 leg.state.fl.us，2026 年版）：协会与董事或董事有利益的实体签合同时，董事会须遵守 §617.0832、
//   把披露写入会议记录、由到场董事三分之二赞成批准、在下一次业主会议上向业主披露；经任何业主动议可付表决，到场业主过半数可取消，协会只付已提供部分的合理价值、无终止费。
// 别的州一律不写条文号（没读过）。
import { addDays, fineToday } from './fine-dispute.mjs';
import { human } from './dates.mjs';
import { CONFLICT_AZ, CONFLICT_AZ_CONDO, CONFLICT_IL, CONFLICT_IL_CONDO } from './law-notes.mjs';

export const CONFLICT_DAYS = 14;
const t = (x) => String(x || '').trim().replace(/[.\s]+$/, '');

export function conflictNoticeLetter({ work = '', vendor = '', connection = '', amount = '', state = '', condo = false, hoaName = '', name = '', home = '', today = fineToday() }) {
  const due = addDays(today, CONFLICT_DAYS);
  const fl = state === 'Florida' && condo;
  const flHoa = state === 'Florida' && !condo;
  return [
    hoaName ? `To the Board of Directors and the manager, ${hoaName}` : 'To the Board of Directors and the manager',
    '',
    // 2026-12-20 实跑：“about ” 后面接整句会读成病句（about A contractor…），所以描述另起一句。
    `I am writing about work the association has contracted or may be paying for${vendor ? ` with ${t(vendor)}` : ''}${amount ? `, about ${t(amount)}` : ''}.`,
    ...(work ? [`The work: ${t(work)}.`] : []),
    ...(connection ? [`What makes me ask: ${t(connection)}.`] : []),
    'I am not accusing anyone. I would like the association to be able to show owners that the process was clean.',
    '',
    'Please:',
    `1. Tell me in writing, by ${due}, whether any director, officer, relative of either, or the management company or its affiliates has a financial interest in the company doing this work.`,
    '2. Send me the contract and every bid or quote the association received for this work.',
    '3. Tell me who approved it, on what date, and where it is recorded in the minutes.',
    '4. Put it on the agenda of the next board meeting, with the contract attached.',
    '5. Keep every contract, invoice, payment record and message about this work.',
    '',
    'A written answer helps everyone. If the work was disclosed, properly approved and paid for by the right party, these records close the question, I will say so to anyone who asks, and directors who had no part in it have that on record. If something was missed, the board can correct it itself before it becomes a larger dispute.',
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
    `If I do not have these by ${human(addDays(today, 14))}, I will send this letter to the other owners, since it is all owners' money, and ask that no further payment be approved until the board has discussed it at an open meeting.`,
    '',
    'Please reply to this email.',
    ...[name, home].filter(Boolean).length ? ['', ...[name, home].filter(Boolean)] : [],
  ].join('\n');
}
