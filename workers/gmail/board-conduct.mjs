// “某位董事对我态度恶劣/针对我/独断专行”（2026-12-18，车轮先碾后做：说明碾 600 帖，露娜判办成 52 个，其中 44 个没有别的功能管，另有 194 个办成一半）。
// 业主（或另一位董事）写给全体董事会，不是写给那个人：按日期写下发生了什么；请董事会确认那人是否有董事会授权；
// 以后只通过一个书面联系人打交道；把这件事排上下次公开会议。中性，只写事实，不骂人、不指控犯罪，不引法条。
// 邻居之间的威胁骚扰不归这里（那是警察的事）；信不留 [方括号]，没填的整句省掉。
import { addDays, fineToday } from './fine-dispute.mjs';

export const CONDUCT_DAYS = 14;
export const CONDUCT_KINDS = {
  rude: 'Rude, hostile or intimidating toward me',
  singled: 'Singling me out or retaliating against me',
  alone: 'Acting alone, without the board deciding',
  private: 'Sharing or misusing my private information',
};
const WHAT = {
  rude: 'has been hostile or intimidating toward me',
  singled: 'has singled me out or retaliated against me',
  alone: 'has acted on the association\'s behalf without a decision of the board',
  private: 'has shared or misused my private information',
};
const sentence = (s) => { const t = String(s ?? '').trim().replace(/\s+/g, ' '); return t ? (/[.!?]$/.test(t) ? t : `${t}.`) : ''; };
const t = (x) => String(x ?? '').trim().replace(/[.\s]+$/, '');

export function boardConductLetter({ kind = '', who = '', what = '', when = '', director = false, hoaName = '', name = '', home = '', today = fineToday() }) {
  const due = addDays(today, CONDUCT_DAYS);
  const person = t(who) || 'a member of the board';
  return [
    hoaName ? `To the Board of Directors, ${hoaName}` : 'To the Board of Directors',
    '',
    `I am writing to the whole board${director ? ', as a fellow director,' : ''} about the conduct of ${person}, who ${WHAT[/** @type {keyof typeof WHAT} */ (kind)] ?? 'has treated me in a way I ask the board to look at'}.`,
    ...(sentence(what) ? [`What happened: ${sentence(what)}`] : []),
    ...(t(when) ? [`When: ${t(when)}.`] : []),
    'I am stating what happened as I experienced it. I am not asking the board to take my word without hearing the other side.',
    '',
    'Please:',
    `1. Tell me in writing, by ${due}, whether ${person} was acting with the authority of the board.`,
    '2. Name one person I should deal with on association matters from now on, in writing only.',
    '3. Put this on the agenda of the next board meeting and tell me what the board decides.',
    "4. Send me the association's code of conduct or ethics policy for directors, if it has one.",
    // 2026-12-18 整堆读主席独断 37 帖：董事责任险的保险公司是个会认真对待的第三方；董事会为保住保单一般要向它报告。
    "5. If the association carries directors' and officers' liability insurance, report this matter to that insurer and tell me that you have.",
    '',
    `If I have no answer by ${due}, I will share this letter with the other owners and collect signatures for a special meeting about it.`,
    '',
    'Please keep this letter in the association\'s records. Please reply to this email.',
    ...([name, home].filter(Boolean).length ? ['', ...[name, home].filter(Boolean)] : []),
  ].join('\n');
}
