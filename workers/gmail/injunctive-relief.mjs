// Injunctive relief（首页放在 ADR 旁边，jimmy 2026-12-12）：业主请法院命令 HOA 履行法律或章程规定的义务。
// 业主从浮层发来带 [FG-IR-xxxx] 的邮件 → 我们回一份案卷：要法院命令什么、之前联名信留下的记录、
// 起诉前必须走的步骤（加州：先 ADR §5930、Request for Resolution 30 天 §5935、起诉附证明 §5950）。
// 事项清单从之前的联名信 [FG-SM] 继承，业主不用重填；只认这封信的发件人自己发起的联名信。
// 全部确定性模板，不调模型、不替业主给 HOA 或法院发任何东西。FretGone 不能下命令，只帮业主去申请。
import { addDays, fineToday } from './fine-dispute.mjs';
import { INJUNCTIVE_TAG, OBLIGATION_STATES } from './financial-obligations.mjs';
import { signatureLines, signedFor, signedTexts } from './signed-texts.mjs';

export function injunctiveReference(subject) {
  return String(subject || '').match(INJUNCTIVE_TAG)?.[1]?.toLowerCase() || null;
}

/** 只认首页草稿的原始主题："Injunctive relief — California [FG-IR-…]"。回信（Re: …）不再触发一份案卷。 */
export function parseInjunctiveSubject(subject) {
  const s = String(subject || '').trim();
  if (!injunctiveReference(s)) return null;
  const m = s.match(/^Injunctive relief\s*[—–-]\s*(.+?)\s*\[FG-IR-/i);
  const state = m && OBLIGATION_STATES.find(x => x.toLowerCase() === m[1].trim().toLowerCase());
  return state ? { state } : null;
}

const norm = (body) => String(body || '').replace(/\r\n?/g, '\n').split('\n');
const isLabel = (l) => /^\s*[A-Z][^:\n]{0,90}:/.test(l);

function field(lines, label, max = 300) {
  const re = new RegExp(`^\\s*${label}:`, 'i');
  const i = lines.findIndex(l => re.test(l));
  if (i < 0) return '';
  let value = lines[i].replace(new RegExp(`^\\s*${label}:[ \\t]*`, 'i'), '').trim();
  for (const next of lines.slice(i + 1)) {
    if (!next.trim() || isLabel(next) || /^\s*[>-]/.test(next)) break;
    value = `${value} ${next.trim()}`.trim();
  }
  return value.length > max ? value.slice(0, max) : value;
}

function listAfter(lines, label) {
  const start = lines.findIndex(l => new RegExp(`^\\s*${label}`, 'i').test(l));
  const out = [];
  if (start < 0) return out;
  for (const raw of lines.slice(start + 1)) {
    if (!raw.trim() || (isLabel(raw) && !/^\s*[-*•]/.test(raw))) break;
    if (/^\s*[-*•]|^\s*\d+[.)]\s/.test(raw) || !out.length) out.push(raw.replace(/^\s*[-*•\d.)]+\s*/, '').trim());
    else out[out.length - 1] = `${out[out.length - 1]} ${raw.trim()}`.trim();
  }
  return out.filter(x => x && x.length <= 400).slice(0, 15);
}

/** 业主的首封信。earlier 只收 FretGone 编号的样子，别的写法当没填。 */
export function parseInjunctiveBody(body) {
  const lines = norm(body);
  const earlierRaw = field(lines, 'Earlier FretGone reference[^:]*');
  const earlier = earlierRaw.match(/\bFG-(SM|IR|[A-Z]{2})-([a-z0-9]{6,12})\b/i);
  return {
    earlierText: earlier ? '' : earlierRaw.slice(0, 60),
    hoaName: field(lines, 'HOA name', 200),
    orders: listAfter(lines, 'What the court should order'),
    earlier: earlier ? { kind: earlier[1].toUpperCase(), ref: earlier[2].toLowerCase(), raw: `FG-${earlier[1].toUpperCase()}-${earlier[2].toLowerCase()}` } : null,
    tried: field(lines, 'What I already tried', 600),
    name: field(lines, 'Your name', 100),
    home: field(lines, 'Your home[^:]*', 150),
  };
}

