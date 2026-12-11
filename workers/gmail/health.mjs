// 紧急维修这条链路「还活着吗」（jimmy 2026-12-11："等到突然发生事情的时候，我们这个东西就失效了……
// 我们至少要自己检测自己这条链路还是否在正常有效的 work……还有一个表明是个问题，我们没有软件，显示绿色对勾没人看"）。
//
// 两部分：
// 1) 我们自己盯（只有我们知道）：收信程序每圈写心跳；网站上的定时检查（/api/cron/fretgone-health）发现心跳停了、
//    每 6 小时一次的自检邮件没走通、Twilio 账户出问题、电话拨不出去，就给运维号码发短信 + 邮件。
//    报警走 Twilio 短信和 AgentMail，不走 Gmail：Gmail 本身坏了的时候报警也要发得出去。
// 2) 每月问一下修理公司「还接我们的紧急维修吗」（jimmy 2026-12-11："演练这个词……是认知负担……你就简单的问一下，
//    这个维修供应商还在接受吗？发个短信、电子邮件往往就能解决了"）。以董事会的名义发，对外不报 FretGone。
//    三天后把结果写成一封只读的月度邮件给董事，用户什么都不用做。


/** 演练邮件由这个 AgentMail 邮箱发来；收信程序只认它，别人发同样主题一律不理。 */
export const healthInbox = () => (process.env.FRETGONE_HEALTH_INBOX || 'fg-vendor1@agentmail.to').trim().toLowerCase();

const HC_TAG = /\[FG-HC-([a-z0-9]{8,16})\]/i;
export const healthReference = (subject) => String(subject || '').match(HC_TAG)?.[1]?.toLowerCase() || null;
export const healthSubject = (id) => `Health check [FG-HC-${id}]`;

/** 收信程序每圈调用：最多每分钟写一次。 */
let lastBeat = 0;
export async function beat(sql, name = 'gmail-poller', now = Date.now()) {
  if (now - lastBeat < 60_000) return;
  lastBeat = now;
  await sql`insert into fretgone.health_beat (name, at) values (${name}, now()) on conflict (name) do update set at = now()`;
}

/** 演练邮件：记下收到了，回一封 OK（这封回信本身就在测 Gmail 发信）。 */
export async function handleHealthMail({ ref, sender }, { db, sendPlain }) {
  if (sender !== healthInbox()) return;
  const seen = await db`update fretgone.health_drill set seen_at = now() where id = ${ref} and seen_at is null returning id`;
  if (!seen.length) return;
  await sendPlain(sender, { subject: `OK ${healthSubject(ref)}`, body: 'OK' });
  await db`update fretgone.health_drill set replied_at = now() where id = ${ref}`;
}

const hoaName = (community) => {
  const c = String(community || 'Your HOA').trim();
  return /\b(hoa|condo|condominium|association|owners)$/i.test(c) ? c : `${c} HOA`;
};

// ---------------- 每月问修理公司 ----------------

const VC_TAG = /\[FG-VC-([a-z0-9]{24})\]/i;
export const vendorCheckReference = (subject) => String(subject || '').match(VC_TAG)?.[1]?.toLowerCase() || null;

export const vendorCheckText = ({ community }) =>
  `${hoaName(community)} board: are you still taking emergency repair calls for us?\nReply YES or NO.`;

