// 董事或管理公司和承包商有利益关系（2026-12-16，覆盖地图缺口六：董事开的围栏公司、前主席当物业经理、管理公司推荐自己的姊妹公司，约 102 个帖子）。
// 业主写给董事会和物业：问清有没有关系、要合同和所有报价、要求按程序披露并列入议程。信中性，不指控，不留 [方括号]，没填的整句省掉。
// 只写 2026-12-16 读过原文的一条：佛州公寓 Fla. Stat. §718.3027（flsenate.gov 2025 版）：董事、高管及其亲属须向董事会披露可能构成利益冲突的活动；
//   与协会签合同或在和协会做生意的实体中有利益，在没有事先通知时推定为利益冲突；须列入会议议程、合同文件附在议程上、披露写入会议记录；
//   批准需要其他到场董事三分之二的赞成票；之后向全体业主披露，经任何业主动议，业主可以过半数取消该合同，且协会只付已提供货物和服务的合理价值、无终止费。
// 别的州一律不写条文号（没读过）。
import { addDays, fineToday } from './fine-dispute.mjs';

export const CONFLICT_DAYS = 14;
const t = (x) => String(x || '').trim().replace(/[.\s]+$/, '');

export function conflictNoticeLetter({ work = '', vendor = '', connection = '', amount = '', state = '', condo = false, hoaName = '', name = '', home = '', today = fineToday() }) {
  const due = addDays(today, CONFLICT_DAYS);
  const fl = state === 'Florida' && condo;
  return [
    hoaName ? `To the Board of Directors and the manager, ${hoaName}` : 'To the Board of Directors and the manager',
    '',
    `I am writing about ${work ? t(work) : 'work the association has contracted or plans to contract'}${vendor ? ` with ${t(vendor)}` : ''}${amount ? `, about ${t(amount)}` : ''}.`,
    ...(connection ? [`I understand there may be a connection: ${t(connection)}.`] : []),
    'I am not accusing anyone. I would like the association to be able to show owners that the process was clean.',
    '',
    'Please:',
    `1. Tell me in writing, by ${due}, whether any director, officer, relative of either, or the management company or its affiliates has a financial interest in the company doing this work.`,
    '2. Send me the contract and every bid or quote the association received for this work.',
    '3. Tell me who approved it, on what date, and where it is recorded in the minutes.',
    '4. Put it on the agenda of the next board meeting, with the contract attached.',
    ...(fl ? [
      '',
      'Under Fla. Stat. §718.3027, a director or officer, or a relative of one, who has an interest in a contract with the association or in a business that deals with it must disclose it to the board. The proposed activity must be listed on the meeting agenda with the contract documents attached, the disclosure must be entered in the minutes, and approval requires a two-thirds vote of the other directors present. The existence of the contract must then be disclosed to the members, and members may vote to cancel it.',
    ] : []),
    '',
    'Please reply to this email.',
    ...[name, home].filter(Boolean).length ? ['', ...[name, home].filter(Boolean)] : [],
  ].join('\n');
}