/** 两份清单合并：联名信里的在前，业主这次写的在后，去掉重复（忽略大小写和空白）。 */
export function mergeOrders(fromLetter = [], typed = []) {
  const seen = new Set();
  const out = [];
  for (const x of [...fromLetter, ...typed]) {
    const k = String(x || '').toLowerCase().replace(/\s+/g, ' ').trim();
    if (!k || seen.has(k)) continue;
    seen.add(k);
    out.push(String(x).trim());
  }
  return out.slice(0, 15);
}

const numbered = (xs) => (xs.length ? xs.map((x, i) => `${i + 1}. ${x}`).join('\n') : '1. [what the HOA must do]');

/** 之前联名信留下的事实：只写库里有的，不推断。 */
export function letterRecordLines(letter, items = false) {
  if (!letter) return [];
  const out = [`From your ${letter.mode === 'meeting' ? 'meeting petition' : 'joint letter'} (FG-SM-${letter.reference}):`];
  out.push(`- ${letter.homes_signed} ${letter.homes_signed === 1 ? 'home' : 'homes'} signed.`);
  // 写清他们签的是哪几条：业主这次另写的不算他们签过。
  if (items && letter.items?.length) out.push(`- What they signed: ${letter.items.map((x) => String(x).replace(/[\s.;]+$/, '')).join('; ')}.`);
  if (letter.board_sent_on) out.push(`- Delivered to the board on ${letter.board_sent_on}.`);
  else out.push('- Not delivered to the board yet. Deliver it first: the court will want to see that the board was asked.');
  if (letter.stage === 'followup_sent') out.push(`- No written answer by ${letter.board_due}. We sent you a follow-up letter.`);
  return out;
}

