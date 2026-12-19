// 第二封信：已经问过、没人理或一直拖（2026-12-18，先碾后做：Haiku 900 帖办成 184，其中原来没人办成 61）。
// 只复述当事人说的事实，要求：限期书面答复、列入下次董事会议程并记录回应、抄送全体董事。不引法条、不威胁。
import { addDays, fineToday } from './fine-dispute.mjs';

export const ASKED_HOW = { email: 'By email', letter: 'By letter', talk: 'In person or at a meeting', phone: 'By phone' };
export const GOT_WHAT = { nothing: 'No answer at all', stall: 'Told to wait, again and again', vague: 'A vague answer that settles nothing', no: 'A no without a reason' };
export const SECOND_NOTICE_DAYS = 10;
const sentence = (s) => { const t = String(s ?? '').trim().replace(/\s+/g, ' '); return t ? (/[.!?]$/.test(t) ? t : `${t}.`) : ''; };
const t = (x) => String(x ?? '').trim().replace(/[.\s]+$/, '');
const HOW = { email: 'by email', letter: 'by letter', talk: 'in person', phone: 'by phone' };
const GOT = { nothing: 'I have received no answer.', stall: 'I have been told to wait more than once, and nothing has happened.', vague: 'The answer I received does not settle the matter.', no: 'I was told no, without a reason or the provision it rests on.' };

export function secondNoticeLetter({ asked = '', when = '', how = '', got = '', want = '', hoaName = '', name = '', home = '', today = fineToday() }) {
  const due = addDays(today, SECOND_NOTICE_DAYS);
  const way = HOW[/** @type {keyof typeof HOW} */ (how)];
  const what = t(asked);
  const sign = [name, home].filter(Boolean);
  return [
    hoaName ? `To the Board of Directors and the manager, ${hoaName}` : 'To the Board of Directors and the manager', '',
    `This is a follow-up to a request I already made${t(when) ? ` on ${t(when)}` : ''}${way ? `, ${way}` : ''}.`,
    ...(what ? [`What I asked: ${sentence(what)}`] : []),
    GOT[/** @type {keyof typeof GOT} */ (got)] ?? GOT.nothing,
    '',
    `Please do the following by ${due}:`,
    `1. Answer in writing${sentence(want) ? `, and do this: ${sentence(want)}` : ', saying what will be done, by whom and by what date.'}`,
    '2. If the answer is no, give the reason and the provision of the governing documents it rests on.',
    '3. Put this matter on the agenda of the next board meeting and record the board\'s response in the minutes.',
    '4. Forward this letter to every director.',
    '',
    'I am keeping a dated record of my requests. Please reply to this email.',
    ...(sign.length ? ['', ...sign] : []),
  ].join('\n');
}
