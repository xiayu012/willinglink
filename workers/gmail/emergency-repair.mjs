// 自管董事会的紧急维修值班（2026-12-10，从 Reddit 案例提炼：马里兰 50 户自管公寓，
// 卸任的会长以前一个人接所有紧急电话、找工人、付钱；新会长和副会长都不肯 24 小时待命，
// 董事会在讨论"业主自己找批准过的工人、事后报销"，评论里提了轮值、应答服务、金额上限、批准名单）。
//
// 我们做的是信息协调层，不是急救：
// 1. 一位董事从首页发来带 [FG-EP-xxxx] 的邮件：董事名单（按联系顺序）、一人可批准的金额上限、
//    没人接时业主能不能自己叫批准过的工人、批准的工人名单。
// 2. 我们把方案发给每位董事，回 APPROVE / NO；过半数批准方案生效，发一段给全体业主的通知
//    （报修就是给我们发一封带 [FG-EM-xxxx] 的邮件）。董事回别的话，原样转给发起人。
// 3. 业主报修 → 同时发给全体董事（标明谁排第一）→ 第一个回 TAKE 的董事接手，业主马上知道是谁、电话多少；
//    之后双方的回信由我们互相转（业主和董事都不用知道对方邮箱以外的东西）。
// 4. 30 分钟没人接：再提醒全体董事；方案允许的话，把批准的工人名单和金额上限发给业主。
// 5. 接手的董事回 DONE 金额 → 结案，全体董事收到一行记录（超过上限的注明需董事会追认）。
// 全部确定性模板，不调模型。火灾、燃气味、有人受伤：通知里第一句就是先打 911。

const PLAN_TAG = /\[FG-EP-([a-z0-9]{6,12})\]/i;
const REPORT_TAG = /\[FG-EM-([a-z0-9]{6,12})(?:-(\d{1,5}))?\]/i;

export function planReference(subject) {
  return String(subject || '').match(PLAN_TAG)?.[1]?.toLowerCase() || null;
}

/** 报修：{ ref, number }，number 为 null 表示新报修（业主从通知里的链接发来的）。 */
export function reportReference(subject) {
  const m = String(subject || '').match(REPORT_TAG);
  return m ? { ref: m[1].toLowerCase(), number: m[2] ? Number(m[2]) : null } : null;
}

/** 只认首页草稿的原始主题："Emergency repair plan — Maple Court [FG-EP-…]"。 */
export function isPlanOpening(subject) {
  return /^Emergency repair plan\s*[—–-]\s*.+\[FG-EP-[a-z0-9]{6,12}\]\s*$/i.test(String(subject || '').trim());
}

const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/;

export const DEFAULT_DEFINITION = 'Water actively leaking, no heat in freezing weather, a power or gas failure, a sewage backup, a broken entry door or lock, or anything causing damage that is spreading to common areas.';

/** 董事一行："Pat Kim, pat@x.com, 410-555-0100"（顺序随意）。没有邮箱的行不要。 */
export function parseDirectorLine(line) {
  const raw = String(line || '').replace(/^\s*[-*•\d.)]+\s*/, '').trim();
  const email = raw.match(EMAIL)?.[0]?.toLowerCase();
  if (!email) return null;
  const rest = raw.replace(EMAIL, ' ');
  const phone = rest.match(/\+?\(?\d[\d\s().-]{6,}\d/)?.[0]?.trim() || '';
  const name = rest.replace(phone, ' ').replace(/[,;|]/g, ' ').replace(/\s+/g, ' ').trim();
  return { email, name: name || email.split('@')[0], phone };
}