/** 回给业主的案卷。today 是 YYYY-MM-DD。 */
export function buildCaseFile(ref, p, letter, today, signed = []) {
  const orders = mergeOrders(letter?.items || [], p.orders);
  // “这些户向董事会提过这个要求”只在每一条都在那封信里时才写。
  const allSigned = Boolean(letter) && orders.every((x) => signedFor({ lines: letter.items || [] }, x));
  const onFile = signatureLines(signed.filter((r) => r.ref !== letter?.reference), orders);
  const hoa = p.hoaName || letter?.community || '[HOA name]';
  const name = p.name || '[Your name]';
  const ca = p.state === 'California';
  const answerBy = addDays(today, 30);
  // 编号的三种情况都要回应，不能悄悄忽略（2026-12-12 测试发现：填 ADR/IDR 编号或写错格式时案卷里一个字都没有）。
  const missingLetterNote = p.earlier && p.earlier.kind === 'SM' && !letter
    ? [`We could not find joint letter ${p.earlier.raw} under this email address, so nothing was carried over from it. Write from the address that started it, or list what you need below.`, '']
    : p.earlierText
      ? [`We could not read "${p.earlierText}" as a FretGone reference (they look like FG-SM-ab12cd34), so nothing was carried over. Only a joint letter's list and signatures carry over.`, '']
      : [];
  const otherCase = p.earlier && p.earlier.kind !== 'SM' ? [`Earlier FretGone case: ${p.earlier.raw}. Keep its emails with this file.`, ''] : [];
  const request = [
    '---',
    `To the Board of Directors, ${hoa}`,
    '',
    ca ? 'This is a Request for Resolution under California Civil Code §5935.' : 'This is a written demand before I ask a court for an order.',
    '',
    `I ask the association to:`,
    numbered(orders),
    '',
    ...(letter?.board_sent_on && allSigned ? [`Owners of ${letter.homes_signed} homes asked the board for this in a ${letter.mode === 'meeting' ? 'petition' : 'joint letter'} delivered on ${letter.board_sent_on}.`, ''] : []),
    'I propose to resolve this through alternative dispute resolution: mediation through FretGone, or another neutral mediator you prefer.',
    ca
      ? 'Please accept in writing within 30 days of receipt. If you do not, this request is deemed rejected (Civil Code §5935).'
      : 'Please answer in writing within 30 days.',
    '',
    name,
    ...(p.home ? [p.home] : []),
    '---',
  ];
  const steps = ca
    ? [
        'STEP 1. Send this Request for Resolution to the board from your own email, and keep a copy and proof of the date.',
        '',
        ...request,
        '',
        `STEP 2. Wait 30 days. If you send it today, the HOA has until ${answerBy} to accept. If it accepts, start your ADR from the homepage and tell us this reference.`,
        '',
        'STEP 3. If it refuses or does not answer, you can ask the superior court for an order (injunctive relief). The complaint must come with a certificate that ADR was completed or that the HOA refused it (Civil Code §5950). If the harm cannot wait, a court can be asked for a temporary order right away.',
        '',
        'STEP 4. Most owners bring in a lawyer for this step. Hand them the case file below.',
      ]
    : [
        'STEP 1. Send this written demand to the board from your own email, and keep a copy and proof of the date.',
        '',
        ...request,
        '',
        'STEP 2. Check what your state and your governing documents require before a lawsuit. Many require notice, mediation, or another dispute step first. If the HOA agrees to mediate, start your ADR from the homepage and tell us this reference.',
        '',
        "STEP 3. If it refuses or does not answer, you can ask your state's general trial court for an order (injunctive relief). This is usually done with a lawyer. Hand them the case file below.",
      ];
  return {
    subject: `Your injunctive relief case file: ${hoa === '[HOA name]' ? p.state : hoa} [FG-IR-${ref}]`,
    body: [
      'Here is your case file. FretGone cannot order your HOA to do anything; a court decides. This gets you ready to ask.',
      '',
      'If something is about to be cut down, torn out or built and cannot be put back, do not wait through these steps. Prepare the urgent papers today: https://fretgone.com/#urgent-stop-preview',
      '',
      ...missingLetterNote,
      ...steps,
      '',
      'CASE FILE',
      `HOA: ${hoa} (${p.state})`,
      `Owner: ${name}${p.home ? `, ${p.home}` : ''}`,
      '',
      'What the court should order the HOA to do:',
      numbered(orders),
      '',
      ...(letter ? [...letterRecordLines(letter, !allSigned), ''] : []),
      ...onFile,
      ...otherCase,
      ...(p.tried ? [`What you already tried: ${p.tried}`, ''] : []),
      'Keep together: the letter and signatures, every email to and from the board, the budget report and reserve study (if this is about reserves), and proof of each delivery date.',
      '',
      'Reply to this email with anything the HOA sends you, so it stays in one record.',
      '',
      'General information, not legal advice.',
      '',
      'FretGone',
    ].join('\n'),
  };
}

/** 收信入口：只处理首页草稿的第一封信。之前的联名信只认同一个发件人发起的那份。 */
export async function handleInjunctiveMail({ ref, subject, body, sender }, { db, sendPlain, mailbox }) {
  if (!sender || sender === mailbox) return;
  const opening = parseInjunctiveSubject(subject);
  if (!opening) return;
  const p = { ...opening, ...parseInjunctiveBody(body) };
  let letter = null;
  if (p.earlier?.kind === 'SM') {
    const [row] = await db`select reference, state, community, items, stage, mode, to_char(board_sent_on,'YYYY-MM-DD') as board_sent_on, to_char(board_due,'YYYY-MM-DD') as board_due,
        (select count(distinct home_key)::int from fretgone.special_meeting_signature s where s.reference=p.reference) as homes_signed
      from fretgone.special_meeting_petition p where reference=${p.earlier.ref} and organizer_email=${sender}`;
    // 开会联名里写的是会上要议的事，不是要法院直接办的事：要法院办的是开这个会。
    letter = row?.mode === 'meeting'
      ? { ...row, items: [`Give notice of and hold the special meeting the owners requested, to consider: ${(row.items || []).join('; ')}`] }
      : row || null;
  }
  const signed = await signedTexts(db, `email:${sender}`).catch((e) => (console.warn('signatures not read', ref, e.message), []));
  await sendPlain(sender, buildCaseFile(ref, p, letter, fineToday(), signed));
  await db`insert into fretgone.funnel_event (flow, step, ref, detail) values ('injunctive_relief', 'case_file_emailed', ${ref}, ${`${p.state}${letter ? ' with letter' : ''}`})`.catch(() => {});
}
