// 业主联名请愿召开特别会议（2026-12-10，从 Reddit 案例提炼：罢免董事、反对预算、
// 表决合同、换物业、董事会不回信，最后都落到"凑够法定比例的业主，逼董事会开会"这一步）。
//
// 我们只做信息节点：发起人从首页发来带 [FG-SM-xxxx] 的邮件 → 回他一段可以转给邻居的邀请
// （带一个"用邮件签名"的链接）→ 每位邻居用自己的邮箱发一封签名信，我们记账、按房屋去重计数
// → 够了法定比例就把整理好的请愿书发给发起人，由他从自己的邮箱发给董事会 → SENT 后按州法
// 期限盯着，董事会不理就发下一步；MEETING 日期 → 前一天发清单 → DONE 结案。
// 邻居的邮箱只留在我们这里，发起人只拿到姓名和房号。全部确定性模板，不调模型、不替任何人给 HOA 发信。
import { bindCaseMail } from './binding.mjs';
import { tappedFrom } from './escalation.mjs';
import { tellAnswers, tellStarter } from './starter-talk.mjs';
import { addDays, fineToday, parseDate } from './fine-dispute.mjs';
import { afterDate, electionClock, handleElectionMail, openElection, readDate } from './election-votes.mjs';
import { aboutBudget, budgetTool, developerTool, meetingRule, petitionNeedLine, removalNeeded, ruleFor, signaturesNeeded } from './special-meeting-states.mjs';
import { addressNotice, noticeOut, proposeCall } from './owner-call.mjs';
import { emailsIn, hold, held, readWords, used } from './owner-words.mjs';
import { readGoAhead } from './owner-survey-reply.mjs';
import { selfCallRule, selfCallText } from './self-call.mjs';
import { courtPetition, specialCourtRule } from './meeting-court.mjs';

const TAG = /\[FG-SM-([a-z0-9]{6,12})\]/i;
export const CONTACT = 'contact@fretgone.com';

export function specialMeetingReference(subject) {
  return String(subject || '').match(TAG)?.[1]?.toLowerCase() || null;
}

/** 只认首页草稿的原始主题："Special meeting petition — Ohio HOA [FG-SM-…]"。回复（Re: …）不算。 */
export function parseSpecialMeetingSubject(subject) {
  const s = String(subject || '').trim();
  if (!specialMeetingReference(s)) return null;
  // 2026-12-10 重读案例：很多帖子要的不是开会，是一封很多户联名的信（投票前要求暂缓、公开合同、反对预算）。
  // 2026-12-23：第三种，董事会选举凑票（election-votes.mjs）。同一张表、同一套按户计数，目标换成开会最低人数。
  const m = s.match(/^(Special meeting petition|Joint letter to the board|Board election votes|Owner vote)\s*[—–-]\s*(.+?)\s+(condo|HOA)\s*\[FG-SM-/i);
  if (!m || !meetingRule(m[2].trim())) return null;
  return { state: m[2].trim(), kind: m[3].toLowerCase() === 'condo' ? 'condo' : 'hoa', mode: /^joint/i.test(m[1]) ? 'letter' : /^board election/i.test(m[1]) ? 'election' : /^owner vote/i.test(m[1]) ? 'vote' : 'meeting' };
}

export const norm = (body) => String(body || '').replace(/\r\n?/g, '\n').split('\n');
const isLabel = (l) => /^\s*[A-Z][^:\n]{0,90}:/.test(l);

/** 读"标签: 值"，接回被邮件程序折行的续行；没填返回 ''。 */
export function field(lines, label, max = 200) {
  const re = new RegExp(`^\\s*${label}:`, 'i');
  const i = lines.findIndex(l => re.test(l));
  if (i < 0) return '';
  let value = lines[i].replace(new RegExp(`^\\s*${label}:[ \\t]*`, 'i'), '').trim();
  for (const next of lines.slice(i + 1)) {
    if (!next.trim() || isLabel(next) || /^\s*[>-]/.test(next)) break;
    value = `${value} ${next.trim()}`.trim();
  }
  return value.length > max ? '' : value;
}

/** "- 第一项" 列表，从某个标签的下一行开始，到空行或下一个标签为止；续行接回上一项。 */
export function listAfter(lines, label) {
  const start = lines.findIndex(l => new RegExp(`^\\s*${label}`, 'i').test(l));
  const out = [];
  if (start < 0) return out;
  for (const raw of lines.slice(start + 1)) {
    if (!raw.trim() || (isLabel(raw) && !/^\s*[-*•]/.test(raw))) break;
    if (/^\s*[-*•]|^\s*\d+[.)]\s/.test(raw) || !out.length) out.push(raw.replace(/^\s*[-*•\d.)]+\s*/, '').trim());
    else out[out.length - 1] = `${out[out.length - 1]} ${raw.trim()}`.trim();
  }
  return out.filter(x => x && x.length <= 300).slice(0, 10);
}

/** 发起人的首封信。比例只收 0 < p <= 100 的数字。 */
export function parseSpecialMeetingBody(body) {
  const lines = norm(body);
  const homesRaw = field(lines, 'Number of homes[^:]*').replace(/[, ]/g, '');
  const homes = /^\d{1,6}$/.test(homesRaw) ? Number(homesRaw) : null;
  const pctRaw = field(lines, 'Percentage your bylaws require[^:]*').match(/(\d{1,3}(?:\.\d+)?)/);
  const pct = pctRaw ? Number(pctRaw[1]) : null;
  return {
    community: field(lines, 'Community name'),
    homes: homes && homes > 0 ? homes : null,
    items: listAfter(lines, 'What the meeting should decide').length ? listAfter(lines, 'What the meeting should decide') : listAfter(lines, 'What we ask the board'),
    deadlineText: field(lines, 'Deliver by[^:]*', 60),
    name: field(lines, 'Your name', 100),
    home: field(lines, 'Your home[^:]*', 150),
    bylawsPct: pct && pct > 0 && pct <= 100 ? pct : null,
  };
}

