// 董事会不开会做决定（2026-12-23，r/HOA 1i33oe4：会长等其他三位董事回邮件批报销和律师的事，一直等不到）。
// 我们在中间跑完：发起董事列事项 → 每位董事自己的链接逐项签 → 签够了出一份能存进会议记录的书面同意书 →
// 有人不同意、或到期没签，那几项自动变成会议议程，会议通知直接发出 → 会上在同一页逐人投票 → 会议记录。
// 规矩：
//  1) 发起人点“发出”之前，不联系任何别人。
//  2) 沉默永远不算同意。回邮件说“同意”也不算签名：回信告诉他去自己的页面签。
//  3) 哪些事能签、要几个人签，看 board-consent-states.mjs；法律要上会的，一开始就进议程。
//  4) 会议时间在发起时就定好，留够通知期；没人签也不会停在那里。
// 网页那边在 lib/fretgone/board-consent；这里是纯函数、收信和时钟，网页签完名也调用 settle。
import { consentRule, decide, KINDS, majority, mustMeet } from './board-consent-states.mjs';
import { tellAnswers, tellStarter } from './starter-talk.mjs';
import { personKey } from './violation-link.mjs';

const TAG = /\[FG-BC-([a-z0-9]{10})\]/i;
export const boardConsentReference = (subject) => String(subject || '').match(TAG)?.[1]?.toLowerCase() || null;
export const consentTag = (ref) => `[FG-BC-${ref}]`;
const base = () => (process.env.AMENDMENT_BASE_URL || 'https://fretgone.com').replace(/\/$/, '');
export const consentUrl = (id) => `${base()}/board-consent/${personKey(id, 'consent')}`;
export const recordUrl = (id) => `${consentUrl(id)}/record`;

const t = (x) => String(x ?? '').trim();
const end = (x) => (/[.!?]$/.test(t(x)) ? t(x) : `${t(x)}.`);
export const who = (p) => t(p.name) || p.email;
const board = (c) => `the board of ${t(c.hoa_name).replace(/^the /i, 'the ')}`;
const list = (items) => items.map((i) => `${i.n}. ${end(i.text)}`);
const mail = (c, id, subject, lines) => ({ subject: `${subject} ${consentTag(c.ref)}`, body: [...lines, '', consentUrl(id)].join('\n') });
const join = (c) => [`When: ${c.when_text}`, ...(c.meet_url ? [`Join: ${c.meet_url}`] : []), ...(c.phone ? [`By phone: ${c.phone}`] : [])];

// ---- 信 ----
export const startMail = (c, p) => mail(c, p.id, 'Read this once, then send it to the other directors', [
  'Your items are ready. No other director has been contacted yet.', '', 'Open your page, check the wording, sign, and send it. Our AI assistant then collects the other answers and reminds people who have not replied.', '',
  'If you did not ask for this, ignore this email and nothing happens. This link is yours alone, so please do not forward it.']);

export function askMail(c, p, items, starter, rule) {
  const notice = rule.mode === 'notice';
  return mail(c, p.id, `Your answer is needed by ${c.sign_by_text}`, [
    `${who(starter)} asks ${board(c)} to decide ${items.length === 1 ? 'this' : 'these'} without waiting for a meeting:`, '', ...list(items), '',
    `Please answer by ${c.sign_by_text}. It takes a minute: open your page, choose Agree or Do not agree for each one, and type your name.`, '',
    // 科罗拉多、犹他：法律要求通知里写明不回的后果，少一条就不成立。
    ...(notice ? ['If you do not answer in writing by that time, you are treated as abstaining and as not demanding that this be decided at a meeting. You can demand a meeting on your page.']
      : [`Not answering does not count as yes. Anything you do not agree to, or that is not signed in time, goes to a board meeting on ${c.when_text}.`]),
    '', 'This link is your own signature page, so please do not forward it. A reply to this email is not a signature.']);
}

const remindMail = (c, p, items, last) => mail(c, p.id, last ? 'Last day to answer' : 'Still waiting for your answer', [
  `${items.length === 1 ? 'One item is' : `${items.length} items are`} waiting for you:`, '', ...list(items), '', `The time to answer ends ${c.sign_by_text}. After that, ${consentRule(c.state, c.kind, c.bylaws_allow).mode === 'notice' ? 'no answer is treated as abstaining' : `what is not signed goes to a board meeting on ${c.when_text}`}.`]);

