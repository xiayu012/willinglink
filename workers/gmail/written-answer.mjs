// “请董事会把答复写下来”（2026-12-18，车轮：抽 1200 个没被任何功能办成的帖子，最大一类缺口约五分之一——
// 业主不确定一条规则是什么意思、适不适用于自己、这件事归谁管，或做之前想先问清楚；口头答复、各说各的、没人回）。
// 业主写给董事会和管理公司：把问题写清，请对方书面回答、指出依据的条款，答复前先不罚。
// 不引任何法条，不替业主下结论；信不留 [方括号]，没填的整句省掉。
import { addDays, fineToday } from './fine-dispute.mjs';
import { inquiryRule, mustCertify, splitQuestions } from './owner-inquiry.mjs';
import { ROAD_ASKS, roadJob } from './road-care.mjs';

export const ANSWER_DAYS = 14;
export const ANSWER_KINDS = {
  meaning: 'What a rule or document provision means',
  applies: 'Whether a rule applies to my situation',
  responsible: 'Who is responsible: the association or the owner',
  allowed: 'Whether something is allowed, before I do it',
};
const ASK = {
  meaning: "I am asking for the association's written answer on what a rule means.",
  applies: "I am asking for the association's written answer on whether a rule applies to my situation.",
  responsible: "I am asking for the association's written answer on who is responsible for this: the association or me as the owner.",
  allowed: "Before I go ahead, I am asking for the association's written answer on whether this is allowed.",
};
const sentence = (s) => { const t = String(s ?? '').trim().replace(/\s+/g, ' '); return t ? (/[.!?]$/.test(t) ? t : `${t}.`) : ''; };

export function writtenAnswerLetter({ kind = '', question = '', told = '', hold = false, silent = false, state = '', notCondo = false, hoaName = '', name = '', home = '', today = fineToday() }) {
  // 法律给了期限的州（佛州公寓、华盛顿）照法律的期限走，不另写一个更短的日子（2026-12-23，1q6wn3x）。
  const rule = inquiryRule({ state, notCondo });
  const legal = mustCertify({ state, notCondo });
  const due = legal ? 'within 30 days after you receive this letter' : `by ${addDays(today, ANSWER_DAYS)}`;
  const many = splitQuestions(question);
  const q = many.length > 1 ? '' : sentence(question);
  const heard = sentence(told);
  return [
    hoaName ? `To the Board of Directors and the manager, ${hoaName}` : 'To the Board of Directors and the manager',
    '',
    ...(legal ? ['Sent by certified mail, return receipt requested. This is a written inquiry to the board.', ''] : []),
    many.length > 1
      ? "I am asking for the association's answers to the questions below, in writing."
      : ASK[/** @type {keyof typeof ASK} */ (kind)] ?? "I am asking for the association's answer to a question, in writing.",
    ...(silent ? ['I have written to the association before and have not had an answer.'] : []),
    ...(many.length > 1 ? ['', 'My questions:', ...many.map((x, i) => `${i + 1}. ${x}`)] : []),
    ...(q ? ['', `My question: ${q}`] : []),
    ...(heard ? ['', `What I have been told so far: ${heard}`] : []),
    '',
    `Please reply ${due} with:`,
    many.length > 1 ? "1. The association's answer to each question." : "1. The association's answer.",
    '2. The exact provision it relies on: the document, the section number and its wording.',
    '3. Who gave the answer: the board, or the manager on the board\'s behalf.',
    ...(roadJob(`${question} ${told}`) ? ROAD_ASKS : []),
    ...(rule ? ['', rule.law] : []),
    ...(hold ? ['', 'Until I have this answer, please do not fine me or take other action about this matter.'] : []),
    // 2026-12-18 jimmy：信里写明后果。
    '',
    legal
      ? 'If I have no answer in that time, I will share this letter and the mailing receipt with the other owners, ask for it to be put on the agenda of the next board meeting, and rely on the record that I asked and was not answered.'
      : `If I have no answer ${due}, I will share this letter with the other owners and ask for it to be put on the agenda of the next board meeting, and I will rely on the record that I asked and was not answered.`,
    '',
    legal
      ? 'Please reply in writing to the address below or by email, so that we both have the answer on record.'
      : 'I am asking so that I can follow the rules as the association reads them. Please reply to this email so that we both have the answer on record.',
    ...([name, home].filter(Boolean).length ? ['', ...[name, home].filter(Boolean)] : []),
  ].join('\n');
}
