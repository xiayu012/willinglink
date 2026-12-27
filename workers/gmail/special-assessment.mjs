// 特别摊派从通知走到收齐（2026-12-23，起因见 special-assessment-rules.mjs 开头）。
// 我们在中间跑完整件事：董事点头 → 每户收到自己那份金额的通知和会议 → 按户计票，看是按全体还是按投票的算 → 结果信和缴款日 → 到期前提醒、逾期通知 → 花了多少的交代。
// 规矩：
//  1) 每封给业主的信先是草稿。通知一位董事点头就发；真正要钱的那封（缴款通知）要过半数董事，紧急时按州法可能要三分之二或全体。
//  2) 网页上点的“同意”默认只是打算，不算票：多数州和多数章程认的是签了名的票或会上投的票。董事会确认文件或州法允许网上投，才当票算。
//  3) 不投票按什么算，信里写明白：按全体算时，不投就等于反对；否决制时，不投就等于不反对。这是帖主最怕的地方。
//  4) 后果写实话：不通过就不收钱，但东西照样坏；逾期写滞纳金和留置权“按文件和州法”，不写止赎，不吓人；先给分期。
//  5) 每封信只讲一件事。
// 协会贷款（data.loan，2026-12-23）：协会向银行借，各户按月还。同一次会定借款和摊派，规则取更严的那条（loan-rules.mjs）；条款是上限，银行要得更多就得重新问业主。
// 要还好几年，所以每月到期不逐月提醒，只提醒第一期；漏交了照样通知。
// 每月会费（data.dues，2026-12-23）也走这条路：通知、会议、计票、过半数董事点头、告诉每一户。定下来就结案，不在这里收钱：
// 之后谁没交，走平常的催缴（board-dues-notice）和已有的后续步骤。
import { human } from './dates.mjs';
import { addDays } from './fine-dispute.mjs';
import { bare, greet, homeAccount, countText, homesOf, loanHome, payLine, rowsOf, schedule, sharedBody, signOff, split1, t, tally, thresholdLines, topicOf, usd, voteHomes, workShare } from './special-assessment-letter.mjs';
import { assessmentUrl } from './special-assessment-link.mjs';
import { assessmentPlan } from './special-assessment-rules.mjs';
import { motionPlan, motionTitle } from './owner-motion.mjs';
import { tellAnswers, tellStarter } from './starter-talk.mjs';

const TAG = /\[FG-SA-([a-z0-9]{10})\]/i;
export const assessmentReference = (subject) => String(subject || '').match(TAG)?.[1]?.toLowerCase() || null;
export const assessmentTag = (ref) => `[FG-SA-${ref}]`;

export const majority = (n) => Math.floor(n / 2) + 1;
/** 这个案子适用的走法；案子里存的是董事答的几项，规则每次现算。 */
/** @param {any} c @param {number} homes @returns {Omit<import('./special-assessment-rules.mjs').Plan, 'mode'> & { mode: string, motion?: any, elect?: boolean, secretLaw?: string, unclear?: string[] }} */
export const planOf = (c, homes) => (c.data.motion ? motionPlan : assessmentPlan)({ ...c.data, state: c.state, kind: c.kind, homes });

/** 一封信要几位董事点头。 */
export const approvalsNeeded = (kind, directors, needs = 'majority') => {
  if (kind !== 'levy' && kind !== 'emergency') return 1;
  if (kind === 'emergency' && needs === 'all') return directors;
  if (kind === 'emergency' && needs === 'two-thirds') return Math.max(1, Math.ceil((directors * 2) / 3 - 1e-9));
  return majority(directors);
};

const SUBJECT = { notice: 'Proposed special assessment', levy: 'Special assessment: what you owe and when', emergency: 'Emergency special assessment', failed: 'The special assessment did not pass', withdrawn: 'Special assessment withdrawn', final: 'What the special assessment paid for' };

