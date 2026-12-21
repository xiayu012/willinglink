// Get a binding order against your HOA（xia 2026-12-12，和 ChatGPT 讨论定的「有执行权的州机构」）。
// 业主从浮层发来带 [FG-BO-xxxx] 的邮件 → 我们回一份申请材料包：
//   亚利桑那：向 Arizona Department of Real Estate 递交 HOA petition，行政法官可以下有约束力的命令（A.R.S. §32-2199.01 / .02）。
//   内华达：先寄挂号信给 HOA，给合理机会改正，发现（或理应发现）违规后一年内向 Real Estate Division 交 Form 530（NRS 116.760），委员会可下令（NRS 116.785）。
//   其它州：没有我们核对过的州机构，指向 Injunctive relief。
// 全部确定性模板，不调模型、不替业主给 HOA 或州政府发任何东西。FretGone 不能下命令，只帮业主去申请。
import { OFFICES } from './state-offices.mjs';
import { ARIZONA_PETITION, BINDING_TAG, POWER_STATES, arizonaFeeNote } from './owner-powers.mjs';

export function bindingReference(subject) {
  return String(subject || '').match(BINDING_TAG)?.[1]?.toLowerCase() || null;
}

/** 只认首页草稿的原始主题："Binding order — Arizona [FG-BO-…]"。回信（Re: …）不再触发一份材料包。 */
export function parseBindingSubject(subject) {
  const s = String(subject || '').trim();
  if (!bindingReference(s)) return null;
  const m = s.match(/^Binding order\s*[—–-]\s*(.+?)\s*\[FG-BO-/i);
  const state = m && POWER_STATES.find(x => x.toLowerCase() === m[1].trim().toLowerCase());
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
  // 原来这里丢掉超过 400 字符的事项、只留前 10 项，业主不知道少了什么。现在原文全留：
  // 亚利桑那超过 4 项时材料包会明说只放了前四项，内华达的挂号信列出全部。
  return out.filter(Boolean);
}

export function parseBindingBody(body) {
  const lines = norm(body);
  return {
    hoaName: field(lines, 'HOA name', 200),
    issues: listAfter(lines, 'What the HOA did wrong'),
    fix: field(lines, 'What the HOA should do[^:]*', 600),
    discovered: field(lines, 'When I found out', 100),
    tried: field(lines, 'What I already tried', 600),
    name: field(lines, 'Your name', 100),
    home: field(lines, 'Your home[^:]*', 150),
  };
}

const numbered = (xs, blank) => (xs.length ? xs.map((x, i) => `${i + 1}. ${x}`).join('\n') : `1. ${blank}`);

/** 亚利桑那：最多四项（申请表写的），超出的请业主自己挑。 */
function arizonaSteps(p, hoa) {
  const issues = p.issues;
  const max = ARIZONA_PETITION.maxIssues;
  const over = issues.length > max;
  return [
    "Arizona lets you ask the Department of Real Estate for a hearing before an administrative law judge. The judge's order is binding (A.R.S. §32-2199.01, §32-2199.02).",
    '',
    `STEP 1. Fill in the Department's current HOA petition form (Rev. ${ARIZONA_PETITION.formRev}): ${ARIZONA_PETITION.formUrl}`,
    "Send it with your evidence through the Department's Message Center. List each issue separately. You can copy this:",
    '',
    '---',
    `Respondent: ${hoa}`,
    '',
    'Issues:',
    numbered(over ? issues.slice(0, max) : issues, '[the community document section or statute the HOA broke, and what it did]'),
    '',
    `Relief requested: ${p.fix || 'An order that the association comply with the provisions above.'}`,
    '---',
    '',
    ...(over ? [`You listed ${issues.length} issues. A petition takes up to four, so we kept the first four. Put the ones that matter most first.`, ''] : []),
    `STEP 2. Pay the filing fee when the Department sends you the payment link. ${arizonaFeeNote()} If you win, the HOA must pay you back.`,
    '',
    'STEP 3. The Department mails your petition to the HOA, which has 20 days to answer. If the HOA does not answer, the Department can decide for you by default.',
    '',
    'STEP 4. At the hearing, the judge can order the HOA to comply and impose a civil penalty for each violation. The order can be enforced through contempt of court.',
  ];
}

/** 内华达：挂号信里的事项要和 Form 530 上的一致（Ombudsman 的说明）。 */
function nevadaSteps(p, hoa, name) {
  return [
    "Nevada lets you file an intervention affidavit with the Real Estate Division. Its Commission for Common-Interest Communities can order the HOA to stop and correct a violation (NRS 116.760, NRS 116.785).",
    '',
    'STEP 1. Send this letter to the HOA by certified mail, return receipt requested. Keep the receipt.',
    '',
    '---',
    `To the Board of Directors, ${hoa}`,
    '',
    'I write about the following violations:',
    numbered(p.issues, '[the community document section or statute the HOA broke, and what it did]'),
    '',
    `To correct them, I ask the association to: ${p.fix || '[what the HOA should do]'}`,
    '',
    'Please correct these within a reasonable time and tell me in writing what you will do.',
    '',
    name,
    ...(p.home ? [p.home] : []),
    '---',
    '',
    'STEP 2. Give the HOA a reasonable chance to fix it. The law sets no exact number of days.',
    '',
    `STEP 3. If it is not fixed, file Form 530 with the Real Estate Division's Ombudsman. Attach this letter and the certified mail receipt, and list the same violations. File within one year after you found out, or should reasonably have found out${p.discovered ? ` (you wrote: ${p.discovered})` : ''}. If the problem was clear earlier than the day you noticed it, the year may already be running from then.`,
    '',
    'STEP 4. The Ombudsman may hold an informal conference, refer the case to mediation, or send it to investigation. If the Commission finds a violation after a hearing, it can order the HOA to stop and correct it, and fine it.',
  ];
}

/** 有州部门受理的其它州：照条文列出能做什么、先做什么、期限和费用（2026-12-21，见 state-offices.mjs）。 */
function officeSteps(p, hoa, name, o) {
  return [
    `In ${p.state} the office to go to is the ${o.office} (${o.cite}).`,
    '',
    `What it covers: ${o.covers}`,
    `What it can do: ${o.can}`,
    '',
    `STEP 1. ${o.first}`,
    'If you have not put it in writing yet, you can send this:',
    '',
    '---',
    `To the Board of Directors, ${hoa}`,
    '',
    'This is my written complaint about the following:',
    numbered(p.issues, '[what the association did, and the document or law you believe it broke]'),
    '',
    `To correct this, I ask the association to: ${p.fix || '[what the HOA should do]'}`,
    '',
    'Please send me a written, dated decision with the reasons for it.',
    '',
    name,
    ...(p.home ? [p.home] : []),
    '---',
    '',
    `STEP 2. File with the office on its own form. Check the current form on its site.${o.deadline ? ` Deadline: ${o.deadline}` : ''}${o.cost ? ` Cost: ${o.cost}` : ''}`,
    '',
    'STEP 3. If that does not settle it, a court can order the HOA to act. Start Injunctive relief from the FretGone homepage and mention this reference.',
  ];
}

function otherSteps(state) {
  return [
    `We have not found a state agency in ${state} that can order an HOA to act. A court can.`,
    '',
    'STEP 1. Put your demand in writing to the board and keep proof of the date.',
    '',
    'STEP 2. Start Injunctive relief from the FretGone homepage. It prepares the request a court will want to see. Mention this reference so nothing has to be typed again.',
  ];
}

/** 回给业主的材料包。 */
export function buildBindingPacket(ref, p) {
  const hoa = p.hoaName || '[HOA name]';
  const name = p.name || '[Your name]';
  const steps = p.state === 'Arizona' ? arizonaSteps(p, hoa) : p.state === 'Nevada' ? nevadaSteps(p, hoa, name) : OFFICES[p.state] ? officeSteps(p, hoa, name, OFFICES[p.state]) : otherSteps(p.state);
  return {
    subject: `Your binding order packet: ${hoa === '[HOA name]' ? p.state : hoa} [FG-BO-${ref}]`,
    body: [
      'Here is your packet. FretGone cannot order your HOA to do anything; a judge or the state decides. This gets you ready to ask.',
      '',
      ...steps,
      '',
      'YOUR RECORD',
      `HOA: ${hoa} (${p.state})`,
      `Owner: ${name}${p.home ? `, ${p.home}` : ''}`,
      ...(p.tried ? [`What you already tried: ${p.tried}`] : []),
      '',
      'Keep together: your governing documents (the sections the HOA broke), every letter and email to and from the board, and proof of each delivery date.',
      '',
      'Reply to this email with anything the HOA sends you, so it stays in one record.',
      '',
      'General information, not legal advice.',
      '',
      'FretGone',
    ].join('\n'),
  };
}

/** 收信入口：只处理首页草稿的第一封信。 */
export async function handleBindingMail({ ref, subject, body, sender }, { db, sendPlain, mailbox }) {
  if (!sender || sender === mailbox) return;
  const opening = parseBindingSubject(subject);
  if (!opening) return;
  const p = { ...opening, ...parseBindingBody(body) };
  await sendPlain(sender, buildBindingPacket(ref, p));
  await db`insert into fretgone.funnel_event (flow, step, ref, detail) values ('binding_order', 'packet_emailed', ${ref}, ${p.state})`.catch(() => {});
}