/** 邻居的签名信：只要姓名和房屋。 */
export function parseSignature(body) {
  const lines = norm(body);
  return { name: field(lines, 'Name', 100), home: field(lines, 'Home[^:]*', 150) };
}

/** 同一套房多人签名只算一户："Unit 4B" / "unit 4-b" / "#4B" 视为同一户。 */
export function homeKey(home) {
  return String(home || '').toLowerCase().replace(/\b(unit|apt|apartment|suite|ste|lot|no|number)\b\.?/g, '').replace(/[^a-z0-9]/g, '');
}

/** 发起人回信里代码自己认的写法：STATUS / READY / DONE，和旧的 SENT [日期] / MEETING 日期（模型用不了时靠它）。别的话见 owner-words.mjs。 */
export function parseOrganizerReply(text, today) {
  const first = String(text || '').split('\n').map(l => l.trim()).find(Boolean) || '';
  if (/^(done|closed|cancel|cancelled|canceled)\b/i.test(first)) return { kind: 'done' };
  if (/^status\b/i.test(first)) return { kind: 'status' };
  if (/^ready\b/i.test(first)) return { kind: 'ready' };
  // SEND 董事会邮箱：我们替发起人投递，并留下投递时间作为法定期限起算的证据。
  if (/^send\b/i.test(first)) {
    const emails = [...new Set((String(text).match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g) || []).map(e => e.toLowerCase()))].slice(0, 15);
    return emails.length ? { kind: 'send', emails } : { kind: 'send_missing' };
  }
  const meeting = first.match(/^meeting\b[\s:,-]*(.*)$/i);
  if (meeting) {
    const date = parseDate(meeting[1], today);
    return date && date >= today ? { kind: 'meeting', date } : { kind: 'bad_date', what: 'MEETING' };
  }
  const sent = first.match(/^sent\b[\s:,-]*(.*)$/i);
  if (!sent) return null;
  if (!sent[1].trim()) return { kind: 'sent', date: today };
  const date = parseDate(sent[1], today);
  return date && date <= today ? { kind: 'sent', date } : { kind: 'bad_date', what: 'SENT' };
}

export const isWithdraw = (text) => /^\s*(withdraw|remove me|unsign)\b/i.test(String(text || '').split('\n').find(l => l.trim()) || '');

export const subjectFor = (ref, what) => `${what} [FG-SM-${ref}]`;
/** 联名信（不是开会请愿）：没有法定比例，没有州法期限。 */
export const isLetter = (p) => p?.mode === 'letter';
const LETTER_ANSWER_DAYS = 14;
const bullets = (items) => (items.length ? items.map(i => `- ${i}`).join('\n') : '- [what the meeting should decide]');
const numberedItems = (items) => (items.length ? items.map((x, i) => `${i + 1}. ${x}`).join('\n') : '1. [what the meeting should decide]');

/** 这个请愿实际用的比例：州法有数字用州法；没有就用发起人从章程里抄的。 */
export function effectivePct(p) {
  const rule = ruleFor(p.state, p.kind, p.items);
  if (rule?.pct) return rule.pct;
  const own = p.bylaws_pct ?? p.bylawsPct;
  return own == null ? null : Number(own);
}

export function neededFor(p) {
  if (isLetter(p)) return null;
  if (ruleFor(p.state, p.kind, p.items)?.removal && p.state === 'Arizona') return removalNeeded(p.state, p.homes);
  return signaturesNeeded(p.homes, effectivePct(p));
}

function needSentence(p) {
  if (isLetter(p)) return 'A joint letter has no legal minimum. The more homes sign, the harder it is to ignore.';
  const rule = ruleFor(p.state, p.kind, p.items);
  const need = neededFor(p);
  const pct = effectivePct(p);
  const base = rule.needLine ? rule.needLine : rule.pct ? petitionNeedLine(rule) : pct ? `Your bylaws require owners holding ${pct}% of the votes to sign.` : petitionNeedLine(rule);
  return need ? `${base} With ${p.homes} homes, that is ${need} homes.` : base;
}

export const signSubject = (ref, mode = 'meeting') => (mode === 'letter' ? `Sign: joint letter to the board [FG-SM-${ref}]` : `Sign: special meeting petition [FG-SM-${ref}]`);

export function signBody(p) {
  return [
    'Name: ',
    'Home (address or unit): ',
    '',
    isLetter(p)
      ? `I sign the joint letter asking the Board of ${p.community || 'our association'} to:`
      : `I sign the petition asking the Board of ${p.community || 'our association'} to call a special meeting of the members to consider:`,
    bullets(p.items || []),
    '',
    'Typing my name above is my signature.',
  ].join('\n');
}

export function signLink(ref, p) {
  return `mailto:${CONTACT}?subject=${encodeURIComponent(signSubject(ref, p.mode))}&body=${encodeURIComponent(signBody(p))}`;
}

/** 签名页的短链接（2026-12-10 生产实测：纯文本邮件里一长串 mailto 难看，有的邮件程序还点不开）。 */
export const signPage = (ref) => `${(process.env.AMENDMENT_BASE_URL || 'https://fretgone.com').replace(/\/$/, '')}/petition/${ref}`;