const LOAN_SUBJECT = { ...SUBJECT, notice: 'Proposed association loan, repaid monthly', levy: 'Association loan: what you pay each month' };
const DUES_SUBJECT = { notice: 'Proposed monthly dues', levy: 'New monthly dues', failed: 'Monthly dues stay as they are', withdrawn: 'Monthly dues: proposal withdrawn' };

/** 每户自己的几行。p 是这位业主，rows 是他那户的分期。 */
export function personal(kind, c, plan, p, rows, share = 0) {
  const d = c.data;
  const url = assessmentUrl(p.id);
  if (d.motion) return ['Your page:', url];
  if (['final', 'failed', 'withdrawn'].includes(kind)) return ['Your page:', url];
  const total = rows.reduce((a, r) => a + r.amount, 0);
  const head = d.dues ? [`Your home${p.unit ? ` (${bare(p.unit)})` : ''}: ${usd(total)} a month from ${human(d.dueOn)}`, ...payLine(d)] : d.loan ? [`Your home${p.unit ? ` (${bare(p.unit)})` : ''}: ${loanHome(d, rows, share)[0]}`, loanHome(d, rows, share)[1], ...payLine(d)] : [`Your home${p.unit ? ` (${bare(p.unit)})` : ''}: ${usd(total)}`, ...(rows.length > 1 ? ['Payments:'] : []), ...(rows.length === 1 ? [`Due ${human(rows[0].due)}`] : split1(rows)), ...payLine(d)];
  if (kind === 'notice') return [...head, '', plan.mode === 'board' || plan.secret ? 'Your page, with the numbers and a place to ask the board:' : d.online ? 'Vote on your own page, before or during the meeting:' : 'Your page has your ballot to sign, and a place to ask the board:', url];
  if (d.dues) return [...head, '', 'Your page:', url];
  return [...head, '', 'Your account, and how to ask for a payment plan:', url];
}

/** @param {any} m @param {string | null} edited */
export function ownerLetter(kind, c, plan, homes, p, rows, m = {}, edited = null) {
  return {
    subject: `${c.data.motion ? `${kind === 'notice' ? '' : kind === 'levy' ? 'Result: ' : kind === 'failed' ? 'Did not pass: ' : 'Withdrawn: '}${motionTitle(c.data.motion)}` : c.data.dues ? `${DUES_SUBJECT[kind]}${kind === 'notice' || kind === 'levy' ? `: ${usd(c.data.dues.monthly)}` : ''}` : `${(c.data.loan ? LOAN_SUBJECT : SUBJECT)[kind]}: ${bare(c.data.project).slice(0, 80)}`} ${assessmentTag(c.ref)}`,
    body: [greet(p), '', edited ?? sharedBody(kind, c, plan, voteHomes(c, homes), m), '', ...personal(kind, c, plan, p, rows, c.data.loan ? workShare(c, homes, p.home) : 0), ...signOff(c)].join('\n'),
  };
}

// ---- 给董事的信（是请人做一件事，不是正式通知，不用再点头）----
export const boardMail = (c, id, subject, lines) => ({ subject: `${subject} ${assessmentTag(c.ref)}`, body: [...lines, '', assessmentUrl(id)].join('\n') });
/** @param {any} c @param {string} id @param {{ threshold: string[], counts: string, unclear: string[] } | null} [brief] 见 voteBrief */
export const startMail = (c, id, brief = null) => boardMail(c, id, 'Read the notice, then send it to the owners', [
  'Your notice is ready. No owner has been contacted yet.', '', `For: ${bare(c.data.project)}`, '', 'Open this page, read the letter, change anything you like and approve it. ' + (c.data.motion ? 'Every home then hears about the meeting, and we follow the vote with you until the result is sent.' : c.data.dues ? 'Every home then hears about the meeting, and we follow the votes with you until the dues are settled.' : 'Each owner then gets their own share, and we follow the votes, the dates and the payments with you to the end.'), '', ...(brief ? ['What it takes to pass:', ...brief.threshold, '', brief.counts, ...(brief.unclear.length ? ['', 'Not settled yet:', ...brief.unclear.map((u) => `- ${u}`)] : []), ''] : []), 'If you did not ask for this, ignore this email and nothing happens. This link is yours alone, so please do not forward it.']);
