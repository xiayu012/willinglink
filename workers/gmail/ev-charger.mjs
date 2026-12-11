// 申请装电动车充电桩（2026-12-11，从 Reddit 案例 1yg0lfc 来：弗吉尼亚联排业主两个车位在公共草地对面，
// 想装充电桩被 HOA 拒绝，没有替代方案；评论区各家做法五花八门，有人花 $10k、有人被要求拆除）。
//
// 谁最有动力：想买电动车的业主。谁能拍板：董事会。所以信由业主直接写给董事会（抄送我们记时间）。
// 我们的价值：按州法，把"协会依法可以要求的条件"一次全部主动答应（持牌电工、自付安装和电费、保险、
// 赔偿、拆除复原），让董事会没有理由拖；并按州法给出答复期限，到期没回就提醒业主下一步。
// 只写 2026-12-11 读过原文的州：加州 Civ. Code §4745、弗吉尼亚 §55.1-1823.1（HOA）/ §55.1-1962.1（公寓）、
// 佛州公寓 §718.113(8)。其它州不写州法句子，信照样能用（只是按"合理条件"去请求）。
import { addDays, fineToday } from './fine-dispute.mjs';
// postgres 的 date 列回来是 Date 对象，String(d).slice(0,10) 会变成 "Fri Dec 11"（2026-12-11 全流程实测发现）。
const ymd = (d) => (d instanceof Date ? d.toISOString().slice(0, 10) : String(d || '').slice(0, 10));

export const EV_STATES = ['California', 'Florida', 'Virginia'];

/**
 * where：own = 自己的车库 / 车道（自己的地）；assigned = 分配 / 专用车位；common = 公共停车区。
 * 返回 { law, can, days, deemed, terms } —— can 一句话说法律怎么说（给业主看），days 请董事会答复的天数，
 * deemed 到期没书面拒绝是否视为批准。
 */
export function evRule(state, kind, where) {
  if (state === 'California') {
    if (where === 'common') return { law: 'California Civil Code §4745(g)', can: 'The HOA can allow it in the common area with a license agreement, if your own space is impossible or unreasonably expensive.', days: 60, deemed: true };
    return { law: 'California Civil Code §4745', can: 'The HOA cannot prohibit it in your unit or your designated space. It can set reasonable rules that do not significantly raise the cost.', days: 60, deemed: true };
  }
  if (state === 'Virginia') {
    if (kind === 'condo') {
      if (where === 'common') return { law: 'Virginia Code §55.1-1962.1', can: 'The law protects chargers in your unit or your limited common element space. General common areas are up to the association.', days: 30, deemed: false, cite: false };
      return { law: 'Virginia Code §55.1-1962.1', can: 'Unless your condo documents say otherwise, the association cannot prohibit it in your unit or your limited common element space, except for real safety, structural or engineering problems.', days: 30, deemed: false };
    }
    if (where === 'own') return { law: 'Virginia Code §55.1-1823.1', can: 'Unless your recorded documents say otherwise, the HOA cannot prohibit it on property you own. It can set reasonable rules on size, place and installation.', days: 30, deemed: false };
    return { law: 'Virginia Code §55.1-1823.1', can: 'The HOA may restrict or prohibit chargers on the common area. Your best case is to offer every condition the law lets it require.', days: 30, deemed: false, cite: false };
  }
  if (state === 'Florida' && kind === 'condo') {
    if (where === 'common') return { law: 'Florida Statutes §718.113(8)', can: 'The law protects chargers in your limited common element or exclusively designated space, with an easement across common elements to run power.', days: 30, deemed: false };
    return { law: 'Florida Statutes §718.113(8)', can: 'The condo cannot prohibit it in your limited common element or exclusively designated parking space.', days: 30, deemed: false };
  }
  return { law: '', can: 'We have not checked your state\'s law yet. The letter asks on terms most boards accept.', days: 30, deemed: false };
}

const WHERE = {
  own: 'in my own garage or driveway',
  assigned: 'at my assigned parking space',
  common: 'in the common parking area near my home',
};