function resultMail(c, p, items, rule) {
  const signed = items.filter((i) => i.status === 'signed');
  const meet = items.filter((i) => i.status === 'meeting');
  const subject = meet.length ? `Notice of a board meeting, ${c.when_text}` : 'Signed and decided';
  return mail(c, p.id, subject, [
    ...(signed.length ? ['Decided in writing. The signed consent is ready to file with the minutes:', '', ...list(signed), '', recordUrl(p.id), ''] : []),
    ...(meet.length ? [
      `This is notice of a meeting of ${board(c)}.`, '', ...join(c), '', 'Agenda:', ...meet.map((i) => `${i.n}. ${end(i.text)}${i.why ? ` ${i.why}` : ''}`), '',
      'You vote on your own page during the meeting, item by item.', ''] : []),
    ...(p.starter ? starterTasks(rule, signed, meet) : []),
    'Your page:']);
}

/** 只有发起人要做的事：通知业主那张纸。 */
function starterTasks(rule, signed, meet) {
  const out = [];
  if (meet.length) out.push('For you: post or email the notice to owners today. It is on your page, ready to copy.');
  if (signed.length && rule.tell) out.push('For you: tell all owners promptly what was decided. Your state requires it. The text is on your page.');
  return out.length ? [...out, ''] : [];
}

const meetingMail = (c, p, items, soon) => mail(c, p.id, soon ? 'The board meeting starts soon' : 'The board meeting is tomorrow', [...join(c), '', 'Agenda:', ...list(items), '', 'Voting opens on your page ten minutes before the meeting:']);
const minutesMail = (c, p, items) => mail(c, p.id, 'The votes are in', [...items.map((i) => `${i.n}. ${end(i.text)} ${i.status === 'approved' ? 'Approved.' : 'Not approved.'}`), '', 'The minutes are ready to print or save:', recordUrl(p.id), '', 'Your page:']);

/** 贴给业主看的通知。董事会会议对业主公开的地方必须贴，别处贴了也没坏处。 */
export function ownerNotice(c, items) {
  const meet = items.filter((i) => i.status === 'meeting');
  const signed = items.filter((i) => i.status === 'signed');
  const voted = items.filter((i) => ['approved', 'rejected'].includes(i.status));
  return [
    ...(meet.length ? [`Notice of a meeting of ${board(c)}`, '', ...join(c), '', 'Agenda:', ...list(meet), '', 'Owners may attend. You will be able to speak before the board votes.'] : []),
    ...(meet.length && signed.length ? ['', ''] : []),
    ...(signed.length ? [`Decisions of ${board(c)}`, '', 'The board decided the following by written consent, without a meeting:', ...list(signed), '', 'The signed consent is kept with the minutes.'] : []),
    ...(voted.length ? [...(signed.length ? ['', ''] : []), `Votes at the meeting of ${board(c)}`, '', ...voted.map((i) => `${i.n}. ${end(i.text)} ${i.status === 'approved' ? 'Approved.' : 'Not approved.'}`), '', 'The minutes list how each director voted.'] : []),
  ].join('\n');
}

// ---- 接回发起人的对话（starter-talk.mjs）----
// 给对话的只有董事们在页面上本来就互相看得到的：名字和逐项怎么答的。不带任何人的私密链接。
const signatureLetter = (c, items, people) => {
  const starter = people.find((p) => p.starter);
  const rule = consentRule(c.state, c.kind, c.bylaws_allow);
  const signable = items.filter((i) => !mustMeet(rule, i.kind));
  return askMail(c, starter, signable.length ? signable : items, starter, rule).body.split('\n').slice(0, -1).join('\n').trim();
};
const WORDS = { yes: 'Agree', no: 'Do not agree', meet: 'Asked for a meeting', abstain: 'Abstain' };
const answerLines = (p, items, answers, phase) => items.flatMap((i) => {
  const a = answers.find((x) => x.item_id === i.id && x.person_id === p.id && x.phase === phase);
  return a ? [`${who(p)}, item ${i.n} (${t(i.text)}): ${phase === 'vote' && a.answer === 'yes' ? 'Yes' : phase === 'vote' && a.answer === 'no' ? 'No' : WORDS[a.answer]}`] : [];
});
const RESULT = { signed: 'signed by written consent', meeting: 'goes to the board meeting', approved: 'approved', rejected: 'not approved' };

