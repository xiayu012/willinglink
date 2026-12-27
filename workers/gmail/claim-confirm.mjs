// 索赔案（open_claim 开的）：本人从自己邮箱回一个 YES 就算确认邮箱是本人的，和页面上填验证码一样（jimmy 2026-12-27：各只手同一种同意方式）。
// 只确认邮箱；寄给协会的那封仍要他在页面上点头。案卷链接照旧能用。
import { readGoAhead } from './owner-survey-reply.mjs';

const TAG = /\[FG-CL-([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\]/i;
export const claimTag = (caseId) => `[FG-CL-${caseId}]`;
export const claimReference = (subject) => String(subject || '').match(TAG)?.[1]?.toLowerCase() || null;

/** 回 true 表示这封归它了。不是 YES 的（补情况、发照片）留给后面的收信照常处理。 */
export async function handleClaimConfirm({ db, send, subject, body, sender, signed = false, auto = false }) {
  const id = claimReference(subject);
  if (!id || !sender || auto || readGoAhead(body) !== 'send') return false;
  const [c] = await db`select owner_email, data->>'ownerVerified' as done from fretgone.settlement_case where id = ${id}`;
  if (!c || c.owner_email !== sender) return false;
  const say = (lines) => send(sender, { subject: `Your damage claim file ${claimTag(id)}`, body: lines }).catch((e) => console.error('Claim note failed:', e.message));
  if (!signed) { await say('We could not confirm that this email came from you. Use the code button on your claim page instead.'); return true; }
  if (c.done === 'true') return true;
  await db`update fretgone.settlement_case set data = (data - 'verifyHash' - 'verifyAt') || '{"ownerVerified":true}'::jsonb, version = version + 1 where id = ${id}`;
  await say('Confirmed: this email is yours, so your claim page will not ask for a code. The association has not been contacted. You approve what goes to them on your claim page, using the link we sent you.');
  return true;
}