/** 给邻居看的邀请（发起人自己转发）：不带任何人的邮箱。 */
export function invitationText(ref, p) {
  const rule = ruleFor(p.state, p.kind, p.items);
  const who = `${p.name || 'An owner'}${p.home ? ` (${p.home})` : ''}`;
  if (isLetter(p)) {
    return [
      `Neighbors at ${p.community || '[community name]'},`,
      '',
      `${who} is asking neighbors to sign a letter asking the board to:`,
      bullets(p.items),
      ...(p.deadline ? ['', `It goes to the board before ${p.deadline}.`] : []),
      '',
      'Sign here (one minute):',
      signPage(ref),
      '',
      'Your email stays private. Only your name and home are shared.',
    ].join('\n');
  }
  return [
    `Neighbors at ${p.community || '[community name]'},`,
    '',
    `${who} is asking the board to call an owners' meeting about:`,
    bullets(p.items),
    '',
    rule.needLine ? rule.needLine : rule.pct ? `Under ${rule.cite}, owners with ${rule.pct}% of the votes can require it.` : 'Under our bylaws, enough owners can require it.',
    "Signing asks for a meeting. It's not a vote.",
    '',
    'Sign here (one minute):',
    signPage(ref),
    '',
    'Your email stays private. Only your name and home are shared.',
  ].join('\n');
}

/** 第一封回信：规则、要多少户、转给邻居的那一段。 */
export function buildOpeningEmail(ref, p) {
  const rule = ruleFor(p.state, p.kind, p.items);
  const missing = [];
  if (!p.community) missing.push('the community name');
  if (!p.homes && !isLetter(p)) missing.push('the number of homes');
  if (!p.items.length) missing.push(isLetter(p) ? 'what you ask the board' : 'what the meeting should decide');
  if (!rule.pct && !p.bylawsPct && !isLetter(p)) missing.push('the percentage your bylaws require');
  if (isLetter(p)) {
    return {
      subject: subjectFor(ref, `Your joint letter: ${p.community || p.state}`),
      body: [
        needSentence(p),
        p.name && p.home ? 'You are the first signature.' : 'Reply with your name and home so you count as the first signature.',
        ...(missing.length ? ['', `Missing: ${missing.join(', ')}. Reply with them on separate lines and we will update the letter.`] : []),
        // 写了截止日但读不出来（或已过期）：说清楚不会提醒，别让人以为有提醒（2026-12-12 测试发现）。
        ...(p.deadlineText && !p.deadline ? ['', `We could not read "${p.deadlineText}" as a future date, so we will not remind you before it. Deliver the letter in time yourself.`] : []),
        '',
        'Next:',
        '1. Forward the invite below to your neighbors.',
        '2. They sign by email. One per home.',
        `3. Reply READY, then paste the board's email addresses. After your YES we deliver it, you're copied.${p.deadline ? ` We remind you two days before ${p.deadline}.` : ''}`,
        `4. No written answer in ${LETTER_ANSWER_DAYS} days? We send you a follow-up.`,
        '',
        'Reply STATUS for the count.',
        ...extraTools(p),
        '',
        '---',
        invitationText(ref, p),
        '---',
        '',
        'General information, not legal advice.',
        '',
        'FretGone',
      ].join('\n'),
    };
  }
  return {
    subject: subjectFor(ref, `Your special meeting petition: ${p.community || p.state}`),
    body: [
      needSentence(p),
      p.name && p.home ? 'You are the first signature.' : 'Reply with your name and home so you count as the first signature.',
      ...(missing.length ? ['', `Missing: ${missing.join(', ')}. Reply with them on separate lines (like "Number of homes: 48") and we will update the count.`] : []),
      '',
      'Next:',
      '1. Forward the invite below to your neighbors.',
      '2. They sign by email. One per home. We tell you when you have enough.',
      "3. You send the petition to the board. We follow up if they don't call the meeting.",
      '',
      'Reply STATUS for the count, or READY for the petition so far.',
      ...extraTools(p),
      '',
      '---',
      invitationText(ref, p),
      '---',
      '',
      'General information, not legal advice.',
      '',
      'FretGone',
    ].join('\n'),
  };
}

/** 按会议要决定的事，附上这个州另有的现成工具（反对预算、开发商控制董事会）。 */
export function extraTools(p) {
  const out = [];
  const budget = aboutBudget(p.items) && budgetTool(p.state, p.kind);
  if (budget) out.push('', `About the budget: ${budget}`);
  const dev = developerTool(p.state);
  if (dev && (p.items || []).some(i => /\b(developer|declarant|builder)\b/i.test(i))) out.push('', dev);
  return out;
}

export function signatureAck(ref, community, count, mode = 'meeting') {
  return {
    subject: subjectFor(ref, mode === 'letter' ? 'You signed the joint letter' : 'You signed the special meeting petition'),
    body: [
      `Signed. ${count} ${count === 1 ? 'home' : 'homes'} so far.`,
      '',
      'Only your name and home are shared. Reply WITHDRAW to remove it.',
      '',
      'FretGone',
    ].join('\n'),
  };
}

export function signatureNeedsDetails(ref) {
  return {
    subject: subjectFor(ref, 'Please add your name and home'),
    body: 'To sign, reply with two lines:\n\nName: your full name\nHome (address or unit): your address or unit\n\nTyping your name is your signature.\n\nFretGone',
  };
}

export function withdrawAck(ref, mode = 'meeting') {
  return { subject: subjectFor(ref, 'Your signature was removed'), body: `Done. Your name is off the ${mode === 'letter' ? 'letter' : 'petition'}.\n\nFretGone` };
}

export function statusEmail(ref, p, count) {
  const need = neededFor(p);
  return {
    // 联名信不是请愿，标题别写 Petition（2026-12-12 测试发现）。
    subject: subjectFor(ref, isLetter(p) ? `Signatures: ${count} ${count === 1 ? 'home' : 'homes'}` : `Petition count: ${count}${need ? ` of ${need}` : ''} homes`),
    body: [
      need
        ? count >= need ? `${count} homes have signed. You have enough (${need}). Reply READY for the petition.` : `${count} of the ${need} homes needed have signed. ${need - count} to go.`
        : isLetter(p) ? `${count} ${count === 1 ? 'home has' : 'homes have'} signed. Reply READY when you want the letter.` : `${count} ${count === 1 ? 'home has' : 'homes have'} signed. Check your bylaws for the number needed, then reply READY.`,
      '',
      'FretGone',
    ].join('\n'),
  };
}