export function parsePlanBody(body) {
  const lines = String(body || '').replace(/\r\n?/g, '\n').split('\n');
  const isLabel = (l) => /^\s*[A-Z][^:\n]{0,120}:/.test(l) && !/^\s*[-*•]/.test(l);
  const field = (label, max = 300) => {
    const i = lines.findIndex(l => new RegExp(`^\\s*${label}:`, 'i').test(l));
    if (i < 0) return '';
    let value = lines[i].replace(new RegExp(`^\\s*${label}:[ \\t]*`, 'i'), '').trim();
    for (const next of lines.slice(i + 1)) {
      if (!next.trim() || isLabel(next) || /^\s*[>-]/.test(next)) break;
      value = `${value} ${next.trim()}`.trim();
    }
    return value.length > max ? '' : value;
  };
  const listAfter = (label) => {
    const start = lines.findIndex(l => new RegExp(`^\\s*${label}`, 'i').test(l));
    const out = [];
    if (start < 0) return out;
    for (const raw of lines.slice(start + 1)) {
      if (!raw.trim() || isLabel(raw)) break;
      if (/^\s*[-*•]|^\s*\d+[.)]\s/.test(raw) || !out.length) out.push(raw.replace(/^\s*[-*•\d.)]+\s*/, '').trim());
      else out[out.length - 1] = `${out[out.length - 1]} ${raw.trim()}`.trim();
    }
    return out;
  };
  const directors = [];
  for (const line of listAfter('Directors')) {
    const d = parseDirectorLine(line);
    if (d && !directors.some(x => x.email === d.email)) directors.push(d);
  }
  // 只留填了名字或电话的工人行（"Plumber:" 这种空模板行不要）。
  const vendors = listAfter('Approved vendors').filter(v => /:\s*\S/.test(v) || !/:\s*$/.test(v)).filter(v => v.length <= 200).slice(0, 12);
  // 邮件程序约 76 字一折行（2026-12-10 生产实测：标签被折成两行、下一行被当成上一栏的续行，
  // 金额读不出来，方案被判"缺资料"）。所以数字和 yes/no 栏只取值里的第一个数字 / 第一个词，
  // 标签允许跨行（[^:]* 能跨过换行）。
  const text = lines.join('\n');
  const raw = (label) => text.match(new RegExp(`(?:^|\\n)[ \\t]*${label}:[ \\t]*([^\\n]*(?:\\n(?![ \\t]*[-*•])(?![ \\t]*[A-Z][^:\\n]{0,120}:)[^\\n]+)*)`, 'i'))?.[1] || '';
  const capRaw = raw('Amount one director may approve[^:]*').match(/\$?\s*([\d,]{1,9})/)?.[1]?.replace(/,/g, '') || '';
  const cap = /^\d{1,7}$/.test(capRaw) ? Number(capRaw) : null;
  const may = (raw('If (?:no director|nobody) answers[^:]*').match(/\b(yes|no|y|n)\b/i)?.[1] || '').toLowerCase();
  return {
    community: field('Community name', 150),
    directors: directors.slice(0, 15),
    cap,
    ownerMayCall: /^y/.test(may),
    vendors,
    definition: field('What counts as an emergency', 600) || DEFAULT_DEFINITION,
  };
}

export const majority = (n) => Math.floor(n / 2) + 1;
const money = (n) => (n == null ? 'no limit set' : `$${Number(n).toLocaleString('en-US')}`);

export function planSummary(p, directors) {
  return [
    `Emergency repair plan for ${p.community || 'the association'}`,
    '',
    `What counts as an emergency: ${p.definition}`,
    '',
    'Directors, in the order owners reach them:',
    ...directors.map((d, i) => `${i + 1}. ${d.name}${d.phone ? `, ${d.phone}` : ''}`),
    '',
    `How it works: an owner reports by email. Every director gets the report at once. The first director who replies TAKE handles it and may approve up to ${money(p.cap)} alone. Larger costs need the board.`,
    p.owner_may_call ?? p.ownerMayCall
      ? `If no director takes it within 30 minutes, the owner may call a vendor from the approved list and the association pays up to ${money(p.cap)} if the repair is the association's responsibility.`
      : 'If no director takes it within 30 minutes, every director is reminded. Owners do not hire vendors themselves.',
    '',
    'Approved vendors:',
    ...(p.vendors?.length ? p.vendors.map(v => `- ${v}`) : ['- none listed yet']),
  ].join('\n');
}

const planSubject = (ref, what) => `${what} [FG-EP-${ref}]`;
const reportSubject = (ref, n, what) => `${what} [FG-EM-${ref}-${n}]`;

