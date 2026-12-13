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

// ---------------- 认熟面孔（jimmy 2026-12-13：小区名和地址谁都说得出，不能当通行证） ----------------

export const unitIn = (text) => String(text || '').match(/\b(?:unit|apt\.?|apartment|suite|bldg\.?|building)\s*#?\s*(?:\d+[a-z]?|[a-z]-?\d+)\b/i)?.[0] || '';
export const unitKey = (u) => String(u || '').toLowerCase().replace(/\b(unit|apt\.?|apartment|suite|bldg\.?|building)\b|[#\s.-]/g, '');

/** 邮箱小写；美国手机号变成 +1…；认不出返回空串。 */
export function contactKey(s) {
  const t = String(s || '').trim();
  if (t.includes('@')) return t.toLowerCase().match(/[^\s<>,;]+@[^\s<>,;]+\.[a-z]{2,}/)?.[0] || '';
  const d = t.replace(/\D/g, '');
  return d.length === 10 ? `+1${d}` : d.length === 11 && d.startsWith('1') ? `+${d}` : '';
}

/** 业主名单：一行一户，"单元, 姓名, 电话, 邮箱"（顺序随意）。每个电话、邮箱各算一个联系方式。 */
export function parseOwnerLines(text) {
  const out = new Map();
  for (const line of String(text || '').split(/\r?\n/).slice(0, 2000)) {
    const emails = line.match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g) || [];
    const phones = line.match(/\+?1?[\s.-]?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}/g) || [];
    if (!emails.length && !phones.length) continue;
    let rest = line;
    for (const x of [...emails, ...phones]) rest = rest.replace(x, ' ');
    const parts = rest.split(/[,;\t|]+/).map(p => p.trim()).filter(Boolean);
    const unit = unitIn(line) || parts.find(p => /\d/.test(p) && p.length <= 12) || '';
    const name = parts.find(p => p !== unit && /[A-Za-z]{2}/.test(p)) || '';
    for (const c of [...emails, ...phones].map(contactKey).filter(Boolean)) out.set(c, { contact: c, unit: unitKey(unit), name: name.slice(0, 80) });
  }
  return [...out.values()].slice(0, 3000);
}

const activePlans = (sql) => sql`select reference, community, address, organizer_email from fretgone.emergency_plan where status='active'`;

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

/** 不认识的人报修：请那个单元名单上的联系方式确认。返回确认单号；名单上没有这个单元返回 null。 */
export async function startVerify(sql, { reference, unit, reporter, text }) {
  const rows = await sql`select contact from fretgone.emergency_owner where reference=${reference} and unit=${unitKey(unit)} limit 6`;
  const contacts = rows.map(r => r.contact).filter(c => c !== contactKey(reporter));
  if (!unitKey(unit) || !contacts.length) return null;
  const [made] = await sql`insert into fretgone.emergency_verify (reference, unit, reporter, text, contacts)
    values (${reference}, ${unit}, ${reporter}, ${String(text).slice(0, 800)}, ${sql.array(contacts)}::text[]) returning id`;
  return Number(made.id);
}

/** 该单元的人回 YES：放行。不是确认就返回 null。 */
export async function confirmVerify(sql, sender, text) {
  const c = contactKey(sender);
  if (!c || !/^\s*(yes|y|yep|yeah|confirm(ed)?)\b/i.test(String(text || ''))) return null;
  const [v] = await sql`update fretgone.emergency_verify set confirmed_by=${c}, confirmed_at=now()
    where id = (select id from fretgone.emergency_verify where ${c} = any(contacts) and confirmed_at is null and created_at > now() - interval '2 hours' order by id desc limit 1)
    returning reference, unit, reporter, text`;
  if (!v) return null;
  await sql`insert into fretgone.emergency_inbox (channel, sender, text, reference) values ('verify_ok', ${v.reporter}, ${`${v.text} (${v.unit})`}, ${v.reference})`;
  return { reference: v.reference, reply: 'Thank you. Sending the repair company now.' };
}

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

export const ASK_PLACE = "What's your community name or street address, and your unit?";
export const ASK_UNIT = 'Which unit are you in?';
export const ASKED_UNIT_CONTACT = "This number isn't on the community's list, so we asked the contact on file for that unit to confirm. We send the repair company as soon as they reply YES.";
export const NOT_LISTED = "We don't have you on the community's list, so we can't send anyone. Ask your board to add your number or email.";
export const GOT_IT = "Got it. We're contacting your repair company now.";
export const NOT_FOUND = "We couldn't find your community. We've told our team. Ask your board to add you to the list.";
export const CALL_911 = 'If there is fire, gas, or someone hurt, call 911 first. ';

/**
 * 一条进来的求助。不是紧急的返回 null（交给别的程序）。
 * 名单上的直接派；不在名单上的，请他说的那个单元名单上的人确认。
 * isOtherCustomer：这个号码是我们别的业务的用户（合租房），认不出小区时不抢。
 */
export async function takeEmergency(sql, { channel, sender, text, isOtherCustomer = async () => false, onlyIfKnown = false, always = false, subject = '' }) {
  const confirmed = await confirmVerify(sql, sender, text);
  if (confirmed) return confirmed;
  const pending = await sql`select id, text from fretgone.emergency_inbox
    where sender=${sender} and reference is null and channel=${channel} and channel not in ('to_vendor', 'to_owner') and created_at > now() - interval '30 minutes' order by id`;
  if (!always && !isEmergency(`${subject} ${text}`) && !pending.length) return null;
  const said = String(text || '').trim() || subject;
  const all = [...pending.map((r) => r.text), said].join(' ').slice(0, 800);
  const danger = isDanger(all) ? CALL_911 : '';
  const plans = await activePlans(sql);
  const keep = (reference) => sql`insert into fretgone.emergency_inbox (channel, sender, text, reference) values (${channel}, ${sender}, ${reference ? all : said.slice(0, 800)}, ${reference})`;
  const settle = (reference) => pending.length ? sql`update fretgone.emergency_inbox set reference=${reference}, processed_at=coalesce(processed_at, now()) where sender=${sender} and reference is null` : null;

  const mine = new Set(await knownPlans(sql, sender));
  const known = plans.filter((p) => mine.has(p.reference));
  const sure = known.length === 1 ? known[0].reference : known.length ? matchPlace(known, `${subject} ${all}`) : null;
  if (sure) {
    await keep(sure);
    await settle(sure);
    return { reference: sure, reply: `${danger}${GOT_IT}` };
  }
  // 不认识：小区名只用来知道去问谁，不能凭它派人。
  const place = matchPlace(known.length ? known : plans, `${subject} ${all}`);
  if (!place) {
    if (!pending.length && (onlyIfKnown || (await isOtherCustomer()))) return null;
    await keep(null);
    return { reference: null, ask: pending.length < 2, reply: `${danger}${pending.length ? NOT_FOUND : ASK_PLACE}` };
  }
  const unit = unitIn(all);
  if (!unit) {
    await keep(null);
    return { reference: null, ask: pending.length < 2, reply: `${danger}${pending.length > 1 ? NOT_LISTED : ASK_UNIT}` };
  }
  const id = await startVerify(sql, { reference: place, unit, reporter: sender, text: all });
  await settle(place);
  if (!id) return { reference: null, reply: `${danger}${NOT_LISTED}` };
  await sql`insert into fretgone.emergency_inbox (channel, sender, text, reference) values ('verify', ${sender}, ${String(id)}, ${place})`;
  return { reference: null, reply: `${danger}${ASKED_UNIT_CONTACT}` };
}

/** 收信程序：对上小区的开单；3 分钟还没对上的告诉我们的人；修理公司没接的改问其它家。 */
export async function processEmergencyInbox({ sql, open, askOthers, tellTeam, forward, verify, toOwner }) {
  const rows = await sql`update fretgone.emergency_inbox set processed_at=now()
    where id in (select id from fretgone.emergency_inbox where processed_at is null
      and (reference is not null or channel in ('to_vendor', 'to_owner') or created_at < now() - interval '3 minutes') order by id limit 10)
    returning id, channel, sender, text, reference`;
  for (const r of rows) {
    if (r.channel === 'ask_others') await askOthers(r.reference, Number(r.text));
    else if (r.channel === 'to_vendor') await forward?.(r.sender, r.text);
    else if (r.channel === 'to_owner') await toOwner?.(r.reference, r.text);
    else if (r.channel === 'verify') await verify?.(Number(r.text));
    else if (r.reference) await open(r.reference, { what: r.text, where: '', phone: r.sender.startsWith('+') ? r.sender : r.text.match(/\+?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}/)?.[0] || '' }, r.sender, { trusted: true });
    else await tellTeam(r);
  }
}