/** 整理好的请愿书：只有姓名、房屋、签名日期。 */
export function petitionText(p, signers) {
  const rule = ruleFor(p.state, p.kind, p.items);
  const basis = rule?.pct ? `under ${rule.cite} and the association's bylaws` : "under the association's bylaws";
  const list = signers.length
    ? signers.map((s, i) => `${i + 1}. ${s.name} (${s.home}), signed by email on ${s.signed_on}`).join('\n')
    : '1. [no signatures yet]';
  if (isLetter(p)) {
    return [
      `To the Board of Directors, ${p.community || '[community name]'}`,
      '',
      'We, the owners listed below, ask the board to:',
      '',
      numberedItems(p.items),
      '',
      `Please answer in writing within ${LETTER_ANSWER_DAYS} days${p.deadline ? `, and before acting on this matter, which we understand is planned for ${p.deadline}` : ''}.`,
      '',
      `Signed (${signers.length} ${signers.length === 1 ? 'owner' : 'owners'}):`,
      list,
      '',
      'Each owner signed by sending an email with their typed name. FretGone keeps those emails as the record.',
      '',
      p.organizer_name || p.name || '[Your name]',
    ].join('\n');
  }
  return [
    `To the Board of Directors, ${p.community || '[community name]'}`,
    '',
    `We, the owners listed below, request a special meeting of the members ${basis}, to consider:`,
    '',
    numberedItems(p.items),
    '',
    `Please send every owner written notice of the meeting with its date, time, place and these items, as the bylaws and the law require.${rule.removal ? ` ${rule.ask}` : rule.boardDays ? ` The law requires the board to give that notice within ${rule.boardDays} days of receiving this request.` : ''}`,
    '',
    `Signed (${signers.length} ${signers.length === 1 ? 'owner' : 'owners'}):`,
    list,
    '',
    'Each owner signed by sending an email with their typed name. FretGone keeps those emails as the record.',
    '',
    p.organizer_name || p.name || '[Your name]',
  ].join('\n');
}

export function petitionReadyEmail(ref, p, signers, homesCount) {
  const need = neededFor(p);
  return {
    subject: subjectFor(ref, isLetter(p) ? `Your joint letter is ready: ${p.community || 'letter'}` : `Your petition is ready: ${p.community || 'special meeting'}`),
    body: [
      need && homesCount >= need
        ? `${homesCount} homes have signed. That meets the ${need} needed.`
        : `${homesCount} ${homesCount === 1 ? 'home has' : 'homes have'} signed so far${need ? ` (${need} needed)` : ''}. You asked for the ${isLetter(p) ? 'letter' : 'petition'} now.`,
      '',
      isLetter(p) ? 'A delivery record matters if you need to show the board knew in time. Two ways to deliver it:' : 'The deadline for the board usually starts when it receives the petition, so a delivery record matters. Two ways to deliver it:',
      '1. Paste the email addresses of every director and the manager in a reply. We show you the list, and after your YES we deliver it from our address with you copied, and keep the delivery time as the record.',
      `2. Or send the ${isLetter(p) ? 'letter' : 'petition'} below from your own email, keep a copy, and tell us the day you sent it.`,
      '',
      '---',
      petitionText(p, signers),
      '---',
      '',
      ...(!isLetter(p) && ruleFor(p.state, p.kind, p.items)?.paper ? ['Important: Nevada requires this petition to be mailed return receipt requested, or served on the board or community manager. Print it, have each owner sign next to their name, and mail it. Do not rely on email.', ''] : []),
      'If the board insists on ink signatures, print this list and have each owner sign next to their name.',
      '',
      'FretGone',
    ].join('\n'),
  };
}

/** 我们替发起人投递给董事会的那封。邻居的邮箱一个都不放；董事会直接回发起人。 */
export function boardDelivery(ref, p, signers) {
  return {
    subject: subjectFor(ref, isLetter(p) ? `Joint letter from owners of ${p.community || 'the association'}` : `Petition for a special meeting of ${p.community || 'the members'}`),
    body: [
      `To the Board of Directors${p.community ? ` of ${p.community}` : ''}:`,
      '',
      `FretGone is delivering this ${isLetter(p) ? 'letter' : 'petition'} on behalf of ${p.organizer_name || 'the organizing owner'} and the owners who signed it. Please reply to ${p.organizer_name || 'the organizer'} at ${p.organizer_email}.`,
      '',
      '---',
      petitionText(p, signers),
      '---',
      '',
      'FretGone records the time of this delivery.',
    ].join('\n'),
  };
}

export function deliveredAck(ref, emails, sentOn, due, rule, mode = 'meeting') {
  const ack = sentAck(ref, sentOn, due, rule, mode);
  const rest = ack.body.split('\n').slice(2).join('\n');
  return { subject: subjectFor(ref, 'Delivered to your board'), body: `We delivered the ${mode === 'letter' ? 'letter' : 'petition'} on ${sentOn} to: ${emails.join(', ')}. You were copied, and we keep the delivery record.\n\n${rest}` };
}

export function sendMissingReply(ref) {
  return { subject: subjectFor(ref, 'Which addresses?'), body: 'Paste the email address of every director and the manager in a reply.\n\nFretGone' };
}

