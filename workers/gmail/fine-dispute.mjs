// HOA 罚款异议（jimmy 2026-12-09 敲定）：业主从首页浮层发来带 [FG-FN-xxxx] 的邮件，
// 收信程序回一封写好的异议信（按州引法条，业主自己从自己邮箱发给董事会），然后按业主回信推进：
// SENT [日期] → 等董事会回应；到期没回音就发一封跟进信 → HEARING [日期] → 听证前一天发准备清单 → DONE 结案。
// 全部是确定性模板，只填业主自己写的内容，不调模型、不替业主给 HOA 发信。
import { renterFineLines } from './renter-law.mjs';
import { whereElse } from './state-offices.mjs';
import { fineRule } from './fine-dispute-states.mjs';
import { capLines } from './fine-cap.mjs';
import { fineLienAsks, fineLienLines } from './fine-lien.mjs';
import { feeLines } from './fee-before-hearing.mjs';
import { ruleFilingLines } from './rules-recorded.mjs';
import { cameraLines } from './security-camera.mjs';
import { vehicleLawLines } from './work-vehicle.mjs';
import { finingPowerLaw } from './fining-power.mjs';
import { streetLines } from './street-authority.mjs';
import { tooLateLines } from './too-late.mjs';

const TAG = /\[FG-FN-([a-z0-9]{6,12})\]/i;

export function fineDisputeReference(subject) {
  return String(subject || '').match(TAG)?.[1]?.toLowerCase() || null;
}

// 2026-12-10 jimmy：信应该由业主直接发给董事会（抄送我们），不是先发给我们、我们回信、业主再转发。
// 新版首页在网页上直接生成异议信，主题："Dispute of fines — Illinois condo [FG-FN-…]"。
// 我们收到抄送就知道他已经发了：直接按"已寄出"开始计时，不用再回 SENT。
// 忘了抄送的业主把寄出的信转发给我们（"Fwd: Dispute of fines — …"），也照样立案（开放页面 2026-12-10）。
export const stripForward = (subject) => String(subject || '').trim().replace(/^(?:(?:fwd?|fw)\s*:\s*)+/i, '');

export function parseDirectFineSubject(subject) {
  const s = stripForward(subject);
  const m = s.match(/^Dispute of fines\s*[—–-]\s*(.+?)\s+(condo|HOA)\s*\[FG-FN-[a-z0-9]{6,12}\]\s*$/i);
  if (!m) return null;
  const kind = m[2].toLowerCase() === 'condo' ? 'condo' : 'hoa';
  const rule = fineRule(m[1].trim(), kind);
  if (!rule || rule.none) return null;
  return { state: m[1].trim(), kind };
}

/** 直接发给董事会的那封信里取出罚款和 HOA 名（信是 letterText 的格式）。 */
export function parseDirectFineLetter(body) {
  const lines = String(body || '').replace(/\r\n?/g, '\n').split('\n');
  const hoa = lines.find(l => /^\s*To the Board of Directors,/i.test(l))?.replace(/^\s*To the Board of Directors,\s*/i, '').trim() || '';  // 没写 HOA 名时这一行是 "To the Board of Directors"，取到空
  const start = lines.findIndex(l => /^\s*I dispute (the following|these) fines/i.test(l));
  const fines = [];
  if (start >= 0) for (const raw of lines.slice(start + 1)) {
    if (!raw.trim()) { if (fines.length) break; continue; }
    if (!/^\s*[-*•]/.test(raw)) break;
    const f = raw.replace(/^\s*[-*•]\s*/, '').trim();
    if (f && !/^\[.*\]$/.test(f)) fines.push(f.slice(0, 300));
  }
  return { hoaName: /^\[.*\]$/.test(hoa) ? '' : hoa.slice(0, 120), fines: fines.slice(0, 20) };
}

export function directSentAck(ref, sentOn, followDue) {
  return {
    subject: subjectFor(ref, 'Got it: your dispute is on record'),
    body: [
      `We see your dispute went to the board on ${sentOn}.`,
      '',
      `No hearing offered by ${followDue}? We email you a follow-up letter the next day.`,
      '',
      'Reply HEARING and the date when you get one (like HEARING 2026-12-20), or DONE when it is settled.',
      '',
      'FretGone',
    ].join('\n'),
  };
}

