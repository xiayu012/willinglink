// 向州里（或别的官方办公室）递了投诉以后，替他盯着日子（2026-12-26 连着走一遍时发现：信和电话都有人跟，递交以后没人跟）。
// 他在网页对话里说“我递了投诉，编号是……”：记下哪天递的、编号、哪个办公室；到日子写一句固定的话进发件表 fretgone.outbox，由送达层去说。
// 不叫模型。借用 fretgone.funnel_event：flow='filing_watch'，step=web:<浏览器号>，ref 是 waiting / asked。
import { stateOffice } from './state-office.mjs';

const FILED = /\b(?:i|we)(?:['’]ve| have)?\s+(?:(?:just|already|finally|also)\s+)*(?:filed|submitted|lodged|mailed in|sent in)\b[^.!?\n]{0,60}\b(?:complaints?|petition|affidavit|dispute form|request for (?:assistance|mediation|investigation))\b/i;
const FILED_ZH = /(?:我|我们)(?:已经|刚刚?|今天|昨天|也)*(?:向|给|在|跟)?[^。！？\n]{0,20}(?:递|提交|递交|交)了?[^。！？\n]{0,12}(?:投诉|申诉|申请书)|(?:投诉|申诉)[^。！？\n]{0,6}(?:已经)?(?:递|提交|递交|交)(?:上去)?了/;
// 交给协会自己的不算：那有信和电话两条线跟着。
const OFFICIAL = /\b(?:state|division|department|attorney general|ombudsman|commission|agency|county|city|hud|real estate|cfpb|bbb)\b|州|政府|部门|检察长|监察|委员会|市里|县里|HUD/i;
const NUMBER = /\b(?:confirmation|case|reference|complaint|file|tracking|ticket)\s*(?:number|no\.?|#|id)?\s*(?:is|was|:|#)?\s*#?\s*([A-Z0-9][A-Z0-9-]{3,24})\b|(?:编号|案号|回执号|确认号)[^A-Za-z0-9\n]{0,6}([A-Za-z0-9][A-Za-z0-9-]{3,24})/gi;
const plusDays = (ymd, n) => new Date(Date.parse(`${ymd}T12:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
export const WAIT_DAYS = 30;

/** 他这句话是不是在说“递给官方了”；是就返回编号（没说就空着）。 */
export function filedIn(text) {
  const t = String(text ?? '');
  const sentence = t.split(/(?<=[.!?。！？])\s*|\n/).find((s) => FILED.test(s) || FILED_ZH.test(s));
  if (!sentence || /\b(?:if|when|once|before|should|until)\s+(?:i|we)\b/i.test(sentence) || /如果|要是|等我|该不该/.test(sentence)) return undefined;
  const number = [...t.matchAll(NUMBER)].map((m) => m[1] ?? m[2]).find((n) => /\d/.test(n)) ?? '';
  return OFFICIAL.test(sentence) || (number && OFFICIAL.test(t)) ? { number } : undefined;
}

/** 要记的一条。today 是加州日期。state 是他说过的州（全名，大小写都行：states.ts 给的是小写），不知道就空着。 */
export function filingToWatch(text, { state: where = '', condo = false, today }) {
  const state = where.replace(/\b(?!of\b)[a-z]/g, (c) => c.toUpperCase());
  const filed = filedIn(text);
  if (!filed) return undefined;
  // 他说的是州里才写州里那个办公室的名字，别的（HUD、县里）不猜。
  const named = /\b(?:state|division|department|attorney general|ombudsman|real estate)\b|州/i.test(text) && state ? stateOffice(state)?.office ?? '' : '';
  return { number: filed.number, office: named, zh: /[\u4e00-\u9fff]/.test(text), filed: today, ask: plusDays(today, WAIT_DAYS), ...(state === 'Florida' && condo && named ? { rule: 'florida-condo' } : {}) };
}

/** 到日子对他说的话。代码写死，不叫模型。佛州那句的依据是 state-offices.mjs（公寓投诉 30 天内要确认收到）。 */
export function filingWords(w) {
  if (w.zh) return `您告诉我递了投诉，到现在 ${WAIT_DAYS} 天了${w.number ? `（编号 ${w.number}）` : ''}。${w.rule ? '佛州法律规定，这个部门要在 30 天内确认收到公寓的投诉。' : ''}他们回复您了吗？没有的话告诉我，我来写一封催问的信${w.number ? '，把编号写上' : ''}。`;
  return `It has been ${WAIT_DAYS} days since you told me you filed your complaint${w.office ? ` with the ${w.office.replace(/^the /i, '')}` : ''}${w.number ? ` (number ${w.number})` : ''}.${w.rule ? ' Florida law gives that office 30 days to acknowledge a condominium complaint.' : ''} Have you heard from them? If not, tell me, and I will write a short follow-up${w.number ? ' that quotes your number' : ''}.`;
}

/** 到了日子的，每条只说一次。这张表别的 flow 的 detail 不一定是 JSON，所以先认 flow 再解。 */
export async function filingWatchClock({ sql, today }) {
  const due = await sql`update fretgone.funnel_event set ref = 'asked' where flow = 'filing_watch' and ref = 'waiting' and case when flow = 'filing_watch' then detail::jsonb->>'ask' end <= ${today} returning id, step, detail`;
  for (const r of due) await sql`insert into fretgone.outbox (person_key, body, event) values (${r.step}, ${filingWords(JSON.parse(r.detail))}, ${`filing_watch:${r.id}`}) on conflict do nothing`;
  return due.length;
}