export function sentAck(ref, sentOn, due, rule, mode = 'meeting') {
  if (mode === 'letter') {
    return {
      subject: subjectFor(ref, 'Noted: letter delivered'),
      body: `Noted. You delivered the letter on ${sentOn}.\n\nIf the board has not answered in writing by ${due}, we will email you a follow-up letter.\n\nReply DONE when it is resolved.\n\nFretGone`,
    };
  }
  return {
    subject: subjectFor(ref, 'Noted: petition delivered'),
    body: [
      `Noted. You delivered the petition on ${sentOn}.`,
      '',
      rule.boardDays
        ? `The board has ${rule.boardDays} days to give notice of the meeting. If it has not by ${due}, we will email you the next step.`
        : `If the board has not set a meeting date by ${due}, we will email you a follow-up letter.`,
      '',
      'Tell us the date when the board sets one, or reply DONE.',
      '',
      'FretGone',
    ].join('\n'),
  };
}

export function meetingAck(ref, on) {
  return {
    subject: subjectFor(ref, 'Noted: special meeting date'),
    body: `Noted. The special meeting is on ${on}. We will email you a checklist the day before.\n\nReply DONE when it is over.\n\nFretGone`,
  };
}

export function deadlineReminder(ref, p) {
  return {
    subject: subjectFor(ref, `Two days to ${p.deadline}: deliver your letter`),
    body: `Your joint letter should reach the board before ${p.deadline}. Reply READY to see it with the signatures so far, then paste the board's email addresses; after your YES we deliver it with you copied.\n\nFretGone`,
  };
}

export function doneReply(ref, mode = 'meeting') {
  const what = mode === 'letter' ? 'joint letter' : 'special meeting petition';
  return { subject: subjectFor(ref, `Closed: ${what}`), body: `Closed. We will not email you or the signers about this ${mode === 'letter' ? 'letter' : 'petition'} again.\n\nFretGone` };
}


/** 董事会到期没开会，业主能做什么：自己召集；不行就请法院；连条文都没读到就照实说。罢免另有专门后果的（亚利桑那、内华达）先照那条。 */
function nextAfterSilence(ref, p, rule) {
  const self = selfCallRule(p.state, p.kind);
  if (self) return [
    selfCallText(p.state, p.kind),
    '',
    'To do that, just tell us the date, time and place you want, for example: February 15 at 7 PM in the clubhouse. We write the notice, you check it, and nothing goes out until you reply YES. We then collect proxies or ballots, count, and send the result.',
  ];
  if (rule.ifIgnored) return [rule.ifIgnored];
  const court = specialCourtRule(p.state);
  if (court) return [selfCallText(p.state, p.kind), '', 'The court application is at the end of this email.'];
  return [selfCallText(p.state, p.kind)];
}

/** 能请法院开这个会的州：申请草稿直接附上。 */
function courtPapers(p, homesCount) {
  const rule = specialCourtRule(p.state);
  if (!rule || selfCallRule(p.state, p.kind) || ruleFor(p.state, p.kind, p.items).ifIgnored) return [];
  return [
    '',
    `If the board still does nothing, this is the application to the court. ${rule.days && p.board_sent_on ? `File it only after ${addDays(p.board_sent_on, rule.days)}. ` : ''}Fill the blanks, fix anything wrong, sign it and file it yourself; ask the clerk the fee and how the association gets its copy.`,
    '',
    courtPetition(rule, p.state, { community: p.community, name: p.organizer_name, delivered: p.board_sent_on, signed: homesCount, homes: p.homes, items: p.items || [], events: ['The board has not set a meeting.'] }),
  ];
}

/** 董事会到期没开会：下一步 + 跟进信。 */
export function boardSilentEmail(ref, p, homesCount) {
  const rule = ruleFor(p.state, p.kind, p.items);
  if (isLetter(p)) {
    return {
      subject: subjectFor(ref, 'No answer yet: send this follow-up'),
      body: [
        `You delivered the joint letter on ${p.board_sent_on} and the board has not answered in writing. If it has, reply DONE.`,
        '',
        'Send this to the board today, from your own email, or paste their addresses in a reply and, after your YES, we deliver it:',
        '',
        '---',
        `To the Board of Directors, ${p.community || '[community name]'}`,
        '',
        `On ${p.board_sent_on} owners of ${homesCount} homes sent you a letter asking the board to:`,
        '',
        numberedItems(p.items || []),
        '',
        'We have not received a written answer. Please answer within 10 days, and put this on the agenda of the next board meeting.',
        '',
        p.organizer_name || '[Your name]',
        '---',
        '',
        'If the board keeps ignoring it, the same owners can ask for a special meeting: start one from the homepage.',
        '',
        `If the law or your governing documents require what you asked, a court can order it. Choose Injunctive relief on the homepage and give it FG-SM-${ref}, so your list and signatures carry over.`,
        '',
        'FretGone',
      ].join('\n'),
    };
  }
  return {
    subject: subjectFor(ref, 'No meeting yet: next step'),
    body: [
      `You delivered the petition on ${p.board_sent_on} and the board has not set a meeting. If it has, just tell us the date.`,
      '',
      ...nextAfterSilence(ref, p, rule),
      '',
      'Send this to the board today, from your own email, and keep a copy:',
      '',
      '---',
      `To the Board of Directors, ${p.community || '[community name]'}`,
      '',
      `On ${p.board_sent_on} we delivered a petition signed by ${homesCount} homes asking for a special meeting of the members to consider:`,
      '',
      numberedItems(p.items || []),
      '',
      `We have not received notice of a meeting. Please confirm in writing within 10 days the date, time and place of the meeting, and send notice to every owner.${rule.cite ? ` (${rule.cite})` : ''}`,
      '',
      p.organizer_name || '[Your name]',
      '---',
      '',
      'FretGone',
      ...courtPapers(p, homesCount),
    ].join('\n'),
  };
}