export function approvalRequest(ref, p, directors, organizerName) {
  return {
    subject: planSubject(ref, `Approve: emergency repair plan for ${p.community || 'your association'}`),
    body: [
      `${organizerName || 'A director'} proposes this plan. Reply APPROVE or NO on the first line. Anything else you write goes to ${organizerName || 'the director who proposed it'}.`,
      '',
      `It takes effect when ${majority(directors.length)} of the ${directors.length} directors approve.`,
      '',
      '---',
      planSummary(p, directors),
      '---',
      '',
      'FretGone',
    ].join('\n'),
  };
}

export function organizerAck(ref, p, directors) {
  const missing = [];
  if (directors.length < 2) missing.push('at least two directors with email addresses');
  if (p.cap == null) missing.push('the amount one director may approve');
  return {
    subject: planSubject(ref, 'Sent to your directors: emergency repair plan'),
    body: [
      missing.length
        ? `We could not send the plan yet. Missing: ${missing.join(' and ')}. Send a new request from the homepage with them filled in.`
        : `We sent the plan to ${directors.length} directors. It takes effect when ${majority(directors.length)} approve. We will email you then, with a notice for all owners.`,
      '',
      'FretGone',
    ].join('\n'),
  };
}

export function parseVote(text) {
  const first = String(text || '').split('\n').map(l => l.trim()).find(Boolean) || '';
  if (/^(approve|approved|yes|i approve|agree)\b/i.test(first)) return 'approve';
  if (/^(no|reject|disapprove|oppose)\b/i.test(first)) return 'no';
  return null;
}

/** 给全体业主的通知：董事会转发。报修链接打开一封写好主题的邮件。 */
export function ownerNotice(ref, p, directors) {
  const body = ['What is happening: ', 'Where (unit or area): ', 'Your phone: '].join('\n');
  const link = `mailto:contact@fretgone.com?subject=${encodeURIComponent(`Emergency [FG-EM-${ref}]`)}&body=${encodeURIComponent(body)}`;
  return [
    `Owners of ${p.community || 'our association'}: how to report an emergency repair`,
    '',
    'Fire, a gas smell, or someone hurt: call 911 first.',
    '',
    `Emergencies are: ${p.definition}`,
    '',
    'To report one, email us here (it opens a ready-to-send email):',
    link,
    '',
    `Or email contact@fretgone.com with the subject "Emergency [FG-EM-${ref}]", and say what is happening, where, and your phone number.`,
    '',
    `Every director gets it at once. You will get an email with the name and phone of the director handling it.${p.owner_may_call ?? p.ownerMayCall ? ` If no director answers within 30 minutes, you will get the list of vendors the board approved.` : ''}`,
    '',
    `Directors on call, in order: ${directors.map(d => d.name).join(', ')}.`,
  ].join('\n');
}

export function adoptedEmail(ref, p, directors, approvals) {
  return {
    subject: planSubject(ref, `Adopted: emergency repair plan for ${p.community || 'your association'}`),
    body: [
      `${approvals} of ${directors.length} directors approved the emergency repair plan. It is in effect now.`,
      '',
      'Send the notice below to all owners (email, newsletter, or posted in the lobby):',
      '',
      '---',
      ownerNotice(ref, p, directors),
      '---',
      '',
      'Each report, who handled it and what it cost will be emailed to all directors as it closes. Keep those emails as the board\'s record.',
      '',
      'FretGone',
    ].join('\n'),
  };
}

export function directorCommentEmail(ref, directorName, text) {
  return {
    subject: planSubject(ref, `${directorName} replied about the emergency plan`),
    body: `${directorName} replied:\n\n${text.slice(0, 2000)}\n\nTo change the plan, send a new request from the homepage.\n\nFretGone`,
  };
}

export function parseReport(body) {
  const lines = String(body || '').replace(/\r\n?/g, '\n').split('\n');
  const field = (label) => (lines.find(l => new RegExp(`^\\s*${label}:`, 'i').test(l)) || '').replace(new RegExp(`^\\s*${label}:\\s*`, 'i'), '').trim().slice(0, 500);
  const what = field('What is happening') || lines.filter(l => l.trim()).join(' ').slice(0, 500);
  return { what, where: field('Where[^:]*'), phone: field('Your phone') };
}

