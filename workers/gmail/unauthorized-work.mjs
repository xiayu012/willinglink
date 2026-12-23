// 董事或董事会没经我同意，叫人动了我的房子或院子，或者擅自让承包商进来（2026-12-17，语义近邻约 2,200 个帖子）。
// 业主写给董事会和物业：先停下，请出示书面授权（董事会的决议和日期，或章程里的条款），说明是谁指示、哪家承包商，损坏谁负责修。
// 不指控个人：只要求书面出示、停止、说明和负责。信不留 [方括号]，没填的整句省掉。
// 公共区域（2026-12-22 加州砍树帖 1crd22n）：原来写成“动了我的房子”。shared 时改成“停工、出示授权、说明恢复办法”。
// 加州议程外表决：Civ. Code §4930(a)（非紧急会议上，通知所附议程没列的事项董事会不得讨论或表决，另有列明的例外）、§4955（业主一年内可起诉要求确认或禁令，胜诉得律师费，法院可处每项最高 500 美元），原文 2026-12-22 读过。
// 还在动工（ongoing，2026-12-23）：七天后才要答复等于看着它做完，所以改成明天，并且说清不停就请法院暂停（接 urgent-stop 那套材料）。急事能不能不先调解，各州见 urgent-stop-states.mjs，信里不引。
import { onWhen } from './dates.mjs';
import { addDays, fineToday } from './fine-dispute.mjs';
import { human } from './dates.mjs';
import { accessLine } from './unit-access-damage.mjs';

// 为修公共部位（屋顶、水管、外墙）进来弄坏的（entry，2026-12-23）：28 个辖区写明协会有责任的要及时修好，见 unit-access-damage.mjs。只在有损坏时写。
export const UNAUTH_DAYS = 7;
export const ONGOING_DAYS = 1;
const t = (x) => String(x || '').trim().replace(/[.\s]+$/, '');
// 放进句子中间的话，开头的 Our、An 改小写（2026-12-23 线上实测：“work done at Our front yard: An old tree…”）。专有名字不动。
const mid = (x) => t(x).replace(/^(Our|My|The|An?|All|Some|Two|Three|Several|One)\b/, (w) => w.toLowerCase());

// 剪走的线是网络、电、煤气公司的（2026-12-23，r/fuckHOA 1cuqgx4：协会嫌露出来的一截难看，派人上房顶把 Spectrum 的线剪断拿走，周一来装新的）。
// 线是谁的，谁最有资格说话：请那家公司把上门看到的写下来、自己找协会。新线装上以前先请协会叮嘱各方别再碰；协会真嫌难看，趁装的时候跟公司商量走线，两边都省事。
// 剪线犯哪条法各州不同，没逐州读过，不引、不说对方犯法。线到底归谁，由公司自己说。
const lineLines = (utility, newLine) => (utility ? [
  '',
  `As I understand it, the line belongs to ${t(utility)}, not to me or the association.${newLine ? ` A new one is due to be installed ${onWhen(newLine).trim()}.` : ''} Please tell every board member, employee and contractor now not to touch, move or cut it. If the board has a concern about how the line looks, please raise it with ${t(utility)} and with me${newLine ? ' before then, so that the new one can be run neatly' : ''}.`,
  `Please also tell me where the line that was taken away is now, keep it, and give ${t(utility)} the name of the person who removed it.`,
] : []);

/** 写给那家公司：把技术员看到的写下来，自己去找协会。 */
export function utilityLineLetter({ utility = '', what = '', where = '', when = '', who = '', newLine = '', hoaName = '', name = '', home = '' }) {
  return [
    `To ${t(utility)}`,
    '',
    `I am a customer, and your line at my home was damaged by someone other than me${onWhen(when)}${where ? `, at ${mid(where)}` : ''}${what ? `: ${mid(what)}` : ''}.`,
    ...(who ? [`What I know about who did it: ${mid(who)}.`] : []),
    '',
    'Please:',
    '1. Send me the written record of the technician visit: what was found, whether the line was cut or removed, and what has to be replaced.',
    '2. Tell me in writing whether the line is your property up to the box, and confirm that the repair will not be charged to me.',
    `3. Write to ${hoaName ? t(hoaName) : 'my homeowners association'} yourselves about the damage and the cost, and tell them whom to call before anyone touches your equipment again. I can give you the contact details of the board and the manager.`,
    `4. ${newLine ? `When you install the new line ${onWhen(newLine).trim()}, please` : 'When you install the new line, please'} run it as neatly and as well protected as you can, and leave me a photo or a note of where it goes.`,
    '',
    'Please add this to my account and send me the case number.',
    ...([name, home].filter(Boolean).length ? ['', ...[name, home].filter(Boolean)] : []),
  ].join('\n');
}