export function meetingReminder(ref, p) {
  return {
    subject: subjectFor(ref, 'Your special meeting is tomorrow'),
    body: [
      `The special meeting of ${p.community || 'your association'} is tomorrow, ${p.meeting_on}.`,
      '',
      'Before the meeting:',
      '- Remind the neighbors who signed. A vote needs a quorum: ask anyone who cannot come to give a proxy if your bylaws allow proxies.',
      '- Bring a copy of the petition and the notice of the meeting.',
      '- Check that the notice lists every item from the petition. Usually only items in the notice can be voted on.',
      '',
      'At the meeting, ask that the minutes record each vote and how many votes were cast. Ask for a copy of the minutes afterwards.',
      '',
      'Reply DONE when it is over.',
      '',
      'FretGone',
    ].join('\n'),
  };
}

const signersOf = (db, ref) => db`select name, home, to_char(signed_at at time zone 'America/Los_Angeles','YYYY-MM-DD') as signed_on, home_key
  from fretgone.special_meeting_signature where reference=${ref} order by signed_at`;
const homesOf = (signers) => new Set(signers.map(s => s.home_key)).size;

const MOST_SIGNED = 8;
// 哪段对话在发起信到我们这里时就定下：案号随邀请传给邻居和董事会，之后才出现的点击不认。
async function pinTalk(db, ref, sender) {
  const tap = await tappedFrom(db, ref);
  if (!tap) return;
  await db`insert into fretgone.funnel_event (flow, step, ref, detail) values ('starter_talk', 'opened', ${ref}, ${tap.vid})`;
  await bindCaseMail(db, ref, sender);
}
async function talks(db, ref) {
  const tap = await tappedFrom(db, ref);
  if (!tap) return false;
  const [r] = await db`select 1 as seen from fretgone.funnel_event where flow='starter_talk' and step='opened' and ref=${ref} and detail=${tap.vid}`;
  return !!r;
}

/**
 * 收信程序调用：带 [FG-SM-…] 的信都归这里。deps: { db, sendPlain, replyText, mailbox }。
 * 只在这封信第一次入库时处理（重放、全量同步都不重复发）。
 */
