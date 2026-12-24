// 同一个人的两个键（2026-12-24，送达层）：web:<fg_vid>、email:<小写地址>、sms:<+1号码>。挑渠道时据此知道还能从哪儿找到他。
// 只记有凭证的，猜的不进（话里打的地址、同一网络、同名同单元都不算）。
// 现在只有一种凭证 case_mail：某浏览器点出的信带着案号，后来带这个案号的第一封信寄到我们这里，且发件邮箱过了发信域名的签名核验。
// “本号短信”还没有能记的时刻：短信号码本身可信，但没有哪条短信同时证明了他的另一个键。
const key = (k) => String(k || '').trim().toLowerCase();

/** 发件人是不是真的从他自己的邮箱寄的：只认 Gmail 自己加的那条核验结果（它排在最前面）。 */
export function signedBySender(message, sender) {
  const domain = key(sender).split('@')[1];
  const found = (message?.payload?.headers || []).find((h) => String(h.name).toLowerCase() === 'authentication-results');
  const result = key(found?.value).replace(/\s+/g, ' ');
  if (!domain || !result.startsWith('mx.google.com')) return false;
  if (new RegExp(`\\bdmarc=pass\\b[^;]*header\\.from=${domain.replaceAll('.', '\\.')}(?![a-z0-9.-])`).test(result)) return true;
  return result.split(';').some((part) => /\bdkim=pass\b/.test(part) && new RegExp(`header\\.(?:i|d)=[^ ]*[@=.]${domain.replaceAll('.', '\\.')}(?![a-z0-9.-])`).test(part));
}

/** 记一对。记不上只打一行日志；收信在事务里，所以能开 savepoint 就开。 */
export async function bindKeys(db, one, other, proof) {
  const [a, b] = [key(one), key(other)].sort();
  if (!a || !b || a === b) return;
  const put = (q) => q`insert into fretgone.binding (a, b, proof) values (${a}, ${b}, ${proof}) on conflict (a, b) do nothing`;
  try {
    await (db.savepoint ? db.savepoint((sp) => put(sp)) : put(db));
  } catch (e) {
    console.error('Binding not noted:', proof, e.message);
  }
}

/** 案号寄到了：认最早那次点击的浏览器（案号印在标题上，收信人之后也看得到，后来的点击不算）。 */
export async function bindCaseMail(db, ref, sender) {
  try {
    const find = (q) => q`select vid from fretgone.funnel_event where flow='letter_ref' and ref=${ref} and vid is not null order by id limit 1`;
    const [tap] = await (db.savepoint ? db.savepoint((sp) => find(sp)) : find(db));
    if (tap?.vid) await bindKeys(db, `web:${tap.vid}`, `email:${sender}`, 'case_mail');
  } catch (e) {
    console.error('Binding not noted: case_mail', ref, e.message);
  }
}