/** 某位董事在页面上答了、还没到齐。 */
export async function tellDirectorAnswer({ db, ref, personId, step }) {
  const [c] = await db`select * from fretgone.board_consent where ref=${ref}`;
  if (!c || !['signing', 'meeting'].includes(c.stage)) return false;
  const people = await db`select * from fretgone.board_consent_person where ref=${ref} and active order by created_at, id`;
  const p = people.find((x) => x.id === personId);
  if (!p || p.starter) return false;
  const items = await db`select * from fretgone.board_consent_item where ref=${ref} order by n`;
  const answers = await db`select a.item_id, a.person_id, a.phase, a.answer from fretgone.board_consent_answer a join fretgone.board_consent_item i on i.id=a.item_id join fretgone.board_consent_person p on p.id=a.person_id where i.ref=${ref} and p.active`;
  const words = answerLines(p, items, answers, c.stage === 'meeting' ? 'vote' : 'sign').join('\n');
  return words ? tellStarter(db, { reference: ref, letter: signatureLetter(c, items, people) }, p.email.toLowerCase(), words, step) : false;
}

// ---- 结果 ----
/** 会上一项通过没有：全体董事过半数赞成才算（比只数到会的人严，哪一州都站得住）。 */
export const approved = (votes, n) => votes.filter((v) => v === 'yes').length >= majority(n);

/** 看一遍答案，把能定的定下来；都定了就把结果和会议通知一次发出。网页每次签名后、时钟每 10 分钟都调用；状态先改再发，所以不会重复发。 */
export async function settle({ db, send, ref, now = new Date(), step = /** @type {((due: { vid: string, id: number }) => unknown) | undefined} */ (undefined) }) {
  const [c] = await db`select * from fretgone.board_consent where ref=${ref}`;
  if (!c || !['signing', 'meeting'].includes(c.stage)) return;
  const people = await db`select * from fretgone.board_consent_person where ref=${ref} and active order by created_at, id`;
  const rule = consentRule(c.state, c.kind, c.bylaws_allow);
  const n = people.length;
  const items = () => db`select * from fretgone.board_consent_item where ref=${ref} order by n`;
  const answers = await db`select a.item_id, a.person_id, a.phase, a.answer from fretgone.board_consent_answer a join fretgone.board_consent_item i on i.id=a.item_id join fretgone.board_consent_person p on p.id=a.person_id where i.ref=${ref} and p.active`;
  const of = (i, phase) => answers.filter((a) => a.item_id === i.id && a.phase === phase).map((a) => a.answer);

  const tell = async (list, phase) => {
    const letter = signatureLetter(c, list, people);
    const lines = [...list.filter((i) => RESULT[i.status]).map((i) => `${i.n}. ${end(i.text)} ${RESULT[i.status]}.`), ...people.flatMap((p) => answerLines(p, list, answers, phase))];
    await tellAnswers(db, { reference: ref, letter, answers: lines.join('\n') }, phase, step).catch((e) => console.error('Consent talk step failed:', ref, e.message));
  };

  if (c.stage === 'signing') {
    const late = now >= new Date(c.sign_by);
    for (const i of (await items()).filter((x) => x.status === 'open')) {
      const got = of(i, 'sign');
      const result = decide(rule, got, n, late);
      if (result === 'open') continue;
      const why = result !== 'meeting' ? null : got.some((a) => a !== 'yes') ? 'Not every director agreed.' : 'Not every director answered in time.';
      await db`update fretgone.board_consent_item set status=${result}, why=${why}, decided_at=now() where id=${i.id} and status='open'`;
    }
    const all = await items();
    if (all.some((i) => i.status === 'open')) return;
    const next = all.some((i) => i.status === 'meeting') ? 'meeting' : 'done';
    const claimed = await db`update fretgone.board_consent set stage=${next}, settled_at=now(), closed_at=${next === 'done' ? now : null} where ref=${ref} and stage='signing' returning ref`;
    if (claimed.length) for (const p of people) await send(p.email, resultMail(c, p, all, rule)).catch((e) => console.error('Consent result mail failed:', ref, e.message));
    // 结果信是会议通知和存档链接，照发；对话里另接一步。发出当下没人被问过就定了的不算“有人答了”。
    if (claimed.length && (late || answers.some((a) => people.some((p) => p.id === a.person_id && !p.starter)))) await tell(all, 'sign');
    return;
  }

  const all = await items();
  const meet = all.filter((i) => i.status === 'meeting');
  const over = now.getTime() - new Date(c.meet_at).getTime() > 3 * 36e5;
  // 提前投完也要等到开会时间：业主有权先到场、先说话。
  if (now < new Date(c.meet_at)) return;
  if (!over && !meet.every((i) => of(i, 'vote').length >= n)) return;
  const claimed = await db`update fretgone.board_consent set stage='done', closed_at=now() where ref=${ref} and stage='meeting' returning ref`;
  if (!claimed.length) return;
  for (const i of meet) await db`update fretgone.board_consent_item set status=${approved(of(i, 'vote'), n) ? 'approved' : 'rejected'}, decided_at=now() where id=${i.id}`;
  const final = (await items()).filter((i) => meet.some((m) => m.id === i.id));
  for (const p of people) await send(p.email, minutesMail(c, p, final)).catch((e) => console.error('Consent minutes mail failed:', ref, e.message));
  await tell(final, 'vote');
}