/** 他说有人剪断、拿走或弄坏了线，又点了是哪家的：返回那家公司的名字。只认自己点了名的常见公司。 */
export function lineOwner(said) {
  const s = String(said ?? '');
  const LINE = '(?:wires?|cables?|lines?|fiber|drop)';
  const CUT = '(?:cut|cuts|cutting|severed|snipped|ripped|tore|torn|removed|stole|took)';
  if (!new RegExp(`\\b${CUT}\\b[^.!?\\n]{0,70}\\b${LINE}\\b|\\b${LINE}\\b[^.!?\\n]{0,70}\\b${CUT}\\b`, 'i').test(s)) return '';
  const m = s.match(/\b(Spectrum|Xfinity|Comcast|AT&T|Verizon|Cox|CenturyLink|Frontier|Optimum|Google Fiber|Windstream|Mediacom|Quantum Fiber)\b/);
  return m ? m[1] : '';
}

// 还没动工、但通知说要来做、钱算我的（2026-12-23，r/HOA jk3p0k，明尼苏达联排：说露台要垫高三英寸免得绊倒，五户贴的是同一段话，露台其实没沉过）。
// 真有人会绊倒，协会着急是应该的；所以不说“休想”，要的是我家这一块量出来的数、准许它做并且收钱的条款，和自己请人做的机会。
export function plannedWorkLetter({ what = '', where = '', next = '', charge = '', sameFor = '', side = '', hoaName = '', name = '', home = '', today = fineToday() }) {
  const due = human(addDays(today, UNAUTH_DAYS));
  return [
    hoaName ? `To the Board of Directors and the manager, ${hoaName}` : 'To the Board of Directors and the manager',
    '',
    `I am writing about work the association plans to do${where ? ` at ${mid(where)}` : ' at my home'} and charge to me${what ? `: ${mid(what)}` : ''}. I have not agreed to it yet. If something there is unsafe, I want it fixed. I need the following first.`,
    ...(charge ? [`The charge I was told: ${t(charge)}.`] : []),
    ...(next ? [`When it is planned: ${t(next)}.`] : []),
    ...(sameFor ? [`The same wording was used for other homes: ${t(sameFor)}.`] : []),
    ...(side ? [`What I see at my home: ${t(side)}.`] : []),
    '',
    `Please send me, by ${due}:`,
    '1. What was found at my home: who looked, on what date, the measurements and photos, and the standard they were compared with. A description that covers several homes does not tell me this.',
    '2. The provision that lets the association do this work and charge me, and any notice or time to fix it myself that it gives me first.',
    '3. The contractor\'s written price for my home alone, what it includes, any added fee, and the other prices you received.',
    '4. Whether a smaller repair would remove the danger, and whether I may hire my own licensed contractor by a date we agree on.',
    '5. A visit with me and the contractor before the work, so that we can measure it together.',
    '',
    'Please do not start or bill me until I have this and have answered you in writing. If you think it cannot wait, tell me why, and mark or cover the spot meanwhile.',
    '',
    'Please reply to this email.',
    ...([name, home].filter(Boolean).length ? ['', ...[name, home].filter(Boolean)] : []),
  ].join('\n');
}
/** 几户收到同一段话的，一起要各家自己的检查结果。 */
export const plannedJointItems = (/** @type {string} */ sameFor) => (t(sameFor) ? [
  'Send each of us the measurements, photos and date of the inspection at our own home',
  'Name the provision that lets the association do this work and charge us, and the time it gives us to do it ourselves',
  'Send us the prices received, for each home, and confirm that several homes done together get a lower price',
  'Hold the work and the charges until each home has had this and answered',
] : []);

