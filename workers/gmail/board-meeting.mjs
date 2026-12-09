// 发起人抄送 contact@ 的会议邮件 → 安排线上董事会会议（jimmy 2026-12-08：网页上只放草稿）。
// 只做解析；建会议和发通知复用网站的确认接口，保证与网页流程同一套逻辑。

const REF = /\[FG-BM-([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\]/i;
const TIME = /Meeting time:\s*(\d{4})-(\d{2})-(\d{2})\s+(\d{1,2}):(\d{2})\s*(AM|PM)?\s*([A-Za-z]+\/[A-Za-z_\/]+)?/i;

export function meetingReference(subject) {
  return REF.exec(String(subject || ''))?.[1]?.toLowerCase() || null;
}

/** 把"某时区的墙上时间"换成 UTC。 */
export function zonedToUtc(y, mo, d, h, mi, tz) {
  const guess = Date.UTC(y, mo - 1, d, h, mi);
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23',
    year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })
    .formatToParts(new Date(guess)).map(p => [p.type, p.value]));
  const asZone = Date.UTC(+parts.year, +parts.month - 1, +parts.day, +parts.hour % 24, +parts.minute);
  return new Date(guess - (asZone - guess));
}

export function parseMeetingTime(body) {
  const m = TIME.exec(String(body || ''));
  if (!m) return null;
  let hour = Number(m[4]);
  const ampm = m[6]?.toUpperCase();
  if (ampm === 'PM' && hour < 12) hour += 12;
  if (ampm === 'AM' && hour === 12) hour = 0;
  const tz = m[7] || 'America/Los_Angeles';
  try { new Intl.DateTimeFormat('en-US', { timeZone: tz }); } catch { return null; }
  const at = zonedToUtc(+m[1], +m[2], +m[3], hour, +m[5], tz);
  return Number.isNaN(at.getTime()) ? null : { at, tz };
}

export function meetingDirectors(sender, addresses, mailbox) {
  const own = String(mailbox).toLowerCase();
  const out = [];
  for (const a of [sender, ...addresses]) {
    const e = String(a || '').trim().toLowerCase();
    if (e && e !== own && !out.includes(e)) out.push(e);
  }
  return out;
}

// ---- 全程邮件引导（jimmy 2026-12-09：用户不爱进网页，邮件能做的都用邮件做）----

/** 去掉回信里引用的旧邮件，只留本人新写的部分。 */
export function replyText(body) {
  const lines = [];
  for (const line of String(body || '').split(/\r?\n/)) {
    if (/^\s*>/.test(line)) continue;
    if (/^\s*On .+wrote:\s*$/i.test(line) || /^-{2,}\s*Original Message/i.test(line) || /^\s*From:\s.+@/i.test(line)) break;
    lines.push(line);
  }
  return lines.join('\n').trim();
}

export function displayNameOf(from) {
  const m = /^\s*"?([^"<]+?)"?\s*</.exec(String(from || ''));
  const n = m?.[1]?.trim();
  return n && !n.includes('@') && n.length >= 2 && n.length <= 100 ? n : null;
}

function nameFrom(text, from) {
  const line = /^\s*(?:name|full name)\s*[:：]\s*(.{2,100})$/im.exec(text)?.[1]?.trim();
  return line || displayNameOf(from);
}

/** 会前回信：愿意当什么 + 名字。 */
export function parseWillingness(body, from) {
  const t = replyText(body);
  const none = /\bnone\b|\bneither\b/i.test(t);
  return {
    name: nameFrom(t, from),
    signer: !none && /\bsigner\b|\bsign(?:ing)?\b/i.test(t),
    secretary: !none && /\bsecretary\b/i.test(t),
    said: none || /\bsigner\b|\bsecretary\b|\bsign(?:ing)?\b/i.test(t),
  };
}

/** 会中回信：YES/NO（看开头），可加 REVOKE。 */
export function parseVote(body) {
  const t = replyText(body);
  const first = t.split(/\n/).find((l) => l.trim()) || '';
  const m = /^\s*(?:i vote\s+)?(yes|no|aye|nay|approve|oppose)\b/i.exec(first);
  if (!m) return null;
  const v = /^(yes|aye|approve)$/i.test(m[1]) ? 'yes' : 'no';
  return { vote: v, managerChoice: /\brevoke\b/i.test(t) ? 'revoke' : 'keep' };
}

