// 申请装电动车充电桩（2026-12-11，从 Reddit 案例 1yg0lfc 来：弗吉尼亚联排业主两个车位在公共草地对面，
// 想装充电桩被 HOA 拒绝，没有替代方案；评论区各家做法五花八门，有人花 $10k、有人被要求拆除）。
//
// 谁最有动力：想买电动车的业主。谁能拍板：董事会。所以信由业主直接写给董事会（抄送我们记时间）。
// 我们的价值：按州法，把"协会依法可以要求的条件"一次全部主动答应（持牌电工、自付安装和电费、保险、
// 赔偿、拆除复原），让董事会没有理由拖；并按州法给出答复期限，到期没回就提醒业主下一步。
// 2026-12-20 查遍 56 辖区的答复期限（law-sweeps.mjs“建筑申请逾期”）：下面 EV_DEADLINE 是有期限的州。
// 只写 2026-12-11 读过原文的州：加州 Civ. Code §4745、弗吉尼亚 §55.1-1823.1（HOA）/ §55.1-1962.1（公寓）、
// 佛州公寓 §718.113(8)。其它州不写州法句子，信照样能用（只是按"合理条件"去请求）。
import { addDays, fineToday } from './fine-dispute.mjs';
// postgres 的 date 列回来是 Date 对象，String(d).slice(0,10) 会变成 "Fri Dec 11"（2026-12-11 全流程实测发现）。
const ymd = (d) => (d instanceof Date ? d.toISOString().slice(0, 10) : String(d || '').slice(0, 10));

/** 有答复期限的州。only：'condo' 表示只读到公寓法。deemed=false 是“必须批”而不是“逾期视为批准”。 */
const EV_DEADLINE = {
  Connecticut: { law: 'Conn. Gen. Stat. §47-90h', only: 'condo', deemed: true },
  // 2026-12-23 复核：第 10 条说这部法只管生效（2024-01-01）以后建的房子，老楼不能写“60 天视为批准”而不说明。
  Illinois: { law: '765 ILCS 1085/30', deemed: true, note: ' (homes built after January 1, 2024)' },
  Maine: { law: '33 M.R.S. §576-A', only: 'condo', deemed: true },
  Maryland: { law: 'Md. Code, Real Prop. §11B-111.8', condoLaw: 'Md. Code, Real Prop. §11-111.4', deemed: true },
  Massachusetts: { law: 'M.G.L. c. 183A §10A', only: 'condo', deemed: true },
  'New Jersey': { law: 'N.J.S.A. §45:22A-48.4', deemed: true },
  'New York': { law: 'N.Y. Real Prop. Law §339-ll', only: 'condo', deemed: true },
  Oregon: { law: 'ORS 94.762', condoLaw: 'ORS 100.627', deemed: false },
  Washington: { law: 'RCW 64.90.513', deemed: true, note: ' (communities governed by chapter 64.90)' },
};