/** 给董事会的信：主动答应法律允许协会要求的全部条件，请书面答复。 */
export function evLetter({ state, kind, where, hoaName = '', name = '', home = '', today = fineToday() }) {
  const rule = evRule(state, kind, where);
  const due = addDays(today, rule.days);
  const conditions = [
    'A licensed electrician installs it, with any required permit.',
    'I pay for the installation and the electricity' + (state === 'Florida' || (state === 'Virginia' && kind === 'condo') ? ', on a separate meter.' : '.'),
    'I carry liability insurance and send you the certificate within 14 days of approval.',
    'I pay for any damage, maintenance and repair.',
    'I hold the association harmless.',
    'If I remove it, I restore the area at my cost.',
    'I follow your architectural standards.',
  ];
  if (where === 'common') conditions.push('No cable crosses the sidewalk. The line runs underground or along a route you approve.');
  return [
    hoaName ? `To the Board of Directors, ${hoaName}` : 'To the Board of Directors',
    '',
    `I ask for approval to install an electric vehicle charger ${WHERE[where] || WHERE.assigned}${home ? `, ${home}` : ''}.`,
    '',
    // 法律站在协会一边时（如弗吉尼亚公共区可以禁止），信里不引用它：引了只会提醒对方可以说不。
    ...(rule.law && rule.cite !== false ? [`${rule.law} applies.`, ''] : []),
    'I agree to these conditions:',
    ...conditions.map((c, i) => `${i + 1}. ${c}`),
    '',
    rule.deemed
      ? `Please answer in writing by ${due}.\nUnder California Civil Code §4745(e), a request not denied in writing within 60 days is approved.`
      : `Please answer in writing by ${due}.\nIf you deny it, please tell me why and what would make it acceptable.`,
    '',
    ...(name ? [name] : []),
  ].join('\n').replace(/\n+$/, '');
}

// ---------------- 收信程序 ----------------

const TAG = /\[FG-EV-([a-z0-9]{6,12})\]/i;
export const evReference = (subject) => String(subject || '').match(TAG)?.[1]?.toLowerCase() || null;
/** 首页草稿的主题："EV charger request — Virginia HOA, common [FG-EV-…]"。 */
export function parseEvSubject(subject) {
  const m = String(subject || '').trim().match(/^EV charger request\s*[—–-]\s*(.+?)\s+(condo|HOA),\s*(own|assigned|common)\s*\[FG-EV-[a-z0-9]{6,12}\]\s*$/i);
  return m ? { state: m[1].trim(), kind: m[2].toLowerCase() === 'condo' ? 'condo' : 'hoa', where: m[3].toLowerCase() } : null;
}

const subj = (ref, what) => `${what} [FG-EV-${ref}]`;

export function evAck(ref, rule, due) {
  return {
    subject: subj(ref, 'Got it: your charger request'),
    body: [
      `Your board has it. Answer due by ${due}.`,
      '',
      rule.deemed
        ? `No written denial by then? Under California Civil Code §4745(e) it counts as approved. We'll email you that day.`
        : "No answer by then? We'll email you a follow-up.",
      '',
      'Reply APPROVED, DENIED or DONE when you hear back.',
      '',
      'FretGone',
    ].join('\n'),
  };
}

export function evDueEmail(ref, c) {
  const rule = evRule(c.state, c.kind, c.location);
  const sentOn = ymd(c.sent_on);
  if (rule.deemed) {
    return {
      subject: subj(ref, '60 days passed: your charger request counts as approved'),
      body: [
        `No written denial since ${sentOn}. Under California Civil Code §4745(e), your application is now deemed approved.`,
        '',
        'Send this to your board before you start work:',
        '',
        '---',
        `My application of ${sentOn} to install an electric vehicle charger was not denied in writing within 60 days. Under California Civil Code §4745(e) it is deemed approved. I will proceed on the conditions in my application and send the insurance certificate within 14 days.`,
        '---',
        '',
        'FretGone',
      ].join('\n'),
    };
  }
  return {
    subject: subj(ref, 'No answer yet: send this'),
    body: [
      'No answer yet. Send this from your own email:',
      '',
      '---',
      `On ${sentOn} I asked to install an electric vehicle charger, agreeing to every condition the law lets the association require. I have not had an answer. Please decide in writing within 14 days, and if you deny it, say why and what would make it acceptable.`,
      '---',
      '',
      'FretGone',
    ].join('\n'),
  };
}