/** 秘书回信："I certify" + 全名。 */
export function parseCertify(body, from) {
  const t = replyText(body);
  if (!/\bI certify\b/i.test(t)) return null;
  const after = /\bI certify\b[\s,:—–-]*(?:[—–-]\s*)?([A-Z][A-Za-z.'’ -]{1,99})\s*$/m.exec(t)?.[1]?.trim();
  const name = nameFrom(t, from) || (after && after.split(/\s+/).length >= 2 ? after : null);
  return name ? { name } : null;
}

export function outcomeOf(members) {
  const yes = members.filter((m) => m.vote === 'yes');
  const no = members.filter((m) => m.vote === 'no');
  return {
    passed: yes.length * 2 > members.length,
    yes: yes.length, no: no.length, absent: members.length - yes.length - no.length,
    signers: members.filter((m) => m.willing_signer).map((m) => m.name || m.email),
    secretary: members.find((m) => m.willing_secretary) || null,
  };
}

const tag = (id) => `[FG-BM-${id}]`;
const who = (m) => m.name || m.email;

export function openingEmail(id, members, pageUrl = null) {
  const o = outcomeOf(members);
  const signers = o.signers.length ? o.signers.join(', ') : '(nobody volunteered yet; say at the meeting who will sign)';
  return {
    subject: `The board meeting is open: please vote by reply ${tag(id)}`,
    body: [
      'The board meeting about the association\'s bank account is starting now.',
      '',
      'Join the video call with the link in your meeting notice. FretGone is here as the meeting assistant and will keep the written record. Nothing is recorded.',
      '',
      'Suggested order (about 15 minutes):',
      '1. One director says: "I move that the directors listed below become authorized signers on the association\'s accounts."',
      '2. Another director says: "I second."',
      '3. Each director votes by replying to this email.',
      '',
      `Proposed signers: ${signers}`,
      `Secretary to certify the papers: ${o.secretary ? who(o.secretary) : '(nobody volunteered yet; the first director who votes YES will be asked)'}`,
      'The management company keeps access only as the board directs, unless most YES voters write REVOKE.',
      '',
      'To vote, reply with one word at the top: YES or NO.',
      'Add the word REVOKE if you also want the management company to lose access.',
      '',
      ...(pageUrl ? [`Meeting page with the votes so far: ${pageUrl}`, ''] : []),
      'Voting by reply stays open for 3 hours. Your reply is your roll-call vote and goes into the minutes.',
    ].join('\n'),
  };
}

export function resultEmail(id, members) {
  const o = outcomeOf(members);
  return {
    subject: `Resolution approved ${tag(id)}`,
    body: [
      `The resolution passed: ${o.yes} for, ${o.no} against, ${o.absent} not voting.`,
      '',
      `Authorized signers: ${o.signers.join(', ') || '(none named)'}`,
      `Secretary: ${o.secretary ? who(o.secretary) : '(to be named)'}`,
      '',
      'Next, the secretary confirms by email. Once that arrives, everyone gets the filled-in bank papers as a PDF.',
    ].join('\n'),
  };
}

export function certifyRequestEmail(id, secretary) {
  return {
    subject: `Please confirm as secretary ${tag(id)}`,
    body: [
      `${who(secretary)}, the board approved the resolution and you are the secretary.`,
      '',
      'To certify the resolution and minutes for the bank, reply with:',
      '',
      'I certify',
      'Name: Your Full Name',
      '',
      'Your name will be printed on the secretary\'s certificate as your electronic signature, with today\'s date. The bank may still ask you to sign the printed page in ink.',
    ].join('\n'),
  };
}

export function papersEmail(id, members) {
  const o = outcomeOf(members);
  return {
    subject: `Your bank papers are ready (PDF attached) ${tag(id)}`,
    body: [
      'Attached is one PDF with four pages, filled in from your meeting:',
      '1. Cover page: what is in the package and what else to bring.',
      '2. Board resolution: who the authorized signers are.',
      '3. Minutes of the meeting, with the roll-call vote.',
      '4. Secretary\'s certificate, signed electronically by the secretary.',
      '',
      'What to do next:',
      `- The signers (${o.signers.join(', ') || 'see page 2'}) take the printed PDF to the bank together.`,
      '- Fill in the blank lines by hand: association name, bank name and account number.',
      '- Also bring: a photo ID for each signer, the bylaws and articles of incorporation, and the IRS EIN letter.',
      '- Call the branch first. Banks set their own rules; many want each new signer in person and may use their own signature card.',
      '',
      'Keep this email. The PDF is your record of the meeting.',
      'This package is a template, not legal advice.',
    ].join('\n'),
  };
}

export function willingnessAck(name, w) {
  const roles = [w.signer && 'a bank signer', w.secretary && 'the secretary'].filter(Boolean);
  return [
    `Thank you${name ? `, ${name}` : ''}. We noted: ${roles.length ? `willing to be ${roles.join(' and ')}` : 'not volunteering for a role'}.`,
    'You can change this by replying again before the meeting.',
  ].join('\n');
}

/** 带 PDF 附件的邮件原文（base64url）。 */
export function mimeWithPdf({ from, to, subject, body, pdf, filename }) {
  const b = `fg-${Date.now().toString(36)}`;
  const wrap = (s) => s.match(/.{1,76}/g).join('\r\n');
  const raw = [
    `From: ${from}`, `To: ${to}`, `Subject: ${subject}`, 'MIME-Version: 1.0',
    `Content-Type: multipart/mixed; boundary="${b}"`, '',
    `--${b}`, 'Content-Type: text/plain; charset=UTF-8', 'Content-Transfer-Encoding: base64', '',
    wrap(Buffer.from(body.replace(/\r?\n/g, '\r\n'), 'utf8').toString('base64')),
    `--${b}`, `Content-Type: application/pdf; name="${filename}"`, `Content-Disposition: attachment; filename="${filename}"`,
    'Content-Transfer-Encoding: base64', '', wrap(Buffer.from(pdf).toString('base64')), `--${b}--`, '',
  ].join('\r\n');
  return Buffer.from(raw).toString('base64url');
}
