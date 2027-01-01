// 认出一句话里是不是出了事、这个人是不是旧报修名单上的熟面孔。我们不提供紧急维修（jimmy 2026-12-31），这里不接单、不派工。

const DANGER = /\b(fire|flames?|smoke|on fire|smell(s|ing)? (of |like )?gas|gas (smell|leak)|hurt|injur\w*|bleeding|unconscious)\b/i;
/** 正在发生的故障（不含 "emergency" 这个词本身：问"紧急维修怎么用"不算报修）。 */
const HAPPENING = /\b(leak(s|ing|ed)?|flood(s|ing|ed)?|burst|(water|sewage) (is )?(coming|dripping|pouring|backing)|sewage|backed up|no (heat|power(?! over (?:the |our |my |this |that )?(?:board|hoa|association|president|directors?|manage\w*|them|it|him|her)\b)|water|hot water|electricity)|power (is )?out|outage|broken (entry |front |garage )?(door|lock|window|pipe|gate)|locked out|stuck in the elevator|elevator (is )?(stuck|broken))\b/i;

export const isDanger = (t) => DANGER.test(String(t || ''));
export const isHappening = (t) => HAPPENING.test(String(t || '')) || isDanger(t);
export const isEmergency = (t) => isHappening(t) || /\bemergency\b/i.test(String(t || ''));

/** 邮箱小写；美国手机号变成 +1…；认不出返回空串。 */
export function contactKey(s) {
  const t = String(s || '').trim();
  if (t.includes('@')) return t.toLowerCase().match(/[^\s<>,;]+@[^\s<>,;]+\.[a-z]{2,}/)?.[0] || '';
  const d = t.replace(/\D/g, '');
  return d.length === 10 ? `+1${d}` : d.length === 11 && d.startsWith('1') ? `+${d}` : '';
}

/** 这个号码 / 邮箱在哪些小区是熟面孔：业主名单、董事、发起人。 */
export async function knownPlans(sql, sender) {
  const c = contactKey(sender);
  if (!c) return [];
  const rows = c.includes('@')
    ? await sql`select reference from fretgone.emergency_owner where contact=${c}
        union select reference from fretgone.emergency_plan_director where lower(email)=${c}
        union select reference from fretgone.emergency_plan where lower(organizer_email)=${c}`
    : await sql`select reference from fretgone.emergency_owner where contact=${c}
        union select reference from fretgone.emergency_plan_director where right(regexp_replace(coalesce(phone, ''), '\\D', '', 'g'), 10)=${c.slice(-10)}`;
  return rows.map(r => r.reference);
}
