// “回应一封违规通知或警告”（2026-12-18，车轮：拿这个功能的说明先碾一遍，最像的 900 个帖子里完全办成 273 个，其中 185 个没有别的功能管）。
// 罚款异议（fine-dispute）只在有听证法律的州可用、针对已经开出的罚款；这个功能任何州都能用，针对通知、警告、指控本身：
// 业主书面回应：请对方给出依据的具体条款、证据（照片、日期、谁看到的）、到底要改什么和期限；写下自己的说法；
// 请对方撤销或在答复前不再处理。不替业主说“我没违规”；信不留 [方括号]，没填的整句省掉。
// 法条：只点出该州“罚款前通知与听证”那条法的名字（来自 fine-dispute-states.mjs 已逐州核对的表，HOA 和公寓分开），不展开、不下结论；表里没有法的州不提法律。
// 读帖 2026-12-19（1q5ch63 去问外墙朽木、反收到违规；1tllh0y 协会的承包商撞坏围栏、罚业主；1twtgmt 公共地的杂草蔓延过来、罚业主）：该协会管的事开到了业主头上。
import { human } from './dates.mjs';
import { addDays, fineToday } from './fine-dispute.mjs';
import { fineRule } from './fine-dispute-states.mjs';
import { RULES_SC, VIOLATION_AZ, VIOLATION_AZ_CONDO } from './law-notes.mjs';

export const VIOLATION_DAYS = 14;
export const VIOLATION_STANCES = {
  unclear: 'The notice does not say clearly what I did or what to fix',
  disagree: 'I do not think I broke the rule',
  fixed: 'I already fixed it',
  time: 'I will fix it and need a clear deadline',
  theirs: 'It is the association\'s to maintain, or its contractor caused it',
};
const SIDE = {
  unclear: 'The notice does not tell me clearly what the violation is or what I am expected to do.',
  disagree: 'I do not believe I have broken a rule.',
  fixed: 'The matter in the notice has already been corrected.',
  theirs: 'I believe what the notice describes is the association\'s to maintain, or was caused by its contractor or by the common area.',
  time: 'I intend to correct this and need to know exactly what is required and by when.',
};
const sentence = (s) => { const t = String(s ?? '').trim().replace(/\s+/g, ' '); return t ? (/[.!?]$/.test(t) ? t : `${t}.`) : ''; };

export function violationResponseLetter({ stance = '', about = '', noticeDate = '', side = '', hold = true, state = '', condo = false, hoaName = '', name = '', home = '', today = fineToday() }) {
  const due = human(addDays(today, VIOLATION_DAYS));
  const [a, s] = [String(about ?? '').trim().replace(/\s+/g, ' ').replace(/[.\s]+$/, ''), sentence(side)];
  const d = String(noticeDate ?? '').trim().replace(/[.\s]+$/, '');
  const fixed = stance === 'fixed';
  const rule = state ? fineRule(state, condo ? 'condo' : 'hoa') : null;
  const law = rule && !rule.none && rule.law ? rule.law : '';
  return [
    hoaName ? `To the Board of Directors and the manager, ${hoaName}` : 'To the Board of Directors and the manager',
    '',
    `I am replying to the violation notice${d ? ` dated ${d}` : ' I received'}${a ? ` about ${a}` : ''}.`,
    ...(SIDE[/** @type {keyof typeof SIDE} */ (stance)] ? [SIDE[/** @type {keyof typeof SIDE} */ (stance)]] : []),
    ...(s ? [s] : []),
    '',
    `Please send me, by ${due}:`,
    '1. The exact rule the notice relies on: the document, the section number and its wording.',
    '2. The evidence: any photo, the date and time it was observed, and who observed it or made the complaint (a name may be left out, but please say whether it was a board member, the manager, an inspector or another owner).',
    fixed ? '3. Written confirmation that the matter is closed and that no fine or charge has been or will be added to my account.' : '3. Exactly what I am expected to do, and by what date.',
    ...(fixed ? [] : ['4. What happens next under the association\'s enforcement policy, including any hearing I am entitled to before a fine.']),
    ...(stance === 'theirs' ? ['5. The provision of the governing documents that makes this my responsibility. If it is the association\'s, please withdraw the notice and tell me when the association will fix it.'] : []),
    // 亚利桑那 planned community（非公寓）有专门针对违规通知的条文 §33-1803(C)(D)(E)：比只点法名更有用，替换掉那一句。信要按该条用挂号信寄才触发 10 个工作日的答复期，页面步骤里说明。
    ...(state === 'Arizona' && !fixed ? ['', condo ? VIOLATION_AZ_CONDO : VIOLATION_AZ] : []),
    // 南卡没有“罚款前听证”的法，但规则必须登记才可执行（§27-30-130，2026-12-18 读过原文，公寓也适用）：请对方给出登记信息。
    ...(state === 'South Carolina' && !fixed ? ['', RULES_SC] : []),
    ...(law && !fixed && state !== 'Arizona' ? ['', `I understand that in ${state}, notice and a hearing before a fine are governed by ${law}. Please tell me how the association is following it in my case.`] : []),
    ...(hold ? ['', 'Until I have this, please do not fine me or take further action on this notice.'] : []),
    '',
    'Please reply to this email so that we both have a record.',
    ...([name, home].filter(Boolean).length ? ['', ...[name, home].filter(Boolean)] : []),
  ].join('\n');
}
