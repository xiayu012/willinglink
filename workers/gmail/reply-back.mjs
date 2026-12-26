// 对方回信接回发起人原来那段网页对话，让 AI 接着走（2026-12-26）。罚款异议、账户纠正、公开记录、记录回信共用。
// 只接“发起人那封信上的收信人（或同一公司域名的同事）、发信域名核验过、不是自动回复”的回信。收信人不另外存：
// 发起人寄信时抄送了我们，收件表里就有那封信。找不到对话、认不出收信人的，原来怎么办还怎么办。
import { fromOtherSide, replyStep, signedBy } from './escalation.mjs';
import { isAutoReply, ownWords } from './reply-steps.mjs';
import { parseSentLetter } from './sent-letter.mjs';

const address = (from) => (/<([^>]*)>/.exec(String(from))?.[1] ?? String(from)).trim().toLowerCase();
// 只认最早寄出的几封上的收信人（记录回信有物业、请求人两封，公开记录可能另给上级写申诉），
// 后来冒他名字发来的信加不进新的收信人。
const FIRST_LETTERS = 3;

/** 带这个案号的来信，和发起人信上的收信人。 */
async function taggedMail(db, code, reference, mine, mailbox) {
  const rows = await db`select sender, recipients, body, received_at from fretgone.gmail_inbound_email where subject ilike ${`%[FG-${code}-${reference}]%`} order by received_at`;
  const letters = rows
    .filter((r) => address(r.sender) === mine)
    .map((r) => parseSentLetter({ subject: '', body: r.body, sender: mine, recipients: r.recipients ?? [], mailbox }))
    .filter((l) => l.to.length)
    .slice(0, FIRST_LETTERS);
  return { rows, letters };
}

/** 回 true 表示 AI 接手了。
 *  @param {any} db
 *  @param {{ reference: string, code: string, owner: string, sender: string, body: string, signed?: boolean, from?: string, mailbox?: string, step?: (due: { vid: string, id: number }) => unknown }} mail code 是标题里的标记，如 FN；from 是来信的 From 信头 */
export async function replyBack(db, { reference, code, owner, sender, body, signed = false, from: header = '', mailbox = 'contact@fretgone.com', step }) {
  const from = String(sender || '').toLowerCase(), mine = String(owner || '').toLowerCase();
  if (!signed || !from || from === mine || from === mailbox || isAutoReply(body)) return false;
  const { letters } = await taggedMail(db, code, reference, mine, mailbox);
  // 先认收信人本人；不是本人，再认同一公司域名的同事（和升级接力共用 fromOtherSide）。
  const letter = (letters.findLast((l) => l.to.includes(from)) ?? letters.findLast((l) => fromOtherSide(from, l.to, mine)))?.letter;
  if (!letter) return false;
  const words = ownWords(body).slice(0, 2000);
  // 写明是谁写的，格式同升级接力。
  return words ? replyStep(db, { reference, letter }, from, `${signedBy(header, from)}\n${words}`, step) : false;
}

/** 罚款异议的个案在收信程序里处理：业主之外的回信走这里。回 true 表示这封归它了。
 *  @param {any} db @param {{ reference: string, sender: string, body: string, signed?: boolean, from?: string, mailbox?: string, step?: (due: { vid: string, id: number }) => unknown }} mail */
export async function fineReplyBack(db, mail) {
  if (!mail.signed) return false;
  const [c] = await db`select owner_email, stage from fretgone.fine_dispute_case where reference=${mail.reference}`;
  if (!c || c.owner_email === mail.sender) return false;
  if (c.stage !== 'closed') await replyBack(db, { ...mail, code: 'FN', owner: c.owner_email });
  return true;
}

/** 到期要说“没收到答复”之前先看一眼：对方（本人或同事）回过没有。回过的给出哪天、AI 接手了没有。
 *  这里不要求域名核验：只用来不说假话，不把那封信里的任何字交给谁。
 *  @param {any} db @param {{ reference: string, code: string, owner: string, mailbox?: string }} about
 *  @returns {Promise<{ on: string, ai: boolean } | null>} */
export async function heardFrom(db, { reference, code, owner, mailbox = 'contact@fretgone.com' }) {
  const { rows, letters } = await taggedMail(db, code, reference, String(owner || '').toLowerCase(), mailbox);
  const mine = String(owner || '').toLowerCase(), to = letters.flatMap((l) => l.to);
  const got = rows.find((r) => r.received_at && address(r.sender) !== mine && fromOtherSide(address(r.sender), to, mine) && !isAutoReply(r.body));
  if (!got) return null;
  const [taken] = await db`select 1 as seen from fretgone.funnel_event where flow='escalation' and step='reply_ai' and ref=${reference} limit 1`;
  return { on: new Date(got.received_at).toLocaleDateString('en-CA', { timeZone: 'America/Los_Angeles' }), ai: Boolean(taken) };
}

/** 对方回过、AI 没接手：到期那天发给发起人的如实的一封。
 *  @param {'FN' | 'AC'} code @param {string} ref @param {string} sentOn @param {string} on */
export function heardEmail(code, ref, sentOn, on) {
  return {
    subject: `They wrote back on ${on}: is it settled? [FG-${code}-${ref}]`,
    body: [
      `You sent your letter on ${sentOn}. An email from the side you sent it to reached us on ${on}. As far as we know, the matter is still open.`,
      '',
      'If you do not have that email, ask them to send it to you.',
      '',
      code === 'FN' ? 'If they gave you a hearing date, reply HEARING and the date (like HEARING 2026-12-20). If it is settled, reply DONE.' : 'If it is fixed, reply DONE.',
      '',
      'FretGone',
    ].join('\n'),
  };
}