const ownerMail = (c, p, subject, lines, say = 'Your page:') => ({ subject: `${subject} ${assessmentTag(c.ref)}`, body: [greet(p), '', ...lines, '', say, assessmentUrl(p.id), ...signOff(c)].join('\n') });
export { ownerMail };

/** 董事现在该做的一件事。 */
export function nextStep(c, plan, r, today) {
  const d = c.data;
  switch (c.stage) {
    case 'draft': return d.emergency ? 'Read the emergency notice and approve it.' : 'Read the notice and send it to the owners.';
    case 'voting':
      if (d.result) return d.result.passed ? d.loan ? 'It goes ahead. Get the lender’s final terms first. If they are better than the vote allowed, enter them below. Then approve the letter with the payments.' : `The result is in. Approve the letter ${d.dues ? 'that tells every home the new dues' : 'with the payments'} below.` : 'It did not pass. Tell the owners below.';
      if (plan.elect) return `Owners have the notice. After the meeting on ${d.meeting?.when}, enter each candidate’s votes below.`;
      if (plan.mode === 'board') return `Owners have the notice. The board votes at the meeting on ${d.meeting?.when}. Close the meeting below afterwards.`;
      if (r.outcome === 'passed' && plan.mode === 'approve') return 'Enough homes have approved. Close the vote after the meeting.';
      return plan.secret ? 'Your inspector counts the ballots. Enter the totals below when the count is done.' : `${r.cast} of ${r.homes} homes have voted. ${plan.mode === 'approve' && plan.base === 'all' ? 'A home that does not vote counts against it, so follow up with the rest.' : 'Close the vote after the meeting.'}`;
    case 'levied': return today ? d.loan ? 'Record payments as they come in. We write to a home only when it falls behind.' : 'Record payments as they come in. We remind owners before each date.' : '';
    case 'failed': return d.motion ? 'It did not pass, and nothing changes.' : d.dues ? 'It did not pass, so dues stay as they are. Read what owners said below, then ask them again with other amounts.' : 'It did not pass and nothing is charged. Lower the cost, add installments, have the association borrow and repay it monthly, or answer the objections, then start a new one.';
    default: return d.motion ? 'The result was sent to every home. This is closed.' : d.dues && d.leviedOn ? `The dues are settled: ${usd(d.dues.monthly)} a month from ${human(d.dueOn)}. Every home was told.` : 'This is closed.';
  }
}

// ---- 接回发起人的对话（starter-talk.mjs）----
// data.talk = {by: 发起人, letter: 寄给业主的正文}，只在认下了对话时才有。给对话的只有发起人那一页本来就看得到的。
/** 回发起人的 id = AI 接手了，别再给他发内容重复的固定邮件；回 null 照旧发。带 mark 的是票齐、到期。 */
export async function toStarter(db, c, { sender = '', words, mark = '' }, step) {
  const talk = c.data.talk;
  if (!talk) return null;
  const about = { reference: c.ref, letter: talk.letter };
  try {
    return (mark ? await tellAnswers(db, { ...about, answers: words }, mark, step) : await tellStarter(db, about, sender, words, step)) ? talk.by : null;
  } catch (e) {
    console.error('Special assessment talk not told:', c.ref, e.message);
    return null;
  }
}