/** 每 10 分钟：到期就结，没签的提醒两次，会前提醒两次。 */
export async function consentClock({ db, send, now = new Date(), step = /** @type {((due: { vid: string, id: number }) => unknown) | undefined} */ (undefined) }) {
  const open = await db`select * from fretgone.board_consent where stage in ('draft', 'signing', 'meeting') and created_at > now() - interval '120 days'`;
  for (const c of open) {
    try { await tick(c); } catch (e) { console.error('Consent clock failed:', c.ref, e.message); }
  }
  async function tick(c) {
    const people = await db`select * from fretgone.board_consent_person where ref=${c.ref} and active order by created_at, id`;
    const once = async (mark) => (await db`update fretgone.board_consent set marks=array_append(marks, ${mark}) where ref=${c.ref} and not (${mark} = any(marks)) returning ref`).length > 0;
    const hours = (d) => (new Date(d).getTime() - now.getTime()) / 36e5;
    if (c.stage === 'draft') {
      const me = people.find((p) => p.starter);
      if (me && hours(c.created_at) < -24 && hours(c.sign_by) > 24 && await once('draft')) await send(me.email, mail(c, me.id, 'Your items have not gone out yet', ['No other director has been contacted. Open your page, sign, and send it:'])).catch(() => {});
      return;
    }
    if (c.stage === 'signing') {
      await settle({ db, send, ref: c.ref, now, step });
      const [still] = await db`select stage from fretgone.board_consent where ref=${c.ref}`;
      if (still?.stage !== 'signing') return;
      const last = hours(c.sign_by) <= 26;
      if (!last && hours(c.sent_at) > -48) return;
      if (!await once(last ? 'last' : 'first')) return;
      const items = await db`select * from fretgone.board_consent_item where ref=${c.ref} and status='open' order by n`;
      const got = await db`select a.item_id, a.person_id from fretgone.board_consent_answer a join fretgone.board_consent_item i on i.id=a.item_id where i.ref=${c.ref} and a.phase='sign'`;
      for (const p of people) {
        const mine = items.filter((i) => !got.some((a) => a.item_id === i.id && a.person_id === p.id));
        if (mine.length) await send(p.email, remindMail(c, p, mine, last)).catch(() => {});
      }
      return;
    }
    const h = hours(c.meet_at);
    const items = await db`select * from fretgone.board_consent_item where ref=${c.ref} and status='meeting' order by n`;
    if (h > 1 && h <= 26 && await once('m1')) for (const p of people) await send(p.email, meetingMail(c, p, items, false)).catch(() => {});
    if (h > -0.2 && h <= 0.34 && await once('m0')) for (const p of people) await send(p.email, meetingMail(c, p, items, true)).catch(() => {});
    await settle({ db, send, ref: c.ref, now, step });
  }
}