export function unauthorizedWorkLetter({ what = '', where = '', when = '', who = '', contractor = '', damage = '', utility = '', newLine = '', shared = false, ongoing = false, next = '', state = '', unlisted = false, agenda = '', entry = false, condo = false, hoaName = '', name = '', home = '', today = fineToday() }) {
  const due = addDays(today, ongoing ? ONGOING_DAYS : UNAUTH_DAYS);
  const nextLine = ongoing && next ? [`I understand more work is planned${/^(on|in|at|by|before|after|this|next|tomorrow|today|tonight|within|over|starting|from|every|later|soon)\b/i.test(t(next)) ? ' ' : ': '}${t(next)}.`] : [];
  const court = `Work like this cannot be undone afterwards. If I do not have written confirmation by the end of ${human(due)} that it has stopped, I intend to ask a court for a temporary order pausing it until both sides are heard. If you agree in writing to pause, that will not be needed.`;
  const intro = `I am writing about work done${where ? ` at ${mid(where)}` : ' on my property'}${onWhen(when)}${what ? `: ${mid(what)}` : ''}. I did not give permission for it.`;
  const meeting = state === 'California' && unlisted ? [
    '',
    `California Civil Code §4930(a) says a board may not discuss or take action on an item at a nonemergency meeting unless it was on the agenda in the meeting notice, apart from the exceptions the section lists.${agenda ? ` The agenda said only "${t(agenda)}".` : ''} Under §4955 a member may ask a court for declaratory or injunctive relief within one year, a member who prevails is entitled to reasonable attorney's fees and costs, and the court may impose a civil penalty of up to $500 for each violation.`,
  ] : [];
  if (shared) {
    return [
      hoaName ? `To the Board of Directors and the manager, ${hoaName}` : 'To the Board of Directors and the manager',
      '',
      `I am writing to ask you to stop work${where ? ` at ${mid(where)}` : ' on the common property'}${what ? `: ${mid(what)}` : ''}.`,
      ...(damage ? [`So far: ${t(damage)}.`] : []),
      ...nextLine,
      ...meeting,
      '',
      `Please send me, by ${human(due)}:`,
      '1. Written confirmation that no further work of this kind will be done until the matter has been put on a noticed agenda and owners have been able to speak.',
      '2. The written authority for this work: the board decision, the date of the meeting, and the notice and agenda sent for it.',
      '3. The contractor, the contract and any expert report the board relied on.',
      '4. How the board will repair what has been done, and by what date.',
      '',
      ongoing ? court : 'If work continues before I have your answer, I may ask a court for an order to stop it.',
      '',
      'Please reply to this email.',
      ...([name, home].filter(Boolean).length ? ['', ...[name, home].filter(Boolean)] : []),
    ].join('\n');
  }
  return [
    hoaName ? `To the Board of Directors and the manager, ${hoaName}` : 'To the Board of Directors and the manager',
    '',
    intro,
    // 他只说得出“一个自称协会的人”，那是到场的人，不是安排的人。
    ...(who ? [/^(?:an?|some|the) (?:\w+ )?(?:man|woman|guy|person|worker|someone)\b|^someone\b/i.test(t(who)) ? `The person who came was ${mid(who)}.` : `I understand it was arranged by ${t(who)}.`] : []),
    ...(contractor ? [`The work was done by ${t(contractor)}.`] : []),
    ...(damage ? [`The result: ${t(damage)}.`] : []),
    ...(damage && entry && accessLine(state, condo) ? [accessLine(state, condo)] : []),
    ...nextLine,
    ...lineLines(utility, newLine),
    ...meeting,
    '',
    `Please send me, by ${human(due)}:`,
    // 读帖 2026-12-23（1c5owgi，内华达）：同一个业主一边催外墙维修、一边发这封，原来写“没有我书面同意什么都别动”，两封信打架。
    '1. Written confirmation that, apart from repairs I have asked for, no further work will be done on or in my property until I have agreed to it in writing.',
    '2. The written authority for this work: the board decision and the date of the meeting at which it was made, or the provision of the governing documents that allows it.',
    '3. The name of the person who instructed the work and the name and contact details of the contractor.',
    ...(damage ? ['4. Who will pay to repair the damage, and by what date it will be repaired.'] : []),
    ...(damage ? [`5. The certificate of liability insurance of ${contractor ? t(contractor) : 'the contractor'}, and confirmation that all work orders, photos and records of this visit are being kept.`] : []),
    '',
    // 2026-12-22 jimmy：光提要求不够。索赔通知会到协会的保险公司那里。
    ...(damage ? ['Please treat this letter as notice of my claim for the loss, and report it to the association\'s insurer now. Tell me in writing the insurer\'s name and the date you reported it.', ''] : []),
    'I ask that this letter be added to the agenda and the records of the next board meeting.',
    '',
    ...(ongoing ? [court, ''] : []),
    `I will dispute in writing any charge for this work, and if I have to pay to put it right I may take that cost to small claims court. Without a written answer by ${human(due)}, I will send this to the other owners, since the same could happen to any home.`,
    '',
    'Please reply to this email.',
    ...([name, home].filter(Boolean).length ? ['', ...[name, home].filter(Boolean)] : []),
  ].join('\n');
}
