// 要来的材料发到每一户（2026-12-23，r/HOA 15xszmo：纽约 500 多户要投票追认章程，材料只到了一个人手里）。
// jimmy：“根本没有触及到全体业主……没有成功的跑通闭环的感觉。”所以读完材料、或到期没回时，给本人一个链接：打开就是填好的“问问每一户”。
// 链接里只放“哪次索取.签名”，内容在网页那边按编号现取，不把材料塞进网址。单独一个文件：escalation 和 received-records 都要用。
import { createHmac, timingSafeEqual } from 'node:crypto';

const secret = () => process.env.FRETGONE_MATTER_SECRET?.trim() || process.env.GOOGLE_GMAIL_CLIENT_SECRET?.trim() || '';
const CASE = /^(?:ES|PR|FU|CR|TH|OL):[A-Za-z0-9]{6,40}$/;

export function everyHomeKey(caseKey) {
  const key = secret();
  if (!key || !CASE.test(String(caseKey))) return '';
  return `${String(caseKey).replace(':', '-')}.${createHmac('sha256', key).update(`every-home:${caseKey}`).digest('hex').slice(0, 32)}`;
}

/** 校验链接，返回是哪次索取；不对返回 null。 */
export function caseFromKey(key) {
  const [id, sig] = String(key || '').split('.');
  const caseKey = (id || '').replace('-', ':');
  const want = everyHomeKey(caseKey).split('.')[1];
  if (!want || !sig || want.length !== sig.length) return null;
  return timingSafeEqual(Buffer.from(want), Buffer.from(sig)) ? caseKey : null;
}

/** 没有密钥或编号认不出时是空字符串，信里就不写这一步。 */
export function everyHomeUrl(caseKey) {
  const key = everyHomeKey(caseKey);
  return key ? `${(process.env.AMENDMENT_BASE_URL || 'https://fretgone.com').replace(/\/$/, '')}/owner-survey?key=${key}` : '';
}