export function reportToDirectors(ref, n, p, r, directors) {
  return {
    subject: reportSubject(ref, n, `Emergency #${n} at ${p.community || 'the association'}: reply TAKE`),
    body: [
      `What: ${r.what || '(not given)'}`,
      `Where: ${r.where || '(not given)'}`,
      `Owner's phone: ${r.phone || '(not given)'}`,
      '',
      `First on call: ${directors[0]?.name || '(none)'}. Whoever can handle it, reply TAKE on the first line. The first TAKE gets it and everyone else is told.`,
      `You may approve up to ${money(p.cap)} alone.`,
      '',
      'After TAKE, anything you write here goes to the owner. Reply DONE and the cost (like DONE 450) when it is fixed.',
      '',
      'FretGone',
    ].join('\n'),
  };
}

export function reportAckToOwner(ref, n) {
  return {
    subject: reportSubject(ref, n, `Emergency #${n} received`),
    body: 'We sent your report to every director. You will get an email as soon as one of them takes it. Reply here to add details.\n\nFire, a gas smell, or someone hurt: call 911.\n\nFretGone',
  };
}

export function takenToOwner(ref, n, d) {
  return {
    subject: reportSubject(ref, n, `${d.name} is handling emergency #${n}`),
    body: `${d.name} is handling your report.${d.phone ? ` Phone: ${d.phone}.` : ''} Reply here to reach them.\n\nFretGone`,
  };
}

export function takenToOthers(ref, n, d) {
  return { subject: reportSubject(ref, n, `Emergency #${n} taken by ${d.name}`), body: `${d.name} took emergency #${n}. Nothing for you to do.\n\nFretGone` };
}

export function alreadyTaken(ref, n, d) {
  return { subject: reportSubject(ref, n, `Emergency #${n} is already taken`), body: `${d.name} took it first.\n\nFretGone` };
}

export function relayEmail(ref, n, fromLabel, text) {
  return { subject: reportSubject(ref, n, `Emergency #${n}: message from ${fromLabel}`), body: `${fromLabel} wrote:\n\n${text.slice(0, 2000)}\n\nReply here to answer.\n\nFretGone` };
}

