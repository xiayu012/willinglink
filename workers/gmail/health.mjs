// 紧急维修这条链路「还活着吗」（jimmy 2026-12-11："等到突然发生事情的时候，我们这个东西就失效了……
// 我们至少要自己检测自己这条链路还是否在正常有效的 work……还有一个表明是个问题，我们没有软件，显示绿色对勾没人看"）。
//
// 三层，和常见的做法一样（心跳 + 死人开关、定时合成演练、消防警报式的「按一下测试键」）：
// 1) 我们自己盯：收信程序每圈写心跳；网站上的定时检查（/api/cron/fretgone-health，每 5 分钟）发现心跳停了、
//    每 6 小时一次的真实邮件演练没走通、Twilio 账户出问题、电话拨不出去，就给运维号码发短信 + 邮件。
//    报警走 Twilio 短信和 AgentMail，不走 Gmail：Gmail 本身坏了的时候报警也要发得出去。
// 2) 给董事看：每月一封体检邮件，写明计划有效、修理公司号码是否还能打通、这个月的演练结果。
// 3) 随时自测：董事或业主给我们的号码发 TEST，我们的 AI 一分钟内打一通演练电话（不打给真的修理公司）。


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

// ---------------- 随时自测：短信 TEST → 演练电话 ----------------

/** 「TEST」或「TEST 方案编号」。 */
export function parseTestText(text) {
  const m = String(text || '').trim().match(/^test\b\s*([a-z0-9]{6,16})?\s*$/i);
  return m ? { ref: m[1]?.toLowerCase() || null } : null;
}

const hoaName = (community) => {
  const c = String(community || 'Your HOA').trim();
  return /\b(hoa|condo|condominium|association|owners)$/i.test(c) ? c : `${c} HOA`;
};

/** 演练电话里说的话：一句介绍、说明是演练、真出事时会怎样、不用做什么。 */
export function drillScript({ community, vendorName }) {
  return [
    `Hi, this is the automated assistant for the ${hoaName(community)} board.`,
    'This is only a test of your emergency plan.',
    vendorName
      ? `In a real emergency, I would call ${vendorName} right away and text them the details.`
      : 'In a real emergency, I would call your approved repair company right away and text them the details.',
    'Nothing else to do. Goodbye.',
  ].join(' ');
}

export const drillStartedText = ({ community }) =>
  `${hoaName(community)} emergency plan: test started.\nOur AI assistant will call you in a few seconds.\nIt won't call any repair company.`;

export function drillResultText({ community, status, seconds }) {
  if (status === 'completed') return `Test passed. The call reached you${seconds != null ? ` in ${seconds} seconds` : ''}.\nIn a real emergency, ${hoaName(community)}'s repair company gets the same call.`;
  if (status === 'no-answer' || status === 'busy') return 'Test call was not answered.\nIf your phone rang, everything works.\nIf it did not ring, reply TEST again or email contact@fretgone.com.';
  return 'Test call failed on our side.\nWe have been alerted and are looking into it.';
}

export const drillNotFoundText = () =>
  "We couldn't find an emergency plan for this number.\nOwners: text TEST and the plan code from your board's notice, for example: TEST 7q2k9x4m.";

export const drillTooManyText = () => 'You already ran 3 tests today. Try again tomorrow.';
export const drillCallsOffText = ({ community }) =>
  `${hoaName(community)} emergency plan is active.\nTest calls are paused right now. Emails and texts still work.`;

// ---------------- 每月体检邮件 ----------------

const money = (n) => (n ? `$${Number(n).toLocaleString('en-US')}` : "the board's limit");

/**
 * vendors: [{ name, trade, phone, phoneOk }]；phoneOk=false 是查过打不通，null 是没号码或没查。
 * drills: { total, passed, lastOk }；reports: { count, medianMinutes }。
 */