export async function handleSpecialMeetingMail({ ref, subject, body, sender }, { db, sendPlain, replyText, mailbox, signedFiles, signed = false, auto = false, step, read = readWords }) {
  if (!sender || sender === mailbox) return;
  const event = (step, detail) => db`insert into fretgone.funnel_event (flow, step, ref, detail) values ('special_meeting', ${step}, ${ref}, ${detail ?? null})`.catch(() => {});
  const send = (to, mail) => sendPlain(to, mail).catch(e => console.error('Special meeting email failed:', ref, e.message));
  const opening = parseSpecialMeetingSubject(subject);
  if (opening?.mode === 'election' || opening?.mode === 'vote') return openElection({ ref, opening, body, sender }, { db, send, event });
  if (opening) {
    const parsed = parseSpecialMeetingBody(body);
    const deadline = parsed.deadlineText ? parseDate(parsed.deadlineText, fineToday()) : null;
    const p = { ...opening, ...parsed, deadline: deadline && deadline >= fineToday() ? deadline : null };
    const created = await db`insert into fretgone.special_meeting_petition (reference, organizer_email, organizer_name, state, kind, community, homes, items, bylaws_pct, mode, deadline)
      values (${ref}, ${sender}, ${p.name || null}, ${p.state}, ${p.kind}, ${p.community || null}, ${p.homes}, ${db.array(p.items)}::text[], ${p.bylawsPct}, ${p.mode}, ${p.deadline})
      on conflict do nothing returning reference`;
    if (!created.length) return;
    if (p.name && p.home) {
      await db`insert into fretgone.special_meeting_signature (reference, email, name, home, home_key) values (${ref}, ${sender}, ${p.name}, ${p.home}, ${homeKey(p.home)}) on conflict do nothing`;
    }
    if (signed && !auto) await pinTalk(db, ref, sender);
    await send(sender, buildOpeningEmail(ref, p));
    await event('invitation_emailed', `${p.state} ${p.kind} ${p.mode}`);
    return;
  }
  const [p] = await db`select reference, organizer_email, organizer_name, state, kind, community, homes, items, bylaws_pct, stage, notified_at, mode,
    to_char(deadline,'YYYY-MM-DD') as deadline, to_char(board_sent_on,'YYYY-MM-DD') as board_sent_on, to_char(meeting_on,'YYYY-MM-DD') as meeting_on,
    meeting_place, proxy_holder, proxies_ok, to_char(first_meeting_on,'YYYY-MM-DD') as first_meeting_on
    from fretgone.special_meeting_petition where reference=${ref} and stage <> 'closed'`;
  if (!p) return;
  const text = replyText(body);
  const today = fineToday();
  if (p.mode === 'election' || p.mode === 'vote') return handleElectionMail({ ref, p, text, sender }, { db, send, event, signedFiles, read });

  if (sender === p.organizer_email) {
    // 发起人补资料（"Number of homes: 48" 这类）：有就更新，然后回最新计数。
    const fix = parseSpecialMeetingBody(text);
    if (fix.homes || fix.bylawsPct || fix.community || (fix.name && fix.home)) {
      await db`update fretgone.special_meeting_petition set homes=coalesce(${fix.homes}, homes), bylaws_pct=coalesce(${fix.bylawsPct}, bylaws_pct),
        community=coalesce(${fix.community || null}, community), organizer_name=coalesce(${fix.name || null}, organizer_name), updated_at=now() where reference=${ref}`;
      if (fix.name && fix.home) await db`insert into fretgone.special_meeting_signature (reference, email, name, home, home_key) values (${ref}, ${sender}, ${fix.name}, ${fix.home}, ${homeKey(fix.home)}) on conflict (reference, email) do update set name=excluded.name, home=excluded.home, home_key=excluded.home_key`;
      const [fresh] = await db`select * from fretgone.special_meeting_petition where reference=${ref}`;
      const signers = await signersOf(db, ref);
      await send(sender, statusEmail(ref, fresh, homesOf(signers)));
      return;
    }
    const base = ruleFor(p.state, p.kind, p.items);
    // 协会法没写期限、但自召条文写了的州，按自召的天数盯。
    const rule = { ...base, boardDays: base.boardDays ?? selfCallRule(p.state, p.kind)?.days ?? null };
    const deps = { db, send, event };
    const signersNow = () => signersOf(db, ref);
    const atBoard = ['collecting', 'waiting'].includes(p.stage);
    const delivered = async (on) => {
      const due = addDays(on, isLetter(p) ? LETTER_ANSWER_DAYS + 1 : (rule.waitDays || rule.boardDays || 30) + 1);
      await db`update fretgone.special_meeting_petition set stage='waiting', board_sent_on=${on}, board_due=${due}, updated_at=now() where reference=${ref}`;
      return due;
    };

    // YES：发出刚给他看过的那一份。
    if (readGoAhead(text) === 'send') {
      const h = await held(db, ref);
      if (h?.what === 'board' && atBoard) {
        await used(db, ref);
        const delivery = boardDelivery(ref, p, await signersNow());
        for (const to of h.to) await send(to, delivery);
        // 记下投给了谁：他们回到我们这里的信，发起人原来看不到。
        for (const to of h.to) await db`insert into fretgone.funnel_event (flow, step, ref, detail) values ('starter_talk', 'board', ${ref}, ${to})`.catch(() => {});
        await send(sender, { subject: `Copy: ${delivery.subject}`, body: delivery.body });
        await send(sender, deliveredAck(ref, h.to, today, await delivered(today), rule, p.mode));
        return event('reply_send');
      }
      if (h?.what === 'notice' && p.stage === 'calling' && h.to.length && h.date === p.meeting_on && h.place === p.meeting_place) {
        return noticeOut({ ref, p, to: h.to, sender, signers: await signersNow() }, deps);
      }
      if (p.stage === 'calling') await send(sender, { subject: subjectFor(ref, 'Which addresses?'), body: "Paste the owners' email addresses in a reply, and we show you the list before anything goes out. Or tell us you delivered the notice yourself.\n\nFretGone" });
      return;
    }

    const emails = emailsIn(text).filter((e) => e !== sender).slice(0, 201);
    if (emails.length && p.stage === 'calling') return addressNotice({ ref, p, to: emails, sender, signers: await signersNow() }, deps);
    if (emails.length && atBoard && !fix.name) {
      const to = emails.slice(0, 15);
      await hold(db, ref, { what: 'board', to });
      await send(sender, { subject: subjectFor(ref, 'Check before we deliver it'), body: [`Reply YES and we deliver the message below to: ${to.join(', ')}. You are copied. Nothing goes out until you do.`, '', '---', boardDelivery(ref, p, await signersNow()).body, '---', '', 'FretGone'].join('\n') });
      return event('delivery_drafted');
    }

    let r = parseOrganizerReply(text, today);
    if (!['done', 'status', 'ready'].includes(r?.kind)) {
      // 模型用不了时，“2月15日, 7 PM, Clubhouse”这种直白写法代码自己认。
      const line = text.split('\n').map((l) => l.trim()).find(Boolean) || '';
      const plain = !r && ['followup_sent', 'calling'].includes(p.stage) && readDate(line, today);
      const words = await read(db, { text, today }) || (plain ? { kind: 'plan_meeting', date: plain, place: afterDate(line) } : null);
      const meetingMode = p.mode === 'meeting';
      if (words?.kind === 'plan_meeting' && meetingMode) return proposeCall({ ref, p, words, sender, signers: await signersNow() }, deps);
      if (words?.kind === 'handed_out_notice' && p.stage === 'calling') return noticeOut({ ref, p, to: [], sender, signers: await signersNow() }, deps);
      if (words?.kind === 'board_set_date' && words.date >= today) r = { kind: 'meeting', date: words.date };
      else if (words?.kind === 'delivered_to_board' && (!words.date || words.date <= today)) r = { kind: 'sent', date: words.date || today };
      else if (words && words.kind !== 'other') r = null;
    }
    if (!r || r.kind === 'send' || r.kind === 'send_missing' || r.kind === 'bad_date') {
      // 正等着他说时间地点时别装没收到。
      if (p.mode === 'meeting' && ['followup_sent', 'calling'].includes(p.stage)) await send(sender, { subject: subjectFor(ref, 'We did not catch that'), body: 'Tell us in your own words: the date, time and place you want to hold the meeting, or the date the board set.\n\nFretGone' });
      return;
    }
    let mail;
    if (r.kind === 'done') {
      await db`update fretgone.special_meeting_petition set stage='closed', updated_at=now() where reference=${ref}`;
      mail = doneReply(ref, p.mode);
    } else if (r.kind === 'status' || r.kind === 'ready') {
      const signers = await signersNow();
      mail = r.kind === 'status' ? statusEmail(ref, p, homesOf(signers)) : petitionReadyEmail(ref, p, signers, homesOf(signers));
    } else if (r.kind === 'meeting') {
      await db`update fretgone.special_meeting_petition set stage='meeting', meeting_on=${r.date}, updated_at=now() where reference=${ref}`;
      mail = meetingAck(ref, r.date);
    } else if (r.kind === 'sent' && atBoard) mail = sentAck(ref, r.date, await delivered(r.date), rule, p.mode);
    if (mail) {
      await send(sender, mail);
      await event(`reply_${r.kind}`);
    }
    return;
  }

  const talk = signed && !auto && await talks(db, ref);
  // 邻居：签名或撤回。
  if (isWithdraw(text)) {
    const gone = await db`delete from fretgone.special_meeting_signature where reference=${ref} and email=${sender} returning email`;
    if (gone.length) { await send(sender, withdrawAck(ref, p.mode)); await event('signature_withdrawn'); }
    return;
  }
  const s = parseSignature(text);
  if (!s.name || !s.home || !homeKey(s.home)) {
    const [known] = await db`select 1 from fretgone.special_meeting_signature where reference=${ref} and email=${sender}`;
    if (!known && talk) {
      const [board] = await db`select 1 as seen from fretgone.funnel_event where flow='starter_talk' and step='board' and ref=${ref} and detail=${sender.toLowerCase()}`;
      if (board && await tellStarter(db, { reference: ref, letter: boardDelivery(ref, p, await signersOf(db, ref)).body }, sender, text, step)) return;
    }
    if (!known) await send(sender, signatureNeedsDetails(ref));
    return;
  }
  await db`insert into fretgone.special_meeting_signature (reference, email, name, home, home_key) values (${ref}, ${sender}, ${s.name}, ${s.home}, ${homeKey(s.home)})
    on conflict (reference, email) do update set name=excluded.name, home=excluded.home, home_key=excluded.home_key`;
  const signers = await signersOf(db, ref);
  const count = homesOf(signers);
  await send(sender, signatureAck(ref, p.community, count, p.mode));
  await event('signed');
  const need = neededFor(p);
  // 只交名字和住户（回信里别的话答应过不给人看）；户数多了只在够数时说，免得一户叫一次 AI。
  if (talk && count <= MOST_SIGNED) await tellStarter(db, { reference: ref, letter: invitationText(ref, p) }, sender, `Name: ${s.name}\nHome: ${s.home}`, step);
  if (need && count >= need && !p.notified_at) {
    const claimed = await db`update fretgone.special_meeting_petition set notified_at=now() where reference=${ref} and notified_at is null returning reference`;
    if (claimed.length) {
      await send(p.organizer_email, petitionReadyEmail(ref, p, signers, count));
      await event('threshold_reached', String(count));
      if (step && await talks(db, ref)) await tellAnswers(db, { reference: ref, letter: invitationText(ref, p), answers: `Signed: ${count} homes\nNeeded: ${need} homes` }, 'threshold', step);
    }
  }
}