export function parseEvReply(text) {
  const first = String(text || '').split('\n').map(l => l.trim()).find(Boolean) || '';
  if (/^(approved|yes|granted)\b/i.test(first)) return 'approved';
  if (/^(denied|no|rejected|refused)\b/i.test(first)) return 'denied';
  if (/^(done|closed|resolved)\b/i.test(first)) return 'done';
  return null;
}

export function evDeniedEmail(ref, c) {
  const rule = evRule(c.state, c.kind, c.location);
  return {
    subject: subj(ref, 'Denied: what next'),
    body: [
      'Sorry. Next steps that work for others:',
      '',
      '- Ask the board in writing what conditions would make it acceptable.',
      '- Ask to put a rule change for chargers on the next meeting agenda. Neighbors who want chargers can sign it with you from our homepage.',
      ...(c.state === 'California' && c.location !== 'common' ? ['', `In California, a willful violation of ${rule.law} can cost the association actual damages and up to $1,000, plus your attorney's fees (§4745(j)-(k)).`] : []),
      '',
      'General information, not legal advice.',
      '',
      'FretGone',
    ].join('\n'),
  };
}

export async function handleEvMail({ ref, subject, body, sender }, { db, sendPlain, replyText, mailbox, today = fineToday() }) {
  if (!sender || sender === mailbox) return;
  const event = (step, detail) => db`insert into fretgone.funnel_event (flow, step, ref, detail) values ('ev_charger', ${step}, ${ref}, ${detail ?? null})`.catch(() => {});
  const send = (mail) => sendPlain(sender, mail).catch(e => console.error('EV charger email failed:', ref, e.message));
  const open = parseEvSubject(subject);
  if (open) {
    const rule = evRule(open.state, open.kind, open.where);
    const due = addDays(today, rule.days);
    const hoa = String(body || '').match(/^\s*To the Board of Directors,\s*(.+)$/im)?.[1]?.trim() || '';
    const created = await db`insert into fretgone.ev_charger_case (reference, owner_email, state, kind, location, hoa_name, sent_on, due_on, stage)
      values (${ref}, ${sender}, ${open.state}, ${open.kind}, ${open.where}, ${/^\[.*\]$/.test(hoa) ? null : hoa.slice(0, 120) || null}, ${today}, ${due}, 'waiting')
      on conflict do nothing returning reference`;
    if (!created.length) return;
    await send(evAck(ref, rule, due));
    await event('sent_to_board', `${open.state} ${open.kind} ${open.where}`);
    return;
  }
  const [c] = await db`select * from fretgone.ev_charger_case where reference=${ref} and owner_email=${sender} and stage not in ('closed')`;
  const r = c && parseEvReply(replyText(body));
  if (!r) return;
  if (r === 'denied') {
    await db`update fretgone.ev_charger_case set stage='closed', outcome='denied' where reference=${ref}`;
    await send(evDeniedEmail(ref, c));
  } else {
    await db`update fretgone.ev_charger_case set stage='closed', outcome=${r} where reference=${ref}`;
    await send({ subject: subj(ref, 'Closed'), body: `${r === 'approved' ? 'Great news. ' : ''}Closed. We won't email you about this again.\n\nFretGone` });
  }
  await event(`reply_${r}`);
}

/** 到期：加州提醒"视为批准"，其它州给跟进信；每案只发一次。 */
export async function evClock({ sql, sendPlain, today = fineToday() }) {
  const due = await sql`update fretgone.ev_charger_case set stage='due_sent' where stage='waiting' and due_on <= ${today} returning *`;
  for (const c of due) await sendPlain(c.owner_email, evDueEmail(c.reference, c)).catch(e => console.error('EV due email failed:', c.reference, e.message));
}