export function vendorCheckEmail(token, { community, vendorName }) {
  return {
    subject: `Still taking emergency calls for ${hoaName(community)}? [FG-VC-${token}]`,
    senderName: `${hoaName(community)} Board`.replace(/[^A-Za-z0-9 .,'&()-]/g, '').slice(0, 60),
    body: [
      vendorName ? `Hi ${vendorName},` : 'Hi,',
      '',
      `You are on the ${hoaName(community)} list for emergency repairs.`,
      'Are you still taking emergency calls from us?',
      '',
      'Reply YES or NO.',
      '',
      `${hoaName(community)} Board`,
    ].join('\n'),
  };
}

/** YES / NO（第一行）。 */
export function parseVendorAnswer(text) {
  const t = String(text || '').trim().split('\n').find(l => l.trim())?.trim().toLowerCase() || '';
  if (/^(yes|y|yep|yeah|still|sure|of course|absolutely|ok|okay)\b/.test(t)) return 'yes';
  if (/^(no|n|nope|not anymore|no longer|we don'?t|we do not)\b/.test(t)) return 'no';
  return null;
}

export const vendorThanks = (answer) => (answer === 'yes' ? 'Thank you. You stay on the list.' : 'Thank you for letting us know. We will take you off the list.');

// ---------------- 每月给董事的只读邮件 ----------------

const money = (n) => (n ? `$${Number(n).toLocaleString('en-US')}` : "the board's limit");
const day = (d) => new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });

/**
 * vendors: [{ name, trade, answer: 'yes'|'no'|null, answeredOn, phoneOk }]
 * answer=null：问了没回；phoneOk=false：号码打不通。
 */
export function checkinEmail(ref, plan, { vendors = [], reports = { count: 0 } } = {}) {
  const lines = vendors.map(v => {
    const label = [v.trade, v.name].filter(Boolean).join(': ') || 'Vendor';
    if (v.answer === 'yes') return `- ${label}: still taking our emergency calls (replied ${day(v.answeredOn)}).`;
    if (v.answer === 'no') return `- ${label}: no longer taking our emergency calls.`;
    if (v.phoneOk === false) return `- ${label}: their phone number does not work, and they did not reply.`;
    return `- ${label}: did not reply this month.`;
  });
  const gone = vendors.filter(v => v.answer === 'no' || (v.answer == null && v.phoneOk === false));
  return {
    subject: `Your emergency plan this month [FG-EP-${ref}]`,
    body: [
      `Your emergency plan for ${plan.community || 'your community'} is active. Repairs up to ${money(plan.cap)}.`,
      '',
      'We asked your repair companies this month:',
      ...(lines.length ? lines : ['- You have no repair companies yet.']),
      ...(gone.length ? ['', `To replace ${gone.map(v => v.name).join(' and ')}, reply with the new company's name, phone and email.`] : []),
      '',
      reports.count
        ? `${reports.count} emergenc${reports.count === 1 ? 'y was' : 'ies were'} reported this month.${reports.medianMinutes != null ? ` Someone took it within ${reports.medianMinutes} minutes.` : ''}`
        : 'No emergencies were reported this month.',
      '',
      'FretGone',
    ].join('\n'),
  };
}

/**
 * 每 10 分钟看一次：
 * - 生效满 30 天（或上次月度邮件满 30 天）的方案：问每家修理公司（同意过收短信的发短信，否则发邮件），记 vendor_ask_at；
 * - 问过满 3 天、或全都回了：给全体董事发月度邮件，记 checkin_at，清掉 vendor_ask_at。
 * consent(planRef, phone) → 同意记录或 null；text(phone, body)；lookup(phone) → true/false/null。
 */
export async function checkinClock({ sql, sendPlain, text = async () => null, consent = async () => null, lookup = async () => null, vendorList, newToken, now = new Date() }) {
  const ask = await sql`update fretgone.emergency_plan set vendor_ask_at = ${now}
    where status = 'active' and vendor_ask_at is null and coalesce(checkin_at, adopted_at, created_at) < ${now} - interval '30 days'
    returning reference, community, vendors`;
  for (const p of ask) {
    for (const v of vendorList(p.vendors)) {
      const ok = v.phone ? await lookup(v.phone).catch(() => null) : null;
      const token = newToken();
      const sms = ok !== false && v.phone ? await consent(p.reference, v.phone).catch(() => null) : null;
      const via = sms ? 'text' : v.email ? 'email' : 'none';
      await sql`insert into fretgone.vendor_check (token, plan_ref, vendor_name, trade, phone, email, phone_ok, via, asked_at)
        values (${token}, ${p.reference}, ${v.name}, ${v.trade || null}, ${sms ? sms.phone : v.phone || null}, ${v.email || null}, ${ok}, ${via}, ${now})`;
      if (sms) await text(sms.phone, vendorCheckText(p)).catch(e => console.error('Vendor check text failed:', p.reference, e.message));
      else if (v.email) await sendPlain(v.email, vendorCheckEmail(token, { community: p.community, vendorName: v.name })).catch(e => console.error('Vendor check email failed:', p.reference, e.message));
    }
  }
  const ready = await sql`select p.reference, p.community, p.cap, p.vendor_ask_at from fretgone.emergency_plan p
    where p.vendor_ask_at is not null and (p.vendor_ask_at < ${now} - interval '3 days'
      or not exists (select 1 from fretgone.vendor_check c where c.plan_ref = p.reference and c.asked_at >= p.vendor_ask_at and c.answer is null and c.via <> 'none'))`;
  for (const p of ready) {
    const claimed = await sql`update fretgone.emergency_plan set checkin_at = ${now}, vendor_ask_at = null where reference = ${p.reference} and vendor_ask_at is not null returning reference`;
    if (!claimed.length) continue;
    const checks = await sql`select vendor_name as name, trade, answer, answered_at as "answeredOn", phone_ok as "phoneOk"
      from fretgone.vendor_check where plan_ref = ${p.reference} and asked_at >= ${p.vendor_ask_at} order by asked_at`;
    const [r] = await sql`select count(*)::int as count,
      round(percentile_cont(0.5) within group (order by extract(epoch from (coalesce(confirmed_at, taken_at) - created_at)) / 60))::int as median
      from fretgone.emergency_report where reference = ${p.reference} and created_at > ${now} - interval '30 days'`;
    const mail = checkinEmail(p.reference, p, { vendors: checks, reports: { count: r?.count || 0, medianMinutes: r?.median ?? null } });
    const directors = await sql`select email from fretgone.emergency_plan_director where reference = ${p.reference} order by position`;
    for (const x of directors) await sendPlain(x.email, mail).catch(e => console.error('Monthly plan email failed:', p.reference, e.message));
  }
}

/**
 * 修理公司的回答（短信按号码找、邮件按编号找）。返回回给对方的话；不是在等的问题返回 null。
 * @param {any} sql
 * @param {{ token?: string | null, phone?: string | null, email?: string | null, body: string }} args
 */
export async function recordVendorAnswer(sql, { token = null, phone = null, email = null, body }) {
  const [c] = token
    ? await sql`select token from fretgone.vendor_check where token = ${token} and answer is null and email = ${email}`
    : await sql`select token from fretgone.vendor_check where phone = ${phone} and via = 'text' and answer is null and asked_at > now() - interval '7 days' order by asked_at desc limit 1`;
  if (!c) return null;
  const answer = parseVendorAnswer(body);
  if (!answer) return 'Reply YES or NO.';
  await sql`update fretgone.vendor_check set answer = ${answer}, answered_at = now() where token = ${c.token}`;
  return vendorThanks(answer);
}

// ---------------- 运维报警的文字 ----------------

export function opsAlertText(kind, detail = '') {
  const what = {
    poller_down: 'The email program has stopped. Emergency reports are not being read.',
    mail_chain: 'The 6-hourly email test did not go through. Emergency emails may not be read or answered.',
    twilio_account: 'The Twilio account has a problem. Emergency texts and calls may not go out.',
    twilio_balance: 'The Twilio balance is low. Top it up so emergency calls keep working.',
    call_failed: 'An emergency text or call failed to go out.',
    recovered: 'Back to normal.',
  }[kind] || kind;
  return `FretGone check: ${what}${detail ? `\n${String(detail).slice(0, 200)}` : ''}`;
}