/** 到期：董事会没开会 → 下一步；会议前一天 → 清单。先改状态再发，绝不重复发。 */
export async function specialMeetingClock({ sql, sendPlain, step }) {
  // 固定邮件照发：里面有要转发的信和投递办法，AI 那句话给不了。
  const back = async (p, mark, letter, lines) => {
    if (step && await talks(sql, p.reference)) await tellAnswers(sql, { reference: p.reference, letter, answers: lines.join('\n') }, mark, step);
  };
  const today = fineToday();
  const tomorrow = addDays(today, 1);
  const cols = sql`reference, organizer_email, organizer_name, state, kind, community, homes, items, bylaws_pct, mode,
    to_char(deadline,'YYYY-MM-DD') as deadline, to_char(board_sent_on,'YYYY-MM-DD') as board_sent_on, to_char(meeting_on,'YYYY-MM-DD') as meeting_on`;
  // 联名信有"在某天之前送到"（比如董事会投票日）：提前两天提醒发起人投递，只提醒一次。
  const due = await sql`update fretgone.special_meeting_petition set deadline_reminded_at=now(), updated_at=now()
    where mode not in ('election','vote') and stage='collecting' and deadline is not null and deadline_reminded_at is null and deadline <= ${addDays(today, 2)} and deadline >= ${today} returning ${cols}`;
  for (const p of due) {
    await sendPlain(p.organizer_email, deadlineReminder(p.reference, p)).catch(e => console.error('Joint letter reminder failed:', p.reference, e.message));
    await sql`insert into fretgone.funnel_event (flow, step, ref) values ('special_meeting', 'deadline_reminded', ${p.reference})`.catch(() => {});
    await back(p, 'deadline', invitationText(p.reference, p), [`Signed: ${homesOf(await signersOf(sql, p.reference))} homes`, `Deadline: ${p.deadline}`]).catch(e => console.error('Joint letter step failed:', p.reference, e.message));
  }
  const late = await sql`update fretgone.special_meeting_petition set stage='followup_sent', updated_at=now()
    where stage='waiting' and board_due <= ${today} returning ${cols}`;
  for (const p of late) {
    const signers = await signersOf(sql, p.reference);
    await sendPlain(p.organizer_email, boardSilentEmail(p.reference, p, homesOf(signers))).catch(e => console.error('Special meeting follow-up failed:', p.reference, e.message));
    await sql`insert into fretgone.funnel_event (flow, step, ref) values ('special_meeting', 'followup_emailed', ${p.reference})`.catch(() => {});
    await back(p, 'board_silent', boardDelivery(p.reference, p, signers).body, [`Signed: ${homesOf(signers)} homes`, `Delivered: ${p.board_sent_on}`, 'Written answer from the board: none recorded']).catch(e => console.error('Special meeting step failed:', p.reference, e.message));
  }
  const soon = await sql`update fretgone.special_meeting_petition set stage='reminded', updated_at=now()
    where stage='meeting' and meeting_on <= ${tomorrow} and meeting_on >= ${today} returning ${cols}`;
  for (const p of soon) {
    await sendPlain(p.organizer_email, meetingReminder(p.reference, p)).catch(e => console.error('Special meeting reminder failed:', p.reference, e.message));
    await sql`insert into fretgone.funnel_event (flow, step, ref) values ('special_meeting', 'meeting_reminded', ${p.reference})`.catch(() => {});
  }
  await electionClock({ sql, sendPlain });
}
