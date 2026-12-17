// 申请批准修改自己的单元（2026-12-16，覆盖地图缺口四：空调、太阳能、烘干机排气、网线、安全纱窗……约 227 个帖子）。
// 业主写给董事会和物业，要书面决定、理由和复议程序；有残疾相关的需要时，另写明这也是合理便利/合理改建的请求。
// 只写 2026-12-16 读过原文的条文：
//   加州 Civil Code §4765（leginfo.legislature.ca.gov）：章程要求协会批准时，决定须出于善意、不得不合理/武断/反复无常，必须书面；
//   加州 Civil Code §714(a)(b)（leginfo，2026-12-17 读）：治理文件中实际禁止或限制安装使用太阳能系统的条款无效不可执行，只有“合理限制”（不显著增加成本——光伏系统超出原定成本 1000 美元、或效率下降超过 10% 才算显著——或允许成本和效率相当的替代系统）才有效；
//   德州 Property Code §202.010(b)(d)(e)（statutes.capitol.texas.gov）：协会不得包含或执行禁止或限制业主安装太阳能装置的条款（(d) 列了例外，如超出屋顶线、不在屋顶或围栏院内、未经事先批准）；(e) 满足条件的不得拒批，除非书面认定会严重妨碍他人使用土地；
//   佛州 Fla. Stat. §163.04(2)（leg.state.fl.us）：契约、声明等不得禁止或实际上禁止在建筑上安装太阳能集热器、晒衣绳等可再生能源装置，有审批权的主体不得拒绝，只可在南向或正南偏东西 45° 内指定屋顶位置，(3) 诉讼胜诉方可追偿律师费；
//   不批准要写明理由和董事会复议程序；申请人有权在董事会公开会议上要求复议。§4760(a)(2)：为残疾人改造单元，协会不得无正当理由拒绝。
//   联邦 Fair Housing Act 42 U.S.C. §3604(f)(3)(A)(B)（law.cornell.edu）：拒绝合理改建、拒绝在规则上做合理便利都构成歧视。
// 太阳能权利（CA §714、各州太阳能法）没读过原文，不写。别的州不写州法条文。信不留 [方括号]，没填的整句省掉。
import { addDays, fineToday } from './fine-dispute.mjs';

export const CHANGE_DAYS = 14;
export const CHANGES = {
  ac: 'an air conditioner',
  solar: 'solar panels',
  dryer: 'a dryer vent',
  internet: 'an internet or cable line',
  screens: 'security screens or doors',
  fence: 'a fence',
  exterior: 'an exterior change (paint, windows, doors or landscaping)',
  animal: 'an exception to the pet rules for an assistance animal',
  other: 'a change to my home',
};
const t = (x) => String(x || '').trim().replace(/[.\s]+$/, '');

export function changeRequestLetter({ change = 'other', details = '', disability: disabilityIn = false, applied = '', approval = '', interim = '', state = '', hoaName = '', name = '', home = '', today = fineToday() }) {
  const due = addDays(today, CHANGE_DAYS);
  const ca = state === 'California';
  // 助理动物是残疾相关的合理便利请求（联邦 FHA 3604(f)(3)(B) 的条文已读；HUD 对助理动物的指引没读，不写）
  const disability = disabilityIn || change === 'animal';
  return [
    hoaName ? `To the Board of Directors and the manager, ${hoaName}` : 'To the Board of Directors and the manager',
    '',
    `I am asking the board to approve ${CHANGES[change] || CHANGES.other}${home ? ` at ${t(home)}` : ''}.`,
    ...(details ? [`What I plan to do: ${t(details)}.`] : []),
    ...(applied ? [`I applied on ${t(applied)}.`] : []),
    ...(approval ? [`The association approved this in writing on ${t(approval)}.`] : []),
    ...(disability ? ['', 'I need this because of a disability. I ask you to treat this as a request for a reasonable accommodation, and a reasonable modification where it applies, under the Fair Housing Act, 42 U.S.C. §3604(f)(3). I can give you a letter from my health care provider that confirms the need.'] : []),
    '',
    'Please:',
    ...[
      `Tell me in writing, by ${due}, whether the board ${approval ? 'confirms its approval' : 'approves'}.`,
      'Send me the procedure and the time limit for deciding requests like this under the governing documents.',
      'If you disapprove, give me the reasons in writing and tell me how to ask the board to reconsider.',
      ...(interim ? [`Until you decide, tell me whether I may ${t(interim)}.`] : []),
      ...(approval ? ['If the board believes it can withdraw its written approval, tell me the provision it relies on and why.'] : []),
      ...(applied ? ['Tell me how many days the governing documents give the board to decide, and the date that period started.'] : []),
    ].map((a, i) => `${i + 1}. ${a}`),
    ...(change === 'solar' && state === 'Texas' ? [
      '',
      'Under Texas Property Code §202.010(b), a property owners\' association may not include or enforce a provision that prohibits or restricts a property owner from installing a solar energy device, except in the cases listed in §202.010(d). Under §202.010(e), it may not withhold approval if the provisions it is allowed to enforce are met, unless it determines in writing that the placement substantially interferes with the use and enjoyment of land by causing unreasonable discomfort or annoyance to persons of ordinary sensibilities.',
    ] : []),
    ...(change === 'solar' && state === 'Florida' ? [
      '',
      'Under Fla. Stat. §163.04(2), a deed restriction, covenant or declaration may not prohibit or have the effect of prohibiting solar collectors or other renewable energy devices on buildings, and a property owner may not be denied permission to install them by an entity with the power to approve alterations; that entity may only decide the roof location within an orientation to the south or within 45 degrees east or west of due south if that does not impair the effective operation of the collectors. Under §163.04(3), the prevailing party in litigation under this section is entitled to costs and reasonable attorney\'s fees.',
    ] : []),
    ...(ca ? [
      '',
      'Under California Civil Code §4765, the board must decide in good faith and not unreasonably, arbitrarily or capriciously, must decide in writing, and if it disapproves must explain why and describe the reconsideration procedure. If I am turned down, I ask for reconsideration at an open board meeting.',
      ...(change === 'solar' ? ['Under California Civil Code §714(a) and (b), a provision of a governing document that effectively prohibits or restricts the installation or use of a solar energy system is void and unenforceable, except for reasonable restrictions, meaning restrictions that do not significantly increase the cost of the system or significantly decrease its efficiency, or that allow an alternative system of comparable cost and benefits. For a photovoltaic system, significantly means more than $1,000 over the system cost as originally specified, or a decrease in efficiency of more than 10 percent.'] : []),
      ...(disability ? ['Under §4760(a)(2), the association may not deny approval of a modification for a person with a disability without good cause.'] : []),
    ] : []),
    '',
    'Please reply to this email.',
    ...[name, home].filter(Boolean).length ? ['', ...[name, home].filter(Boolean)] : [],
  ].join('\n');
}
