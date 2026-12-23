// “HOA 要进我家/院子”（2026-12-18，车轮先碾后做：说明碾 600 帖，露娜判办成 36 个，其中 24 个没有别的功能管，集中在最像的前 50 个里）。
// 协会、物业或它请的承包商要进单元、阳台、院子，或者没通知就进来过。业主写给董事会和物业：
// 请出示允许进入的条款；每次进入前书面通知日期、时间段和目的；约在双方同意、业主在场的时间；谁进来、谁对损坏负责。紧急情况除外。
// 不引任何法条，不说“你们无权进入”；信不留 [方括号]，没填的整句省掉。
import { clearSpaceLetter } from './clear-space.mjs';
import { human, onWhen } from './dates.mjs';
import { addDays, fineToday } from './fine-dispute.mjs';

export const ENTRY_DAYS = 7;
export const ENTRY_KINDS = {
  planned: 'They want to come in and I want it done properly',
  happened: 'They already came in without telling me',
  refused: 'I said no and they are threatening a fine or forced entry',
  clear: 'They want me to move my things so work can be done',
};
const sentence = (s) => { const t = String(s ?? '').trim().replace(/\s+/g, ' '); return t ? (/[.!?]$/.test(t) ? t : `${t}.`) : ''; };
const t = (x) => String(x ?? '').trim().replace(/[.\s]+$/, '');

export function entryNoticeLetter({ kind = '', where = '', purpose = '', when = '', times = '', hoaName = '', name = '', home = '', help = '', today = fineToday() }) {
  if (kind === 'clear') return clearSpaceLetter({ where, purpose, when, times, help, hoaName, name, home, today });
  const due = addDays(today, ENTRY_DAYS);
  const place = t(where) || 'my home';
  const open = kind === 'happened'
    ? `I am writing because someone acting for the association entered ${place}${onWhen(when)} without notice to me.`
    : kind === 'refused'
      ? `I am writing about the association's demand to enter ${place}. I am not refusing access that the governing documents allow. I am asking for it to be done properly.`
      : `I am writing about the association's request to enter ${place}${onWhen(when)}.`;
  return [
    hoaName ? `To the Board of Directors and the manager, ${hoaName}` : 'To the Board of Directors and the manager',
    '',
    open,
    ...(sentence(purpose) ? [`The purpose I was given: ${sentence(purpose)}`] : []),
    '',
    `Please send me, by ${human(due)}:`,
    '1. The provision of the governing documents that allows the association to enter, with its wording.',
    `2. ${kind === 'happened' ? 'Who entered, on whose instruction, for what purpose, and what was done.' : 'Written notice of the date, the time window and the purpose of the entry, and the names of the people or the company who will come.'}`,
    '3. Confirmation that, except in a real emergency, entry will be at a time we agree on, with me or someone I name present.',
    '4. Who is responsible for any damage, and the insurance of any contractor who comes in.',
    ...(sentence(times) ? ['', `Times that work for me: ${sentence(times)}`] : []),
    ...(kind === 'refused' ? ['', 'Until we have agreed a time, please do not fine me or enter without me.'] : []),
    '',
    // 2026-12-22 jimmy：寄信要带后果。
    `If I have no answer by ${human(due)}, I will send this letter to the other owners and ask that it be put on the agenda of the next board meeting, and I will claim from the association any loss caused by an entry made without the notice the governing documents require.`,
    '',
    'Please reply to this email.',
    ...([name, home].filter(Boolean).length ? ['', ...[name, home].filter(Boolean)] : []),
  ].join('\n');
}