// ---- 收信：回复任何一封带标签的信 ----
const reply = (body) => {
  const lines = String(body || '').replace(/\r\n?/g, '\n').split('\n');
  const cut = lines.findIndex((l, i) => i > 0 && /^\s*>|^On .+ wrote:\s*$|^-{2,}\s*(Forwarded|Original) message|^From:\s.+@/i.test(l));
  return (cut > 0 ? lines.slice(0, cut) : lines).join('\n').trim().slice(0, 5000);
};
/** 业主直接回信：记下来、转给董事。回信里写“我同意”不当票，告诉他去哪投。 */
export async function handleAssessmentMail({ db, send, subject, body, sender, mailbox, signed = false, auto = false, step = /** @type {any} */ (undefined), heard = () => {} }) {
  const ref = assessmentReference(subject);
  const from = t(sender).toLowerCase();
  if (!ref || !from || from === String(mailbox).toLowerCase()) return null;
  const [c] = await db`select * from fretgone.special_assessment where ref=${ref}`;
  if (!c || c.stage === 'draft') return null;
  const people = await db`select id, role, name, email, unit from fretgone.special_assessment_person where ref=${ref} and active`;
  const mine = people.filter((p) => p.email?.toLowerCase() === from);
  const who = mine.find((p) => p.role === 'owner') ?? mine[0];
  const text = reply(body);
  if (!text) return null;
  if (who) await db`insert into fretgone.special_assessment_event (ref, person_id, kind, text) values (${ref}, ${who.id}, 'email', ${text})`;
  const label = who ? `${who.name || from}${who.unit ? `, ${who.unit},` : ''}` : `Someone at ${from}, who is not on your list of owners,`;
  const talker = people.find((p) => p.id === c.data.talk?.by);
  const taken = who && signed && !auto && talker?.email?.toLowerCase() !== from ? await toStarter(db, c, { sender: from, words: `${label} wrote:\n${text}` }, step) : null;
  if (taken) heard();
  for (const p of people.filter((x) => x.role === 'board' && x.email && x.email.toLowerCase() !== from && x.id !== taken)) await send(p.email, boardMail(c, p.id, 'An owner wrote back', [`${label} wrote:`, '', text, '', 'An email is not counted as a vote.'])).catch(() => {});
  if (who?.role === 'owner' && c.stage === 'voting' && /\b(approve|reject|vote|yes|no|agree|oppose|against|in favor)\b/i.test(text)) await send(from, ownerMail(c, who, 'The board has your message', ['Your message went to the board. An email is not counted as a vote.'], 'To vote, or to print your ballot, open your page:')).catch(() => {});
  return who ? who.role : 'stranger';
}

// ---- 时钟：每 10 分钟看一次；每件事先打记号再发，所以只发一次 ----
/** 把排队的信寄出去。网页和时钟都调它：先抢到再寄，不会寄两遍。until 是停手的时间。 @param {{ db: any, send: any, ref?: string | null, until?: number }} o */
export async function sendQueued({ db, send, ref = null, until = Infinity }) {
  let sent = 0;
  while (Date.now() < until) {
    const [q] = await db`update fretgone.special_assessment_mail set status='sending', at=now() where id = (
      select id from fretgone.special_assessment_mail where status='queued' and (${ref}::text is null or ref=${ref}) order by id limit 1 for update skip locked) returning id, email, subject, body`;
    if (!q) break;
    let status = 'sent';
    // 不知道对方服务器收没收的，不重发，页面上告诉董事去问一声。
    try { const r = await send(q.email, { subject: q.subject, body: q.body }); if (r === 'failed' || r === 'unsure') status = r; } catch { status = 'unsure'; }
    await db`update fretgone.special_assessment_mail set status=${status}, at=now() where id=${q.id}`;
    if (status === 'sent') sent++;
  }
  return sent;
}