// ---- 收信 ----
const own = (body) => {
  const lines = String(body || '').replace(/\r\n?/g, '\n').split('\n');
  const cut = lines.findIndex((l, i) => i > 0 && /^\s*>|^On .+ wrote:\s*$|^-{2,}\s*(Forwarded|Original) message|^From:\s.+@/i.test(l));
  return (cut > 0 ? lines.slice(0, cut) : lines).join('\n').trim().slice(0, 5000);
};
/** 董事回邮件：转给其他董事看，并告诉他回信不是签名（每人只告诉一次，免得和自动回复来回）。认不出的人不理。 */
export async function handleConsentMail({ db, send, subject, body, sender, mailbox, signed = false, auto = false, step = /** @type {((due: { vid: string, id: number }) => unknown) | undefined} */ (undefined) }) {
  const ref = boardConsentReference(subject);
  const from = t(sender).toLowerCase();
  if (!ref || !from || from === String(mailbox).toLowerCase()) return null;
  const [c] = await db`select * from fretgone.board_consent where ref=${ref}`;
  if (!c || !['signing', 'meeting', 'done'].includes(c.stage)) return null;
  const people = await db`select * from fretgone.board_consent_person where ref=${ref} and active`;
  const me = people.find((p) => p.email.toLowerCase() === from);
  const text = own(body);
  if (!me || !text) return null;
  const first = (await db`update fretgone.board_consent set marks=array_append(marks, ${`mail:${me.id}`}) where ref=${ref} and not (${`mail:${me.id}`} = any(marks)) returning ref`).length > 0;
  if (first && c.stage === 'signing') await send(me.email, mail(c, me.id, 'Your reply is not a signature yet', ['Thank you. The other directors can see your reply. To make your answer count, choose Agree or Do not agree on your page and type your name:'])).catch(() => {});
  // 回信本来就转给全体董事，发起人看得到。AI 接手了（整段装得下）才不另发给他那一份。
  let taken = false;
  if (signed && !auto && !me.starter) {
    const items = await db`select * from fretgone.board_consent_item where ref=${ref} order by n`;
    const words = `${who(me)} wrote:\n${text}`;
    taken = await tellStarter(db, { reference: ref, letter: signatureLetter(c, items, people) }, from, words, step).catch(() => false) && words.length <= 2000;
  }
  for (const p of people.filter((x) => x.id !== me.id && !(taken && x.starter))) await send(p.email, mail(c, p.id, `${who(me)} wrote`, [text])).catch(() => {});
  return 'director';
}

// ---- 存进会议记录的文件 ----
/** answers: { item_id, person_id, phase, answer, signed_name, at_text }。返回分段文字，页面和打印共用。 */
export function recordSections(c, people, items, answers) {
  const rule = consentRule(c.state, c.kind, c.bylaws_allow);
  const n = people.length;
  const label = { yes: 'Agree', no: 'Do not agree', meet: 'Asked for a meeting', abstain: 'Abstain' };
  const votes = { yes: 'Yes', no: 'No', abstain: 'Abstain' };
  const rows = (i, phase, names, none) => people.map((p) => {
    const a = answers.find((x) => x.item_id === i.id && x.person_id === p.id && x.phase === phase);
    return { name: a?.signed_name || who(p), answer: a ? names[a.answer] : none, at: a?.at_text || '' };
  });
  const out = [];
  const signed = items.filter((i) => i.status === 'signed');
  if (signed.length) out.push({
    title: `Written consent of ${board(c)}`,
    lead: [`The directors of ${t(c.hoa_name)} take the following action without a meeting${rule.law ? `, under ${rule.law}` : ', as the association’s governing documents allow'}. ${rule.mode === 'all' ? `Each of the ${n} directors has signed below.` : `There are ${n} directors. Every answer is shown below.`} This consent is to be filed with the minutes.`,
      ...(rule.mode === 'notice' ? [`Written notice of the action went to every director. The time to answer ended ${c.sign_by_text}. No director demanded a meeting.`] : [])],
    items: signed.map((i) => ({ n: i.n, text: `Resolved: ${end(i.text)}`, result: i.decided_text ? `Effective ${i.decided_text}` : '', rows: rows(i, 'sign', label, 'No answer') })),
  });
  const met = items.filter((i) => ['approved', 'rejected'].includes(i.status));
  if (met.length) {
    const here = people.filter((p) => answers.some((a) => a.person_id === p.id && a.phase === 'vote'));
    out.push({
      title: `Minutes of a meeting of ${board(c)}`,
      lead: [`Held ${c.when_text}, by video and telephone conference.`, `Directors who voted: ${here.map((p) => answers.find((a) => a.person_id === p.id && a.phase === 'vote').signed_name).join(', ') || 'none'}. Did not vote: ${people.filter((p) => !here.includes(p)).map(who).join(', ') || 'none'}.`,
        ...(here.length < majority(n) ? ['Fewer than half of the directors took part, so there was no quorum and nothing was decided.'] : []), 'Votes were taken by roll call.'],
      items: met.map((i) => ({ n: i.n, text: end(i.text), result: i.status === 'approved' ? 'Approved' : 'Not approved', rows: rows(i, 'vote', votes, 'Did not vote') })),
    });
  }
  return out;
}
export { KINDS };
