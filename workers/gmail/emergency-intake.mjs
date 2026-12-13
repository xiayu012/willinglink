// 业主直接联系我们报紧急维修（2026-12-13 jimmy："这是很紧急的事情，业主就是直接给我们公司联系就行了"）。
// 电话、短信（网站接）和邮件（收信程序接）都走这里：认出是哪个小区 → 放进 emergency_inbox，
// 收信程序 15 秒内派给修理公司。认不出小区绝不乱派：只问小区名或地址，问不出来就告诉我们的人。
// 全部确定性规则，不调模型。

export const HOTLINE = '(650) 686-2424';

const DANGER = /\b(fire|flames?|smoke|on fire|smell(s|ing)? (of |like )?gas|gas (smell|leak)|hurt|injur\w*|bleeding|unconscious)\b/i;
/** 正在发生的故障（不含 "emergency" 这个词本身：问"紧急维修怎么用"不算报修）。 */
const HAPPENING = /\b(leak(s|ing|ed)?|flood(s|ing|ed)?|burst|(water|sewage) (is )?(coming|dripping|pouring|backing)|sewage|backed up|no (heat|power|water|hot water|electricity)|power (is )?out|outage|broken (entry |front |garage )?(door|lock|window|pipe|gate)|locked out|stuck in the elevator|elevator (is )?(stuck|broken))\b/i;

export const isDanger = (t) => DANGER.test(String(t || ''));
export const isHappening = (t) => HAPPENING.test(String(t || '')) || isDanger(t);
export const isEmergency = (t) => isHappening(t) || /\bemergency\b/i.test(String(t || ''));

/** 邮件签名不是故障描述："-- " 之后和 "Sent from my iPhone" 之类都去掉（派工单里实测带进过签名）。 */
export const stripSignature = (t) => String(t || '').split(/\n-- ?(?:\r?\n|$)|\n(?:sent (?:from|via|with) |get outlook for )/i)[0].trim();

/** 这封没编号的邮件是在报修吗：正在出事，或标题就以 Emergency 开头。只是问"紧急维修怎么办"的交给 AI 回答。 */
export const emergencyMail = (subject, body) => isHappening(`${subject} ${body || ''}`) || /^\s*emergency\s*([:!\-]|$)/i.test(String(subject || ''));

const norm = (s) => ` ${String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()} `;
const digits10 = (s) => String(s || '').replace(/\D/g, '').slice(-10);

/** 只在唯一对得上时返回：小区名整段出现，或"门牌号 + 街名第一个词"出现。 */
export function matchPlace(plans, text) {
  const t = norm(text);
  const hits = plans.filter((p) => {
    const name = norm(p.community).replace(/ (hoa|condo|condos|condominium|association) $/, ' ');
    if (name.trim().length >= 4 && t.includes(name)) return true;
    const street = norm(p.address).match(/ (\d+ [a-z0-9]+) /)?.[1];
    return Boolean(street && t.includes(` ${street} `));
  });
  return hits.length === 1 ? hits[0].reference : null;
}

/** 认小区：以前报过修的号码 / 邮箱、董事、发起人；否则按话里的小区名或地址。 */
export async function findPlan(sql, { sender, text }) {
  const plans = await sql`select reference, community, address, organizer_email from fretgone.emergency_plan where status='active'`;
  if (!plans.length) return null;
  const s = String(sender || '').toLowerCase();
  let known = [];
  if (s.includes('@')) {
    known = await sql`select reference from fretgone.emergency_report where lower(reporter_email)=${s}
      union select reference from fretgone.emergency_plan_director where lower(email)=${s}
      union select reference from fretgone.emergency_plan where lower(organizer_email)=${s}`;
  } else if (digits10(s).length === 10) {
    known = await sql`select reference from fretgone.emergency_report where right(regexp_replace(coalesce(phone, ''), '\\D', '', 'g'), 10)=${digits10(s)}
      union select reference from fretgone.emergency_plan_director where right(regexp_replace(coalesce(phone, ''), '\\D', '', 'g'), 10)=${digits10(s)}`;
  }
  const mine = plans.filter((p) => known.some((k) => k.reference === p.reference));
  if (mine.length === 1) return mine[0].reference;
  return matchPlace(mine.length ? mine : plans, text);
}

export const ASK_PLACE = "What's your community name or street address?";
export const GOT_IT = "Got it. We're contacting your repair company now.";
export const NOT_FOUND = "We couldn't find your community. We've told our team. You can also email contact@fretgone.com.";
export const CALL_911 = 'If there is fire, gas, or someone hurt, call 911 first. ';

/**
 * 一条进来的求助。不是紧急的返回 null（交给别的程序）。
 * isOtherCustomer：这个号码是我们别的业务的用户（合租房），认不出小区时不抢。
 */
export async function takeEmergency(sql, { channel, sender, text, isOtherCustomer = async () => false, onlyIfKnown = false, always = false, subject = '' }) {
  const pending = await sql`select id, text from fretgone.emergency_inbox
    where sender=${sender} and reference is null and channel=${channel} and channel <> 'to_vendor' and created_at > now() - interval '30 minutes' order by id`;
  // 邮件标题参与判断和认小区；正文是空的时候才把标题当故障描述（不在派工单里重复一遍）。
  if (!always && !isEmergency(`${subject} ${text}`) && !pending.length) return null;
  const said = String(text || '').trim() || subject;
  const all = [...pending.map((r) => r.text), said].join(' ').slice(0, 800);
  const reference = await findPlan(sql, { sender, text: `${subject} ${all}` });
  if (!reference && !pending.length && (onlyIfKnown || (await isOtherCustomer()))) return null;
  await sql`insert into fretgone.emergency_inbox (channel, sender, text, reference) values (${channel}, ${sender}, ${reference ? all : said.slice(0, 800)}, ${reference})`;
  if (reference && pending.length) await sql`update fretgone.emergency_inbox set reference=${reference}, processed_at=coalesce(processed_at, now()) where sender=${sender} and reference is null`;
  const reply = reference ? GOT_IT : pending.length ? NOT_FOUND : ASK_PLACE;
  return { reference, reply: `${isDanger(all) ? CALL_911 : ''}${reply}` };
}

/** 收信程序：对上小区的开单；3 分钟还没对上的告诉我们的人；修理公司没接的改问其它家。 */
export async function processEmergencyInbox({ sql, open, askOthers, tellTeam, forward }) {
  const rows = await sql`update fretgone.emergency_inbox set processed_at=now()
    where id in (select id from fretgone.emergency_inbox where processed_at is null
      and (reference is not null or channel = 'to_vendor' or created_at < now() - interval '3 minutes') order by id limit 10)
    returning id, channel, sender, text, reference`;
  for (const r of rows) {
    if (r.channel === 'ask_others') await askOthers(r.reference, Number(r.text));
    else if (r.channel === 'to_vendor') await forward?.(r.sender, r.text);
    else if (r.reference) await open(r.reference, { what: r.text, where: '', phone: r.sender.startsWith('+') ? r.sender : r.text.match(/\+?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}/)?.[0] || '' }, r.sender);
    else await tellTeam(r);
  }
}