// 读帖 2026-12-23（1kcxnme，加州 165 户公寓）：董事会 2014 年签了一家充电桩公司，业主只能用它，装一个要六千到一万，是别家的三倍；
//   另收 200 块，说是分摊一个小配电箱，可那个箱子不供他的车位。规定没有成文，都在物业的邮件里。二十来个开电车的，十个因为贵放弃了。
//   协会有一半道理：大家共用一路电，充电桩之间要能互相让电，不能各装各的。所以不争“我想用谁就用谁”，
//   而是请协会写明装的人要达到什么要求，业主拿一份达到要求的报价来；这样电安全，价钱也有得比。
//   不说会长当年是为了自己装才选的这家：没有凭据，说了只会让他更不肯动。
// 法条：下面这些州写明，限制不能明显抬高充电桩的成本。56 个辖区查过（law-sweeps/ev-charger-cost.mjs）；没写这一句的州，信里只问，不引。
const COST_CAP = {
  California: { law: 'California Civil Code §4745(b)' },
  Connecticut: { law: 'Conn. Gen. Stat. §47-261g', condoLaw: 'Conn. Gen. Stat. §47-90h or §47-261g, depending on when the community was created' },
  // 佛州只管“外观、位置、尺寸”那类标准，不是所有限制，照原文写窄。
  Florida: { law: 'Florida Statutes §718.113(8)(h)', only: 'condo', says: "an association's architectural standards for a charger may not substantially increase its cost" },
  Illinois: { law: '765 ILCS 1085/15 and 1085/30', note: ' (homes built after January 1, 2024)' },
  Maine: { law: '33 M.R.S. §576-A', only: 'condo', note: ' (condominiums under the Unit Ownership Act)' },
  Massachusetts: { law: 'M.G.L. c. 183A §10A', only: 'condo' },
  'New Jersey': { law: 'N.J.S.A. §45:22A-48.4' },
  'New York': { law: 'N.Y. Real Prop. Law §339-ll', only: 'condo' },
  'North Dakota': { law: 'N.D.C.C. §47-04.1-16', only: 'condo' },
  Oregon: { law: 'ORS 94.762', condoLaw: 'ORS 100.627' },
  Utah: { law: 'Utah Code §57-8a-802', condoLaw: 'Utah Code §57-8-8.2' },
  Washington: { law: 'RCW 64.90.513', note: ' (communities governed by chapter 64.90)' },
};
/** 这个州写明限制不能明显抬高成本时的那一句；公共车位各州另有规定，不引。 */
export function evCostLaw(state, kind, where) {
  const c = /** @type {Record<string, any>} */ (COST_CAP)[state];
  if (!c || where === 'common' || (c.only && c.only !== kind)) return '';
  return `Under ${kind === 'condo' && c.condoLaw ? c.condoLaw : c.law}, ${c.says || "a reasonable restriction on a charger is one that does not significantly increase its cost or significantly decrease its efficiency or performance"}${c.note || ''}.`;
}
const clean = (x) => String(x || '').replace(/\s+/g, ' ').trim().replace(/[.\s]+$/, '');
/** 指定了公司或另收费时，别的开电车的邻居可以一起签的那几条。定的是全小区以后怎么装，所以要董事会在公开的会上比价、写成文。 */
export function evJointItems({ vendor = '', fee = '' }) {
  if (!clean(vendor) && !clean(fee)) return [];
  return [
    'Put the charging rules in writing: what any installer must meet to share the building\'s power safely, and every fee with what it pays for',
    'Get written quotes from at least two companies that meet those requirements, the present company included, and share the comparison with owners at an open board meeting',
    'Tell owners how many more chargers the building can support today, and the plan for the homes that come after that',
    'Keep the chargers already installed working on their present terms',
  ];
}

export const EV_STATES = ['California', 'Florida', 'Virginia', ...Object.keys(EV_DEADLINE)];

/**
 * where：own = 自己的车库 / 车道（自己的地）；assigned = 分配 / 专用车位；common = 公共停车区。
 * 返回 { law, can, days, deemed, terms } —— can 一句话说法律怎么说（给业主看），days 请董事会答复的天数，
 * deemed 到期没书面拒绝是否视为批准。
 */