export async function assessmentClock({ db, send, today, now = new Date(), step = /** @type {((due: { vid: string, id: number }) => Promise<unknown>) | undefined} */ (undefined) }) {
  const later = step && ((due) => void step(due).catch((e) => console.error('Special assessment step not run:', due.id, e.message)));
  await sendQueued({ db, send, until: Date.now() + 120_000 });
  await db`update fretgone.special_assessment_mail set status='unsure' where status='sending' and at < now() - interval '1 hour'`; // 寄到一半程序停了：不知道收没收到，不重发
  const cases = await db`select * from fretgone.special_assessment where stage in ('draft','voting','levied') and (updated_at > now() - interval '900 days' or data ->> 'loan' is not null)`;
  for (const c of cases) {
    try { await tick(c); } catch (e) { console.error('Special assessment clock failed:', c.ref, e.message); }
  }
  async function tick(c) {
    const d = c.data;
    const people = await db`select id, role, name, email, unit, home, weight::float as weight from fretgone.special_assessment_person where ref=${c.ref} and active order by created_at, id`;
    const board = people.filter((p) => p.role === 'board' && p.email);
    const owners = people.filter((p) => p.role === 'owner');
    const once = async (mark) => (await db`update fretgone.special_assessment set marks=array_append(marks, ${mark}) where ref=${c.ref} and not (${mark} = any(marks)) returning ref`).length > 0;
    const tellBoard = async (mark, subject, lines, answers = '') => {
      if (!await once(mark)) return;
      const taken = answers ? await toStarter(db, c, { mark, words: answers }, later) : null;
      for (const p of board) if (p.id !== taken) await send(p.email, boardMail(c, p.id, subject, lines)).catch(() => {});
    };
    const homes = homesOf(owners);
    const plan = planOf(c, homes.length);

    if (c.stage !== 'draft') {
      const stale = await db`select id from fretgone.special_assessment_letter where ref=${c.ref} and status='draft' and created_at < now() - interval '2 days'`;
      for (const l of stale) await tellBoard(`draft:${l.id}`, 'A letter to the owners is waiting for you', ['It was written but has not been approved yet.', '', `For: ${bare(d.project)}`]);
    }

    if (c.stage === 'voting' && d.meeting && !d.result) {
      const mins = (new Date(d.meeting.at).getTime() - now.getTime()) / 6e4;
      const key = d.meeting.at;
      const votes = await db`select home, yes, counted from fretgone.special_assessment_vote where ref=${c.ref}`;
      const real = votes.filter((v) => v.counted);
      const inYet = new Set(real.map((v) => v.home));
      const join = [`When: ${d.meeting.when}`, ...(d.meeting.url ? [`Join: ${d.meeting.url}`] : []), ...(d.meeting.phone ? [`By phone: ${d.meeting.phone}`] : [])];
      // 还没投票的户提醒一次：说清不投算什么。信已经发出去、票还没到手的才发。
      if (plan.mode !== 'board' && !plan.secret && mins > 24 * 60 && mins <= 5 * 24 * 60 && await once(`vote:${key}`)) {
        for (const p of owners) if (p.email && !inYet.has(p.home)) await send(p.email, ownerMail(c, p, 'Your home has not voted yet', [`The vote on ${topicOf(d)} closes at the meeting.`, '', ...thresholdLines(plan, voteHomes(c, homes)), '', ...join], d.online ? 'Vote on your page:' : 'Print your ballot, sign it and return it to the board:')).catch(() => {});
        await tellBoard(`count:${key}`, 'Who has not voted yet', [`${inYet.size} of ${homes.length} homes have voted.`, '', ...homes.filter((h) => !inYet.has(h.home)).slice(0, 60).map((h) => `- ${h.unit}`), '', 'We reminded those with an email. A word from a neighbor works better.']);
      }
      if (mins > 60 && mins <= 26 * 60 && await once(`m1:${key}`)) for (const p of people) if (p.email) await send(p.email, p.role === 'owner' ? ownerMail(c, p, 'The meeting is tomorrow', [`About: ${topicOf(d)}`, ...join]) : boardMail(c, p.id, 'The meeting is tomorrow', join)).catch(() => {});
      if (mins > -10 && mins <= 20 && await once(`m0:${key}`)) for (const p of people) if (p.email) await send(p.email, p.role === 'owner' ? ownerMail(c, p, 'The meeting starts soon', join) : boardMail(c, p.id, 'The meeting starts soon', join)).catch(() => {});
      const count = plan.mode === 'board' || plan.secret ? '' : countText(voteHomes(c, homes), tally(plan, voteHomes(c, homes), real));
      // 每户的票都到了：没有固定邮件，只叫发起人的对话接着走。
      if (count && homes.length && homes.every((h) => inYet.has(h.home))) await toStarter(db, c, { mark: `all:${key}`, words: count }, later);
      if (mins < -180) {
        const say = plan.mode === 'board' ? 'The meeting is over. Say on your page whether the board adopted it, and the letter to the owners is written for you.' : plan.elect ? 'The meeting is over. Enter each candidate’s votes on your page.' : plan.secret ? 'When your inspector has counted the ballots, enter the totals on your page.' : 'The meeting is over. Enter any paper ballots and votes from the meeting, then close the vote. The letter to the owners is written for you.';
        await tellBoard(`m2:${key}`, 'Close the vote', [say], [count, say].filter(Boolean).join('\n'));
      }
    }

    if (c.stage === 'levied' && d.dueOn) {
      const money = await db`select home, amount::float as amount from fretgone.special_assessment_money where ref=${c.ref}`;
      let open = 0;
      const late = [];
      for (const h of homes) {
        const rows = rowsOf(c, homes, h.home);
        const acc = homeAccount(rows, money.filter((m) => m.home === h.home).reduce((a, m) => a + m.amount, 0), today);
        open += acc.balance;
        const mailTo = owners.filter((p) => p.home === h.home && p.email);
        const plan1 = d.plans?.[h.home]; // 董事会同意了付款计划的，到计划的日子之前不催。
        if (plan1 && plan1.until >= today) continue;
        const soon = acc.lines.find((l) => l.open > 0 && l.due >= today && l.due <= addDays(today, 7));
        if (soon && d.leviedOn < soon.due && (!d.loan || soon.due === d.dueOn) && await once(`due:${h.home}:${soon.due}`)) for (const p of mailTo) await send(p.email, ownerMail(c, p, `Due ${human(soon.due)}: ${usd(soon.open)}`, [`${usd(soon.open)} of the special assessment for ${bare(d.project)} is due ${human(soon.due)}.`, ...payLine(d), '', 'If you cannot pay it by then, ask for a payment plan on your page before the date.'], 'Your account:')).catch(() => {});
        if (acc.overdue > 0) {
          late.push(h);
          if (addDays(acc.lateSince, 3) <= today && await once(`late:${h.home}:${acc.lateSince}`)) for (const p of mailTo) await send(p.email, ownerMail(c, p, `Past due: ${usd(acc.overdue)}`, [`Our records show ${usd(acc.overdue)} unpaid on the special assessment for ${bare(d.project)}. It was due ${human(acc.lateSince)}.`, ...payLine(d), '', `Please pay it, or ask for a payment plan on your page, by ${human(addDays(today, 14))}. After that the board may add the late charges, collection costs and lien that our governing documents and state law allow.`, '', 'If you have already paid, say so on your page and the board will check.'], 'Your account:')).catch(() => {});
        }
      }
      // 只说最近过期的那一期：第三十个月才有人漏交时，不把前面二十九期各报一遍。
      const due = schedule(1, d.loan?.months || d.installments || 1, d.dueOn).map((r) => r.due).filter((x) => today >= addDays(x, 4)).at(-1);
      if (due && late.length) await tellBoard(`late:${due}`, `${late.length} ${late.length === 1 ? 'home is' : 'homes are'} past due`, [...late.slice(0, 60).map((h) => `- ${h.unit}`), '', 'We wrote to those with an email. If a payment came in, record it on your page.'], [`${late.length} ${late.length === 1 ? 'home is' : 'homes are'} past due`, ...late.slice(0, 60).map((h) => `- ${h.unit}`)].join('\n'));
      if (open === 0 && homes.length) await tellBoard('paid', 'Every home has paid', ['The special assessment is fully collected.', '', 'When the work is done, enter what it cost and we tell the owners where the money went.'], 'Every home has paid. The special assessment is fully collected.');
    }
  }
}

