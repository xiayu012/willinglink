// 董事写给全体董事的备忘（2026-12-18，读董事一侧没办成的帖子发现；露娜碾 600 帖，办成 43，全部是别的功能没管的）。
// 场景：会长或多数不经表决就办事、把这位董事排除在外、不给文件或账户权限。信只做三件事：要求上会表决、要董事履职需要的文件、把异议记进会议记录。
// 不引法条，不下结论（不说“违法”“无效”）。信不留 [方括号]，没填的整句省掉。
import { addDays, fineToday } from './fine-dispute.mjs';

export const DIRECTOR_ASKS = {
  vote: 'Decide it by a vote at a board meeting',
  documents: 'Send me the documents',
  access: 'Give me the same access as other directors',
  minutes: 'Record my objection in the minutes',
};
export const DIRECTOR_DAYS = 10;
const sentence = (s) => { const t = String(s ?? '').trim().replace(/\s+/g, ' '); return t ? (/[.!?]$/.test(t) ? t : `${t}.`) : ''; };

export function directorRecordLetter({ issue = '', asks = [], documents = '', position = '', hoaName = '', name = '', role = '', today = fineToday() }) {
  const due = addDays(today, DIRECTOR_DAYS);
  const picked = (Array.isArray(asks) ? asks : []).filter((k) => k in DIRECTOR_ASKS);
  const list = picked.length ? picked : ['vote', 'minutes'];
  const lines = {
    vote: 'Place this matter on the agenda of the next board meeting, or call a meeting for it, so that it is decided by a vote of the board and the vote is recorded. Until then, please take no further step on it.',
    documents: `Send every director${sentence(documents) ? ` the following: ${sentence(documents)}` : ' the contracts, invoices, bank statements, legal correspondence and other records that bear on this matter.'}`,
    access: 'Give me the same access as the other directors to the association\'s records, accounts, the manager and the association\'s attorney, or state in writing the provision of the bylaws under which it is withheld.',
    minutes: 'Record in the minutes of the next meeting that I raised this in writing on this date, and record my vote and my objection if the board proceeds.',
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
    '',
    'I am asking this so that the board acts as a board and each of us can meet our duty to the association. Please keep this memo with the board\'s records and reply to all.',
    '', ...sign,
  ].join('\n');
}