/** DONE 后面的金额：DONE 450 / DONE $1,200.50；没有金额也能结案。 */
export function parseDirectorReply(text) {
  const first = String(text || '').split('\n').map(l => l.trim()).find(Boolean) || '';
  if (/^(take|taking|i'?ll take it|on it|mine)\b/i.test(first)) return { kind: 'take' };
  const done = first.match(/^(done|fixed|closed)\b[\s:,-]*\$?([\d,]+(?:\.\d{1,2})?)?/i);
  if (done) return { kind: 'done', cost: done[2] ? Number(done[2].replace(/,/g, '')) : null };
  return null;
}

export function closedLog(ref, n, p, d, cost) {
  const over = cost != null && p.cap != null && cost > p.cap;
  return {
    subject: reportSubject(ref, n, `Closed: emergency #${n}`),
    body: [
      `Emergency #${n} at ${p.community || 'the association'} was closed by ${d.name}. Cost: ${cost == null ? 'not given' : money(cost)}.`,
      ...(over ? ['', `That is above the ${money(p.cap)} a director may approve alone. Put it on the next board meeting agenda for approval.`] : []),
      '',
      'FretGone',
    ].join('\n'),
  };
}

export function closedToOwner(ref, n, d) {
  return { subject: reportSubject(ref, n, `Closed: emergency #${n}`), body: `${d.name} marked your report as fixed. If it is not, reply here and every director will see it.\n\nFretGone` };
}

export function escalateToDirectors(ref, n) {
  return { subject: reportSubject(ref, n, `Still unassigned after 30 minutes: emergency #${n}`), body: 'No director has taken this emergency yet. Reply TAKE if you can handle it.\n\nFretGone' };
}

export function vendorsToOwner(ref, n, p) {
  return {
    subject: reportSubject(ref, n, `No director yet: approved vendors for emergency #${n}`),
    body: [
      'No director has taken your report in 30 minutes. Under the plan the board adopted, you may call one of these approved vendors now:',
      '',
      ...(p.vendors?.length ? p.vendors.map(v => `- ${v}`) : ['- (the board has not listed vendors; call a licensed, insured professional)']),
      '',
      `The association pays up to ${money(p.cap)} if the repair is the association's responsibility. Keep the invoice and photos. Reply here with what you did, and every director will see it.`,
      '',
      'FretGone',
    ].join('\n'),
  };
}

// ---------------- 收信程序接线 ----------------

const loadPlan = async (db, ref) => (await db`select * from fretgone.emergency_plan where reference=${ref}`)[0] || null;
const loadDirectors = (db, ref) => db`select email, name, phone, position, vote from fretgone.emergency_plan_director where reference=${ref} order by position`;

/** [FG-EP-…]：发起方案、董事投票、董事意见。 */
export async function handleEmergencyPlanMail({ ref, subject, body, sender }, { db, sendPlain, replyText, mailbox }) {
  if (!sender || sender === mailbox) return;
  const event = (step, detail) => db`insert into fretgone.funnel_event (flow, step, ref, detail) values ('emergency_plan', ${step}, ${ref}, ${detail ?? null})`.catch(() => {});
  const send = (to, mail) => sendPlain(to, mail).catch(e => console.error('Emergency plan email failed:', ref, e.message));
  if (isPlanOpening(subject)) {
    const p = parsePlanBody(body);
    const created = await db`insert into fretgone.emergency_plan (reference, organizer_email, community, cap, owner_may_call, vendors, definition, status)
      values (${ref}, ${sender}, ${p.community || null}, ${p.cap}, ${p.ownerMayCall}, ${db.array(p.vendors)}::text[], ${p.definition},
      ${p.directors.length >= 2 && p.cap != null ? 'proposed' : 'incomplete'}) on conflict do nothing returning reference`;
    if (!created.length) return;
    await send(sender, organizerAck(ref, p, p.directors));
    if (p.directors.length < 2 || p.cap == null) return;
    for (const [i, d] of p.directors.entries()) {
      await db`insert into fretgone.emergency_plan_director (reference, email, name, phone, position) values (${ref}, ${d.email}, ${d.name}, ${d.phone || null}, ${i + 1}) on conflict do nothing`;
    }
    const organizer = p.directors.find(d => d.email === sender);
    for (const d of p.directors) await send(d.email, approvalRequest(ref, p, p.directors, organizer?.name));
    await event('approval_requested', String(p.directors.length));
    return;
  }
  const plan = await loadPlan(db, ref);
  if (!plan || plan.status !== 'proposed') return;
  const directors = await loadDirectors(db, ref);
  const me = directors.find(d => d.email === sender);
  if (!me) return;
  const text = replyText(body);
  const vote = parseVote(text);
  if (!vote) {
    if (text) await send(plan.organizer_email, directorCommentEmail(ref, me.name, text));
    return;
  }
  await db`update fretgone.emergency_plan_director set vote=${vote}, voted_at=now() where reference=${ref} and email=${sender}`;
  await event(`vote_${vote}`);
  const approvals = directors.filter(d => (d.email === sender ? vote : d.vote) === 'approve').length;
  if (approvals < majority(directors.length)) return;
  const adopted = await db`update fretgone.emergency_plan set status='active', adopted_at=now() where reference=${ref} and status='proposed' returning reference`;
  if (!adopted.length) return;
  const mail = adoptedEmail(ref, plan, directors, approvals);
  const to = [...new Set([plan.organizer_email, ...directors.map(d => d.email)])];
  for (const x of to) await send(x, mail);
  await event('adopted', `${approvals}/${directors.length}`);
}

/** [FG-EM-…]：新报修、董事 TAKE / DONE、双方互相转话。 */
export async function handleEmergencyReportMail({ ref, number, body, sender }, { db, sendPlain, replyText, mailbox }) {
  if (!sender || sender === mailbox) return;
  const event = (step, detail) => db`insert into fretgone.funnel_event (flow, step, ref, detail) values ('emergency_report', ${step}, ${ref}, ${detail ?? null})`.catch(() => {});
  const send = (to, mail) => sendPlain(to, mail).catch(e => console.error('Emergency report email failed:', ref, e.message));
  const plan = await loadPlan(db, ref);
  if (!plan || plan.status !== 'active') return;
  const directors = await loadDirectors(db, ref);
  const text = replyText(body);

  if (number == null) {
    const r = parseReport(text);
    const [{ n }] = await db`update fretgone.emergency_plan set next_report = next_report + 1 where reference=${ref} returning next_report - 1 as n`;
    await db`insert into fretgone.emergency_report (reference, number, reporter_email, what, location, phone) values (${ref}, ${n}, ${sender}, ${r.what || null}, ${r.where || null}, ${r.phone || null})`;
    for (const d of directors) await send(d.email, reportToDirectors(ref, n, plan, r, directors));
    await send(sender, reportAckToOwner(ref, n));
    await event('reported', String(n));
    return;
  }

  const [report] = await db`select * from fretgone.emergency_report where reference=${ref} and number=${number}`;
  if (!report || report.status === 'closed') return;
  const me = directors.find(d => d.email === sender);
  if (me) {
    const r = parseDirectorReply(text);
    if (r?.kind === 'take') {
      const won = await db`update fretgone.emergency_report set status='taken', taken_by=${sender}, taken_at=now() where reference=${ref} and number=${number} and status='open' returning number`;
      if (!won.length) {
        const owner = directors.find(d => d.email === report.taken_by);
        if (owner && owner.email !== sender) await send(sender, alreadyTaken(ref, number, owner));
        return;
      }
      await send(report.reporter_email, takenToOwner(ref, number, me));
      for (const d of directors) if (d.email !== sender) await send(d.email, takenToOthers(ref, number, me));
      await event('taken', String(number));
      return;
    }
    if (r?.kind === 'done' && report.taken_by === sender) {
      await db`update fretgone.emergency_report set status='closed', cost=${r.cost}, closed_at=now() where reference=${ref} and number=${number}`;
      await send(report.reporter_email, closedToOwner(ref, number, me));
      const log = closedLog(ref, number, plan, me, r.cost);
      for (const d of directors) await send(d.email, log);
      await event('closed', r.cost == null ? null : String(r.cost));
      return;
    }
    // 接手的董事写给业主的话：转过去。
    if (report.taken_by === sender && text) await send(report.reporter_email, relayEmail(ref, number, me.name, text));
    return;
  }
  // 报修的业主补充：转给接手的董事；还没人接就给全体董事。
  if (sender === report.reporter_email && text) {
    const targets = report.taken_by ? [report.taken_by] : directors.map(d => d.email);
    for (const t of targets) await send(t, relayEmail(ref, number, 'the owner who reported it', text));
  }
}

/** 30 分钟没人接：提醒全体董事；方案允许的话把批准的工人名单发给业主。只做一次。 */
export async function emergencyClock({ sql, sendPlain }) {
  const stale = await sql`update fretgone.emergency_report r set escalated_at=now()
    where r.status='open' and r.escalated_at is null and r.created_at < now() - interval '30 minutes'
    returning r.reference, r.number, r.reporter_email`;
  for (const r of stale) {
    const plan = await loadPlan(sql, r.reference);
    if (!plan) continue;
    const directors = await loadDirectors(sql, r.reference);
    for (const d of directors) await sendPlain(d.email, escalateToDirectors(r.reference, r.number)).catch(() => {});
    if (plan.owner_may_call) await sendPlain(r.reporter_email, vendorsToOwner(r.reference, r.number, plan)).catch(() => {});
    await sql`insert into fretgone.funnel_event (flow, step, ref, detail) values ('emergency_report', 'escalated', ${r.reference}, ${String(r.number)})`.catch(() => {});
  }
}