export function evRule(state, kind, where) {
  if (state === 'California') {
    // 公共区域要先签使用许可协议（§4745(g)），到期信不按「视为批准」处理。
    if (where === 'common') return { law: 'California Civil Code §4745(g)', can: 'The HOA can allow it in the common area with a license agreement, if your own space is impossible or unreasonably expensive.', days: 60, deemed: false };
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
  const d = /** @type {Record<string, any>} */ (EV_DEADLINE)[state];
  if (d && where !== 'common' && (!d.only || d.only === kind)) {
    const law = kind === 'condo' && d.condoLaw ? d.condoLaw : d.law;
    return {
      law, days: 60, deemed: d.deemed, covers: d.note || '',
      // 不知道房子哪年建的，不写“这部法适用”；期限那一句带着范围说明。
      ...(state === 'Illinois' ? { cite: false } : {}),
      can: d.deemed ? `If the association does not deny the application in writing within 60 days, it is deemed approved${d.note || ''}. A reasonable request for more information pauses this.` : 'The association must approve a completed application within 60 days when you meet the statute\'s conditions.',
      answer: d.deemed
        ? `Under ${law}, a request not denied in writing within 60 days is deemed approved${d.note || ''}, unless the delay comes from a reasonable request for more information.`
        : `Under ${law}, the association must approve a completed application within 60 days when the owner agrees to the statute's conditions.`,
    };
  }
  return { law: '', can: 'We have not checked your state\'s law yet. The letter asks on terms most boards accept.', days: 30, deemed: false };
}

const WHERE = {
  own: 'in my own garage or driveway',
  assigned: 'at my assigned parking space',
  common: 'in the common parking area near my home',
};

/** 给董事会的信：主动答应法律允许协会要求的全部条件，请书面答复。 */
export function evLetter({ state, kind, where, vendor = '', price = '', fee = '', hoaName = '', name = '', home = '', today = fineToday() }) {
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
    ...(clean(vendor) || clean(fee) ? [
      ...(clean(vendor) ? [`I was told I must use one company: ${clean(vendor)}.${clean(price) ? ` What I know about the price: ${clean(price)}.` : ''}`] : []),
      ...(clean(fee) ? [`I was also told to pay: ${clean(fee)}.`] : []),
      ...[evCostLaw(state, kind, where)].filter(Boolean),
      ...(clean(vendor) ? ['Chargers that share one power supply may need to work together, so I am asking for the requirements, not for an exception to them.'] : []),
      '',
      'With your answer, please send me:',
      ...[
        ...(clean(vendor) ? [
          'The written rule or board decision that requires this company, its date, and the contract.',
          'What an installer must meet to share the building\'s power safely. I will bring you a quote from a licensed company that meets it.',
          'How many more chargers the present electrical system can support.',
        ] : []),
        ...(clean(fee) ? ['What this payment is for, how the amount was set, and whether the equipment it paid for serves my parking space.'] : []),
      ].map((x, i) => `${i + 1}. ${x}`),
      '',
    ] : []),
    rule.deemed
      ? `Please answer in writing by ${due}.\n${rule.answer || 'Under California Civil Code §4745(e), a request not denied in writing within 60 days is approved.'}`
      : `Please answer in writing by ${due}.\n${rule.answer || 'If you deny it, please tell me why and what would make it acceptable.'}`,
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
        ? `No written denial or request for more information by then? Under ${rule.law === 'California Civil Code §4745' ? 'California Civil Code §4745(e)' : rule.law} it may count as approved. We'll email you that day with what to check.`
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
  // 2026-12-11 复核：§4745(e) 的 60 天从 HOA 实际收到申请起算；HOA 书面拒绝、或合理要求补材料造成的延误都不算。
  // 我们只知道自己收到抄送的日子，所以这封信不替业主宣布「视为批准」，而是提醒先核对，再请董事会确认。
  if (rule.deemed) {
    return {
      subject: subj(ref, '60 days passed: check, then confirm with your board'),
      body: [
        `It has been 60 days since you sent your charger request on ${sentOn}.`,
        '',
        `Before you start any work, check ${rule.covers ? 'three' : 'two'} things:`,
        '1. Did the board deny it in writing?',
        '2. Did the board ask you for more information? A reasonable request pauses the 60 days.',
        ...(rule.covers ? [`3. Does this law cover your home? It covers only${rule.covers}.`.replace('only (', 'only ').replace(/\)\.$/, '.')] : []),
        '',
        `If neither happened${rule.covers ? ' and your home is covered' : ''}, ${rule.law === 'California Civil Code §4745' ? 'California Civil Code §4745(e)' : rule.law} treats the request as approved. The 60 days count from the day the board received it, so use that date if it was later than ${sentOn}.`,
        '',
        'Then send this to your board, and wait a week before starting:',
        '',
        '---',
        `On ${sentOn} I applied to install an electric vehicle charger. I have not received a written denial or a request for more information. I understand the application is deemed approved under ${rule.law === 'California Civil Code §4745' ? 'California Civil Code §4745(e)' : rule.law}. Unless you tell me within 7 days that I am mistaken, I will proceed on the conditions in my application and send the insurance certificate before work starts.`,
        '---',
        '',
        'If the board says it did answer, reply here with what it said.',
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
