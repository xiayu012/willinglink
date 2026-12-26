// 对方回信接回发起人原来那段网页对话，让 AI 接着走（2026-12-26）。罚款异议、账户纠正、公开记录、记录回信共用。
// 只接“发起人那封信上的收信人本人、发信域名核验过、不是自动回复”的回信。收信人不另外存：
// 发起人寄信时抄送了我们，收件表里就有那封信。找不到对话、认不出收信人的，原来怎么办还怎么办。
import { replyStep } from './escalation.mjs';
import { isAutoReply, ownWords } from './reply-steps.mjs';
import { parseSentLetter } from './sent-letter.mjs';

const address = (from) => (/<([^>]*)>/.exec(String(from))?.[1] ?? String(from)).trim().toLowerCase();
// 只认最早寄出的几封上的收信人（记录回信有物业、请求人两封，公开记录可能另给上级写申诉），
// 后来冒他名字发来的信加不进新的收信人。
const FIRST_LETTERS = 3;

/** 回 true 表示 AI 接手了。
 *  @param {any} db
 *  @param {{ reference: string, code: string, owner: string, sender: string, body: string, signed?: boolean, mailbox?: string, step?: (due: { vid: string, id: number }) => unknown }} mail code 是标题里的标记，如 FN */
export async function replyBack(db, { reference, code, owner, sender, body, signed = false, mailbox = 'contact@fretgone.com', step }) {
  const from = String(sender || '').toLowerCase(), mine = String(owner || '').toLowerCase();
  if (!signed || !from || from === mine || from === mailbox || isAutoReply(body)) return false;
  const rows = await db`select sender, recipients, body from fretgone.gmail_inbound_email where subject ilike ${`%[FG-${code}-${reference}]%`} order by received_at`;
  const letters = rows
    .filter((r) => address(r.sender) === mine)
    .map((r) => parseSentLetter({ subject: '', body: r.body, sender: mine, recipients: r.recipients ?? [], mailbox }))
    .filter((l) => l.to.length)
    .slice(0, FIRST_LETTERS);
  const letter = letters.findLast((l) => l.to.includes(from))?.letter;
  if (!letter) return false;
  return replyStep(db, { reference, letter }, from, ownWords(body).slice(0, 2000), step);
}

/** 罚款异议的个案在收信程序里处理：业主之外的回信走这里。回 true 表示这封归它了。
 *  @param {any} db @param {{ reference: string, sender: string, body: string, signed?: boolean, mailbox?: string, step?: (due: { vid: string, id: number }) => unknown }} mail */
export async function fineReplyBack(db, mail) {
  if (!mail.signed) return false;
  const [c] = await db`select owner_email, stage from fretgone.fine_dispute_case where reference=${mail.reference}`;
  if (!c || c.owner_email === mail.sender) return false;
  if (c.stage !== 'closed') await replyBack(db, { ...mail, code: 'FN', owner: c.owner_email });
  return true;
}