/** 只认首页草稿的原始主题："HOA fine dispute — Illinois condo [FG-FN-…]"。回复（Re: …）不算。 */
export function parseFineDisputeSubject(subject) {
  const s = String(subject || '').trim();
  if (!fineDisputeReference(s)) return null;
  const m = s.match(/^HOA fine dispute\s*[—–-]\s*(.+?)\s+(condo|HOA)\s*\[FG-FN-/i);
  if (!m) return null;
  const kind = m[2].toLowerCase() === 'condo' ? 'condo' : 'hoa';
  const rule = fineRule(m[1].trim(), kind);
  if (!rule || rule.none) return null;
  return { state: m[1].trim(), kind };
}

/** 只取业主在模板里填的部分；没填就留占位，绝不编。
 * 邮件程序会把长行折成几行（Gmail 纯文本大约 76 字符一折），所以续行要接回上一行。 */
export function parseFineDisputeBody(body) {
  const text = String(body || '').replace(/\r\n?/g, '\n');
  const lines = text.split('\n');
  const isLabel = (l) => /^\s*[A-Z][^:\n]{0,80}:/.test(l);
  const start = lines.findIndex(l => /^\s*Fines I want to dispute/i.test(l));
  const fines = [];
  if (start >= 0) {
    for (const raw of lines.slice(start + 1)) {
      if (!raw.trim() || /^\s*HOA name:/i.test(raw)) break;
      if (/^\s*[-*•]|^\s*\d+[.)]\s/.test(raw) || !fines.length) fines.push(raw.replace(/^\s*[-*•\d.)]+\s*/, '').trim());
      else fines[fines.length - 1] = `${fines[fines.length - 1]} ${raw.trim()}`.trim();
    }
  }
  const field = (label) => {
    const i = lines.findIndex(l => new RegExp(`^\\s*${label}:`, 'i').test(l));
    if (i < 0) return '';
    let value = lines[i].replace(new RegExp(`^\\s*${label}:[ \\t]*`, 'i'), '').trim();
    for (const next of lines.slice(i + 1)) {
      if (!next.trim() || isLabel(next) || /^\s*>/.test(next)) break;
      value = `${value} ${next.trim()}`.trim();
    }
    return value.length > 200 ? '' : value;
  };
  return {
    fines: fines.filter(f => f && f.length <= 300).slice(0, 20),
    hoaName: field('HOA name'),
    noticeDate: field('Date on the fine notice[^:]*'),
    name: field('Your name'),
    signingAs: field('Signing as[^:]*'),
  };
}

const day = (d) => d.toISOString().slice(0, 10);
const asDate = (ymd) => new Date(`${ymd}T00:00:00Z`);
export const addDays = (ymd, n) => day(new Date(asDate(ymd).getTime() + n * 864e5));

/** 美国本土最西边的日历日（不会比业主当地日期早到）。 */
export function fineToday(now = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Los_Angeles', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
}