export function checkinEmail(ref, plan, { vendors = [], drills = { total: 0, passed: 0 }, reports = { count: 0 }, number = '' } = {}) {
  const bad = vendors.filter(v => v.phoneOk === false);
  const lines = vendors.map(v => {
    const label = [v.trade, v.name].filter(Boolean).join(': ') || 'Vendor';
    if (!v.phone) return `- ${label}. No phone number, so we can only email them.`;
    return v.phoneOk === false ? `- ${label}, ${v.phone}. This number does not work.` : `- ${label}, ${v.phone}. Number works.`;
  });
  return {
    subject: `Monthly check: your emergency plan [FG-EP-${ref}]`,
    body: [
      `Your emergency plan for ${plan.community || 'your community'} is active.`,
      '',
      `Approved companies, up to ${money(plan.cap)}:`,
      ...(lines.length ? lines : ['- None yet. Reply with a company name, phone and email to add one.']),
      ...(bad.length ? ['', `Please send us a new number for ${bad.map(v => v.name).join(' and ')}. Otherwise we can't call them in an emergency.`] : []),
      '',
      'Our checks this month:',
      drills.total
        ? `- We tested the email and call system ${drills.total} times. ${drills.passed === drills.total ? 'All passed.' : `${drills.passed} passed. We fixed the rest.`}`
        : '- We test the email and call system every 6 hours.',
      reports.count ? `- ${reports.count} emergenc${reports.count === 1 ? 'y was' : 'ies were'} reported.${reports.medianMinutes != null ? ` Someone took it within ${reports.medianMinutes} minutes.` : ''}` : '- No emergencies were reported.',
      ...(number
        ? [
            '',
            'Want to check it yourself?',
            `Text TEST to ${number}. Our AI assistant will call you within a minute. It won't call any repair company.`,
            `Owners can do the same: text TEST ${ref} to ${number}.`,
          ]
        : []),
      '',
      'FretGone',
    ].join('\n'),
  };
}

/**
 * 每天看一次：生效满 30 天（或上次体检满 30 天）的方案，查修理公司号码、发体检邮件给全体董事。
 * lookup(phone) → true / false / null（查不了）；number = 我们收短信的号码。
 */
export async function checkinClock({ sql, sendPlain, lookup = async () => null, number = '', vendorList, now = new Date() }) {
  const due = await sql`select reference, community, cap, vendors from fretgone.emergency_plan
    where status = 'active' and coalesce(checkin_at, adopted_at, created_at) < ${now} - interval '30 days'`;
  for (const p of due) {
    const claimed = await sql`update fretgone.emergency_plan set checkin_at = ${now} where reference = ${p.reference}
      and coalesce(checkin_at, adopted_at, created_at) < ${now} - interval '30 days' returning reference`;
    if (!claimed.length) continue;
    const vendors = [];
    for (const v of vendorList(p.vendors)) vendors.push({ ...v, phoneOk: v.phone ? await lookup(v.phone).catch(() => null) : null });
    const [d] = await sql`select count(*)::int as total, count(*) filter (where seen_at is not null and replied_at is not null)::int as passed
      from fretgone.health_drill where sent_at > ${now} - interval '30 days' and sent_at < ${now} - interval '10 minutes'`;
    const [r] = await sql`select count(*)::int as count,
      round(percentile_cont(0.5) within group (order by extract(epoch from (coalesce(confirmed_at, taken_at) - created_at)) / 60))::int as median
      from fretgone.emergency_report where reference = ${p.reference} and created_at > ${now} - interval '30 days'`;
    const mail = checkinEmail(p.reference, p, { vendors, drills: d || undefined, reports: { count: r?.count || 0, medianMinutes: r?.median ?? null }, number });
    const directors = await sql`select email from fretgone.emergency_plan_director where reference = ${p.reference} order by position`;
    for (const x of directors) await sendPlain(x.email, mail).catch(e => console.error('Check-in email failed:', p.reference, e.message));
  }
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