/** 读 YYYY-MM-DD 或 M/D[/YY]；读不出返回 null。 */
export function parseDate(raw, today) {
  const s = String(raw || '').trim();
  let date = null;
  const iso = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  const us = s.match(/^(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?/);
  if (iso) date = `${iso[1]}-${iso[2].padStart(2, '0')}-${iso[3].padStart(2, '0')}`;
  else if (us) {
    const y = us[3] ? (us[3].length === 2 ? `20${us[3]}` : us[3]) : today.slice(0, 4);
    date = `${y}-${us[1].padStart(2, '0')}-${us[2].padStart(2, '0')}`;
  }
  if (!date) return null;
  const d = asDate(date);
  return Number.isNaN(d.getTime()) || day(d) !== date ? null : date;
}

export const CA_IDR = 'I am requesting that we meet and confer under Civil Code §5915 (or the association\'s own dispute resolution procedure). This is my written request. The association may not refuse it (§5915(b)(2)) and may not charge me for it (§5915(d)). Please have the board designate a director and give me a time within 14 days.';

// 加州 Civil Code §5658(a)（2026-12-18 读过原文）：对有争议的款项，业主可以附异议交钱、再自己去小额法庭起诉，不需要对方配合。
export function protestLines(c) {
  return c.state !== 'California' ? [] : [
    '',
    'You do not need them to answer. In California you can pay the disputed amount under protest and ask a small claims court to decide (Civil Code §5658(a); the amount must be within the small claims limit). Pay everything they levied, keep proof, and send this with the payment:',
    '',
    '---',
    c.hoa_name ? `To ${c.hoa_name}` : 'To the association',
    '',
    'I am paying the disputed amount under protest under Civil Code §5658(a). I do not agree that I owe it and I reserve the right to ask the small claims court to order it returned.',
    ...(c.owner_name ? ['', c.owner_name] : []),
    '---',
  ];
}

export const CA_NEXT = 'If this is not resolved, I will pay the disputed amounts under protest and ask the small claims court to order them returned (Civil Code §5658(a)).';

const KIND_LABEL = { hoa: 'HOA', condo: 'condo' };
const subjectFor = (ref, what) => `${what} [FG-FN-${ref}]`;

/** 已经听证过的，法条那一段不能再写“我要求听证”（2026-12-23，r/fuckHOA 1xp25j0：说完就被请出去，回来才知道罚 1000 元）。 @param {string} basis */
export const heardBasis = (basis) => basis
  .replace(/, I request an? (?:informal )?hearing before the board(?: to dispute these fines)?\./, ', an owner is entitled to a hearing before the board.')
  .replace(/ I request (?:that|a) hearing\.$/, '')
  .replace(/ The association may not collect the fine until the hearing is held\./, '');

/** @param {{ state: string, kind: string, plan?: string, open?: boolean, fines?: string[], ruleText?: string, hoaName?: string, name?: string, signingAs?: string, home?: string, others?: string, noticeOnly?: boolean, say?: string[], asks?: string[], hearing?: string, heardOn?: string, refusal?: string, taken?: boolean, renter?: boolean, since?: string, lien?: boolean, notice?: string, fixed?: boolean }} p */
// lien（2026-12-23）：罚款已经登记成留置权，或律师、催收公司来信了。多要听证决定、寄送证明和留置权明细，写该州的限制（fine-lien.mjs）。
// hearing（读帖 2026-12-19）：missed = 通知来晚了或没收到，没能到场（15gnw32 信在听证后才到，500 美元直接从自动扣款里扣了）；
//   done = 到场说过了，还是罚，或者一直没给答复（15struu 照片里不是他的车，照罚 1000；15kqdjf；1wja5jj；1fmriw2）。这时再要“给我听证”就不对了。
// renter（读帖 2026-12-23，内华达四个室友租房，草木和停车连罚三笔）：写信的是租客，不是协会成员。照实说明，问清罚的是谁、业主收到通知没有；
//   不说谁该付（要看租约），也不要转售文件（那是业主的事）。只引一条：罚租客之前通知要给到租客本人的州（renter-law.mjs）。
// say / asks：业主自己的说法和这种说法该多问的事（2026-12-19：以前这封信没有地方写“不是我”“你们批过”“买房时就这样”）。
// others：别的住户也有同样的情况却没被罚（2026-12-16，jimmy 提出的“选择性执法”）。不引任何判例，只要求协会书面说明这条规则的执法记录。
// noticeOnly：只收到违规通知、还没被罚（覆盖地图第二张：违规通知约 600 帖）。信里换成“我对通知有异议”，只要依据、证据、听证，并要求在这之前不罚、不收滞纳金。
export function letterText({ state, kind, fines = /** @type {string[]} */ ([]), hoaName = '', name = '', signingAs = '', home = '', others = '', noticeOnly = false, say = /** @type {string[]} */ ([]), asks = /** @type {string[]} */ ([]), hearing = '', heardOn = '', refusal = '', taken = false, renter = false, since = '', lien = false, notice = '', fixed = false, ruleText = '', plan = '', open = false, today = fineToday() }) {
  const rule = fineRule(state, kind);
  const perDay = Boolean(rule.daily) && !noticeOnly && /\b(per|a|each|every) day\b|\bdaily\b|\/ ?day\b/i.test([...fines, ...say].join(' '));
  const day = /\d/.test(heardOn) && heardOn.trim().length <= 40 ? heardOn.trim().replace(/^on /i, '').replace(/[.\s]+$/, '') : '';
  const fix = plan.trim().replace(/\s+/g, ' ').replace(/[.\s]+$/, '').replace(/^I('ll| will) /i, '');
  const role = signingAs && !/^owner$/i.test(signingAs) ? signingAs : '';
  // 对方已经说不开听证（2026-12-21 邮件实测）：再发一封“请给我听证”等于没回话，要引对方原话、要求撤销。
  const said = refusal.trim().replace(/^["“\s]+|["”\s]+$/g, '').slice(0, 300);
  const quote = ruleText.trim().replace(/^["“\s]+|["”\s]+$/g, '').replace(/\s+/g, ' ').slice(0, 600);
  return [
    hoaName ? `To the Board of Directors, ${hoaName}` : 'To the Board of Directors',
    '',
    ...(renter ? ['I rent this home. I am not its owner.', ''] : []),
    ...(noticeOnly
      ? (fines.length ? ['I dispute these violation notices:', '', ...fines.map(f => `- ${f}`)] : ['I dispute the violation notice I received.'])
      : fines.length ? [renter ? 'I dispute these fines:' : 'I dispute these fines on my account:', '', ...fines.map(f => `- ${f}`)] : [renter ? 'I dispute the fines I received.' : 'I dispute the fines on my account.']),
    ...(say.length ? ['', say.join(' ')] : []),
    // 罚款是为了把事情改好：他说了怎么改、哪天改完，就摆出来换一个暂停（1xp25j0）。
    ...(fix ? ['', `What I will do: ${fix}. I will send dated photos when it is done.`] : []),
    // 规则他自己念得出来、字面上就许可（1vorf0r：章程准放“保养良好、压得住风的庭院家具”，石桌却被罚）：把那句话摆进信里，请对方说清是哪几个字没做到。
    ...(quote ? ['', `The rule I have reads: "${quote}"`] : []),
    // 听证给了，却说开会前罚款照算（同一帖）。
    ...(hearing === 'later' ? ['', `I asked for a hearing and you agreed to one${day ? ` on ${day}` : ''}, but the fine was charged first.`] : []),
    ...(hearing === 'refused' ? ['', said ? `You have refused to hold a hearing. Your words were: "${said}"` : 'I have not been given a hearing.'] : []),
    // 有的州只有公寓有这条法：没有法可引时整句省掉。
    ...(rule.basis && !rule.none ? ['', hearing === 'done' ? heardBasis(rule.basis) : rule.basis] : []),
    // 协会罚租客之前要不要通知租客本人（renter-law.mjs，2026-12-23）。
    ...(renter ? renterFineLines(state, kind === 'condo', noticeOnly) : []),
    // 罚得超过本州上限：写明数字，要他们说清或改掉（fine-cap.mjs）。按天累计的已经有上面那段。
    ...(perDay ? ['', rule.daily] : capLines({ state, condo: kind === 'condo', fines, today })),
    // 法律写明罚款的权力要先写在小区自己文件里的州：请它指出那一条（fining-power.mjs）。
    ...(finingPowerLaw(state, kind === 'condo') ? ['', `${finingPowerLaw(state, kind === 'condo')} Please send me the section that gives this association the power to fine.`] : []),
    ...(lien ? fineLienLines(state, kind === 'condo') : []),
    // 规则要先登记或先发给业主才算数的州：多问一句日期和登记号（2026-12-23）。
    ...ruleFilingLines(state, kind === 'condo', noticeOnly ? 'the rule the notice relies on' : 'the rule each fine is based on'),
    ...cameraLines(state, kind === 'condo', ...fines),
    ...(hearing === 'done' ? [] : feeLines(state, kind === 'condo')),
    // 罚的是工作用车、警车一类：有的州不许协会禁（work-vehicle.mjs）。
    ...vehicleLawLines({ state, condo: kind === 'condo', said: [...fines, ...say].join('. ') }),
    // 罚的是公共街道上停车：有的州协会根本管不着（street-authority.mjs，2026-12-23）。
    ...streetLines(state, kind === 'condo', [...fines, ...say].join('\n')),
    // 早就在那里、已经过了起诉期限的：引该州那一条（too-late.mjs）。
    ...tooLateLines({ state, since, about: [...fines, ...say].join('. '), today }),
    // 别家也收到信的，不能写成“没被罚”，那等于自己拆台（2026-12-23，17t465i：两户收到同样的信，信里却说他们没被通知）。
    ...(others ? ['', `${/\b(received|got|getting|were (sent|cited|fined|warned|given)|sent)\b[^.;]*\b(letters?|notices?|warnings?|fines?|cited)\b|\bwere (cited|fined|warned)\b/i.test(others) ? 'About other homes in the community' : 'Other homes in the community have the same issue and have not been cited'}: ${String(others).trim().replace(/[.\s]+$/, '')}.`] : []),
    '',
    'Until this is resolved, please:',
    ...[
      'Tell me in writing which rule each fine is based on.',
      'Send me the date of each violation and the evidence, including who reported it.',
      ...(renter ? [`Tell me whether ${noticeOnly ? 'each notice is addressed' : 'each fine was charged'} to the owner or to me, and when and where the owner was sent notice of it.`, 'Send the owner a copy of your reply, and tell me which of these items the association expects the owner to take care of and which it expects of me.'] : []),
      // 按天累计的罚款（2026-12-23 北卡帖：听证后以为改好了，四个月后一次算出 6000）：每一天都要有依据。
      // 已经上了留置权的，听证决定在下面单独要，这里只问每一天的依据，免得一封信问两遍。
      ...(perDay && lien ? ['For each daily fine, show that the violation existed on each day charged.'] : perDay ? ['For each daily fine, tell me which hearing decision it rests on and the date of that decision, and show that the violation existed on each day charged.', 'If a daily fine is for something other than the charge decided at that hearing, tell me when notice and a hearing were given for it.'] : []),
      ...(others ? ['Tell me in writing whether this rule has been enforced against other owners in the past two years, and how many notices were sent and when. Names can be left out.'] : []),
      ...(quote ? ['Tell me which words of the rule quoted above were not met. If it is another rule, send me its wording and the date it was adopted. If none applies, withdraw this in writing.'] : []),
      ...asks,
      ...(lien ? fineLienAsks({ state, condo: kind === 'condo', notice, fixed }) : []),
      ...(hearing === 'later'
        ? ['Take the fine off my account until the hearing has been held and the board has decided. If the next meeting is weeks away, that is no reason to charge it first.', 'Tell me the date of the hearing, and send me the fine schedule and the written procedure for fines and appeals.']
        : hearing === 'couldnotgo'
          ? [`Set a new hearing, or decide this again after reading this letter. I could not attend the ${day ? `one on ${day}` : 'last one'}. Send me ${lien ? '' : 'the notice of it, the written decision, and '}the schedule of fines the amount comes from.`]
        : hearing === 'missed'
        ? [`Set a new hearing and send me the notice early enough to attend.${day ? ` The one on ${day} took place without me because I did not get the notice in time.` : ' The last one took place without me because I did not get the notice in time.'} Send me proof of when and how that notice was sent.`]
        : hearing === 'done'
          ? [`Send me the written decision from my hearing${day ? ` on ${day}` : ''}: what was decided, the evidence it relies on, and how the amount was set, with the schedule of fines in force on the date of the notice. If I was told before the hearing how high the fine could be, show me where.`, 'Tell me how to ask the board to reconsider, and put my request on the agenda of the next meeting.']
          : hearing === 'refused'
            ? ['Withdraw this. If you will not, set a hearing, send me written notice of it before anything is charged or collected, and name the rule or law you rely on to refuse one.']
            : ['Give me written notice of a hearing where I can respond.']),
      ...(fix ? [noticeOnly ? 'Confirm that there will be no fine if I do this by then.' : 'Put the fine on hold while I do this, and cancel it when I send the photos. If the board will not cancel all of it, tell me how much is left and why.']
        // 事情还没改好、又没说哪天改：请董事会说出改到什么程度就撤。
        : open && hearing === 'done' ? ['Tell me what I have to fix, and by what date, for the board to cancel or lower this fine. A fine should get the problem fixed, and I would rather spend the money on that.'] : []),
      ...(noticeOnly
        ? ['Do not impose a fine, late fee or collection while this is open.']
        : [
            ...(taken ? ['This amount was already taken with my regular payment. Credit it back to my account while this is open, and show me how the payment was applied.'] : []),
            'Treat these amounts as disputed. No late fees, interest or collection while this is open.',
            ...(renter || lien ? [] : ['List them as disputed on any resale or payoff statement.']),
          ]),
    ].map((a, i) => `${i + 1}. ${a}`),
    // 2026-12-18 jimmy：别只做请求。加州这一条协会不能拒绝（§5915(b)(2)，读过原文），第一封信就用。
    // §5915 说的是协会和“会员”之间的争议，租客不是会员，这两段不给租客。
    ...(state === 'California' && !renter ? ['', CA_IDR, ...(noticeOnly || taken ? [] : ['', CA_NEXT])] : []),
    '',
    'Please reply in writing to this email.',
    ...[name, role, home].filter(Boolean).length ? ['', ...[name, role, home].filter(Boolean)] : [],
  ].join('\n');
}

/** 第一封回信：州法五栏 + 写好的异议信 + 怎么回我们。 */
export function buildFineDisputeEmail(ref, parsed, now = new Date()) {
  const { state, kind } = parsed;
  const rule = fineRule(state, kind);
  const today = fineToday(now);
  const notice = parseDate(parsed.noticeDate, today);
  let deadline = '';
  if (rule.windowDays && notice) {
    const due = addDays(notice, rule.windowDays);
    deadline = due < today
      ? `Your notice is dated ${notice}, so the ${rule.windowDays}-day window to respond ended on ${due}. Send the letter anyway, today: it puts your dispute on record before any collection or sale.`
      : `Your notice is dated ${notice}, so send this by ${due} (${rule.windowDays} days). Sooner is better.`;
  } else if (rule.windowDays) {
    deadline = `In ${state} you have ${rule.windowDays} days from the fine notice to respond, so send this today.`;
  }
  return {
    subject: subjectFor(ref, `Your ${state} fine dispute letter`),
    body: [
      `Here is your ${state} ${KIND_LABEL[kind]} fine dispute letter. Send it to your board from your own email and keep a copy.${deadline ? `\n\n${deadline}` : ''}`,
      '',
      `${state} law (${rule.law}):`,
      `- Notice and hearing: ${rule.hearing}`,
      `- Deadline: ${rule.ask}`,
      `- Who decides: ${rule.who}`,
      `- Cap: ${rule.cap}`,
      `- If you don't pay: ${rule.worst}`,
      '',
      '---',
      letterText(parsed),
      '---',
      '',
      'Then reply to this email:',
      '- SENT when you have sent it (add the date if it was not today, like SENT 2026-12-10). If the board stays silent, we will send you a follow-up letter.',
      '- HEARING and the date when they give you one, like HEARING 2026-12-20. We will send you a checklist the day before.',
      '- DONE when it is settled.',
      '',
      'General information, not legal advice.',
      '',
      'FretGone',
    ].join('\n'),
  };
}

/** 回信第一行：SENT [日期] / HEARING 日期 / DONE。别的都不算（不猜）。 */
export function parseFineReply(text, today) {
  const first = String(text || '').split('\n').map(l => l.trim()).find(Boolean) || '';
  if (/^(done|resolved|settled|closed|dropped|paid)\b/i.test(first)) return { kind: 'done' };
  const hearing = first.match(/^hearing\b[\s:,-]*(.*)$/i);
  if (hearing) {
    const date = parseDate(hearing[1], today);
    return date && date >= today ? { kind: 'hearing', date } : { kind: 'bad_date', what: 'HEARING' };
  }
  const sent = first.match(/^sent\b[\s:,-]*(.*)$/i);
  if (!sent) return null;
  if (!sent[1].trim()) return { kind: 'sent', date: today };
  const date = parseDate(sent[1], today);
  return date && date <= today ? { kind: 'sent', date } : { kind: 'bad_date', what: 'SENT' };
}

export function sentAck(ref, sentOn, followDue) {
  return {
    subject: subjectFor(ref, 'Noted: your fine dispute'),
    body: [
      `Noted. You sent your dispute on ${sentOn}.`,
      '',
      `If the board has not offered you a hearing by ${followDue}, we will email you the next day with a follow-up letter ready to send.`,
      '',
      'Reply HEARING and the date when you get one, or DONE when it is settled.',
      '',
      'FretGone',
    ].join('\n'),
  };
}

export function badDateReply(ref, what) {
  const example = what === 'HEARING' ? 'HEARING 2026-12-20' : 'SENT 2026-12-10';
  return {
    subject: subjectFor(ref, 'Which date?'),
    body: `We could not read that date. Reply ${what} with the date, like ${example}.${what === 'SENT' ? ' Leave the date off if it was today.' : ' It has to be today or later.'}\n\nFretGone`,
  };
}

export function doneReply(ref) {
  return { subject: subjectFor(ref, 'Closed: your fine dispute'), body: 'Good. We closed this dispute and will not email you about it again.\n\nFretGone' };
}

export function hearingAck(ref, hearingOn) {
  return {
    subject: subjectFor(ref, 'Noted: your fine hearing'),
    body: `Noted. Your hearing is on ${hearingOn}. We will email you a checklist the day before.\n\nReply DONE when it is settled.\n\nFretGone`,
  };
}

/** 董事会到期没回音：跟进信（日期已填）。 */
export function followUpEmail(ref, c) {
  const rule = fineRule(c.state, c.kind);
  const fines = (c.fines || []).filter(Boolean);
  return {
    subject: subjectFor(ref, 'No answer yet: send this follow-up'),
    body: [
      `You sent your dispute on ${c.letter_sent_on}. The board has not offered a hearing.`,
      'If it has, reply HEARING and the date. If it is settled, reply DONE.',
      '',
      'If not, send this to your board today, and keep a copy:',
      '',
      '---',
      c.hoa_name ? `To the Board of Directors, ${c.hoa_name}` : 'To the Board of Directors',
      '',
      `On ${c.letter_sent_on} I disputed ${fines.length ? 'these fines' : 'the fines on my account'} in writing and asked for a hearing.`,
      ...(fines.length ? ['', ...fines.map(f => `- ${f}`)] : []),
      '',
      'I have not received a response.',
      rule.basis,
      '',
      'Until I get a hearing, these fines are disputed:',
      '- Do not collect them or add late fees or interest.',
      '- Do not list them as owed on any resale or payoff statement.',
      '',
      ...(c.state === 'California' ? [CA_IDR] : ['Within 10 days, please confirm in writing that the fines are withdrawn, or give me a hearing date.']),
      ...(c.owner_name ? ['', c.owner_name] : []),
      '---',
      ...protestLines(c),
      '',
      'Keep both letters. They show you disputed the fines in writing.',
      '',
      ...whereElse(c.state, 'fine'),
      '',
      'FretGone',
    ].join('\n'),
  };
}

/** 听证前一天：准备清单。 */
export function hearingReminder(ref, c) {
  const rule = fineRule(c.state, c.kind);
  return {
    subject: subjectFor(ref, 'Your fine hearing is tomorrow'),
    body: [
      `Your hearing is tomorrow, ${c.hearing_on}. Who decides: ${rule.who}`,
      '',
      'Bring:',
      '- The fine notice(s) and your dispute letter, with the date you sent it.',
      '- The rule each fine is based on. If the board never told you, say so: a fine needs a written rule behind it.',
      ...(/\b(nois\w*|loud|bark\w*|music|footsteps?|stomp\w*)\b/i.test((c.fines || []).join(' ')) ? ['- For noise: ask who listened from the other home, on which days and at what times, and what was heard. Bring a list of what you changed and when, and ask which one further step would close it.'] : []),
      '- Your side of each fine in one or two sentences, with photos, messages, or witnesses if you have them.',
      `- The cap in ${c.state}: ${rule.cap}`,
      '',
      'At the hearing, ask for the decision in writing. If a fine is reduced or withdrawn, ask them to correct your account and any resale or payoff statement.',
      '',
      'Reply DONE when it is settled.',
      '',
      'FretGone',
    ].join('\n'),
  };
}
