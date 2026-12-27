import { createHash, randomBytes } from 'node:crypto';
import { mailDates } from './dates.mjs';
import { OAuth2Client } from 'google-auth-library';
import postgres from 'postgres';
import { storeSettlementMail } from './settlement.mjs';
import { addDays as fineAddDays, badDateReply, buildFineDisputeEmail, directSentAck as fineDirectSentAck, parseDirectFineLetter, parseDirectFineSubject, doneReply as fineDoneReply, fineDisputeReference, fineToday, followUpEmail, hearingAck, hearingReminder, parseFineDisputeBody, parseFineDisputeSubject, parseFineReply, sentAck as fineSentAck } from './fine-dispute.mjs';
import { fineRule } from './fine-dispute-states.mjs';
import { loadSignedForms } from './signed-forms.mjs';
import { handleSpecialMeetingMail, specialMeetingClock, specialMeetingReference } from './special-meeting.mjs';
import { handleInjunctiveMail, injunctiveReference } from './injunctive-relief.mjs';
import { bindingReference, handleBindingMail } from './binding-order.mjs';
import { accountDisputeClock, accountDisputeReference, handleAccountDisputeMail } from './account-dispute.mjs';
import { alertClock, consentReference, handleConsentReply  } from './ai-call.mjs';
import { evClock, evReference, handleEvMail } from './ev-charger.mjs';
import { handleRepairMail, repairClock, repairReference } from './repair.mjs';
import { dropoffClock } from './dropoff.mjs';
import { alertUrgent, collectEmail, dailyReview } from './intake.mjs';
import { featureRequestClock, featureRequestReference } from './feature-pipeline.mjs';
import { handleLienMail, lienClock, lienReference } from './contest-lien.mjs';
import { handlePresuitMail, presuitClock, presuitReference } from './presuit-offer.mjs';
import { handleRecordsReplyMail, recordsReplyClock, recordsReplyReference } from './records-reply.mjs';
import { handlePublicRecordsMail, publicRecordsClock, publicRecordsReference } from './public-records.mjs';
import { handleHazardMail, hazardClock, hazardReference } from './report-hazard.mjs';
import { courtDateClock, courtDateReference, handleCourtDateMail, storedBody } from './court-date.mjs';
import { claimReference, handleClaimConfirm } from './claim-confirm.mjs';
import { forwardHandReply, handLetterReference, handleHandLetterMail } from './hand-letter.mjs';
import { handleMeetingYesMail, meetingYesReference } from './meeting-yes.mjs';
import { handleBounce } from './bounce.mjs';
import { autoReplyHeader, escalationClock, escalationReference, handleEscalationMail } from './escalation.mjs';
import { signedBySender } from './binding.mjs';
import { askDueStep, retryDueSteps } from './due-step-call.mjs';
import { groupClock, groupReference, handleGroupMail } from './group-tally.mjs';
import { assessmentClock, assessmentReference, handleAssessmentMail } from './special-assessment.mjs';
import { handleViolationMail, violationClock, violationReference } from './violation-case.mjs';
import { consentClock, boardConsentReference, handleConsentMail } from './board-consent.mjs';
import { handleSurveyMail, sendSurveyMail, surveyClock, surveyReference } from './owner-survey.mjs';
import { handleWhoMail, whoClock, whoReference } from './who-handles.mjs';
import { answerIfSilent, automated } from './unanswered-mail.mjs';
import { fineReplyBack, heardEmail, heardFrom, replyBack } from './reply-back.mjs';
import { followUpCallResultClock, followUpClock, followUpReference, handleFollowUpMail, placeFollowUpCall } from './follow-up.mjs';
import { consentReminderClock, consentToOwnerClock, emergencyClock, phoneOutcomeClock, handleEmergencyPlanMail, processBoardForms, handleEmergencyReportMail, planReference, reportReference, openReport, askOthers, forwardToVendor, forwardToOwner, sendVerify, photosOn, loadPhotos } from './emergency-repair.mjs';
import { confirmVerify, emergencyMail, processEmergencyInbox, stripSignature, takeEmergency } from './emergency-intake.mjs';
import { sendOwnerText } from './ai-call.mjs';
import { emailAiClock, releaseEmailAi } from './email-ai.mjs';
import { formAttachments } from './hand-forms.mjs';
import { correctionClock } from './corrections.mjs';
import { filingWatchClock } from './filing-watch.mjs';
import { reminderClock } from './reminder.mjs';
import { handleInviteMail, inviteReference } from './invite.mjs';
import { ownWords } from './reply-steps.mjs';
import { earlierMail, outboxClock } from './outbox.mjs';
import { handlePhoneCallMail, phoneCallClock, phoneReference } from './phone-call.mjs';
import { memoryClock } from './memory.mjs';
import { refreshProductNotes } from './brain.mjs';
import { communityFor } from './intake.mjs';
import { badDateEmail, buildCaliforniaPacket, caseDeadlines, californiaToday, courtRecordsReference, filingEmail, finalNoticeEmail, gotThemEmail, isCaliforniaCourtRecords, parseCaseReply, parseCourtRecordsBody, sentAckEmail } from './court-records.mjs';
import { sendFinancialReportViaGmailApi, sendIdrReplyViaGmailApi } from './gmail-send.mjs';
import { filingAttachments } from './court-forms.mjs';
import { buildIdrReply, isIdrRequest } from './reply.mjs';
import { pickSenderName, validateSenderName } from './sender-names.mjs';
import { buildBoardReviewReply, classifyAttachment, detectState, isBoardReviewRequest } from './board-review.mjs';
import { replyText, tag, certifyRequestEmail, meetingDirectors, meetingReference, mimeWithPdf, openingEmail, outcomeOf, papersEmail, parseCertify, parseMeetingTime, parseVote, parseWillingness, resultEmail, willingnessAck } from './board-meeting.mjs';
import { discussionMessage, discussionReference, homeownerContributions, isDiscussionRequest, summarizeDiscussion } from './financial-discussion.mjs';
import { readDocument } from './read-document.mjs';
import { everyHomeUrl } from './every-home-link.mjs';
import { noteReceived, receivedClock, recordsTag } from './received-records.mjs';
import {
  analyzeFinancialText,
  collectAttachmentParts,
  extractFinancialAttachment,
  parseAddressList,
  parseMailboxAddress,
  MAX_ATTACHMENTS_PER_MESSAGE,
} from './financial-records.mjs';

// 回信接回网页对话时带上 From 信头，好写明是谁写的。
const relayFrom = (h) => (db, mail) => replyBack(db, { ...mail, from: h.get('from') });

const required = (name) => { const v = process.env[name]?.trim(); if (!v) throw new Error(`Missing ${name}`); return v; };
const mailbox = (process.env.GOOGLE_GMAIL_WATCHED_ADDRESS || 'contact@fretgone.com').trim().toLowerCase();
const oauth = new OAuth2Client(required('GOOGLE_GMAIL_CLIENT_ID'), required('GOOGLE_GMAIL_CLIENT_SECRET'));
oauth.setCredentials({ refresh_token: required('GOOGLE_GMAIL_REFRESH_TOKEN') });
const sql = postgres(required('POSTGRES_URL'), { max: 1, idle_timeout: 0 });
let replyEnabled = true;
try {
  // Read-only check. If the additive migration was not applied, disable
  // auto-replies rather than exiting and stopping receipt ingestion.
  await sql`select sender_name from fretgone.gmail_idr_auto_reply limit 0`;
} catch (error) {
  // 42P01 = undefined_table, 42703 = undefined_column.
  if (error?.code === '42P01' || error?.code === '42703') {
    replyEnabled = false;
    console.warn(
      'IDR auto-reply disabled: fretgone.gmail_idr_auto_reply.sender_name is missing; apply lib/db/migrations/manual/fretgone-gmail-idr-sender-name.sql and restart. Receipts will still be ingested',
    );
  } else {
    // Transient connection errors keep the existing retry loop alive.
    console.warn(
      'Could not verify the IDR sender_name migration at startup; auto-reply remains enabled:',
      error instanceof Error ? error.message : String(error),
    );
  }
}
// 收回来的材料先读一遍（received-records.mjs）。表没建或没有模型钥匙就不读，收信照常。
let receivedEnabled = Boolean(process.env.AI_GATEWAY_API_KEY?.trim());
if (receivedEnabled) {
  try {
    await sql`select id from fretgone.received_file limit 0`;
    await sql`select gmail_message_id from fretgone.received_report limit 0`;
  } catch {
    receivedEnabled = false;
    console.error('Reading received records is off: apply lib/db/migrations/manual/fretgone-received-records.sql and restart');
  }
} else console.error('Reading received records is off: AI_GATEWAY_API_KEY is missing');
const financialAnalysisEnabled = process.env.FRETGONE_FINANCIAL_ANALYSIS_ENABLED === '1' && Boolean(process.env.AI_GATEWAY_API_KEY?.trim());
let stopping = false;
let settlementEnabled = true;
try {
  await sql`select id from fretgone.settlement_case limit 0`;
  await sql`select gmail_message_id from fretgone.settlement_mail limit 0`;
  await sql`select id from fretgone.settlement_evidence limit 0`;
} catch (error) {
  if (error?.code !== '42P01' && error?.code !== '3F000') throw error;
  settlementEnabled = false;
  console.warn('Settlement migration missing; apply it and restart the poller before enabling settlement intake');
}
let discussionEnabled = true;
try {
  await sql`select id from fretgone.financial_discussion limit 0`;
  await sql`select gmail_message_id from fretgone.financial_discussion_message limit 0`;
  await sql`select id from fretgone.financial_discussion_summary limit 0`;
  await sql`select summary_id from fretgone.financial_discussion_delivery limit 0`;
} catch {
  discussionEnabled = false;
  console.warn('Financial discussion storage unavailable; existing mail processing continues');
}
let boardReviewEnabled = true;
try {
  await sql`select gmail_message_id from fretgone.board_review limit 0`;
} catch {
  boardReviewEnabled = false;
  console.warn('Board review storage unavailable; existing mail processing continues');
}
// 每次上线主机发 SIGTERM，等 vercel.json 的 terminationGracePeriodSeconds 那么久才强杀：正在写的邮件回答让它写完寄出；
// 快到点还没写完，放回去让新实例马上接。
const GRACE_SECONDS = 600;
let emailAiRun = Promise.resolve();
for (const signal of ['SIGTERM', 'SIGINT']) process.on(signal, () => {
  if (stopping) return;
  stopping = true;
  setTimeout(() => void releaseEmailAi(sql).catch(e => console.error('email answers not released:', e.message)).finally(() => process.exit(0)), (GRACE_SECONDS - 30) * 1000).unref();
});

const dialIn = (e164, pin) => {
  if (!e164 || !pin) return null;
  const d = String(e164).replace(/\D/g, '');
  const n = d.length === 11 && d.startsWith('1') ? `(${d.slice(1, 4)}) ${d.slice(4, 7)}-${d.slice(7)}` : e164;
  return `${n}, PIN ${String(pin).replace(/(\d{3})(?=\d)/g, '$1 ')}#`;
};

// Explicit one-shot fixture execution in the deployed environment, where the
// production Gmail credential is available. A database claim prevents a
// daemon restart from importing the same fixture repeatedly.
const fixtureRun = process.env.FRETGONE_DISCUSSION_FIXTURE_RUN?.trim();
if (discussionEnabled && fixtureRun && /^[a-z0-9-]{8,64}$/.test(fixtureRun)) {
  const claimed = await sql`insert into fretgone.financial_discussion_fixture_runs (run_id,status)
    values (${fixtureRun},'running') on conflict do nothing returning run_id`;
  if (claimed.length) {
    try {
      await import('./import-discussion-fixture.mjs');
      await sql`update fretgone.financial_discussion_fixture_runs set status='imported',updated_at=now() where run_id=${fixtureRun}`;
    } catch (error) {
      await sql`update fretgone.financial_discussion_fixture_runs set status='failed',updated_at=now() where run_id=${fixtureRun}`;
      console.error('Discussion fixture import failed:', error instanceof Error ? error.message : String(error));
    }
  }
}

async function accessToken() {
  const { token } = await oauth.getAccessToken();
  if (!token) throw new Error('Gmail access token unavailable');
  return token;
}
async function api(path) {
  const token = await accessToken();
  const response = await fetch(`https://gmail.googleapis.com/gmail/v1/users/me${path}`, { headers: { authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(30000) });
  if (!response.ok) { const e = new Error(`Gmail API ${response.status}`); e.status = response.status; throw e; }
  return response.json();
}
const decode = (v) => Buffer.from(v || '', 'base64url').toString('utf8');
async function bodyOf(part, messageId) {
  if (!part || part.filename) return '';
  const children = part.parts || [];
  const plain = children.filter(p => p.mimeType?.toLowerCase() === 'text/plain');
  const selected = plain.length ? plain : children;
  if (selected.length) return (await Promise.all(selected.map(p => bodyOf(p, messageId)))).filter(Boolean).join('\n');
  let data = part.body?.data;
  if (!data && part.body?.attachmentId && part.mimeType?.toLowerCase().startsWith('text/')) {
    data = (await api(`/messages/${encodeURIComponent(messageId)}/attachments/${encodeURIComponent(part.body.attachmentId)}`)).data;
  }
  const text = decode(data);
  return part.mimeType?.toLowerCase() === 'text/html' ? text.replace(/<style[\s\S]*?<\/style>/gi,' ').replace(/<script[\s\S]*?<\/script>/gi,' ').replace(/<[^>]*>/g,' ').replace(/&nbsp;/gi,' ').replace(/&amp;/gi,'&').trim() : text;
}

function headerMap(message) {
  return new Map((message.payload?.headers || []).map((item) => [String(item.name || '').toLowerCase(), String(item.value || '')]));
}

/** 有人交来了要过的材料：登记下来，读在收信事务外面做。放进单独的保存点，出错只丢这一步，不连累整轮收信。 */
async function noteReceivedMail(db, m, h, body) {
  const thread = async () => Promise.all(((await api(`/threads/${encodeURIComponent(m.threadId)}?format=full`)).messages || []).map(async (item) => ({ ...item, bodyText: await bodyOf(item.payload, item.id) })));
  await db.savepoint((sp) => noteReceived({ db: sp, message: m, subject: h.get('subject') || '', body, sender: parseMailboxAddress(h.get('from')), to: h.get('to'), cc: h.get('cc'), mailbox, thread, today: fineToday() }))
    .catch(e => console.error('Received records not noted:', e.message));
}

// 发起人从自己邮箱发出的会议邮件（抄送 contact@）。邮件本身就证明了发起人身份，
// 所以直接按确认处理：写入会议后调用网站确认接口，生成 Meet 链接并给每位董事发通知。
async function scheduleMeetingFromEmail(db, id, sender, addresses, body) {
  const directors = meetingDirectors(sender, addresses, mailbox);
  const when = parseMeetingTime(body);
  const ms = when ? when.at.getTime() - Date.now() : NaN;
  let problem = null;
  if (directors.length < 2) problem = 'Please put the other directors in the To line, keep contact@fretgone.com in Cc, and send it again.';
  else if (directors.length > 15) problem = 'This works for boards of up to 15 directors.';
  else if (!when) problem = 'Please keep a line like "Meeting time: 2026-12-20 7:00 PM America/Los_Angeles" in the email and send it again.';
  else if (!(ms >= 4 * 864e5 && ms <= 60 * 864e5)) problem = 'Please pick a meeting time at least 4 days from now, so every director gets proper notice, and send it again.';
  const [recent] = await db`select count(*)::int as n from fretgone.board_meeting where initiator_email=${sender} and created_at > now() - interval '1 day'`;
  if (!problem && recent.n >= 2) return;
  await db`insert into fretgone.funnel_event (flow, step, ref, detail) values ('board_meeting', ${problem ? 'email_problem' : 'email_received'}, ${id}, ${problem})`.catch(() => {});
  if (problem) {
    const [seen] = await db`select 1 from fretgone.board_meeting where id=${id}`;
    if (seen) return;
    await sendFinancialReportViaGmailApi({ mailbox, recipient: sender, subject: 'Your board meeting was not scheduled yet', body: problem }, { accessToken, request: fetch }).catch(() => {});
    return;
  }
  const key = randomBytes(32).toString('base64url');
  const hash = (v) => createHash('sha256').update(v).digest('hex');
  // db 已是 tick 的事务（没有 begin，连接池只有 1 个）；直接写入，确认接口等事务提交后再调。
  const [row] = await db`insert into fretgone.board_meeting (id, initiator_email, meeting_at, tz, verify_hash)
      values (${id}, ${sender}, ${when.at}, ${when.tz}, ${hash(key)}) on conflict (id) do nothing returning id`;
  if (!row) return;
  for (const email of directors) await db`insert into fretgone.board_meeting_member (meeting_id, email, token_hash) values (${id}, ${email}, ${hash(randomBytes(16).toString('hex'))})`;
  pendingMeetingConfirms.push({ id, key });
}

const pendingMeetingConfirms = [];
async function confirmPendingMeetings() {
  const base = (process.env.AMENDMENT_BASE_URL || 'https://fretgone.com').replace(/\/$/, '');
  for (const { id, key } of pendingMeetingConfirms.splice(0)) {
  const res = await fetch(`${base}/api/fretgone/board-meeting/confirm`, { method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ id, key }), signal: AbortSignal.timeout(60_000) }).catch(() => null);
  console.log(`Board meeting ${id} scheduled from email: ${res?.status ?? 'no response'}`);
  }
}

// ---- 全程邮件引导的董事会会议（jimmy 2026-12-09）：意愿、投票、秘书确认都靠回信，最后邮件附 PDF ----
const meetingBase = () => (process.env.AMENDMENT_BASE_URL || 'https://fretgone.com').replace(/\/$/, '');
const sendPlain = (recipient, mail, attachments) => sendFinancialReportViaGmailApi({ mailbox, recipient, subject: mailDates(mail.subject), body: mailDates(mail.body), senderName: mail.senderName, html: mail.html, attachments, cc: mail.cc, alsoTo: mail.alsoTo, reply: mail.reply }, { accessToken, request: fetch });
// 发件表寄出的跟进：之前有同一件事的邮件就接在那一串里。找不到或读不了照新信寄。
const sendFollowUp = async (to, mail) => sendPlain(to, { ...mail, ...(await earlierMail(api, to, mail.subject).catch(() => null)) });
// 紧急维修：打电话 / 发短信来的业主没有邮箱，同样的通知改成短信（标题 + 正文前几行）。
const sendAny = (to, mail) => String(to).startsWith('+')
  ? sendOwnerText(to, [mail.subject.replace(/\s*\[FG-[^\]]+\]/g, ''), ...mail.body.split('\n').filter(l => l.trim() && !/^(FretGone|Reply here)/.test(l))].join('\n').slice(0, 320))
  : sendPlain(to, mail, mail.attachments);
const pendingCertify = [];

async function meetingMembers(db, id) {
  return db`select email, name, willing_signer, willing_secretary, vote, manager_choice, signed_name from fretgone.board_meeting_member where meeting_id=${id} order by email`;
}

/** 决议一通过（回信投票或电话里口头投票都算）：只发一次结果邮件和秘书确认请求。 */
async function announceIfPassed(db, id) {
  const [m] = await db`select result_mail_at from fretgone.board_meeting where id=${id}`;
  if (!m || m.result_mail_at) return;
  let members = await meetingMembers(db, id);
  const o = outcomeOf(members);
  if (!o.passed) return;
  if (!o.secretary) {
    const first = members.find((x) => x.vote === 'yes');
    await db`update fretgone.board_meeting_member set willing_secretary=true where meeting_id=${id} and email=${first.email}`;
    members = await meetingMembers(db, id);
  }
  const [claimed] = await db`update fretgone.board_meeting set result_mail_at=now() where id=${id} and result_mail_at is null returning id`;
  if (!claimed) return;
  const sec = outcomeOf(members).secretary;
  for (const x of members) await sendPlain(x.email, resultEmail(id, members)).catch(() => {});
  await sendPlain(sec.email, certifyRequestEmail(id, sec)).catch(() => {});
}

/** 已有会议的董事回信：返回 true 表示已处理（不再当作新会议邮件）。 */
async function handleMeetingReply(db, id, sender, from, body) {
  const [m] = await db`select id, meeting_at, status, package_key, result_mail_at from fretgone.board_meeting where id=${id}`;
  if (!m) return false;
  const [me] = await db`select email from fretgone.board_meeting_member where meeting_id=${id} and email=${sender}`;
  if (!me || m.status !== 'scheduled') return true;
  const t = Date.now() - new Date(m.meeting_at).getTime();
  const phase = t < -10 * 6e4 ? 'before' : t > 3 * 36e5 ? 'closed' : 'open';
  const step = (s, detail) => db`insert into fretgone.funnel_event (flow, step, ref, detail) values ('board_meeting', ${s}, ${id}, ${detail ?? null})`.catch(() => {});
  const vote = phase === 'open' ? parseVote(body) : null;
  if (vote) {
    await db`update fretgone.board_meeting_member set vote=${vote.vote}, manager_choice=${vote.managerChoice}, voted_at=now() where meeting_id=${id} and email=${sender}`;
    await step('vote_reply', vote.vote);
    await announceIfPassed(db, id);
    return true;
  }
  const cert = m.result_mail_at && !m.package_key ? parseCertify(body, from) : null;
  if (cert) {
    const members = await meetingMembers(db, id);
    if (outcomeOf(members).secretary?.email === sender) {
      await step('certify_reply');
      pendingCertify.push({ id, sender, name: cert.name });
    }
    return true;
  }
  if (phase === 'before') {
    const w = parseWillingness(body, from);
    if (w.said || w.name) {
      if (w.name) await db`update fretgone.board_meeting_member set name=${w.name} where meeting_id=${id} and email=${sender}`;
      if (w.said) await db`update fretgone.board_meeting_member set willing_signer=${w.signer}, willing_secretary=${w.secretary} where meeting_id=${id} and email=${sender}`;
      await step('willingness_reply');
      await sendPlain(sender, { subject: `We noted your reply ${tag(id)}`, body: willingnessAck(w.name, w) }).catch(() => {});
    }
  }
  return true;
}

/** 事务提交后：秘书确认 → 调网站生成文件 → 邮件把 PDF 发给每位董事。 */
async function finishCertified() {
  for (const { id, sender, name } of pendingCertify.splice(0)) {
    const token = randomBytes(24).toString('base64url');
    await sql`update fretgone.board_meeting_member set token_hash=${createHash('sha256').update(token).digest('hex')} where meeting_id=${id} and email=${sender}`;
    const res = await fetch(`${meetingBase()}/api/fretgone/board-meeting/member`, { method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ token, action: 'sign', name, agree: true }), signal: AbortSignal.timeout(60_000) }).catch(() => null);
    const [m] = await sql`select package_key, papers_mail_at from fretgone.board_meeting where id=${id}`;
    console.log(`Board meeting ${id} certified by email: ${res?.status ?? 'no response'}`);
    if (!m?.package_key || m.papers_mail_at) continue;
    const pdf = await fetch(`${meetingBase()}/api/fretgone/bank-access/${m.package_key}/pdf`, { signal: AbortSignal.timeout(60_000) }).then((r) => (r.ok ? r.arrayBuffer() : null)).catch(() => null);
    if (!pdf) continue;
    await sql`update fretgone.board_meeting set papers_mail_at=now() where id=${id}`;
    const members = await meetingMembers(sql, id);
    const mail = papersEmail(id, members);
    const token2 = await accessToken();
    for (const x of members) {
      const raw = mimeWithPdf({ from: `FretGone <${mailbox}>`, to: x.email, subject: mail.subject, body: mail.body, pdf, filename: 'bank-papers.pdf' });
      await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', { method: 'POST',
        headers: { authorization: `Bearer ${token2}`, 'content-type': 'application/json' }, body: JSON.stringify({ raw }) }).catch(() => {});
    }
    await sql`insert into fretgone.funnel_event (flow, step, ref) values ('board_meeting', 'papers_emailed', ${id})`.catch(() => {});
  }
}

/** 加州记录个案到期：10 个工作日过了发最后通知；最后通知 10 天过了发起诉材料。先改状态再发，绝不重复发。 */
let lastCourtClock = 0;
async function courtRecordsClock() {
  if (Date.now() - lastCourtClock < 600_000) return;
  lastCourtClock = Date.now();
  const today = californiaToday();
  const finalDue = new Date(Date.parse(`${today}T00:00:00Z`) + 10 * 864e5).toISOString().slice(0, 10);
  const late = await sql`update fretgone.court_records_case set stage='final_sent', final_sent_on=${today}, final_due=${finalDue}, updated_at=now()
    where stage='waiting' and due10 < ${today} returning reference, owner_email, hoa_name, records, to_char(request_sent_on,'YYYY-MM-DD') as request_sent_on, to_char(due10,'YYYY-MM-DD') as due10, to_char(final_sent_on,'YYYY-MM-DD') as final_sent_on, to_char(final_due,'YYYY-MM-DD') as final_due`;
  for (const c of late) await sendPlain(c.owner_email, finalNoticeEmail(c.reference, c, today, everyHomeUrl(`CR:${c.reference}`))).catch(e => console.error('Final notice email failed:', c.reference, e.message));
  const file = await sql`update fretgone.court_records_case set stage='filing_sent', updated_at=now()
    where stage='final_sent' and final_due < ${today} returning reference, owner_email, hoa_name, records, to_char(request_sent_on,'YYYY-MM-DD') as request_sent_on, to_char(due10,'YYYY-MM-DD') as due10, to_char(final_sent_on,'YYYY-MM-DD') as final_sent_on, to_char(final_due,'YYYY-MM-DD') as final_due`;
  for (const c of file) {
    // 预填好的法院表格随信附上；填表出错就照旧只发文字版，不耽误业主。
    const files = await filingAttachments(c).catch(e => { console.error('Filing forms failed:', c.reference, e.message); return []; });
    await sendPlain(c.owner_email, filingEmail(c.reference, c, files.map(f => f.filename)), files).catch(e => console.error('Filing email failed:', c.reference, e.message));
  }
}

/** 罚款异议个案到期：董事会到期没回音发跟进信；听证前一天发清单。先改状态再发，绝不重复发。 */
let lastFineClock = 0;
async function fineDisputeClock() {
  if (Date.now() - lastFineClock < 600_000) return;
  lastFineClock = Date.now();
  const today = fineToday();
  const tomorrow = fineAddDays(today, 1);
  const cols = sql`reference, owner_email, owner_name, state, kind, hoa_name, fines, to_char(letter_sent_on,'YYYY-MM-DD') as letter_sent_on, to_char(follow_due,'YYYY-MM-DD') as follow_due, to_char(hearing_on,'YYYY-MM-DD') as hearing_on`;
  const late = await sql`update fretgone.fine_dispute_case set stage='followup_sent', updated_at=now()
    where stage='waiting' and follow_due < ${today} returning ${cols}`;
  for (const c of late) {
    // 对方回过信的不说“没答复”：AI 接手了的不发，没接手的发如实的一封（reply-back.mjs）。
    const got = await heardFrom(sql, { reference: c.reference, code: 'FN', owner: c.owner_email }).catch(e => (console.error('Reply check failed:', c.reference, e.message), null));
    if (got?.ai) continue;
    await sendPlain(c.owner_email, got ? heardEmail('FN', c.reference, c.letter_sent_on, got.on) : followUpEmail(c.reference, c)).catch(e => console.error('Fine follow-up email failed:', c.reference, e.message));
    await sql`insert into fretgone.funnel_event (flow, step, ref) values ('fine_dispute', 'followup_emailed', ${c.reference})`.catch(() => {});
  }
  const soon = await sql`update fretgone.fine_dispute_case set stage='reminded', updated_at=now()
    where stage='hearing' and hearing_on <= ${tomorrow} and hearing_on >= ${today} returning ${cols}`;
  for (const c of soon) {
    await sendPlain(c.owner_email, hearingReminder(c.reference, c)).catch(e => console.error('Fine hearing reminder failed:', c.reference, e.message));
    await sql`insert into fretgone.funnel_event (flow, step, ref) values ('fine_dispute', 'hearing_reminded', ${c.reference})`.catch(() => {});
  }
}

/** 升级接力的时钟：每 10 分钟看一次到期的个案。 */
let lastEscalationClock = 0;
async function escalationClockTick() {
  if (Date.now() - lastEscalationClock < 600_000) return;
  lastEscalationClock = Date.now();
  await courtDateClock({ db: sql, send: sendPlain, today: fineToday() }).catch(e => console.error('Court date clock failed:', e.message));
  await lienClock({ db: sql, send: sendPlain, today: fineToday() }).catch(e => console.error('Lien clock failed:', e.message));
  await presuitClock({ db: sql, send: sendPlain, today: fineToday() }).catch(e => console.error('Presuit clock failed:', e.message));
  await publicRecordsClock({ db: sql, send: sendPlain, today: fineToday() }).catch(e => console.error('Public records clock failed:', e.message));
  await recordsReplyClock({ db: sql, send: sendPlain, today: fineToday() }).catch(e => console.error('Records reply clock failed:', e.message));
  await hazardClock({ db: sql, send: sendPlain, today: fineToday() }).catch(e => console.error('Hazard clock failed:', e.message));
  await escalationClock({ db: sql, send: sendPlain, today: fineToday(), step: askDueStep });
  await groupClock({ db: sql, send: sendPlain, today: fineToday(), step: askDueStep }).catch(e => console.error('Group clock failed:', e.message));
  await violationClock({ db: sql, send: sendPlain, today: fineToday() }).catch(e => console.error('Violation clock failed:', e.message));
  await assessmentClock({ db: sql, send: sendPlain, today: fineToday(), step: askDueStep }).catch(e => console.error('Special assessment clock failed:', e.message));
  await consentClock({ db: sql, send: sendPlain, step: (due) => void askDueStep(due).catch(e => console.error('Consent step not run:', due.id, e.message)) }).catch(e => console.error('Board consent clock failed:', e.message));
  await surveyClock({ db: sql, send: sendPlain, step: askDueStep }).catch(e => console.error('Owner survey clock failed:', e.message));
  await whoClock({ db: sql, send: sendPlain, step: askDueStep }).catch(e => console.error('Who handles clock failed:', e.message));
}

/** 2026-12-10 三项新流程的时钟：请愿和账户每 10 分钟看一次，紧急报修每分钟看一次。 */
// 不让主循环等它（模型可能要一分钟，紧急报修不能排在后面）。
let lastCaseClock = 0, lastEmergencyClock = 0;
async function redditFeatureClocks() {
  if (Date.now() - lastEmergencyClock >= 60_000) {
    lastEmergencyClock = Date.now();
    await emergencyClock({ sql, sendPlain: sendAny }).catch(e => console.error('Emergency clock failed:', e.message));
    await consentReminderClock({ sql, sendPlain }).catch(e => console.error('Consent reminder clock failed:', e.message));
    await consentToOwnerClock({ sql, sendPlain }).catch(e => console.error('Consent copy clock failed:', e.message));
  }
  // 电话里接下的单：每轮都查（15 秒一轮），业主越早知道越好。
  await phoneOutcomeClock({ sql, sendPlain: sendAny }).catch(e => console.error('Phone outcome clock failed:', e.message));
  await processEmergencyInbox({
    sql,
    open: (ref, r, sender, opts) => openReport(ref, r, sender, { db: sql, sendPlain: sendAny, ...opts }),
    toOwner: (ref, text) => forwardToOwner(ref, text, { db: sql, sendPlain: sendAny }),
    verify: (id) => sendVerify(id, { db: sql, sendPlain: sendAny }),
    askOthers: (ref, n) => askOthers(ref, n, { db: sql, sendPlain: sendAny }),
    forward: (sender, text) => forwardToVendor(sender, text, { db: sql, sendPlain: sendAny }),
    tellTeam: (m) => sendPlain(mailbox, { subject: `Emergency we could not match (${m.channel})`, body: `From: ${m.sender}\n\n${m.text}` }),
  }).catch(e => console.error('Emergency inbox failed:', e.message));
  // 短信发出两分钟没回：打电话。
  await alertClock({ sql }).catch(e => console.error('Alert clock failed:', e.message));
  await phoneCallClock({ sql, send: sendPlain, step: (due) => void askDueStep(due).catch(e => console.error('Phone result step not run:', due.id, e.message)) }).catch(e => console.error('Phone call clock failed:', e.message));
  await followUpCallResultClock({ sql, sendPlain, today: fineToday(), step: (due) => void askDueStep(due).catch(e => console.error('Call result step not run:', due.id, e.message)) }).catch(e => console.error('Follow-up result clock failed:', e.message));
  // 总收件口：邮件抄进来 → 紧急的立刻告诉我们 → 每天大模型通读一遍。
  const intakeKey = process.env.AI_GATEWAY_API_KEY?.trim();
  await collectEmail(sql)
    .then(() => alertUrgent(sql, { onEmergency: (m) => sendPlain(mailbox, { subject: `Urgent message from ${m.channel}`, body: m.body }) }))
    .then(() => dailyReview(sql, { apiKey: intakeKey }))
    .catch(e => console.error('Intake failed:', e.message));
  if (Date.now() - lastCaseClock < 600_000) return;
  lastCaseClock = Date.now();
  await specialMeetingClock({ sql, sendPlain, step: (due) => void askDueStep(due).catch(e => console.error('Special meeting step not run:', due.id, e.message)) }).catch(e => console.error('Special meeting clock failed:', e.message));
  await accountDisputeClock({ sql, sendPlain, heard: heardFrom, heardMail: heardEmail }).catch(e => console.error('Account dispute clock failed:', e.message));
  await evClock({ sql, sendPlain }).catch(e => console.error('EV charger clock failed:', e.message));
  await repairClock({ sql, sendPlain }).catch(e => console.error('Repair clock failed:', e.message));
  await featureRequestClock({ sql }).catch(e => console.error('Feature request clock failed:', e.message));
  await dropoffClock({ sql }).catch(e => console.error('Drop-off clock failed:', e.message));
  await reminderClock({ sql, today: fineToday() }).catch(e => console.error('Reminder clock failed:', e.message));
  await filingWatchClock({ sql, today: fineToday() }).catch(e => console.error('Filing watch clock failed:', e.message));
  await followUpClock({ sql, sendPlain, today: fineToday(), call: (c) => placeFollowUpCall(sql, c) }).catch(e => console.error('Follow-up clock failed:', e.message));
}

/** 会议开始前 10 分钟：给每位董事发"会议开始，请回信投票"。 */
let lastClock = 0;
async function meetingClock() {
  if (Date.now() - lastClock < 60_000) return;
  lastClock = Date.now();
  const due = await sql`update fretgone.board_meeting set opened_mail_at=now() where status='scheduled' and opened_mail_at is null
    and meeting_at - interval '10 minutes' <= now() and meeting_at + interval '3 hours' > now() returning id, view_key, meet_url, meet_phone, meet_pin`;
  const base = (process.env.AMENDMENT_BASE_URL || 'https://fretgone.com').replace(/\/$/, '');
  for (const { id, view_key, meet_url, meet_phone, meet_pin } of due) {
    const members = await meetingMembers(sql, id);
    const page = view_key ? `${base}/board-meeting/s/${view_key}` : null;
    for (const x of members) await sendPlain(x.email, openingEmail(id, members, page, { url: meet_url, dial: dialIn(meet_phone, meet_pin) })).catch(() => {});
    await sql`insert into fretgone.funnel_event (flow, step, ref) values ('board_meeting', 'opening_emailed', ${id})`.catch(() => {});
  }
  // 到点：让电话主持人拨进会议（只拨一次）。
  const ring = await sql`update fretgone.board_meeting set voice_started_at=now() where status='scheduled' and voice_started_at is null
    and meet_phone is not null and meeting_at <= now() and meeting_at + interval '30 minutes' > now() returning id`;
  for (const { id } of ring) {
    await fetch(`${base}/api/fretgone/board-meeting/voice/start`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id }) })
      .then((r) => sql`insert into fretgone.funnel_event (flow, step, ref, detail) values ('board_meeting', 'voice_started', ${id}, ${String(r.status)})`)
      .catch((e) => console.warn('voice start failed', id, e?.message));
  }
  // 电话里口头投票通过的会议：补发结果邮件。
  const voted = await sql`select id from fretgone.board_meeting where status='scheduled' and result_mail_at is null and voice_started_at is not null and meeting_at + interval '3 hours' > now()`;
  for (const { id } of voted) await announceIfPassed(sql, id).catch(() => {});
}

// 收信事务里记下的“让 AI 走一步”（对方回信到了）。网站要读到已提交的待办，所以等事务提交后再叫。
const pendingSteps = [];
const pendingHandMail = [];
const pendingPhoneMail = [];
const pendingMeetingYes = [];
/** 回 YES 确认开会：走网页那个确认接口。 */
async function confirmMeetingByMail(id, key) {
  const base = (process.env.AMENDMENT_BASE_URL || 'https://fretgone.com').replace(/\/$/, '');
  const res = await fetch(`${base}/api/fretgone/board-meeting/confirm`, { method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ id, key }), signal: AbortSignal.timeout(60_000) }).catch(() => null);
  console.log(`Board meeting ${id} confirmed by reply: ${res?.status ?? 'no response'}`);
  return Boolean(res?.ok);
}
async function saveMessage(db, id, enableReply = false) {
  let m;
  try { m = await api(`/messages/${encodeURIComponent(id)}?format=full`); } catch (e) { if (e.status === 404) { console.warn('Message no longer available', id); return; } throw e; }
  if ((m.labelIds || []).some(x => x === 'SENT' || x === 'DRAFT')) return;
  const h = headerMap(m);
  const body = await bodyOf(m.payload, id);
  const to = h.get('to') || null, cc = h.get('cc') || null;
  // 禁止令开庭提醒 [FG-CD]：入库前就把正文裁到只剩日期，受害经过不进数据库。
  const cdRef = courtDateReference(h.get('subject'));
  const kept = cdRef ? storedBody(body) : body;
  const inserted = await db`insert into fretgone.gmail_inbound_email (gmail_message_id,gmail_thread_id,history_id,received_at,sender,recipients,subject,body,body_truncated,to_header,cc_header)
    values (${m.id},${m.threadId || null},${m.historyId || '0'},${m.internalDate ? new Date(Number(m.internalDate)) : null},${h.get('from') || null},${db.array([to,cc].filter(Boolean))}::text[],${h.get('subject') || ''},${kept},false,${to},${cc}) on conflict (gmail_message_id) do nothing returning gmail_message_id`;
  // 代寄的信被退回（bounce.mjs）：退信标题通常不带编号，所以要排在各标签之前认。不是代寄信的退信照原样往下走。
  if (enableReply && inserted.length && await handleBounce({ db, send: sendPlain, message: m, sender: parseMailboxAddress(h.get('from')), api }).catch(e => (console.error('Bounce not handled:', e.message), false))) return null;
  if (cdRef) {
    if (!enableReply || !inserted.length) return null;
    await handleCourtDateMail({ db, send: sendPlain, subject: h.get('subject'), body, sender: parseMailboxAddress(h.get('from')), mailbox, today: fineToday() }).catch(e => console.error('Court date mail failed:', e.message));
    return null;
  }
  // 带编号的索取（要记录、工程文件、公开记录……）有了回信：附件先替业主读一遍。各自的流程照走。
  if (receivedEnabled && enableReply && inserted.length && recordsTag(h.get('subject'))) await noteReceivedMail(db, m, h, body);
  // 留置权异议的期限 [FG-LN]：业主把送达日期发来，到期前后提醒，没起诉就给下一份文书。
  if (lienReference(h.get('subject'))) {
    if (!enableReply || !inserted.length) return null;
    await handleLienMail({ db, send: sendPlain, subject: h.get('subject'), body, sender: parseMailboxAddress(h.get('from')), mailbox, today: fineToday() }).catch(e => console.error('Lien mail failed:', e.message));
    return null;
  }
  // 起诉前的法定要约 [FG-PS]：寄出或收到的日期发来，盯对方（或自己）的回应期限，到期给下一步。
  if (presuitReference(h.get('subject'))) {
    if (!enableReply || !inserted.length) return null;
    await handlePresuitMail({ db, send: sendPlain, subject: h.get('subject'), body, sender: parseMailboxAddress(h.get('from')), mailbox, today: fineToday() }).catch(e => console.error('Presuit mail failed:', e.message));
    return null;
  }
  // 向政府部门调记录 [FG-PR]：抄送给我们的申请，按州法盯答复期限，到期给写好的下一封。
  if (publicRecordsReference(h.get('subject'))) {
    if (!enableReply || !inserted.length) return null;
    const recips = String([to, cc].filter(Boolean).join(',')).match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g)?.map(x => x.toLowerCase()) || [];
    await handlePublicRecordsMail({ db, send: sendPlain, subject: h.get('subject'), body, sender: parseMailboxAddress(h.get('from')), recipients: recips, mailbox, today: fineToday(), signed: signedBySender(m, parseMailboxAddress(h.get('from'))) && !autoReplyHeader(h), relay: relayFrom(h), step: (due) => pendingSteps.push(due) }).catch(e => console.error('Public records mail failed:', e.message));
    return null;
  }
  // 董事会答复查账请求 [FG-BR]：答复抄送给我们，按州法盯期限，只提醒董事会。
  if (recordsReplyReference(h.get('subject'))) {
    if (!enableReply || !inserted.length) return null;
    const recips = String([to, cc].filter(Boolean).join(',')).match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g)?.map(x => x.toLowerCase()) || [];
    await handleRecordsReplyMail({ db, send: sendPlain, subject: h.get('subject'), body, sender: parseMailboxAddress(h.get('from')), recipients: recips, mailbox, today: fineToday(), signed: signedBySender(m, parseMailboxAddress(h.get('from'))) && !autoReplyHeader(h), relay: relayFrom(h), step: (due) => pendingSteps.push(due) }).catch(e => console.error('Records reply mail failed:', e.message));
    return null;
  }
  // 向监管部门举报 [FG-RH]：举报抄送给我们就开始计日子，三天问编号，到期没人管给下一级的办法。
  if (hazardReference(h.get('subject'))) {
    if (!enableReply || !inserted.length) return null;
    await handleHazardMail({ db, send: sendPlain, subject: h.get('subject'), body, sender: parseMailboxAddress(h.get('from')), mailbox, today: fineToday() }).catch(e => console.error('Hazard mail failed:', e.message));
    return null;
  }
  // 加州"靠法院要记录"：首页浮层发来的 [FG-CR-…] 邮件，回一份材料包。
  // 只在这封信第一次入库时回（重放、全量同步都不重复发）；其它州只入库，等人工处理。
  const crRef = courtRecordsReference(h.get('subject'));
  if (crRef) {
    const sender = parseMailboxAddress(h.get('from'));
    if (!enableReply || !inserted.length || !sender || sender === mailbox) return null;
    if (isCaliforniaCourtRecords(h.get('subject'), body)) {
      const parsed = parseCourtRecordsBody(body);
      const created = await db`insert into fretgone.court_records_case (reference, owner_email, hoa_name, records)
        values (${crRef}, ${sender}, ${parsed.hoaName || null}, ${db.array(parsed.records)}::text[]) on conflict do nothing returning reference`;
      if (created.length) await sendPlain(sender, { subject: `Your California records packet [FG-CR-${crRef}]`, body: buildCaliforniaPacket(parsed) })
        .catch(e => console.error('California records packet needs review; not retried:', e.message));
      return null;
    }
    // 业主回信：只认这个个案的业主本人，只认第一行的 SENT [日期] / GOT THEM。
    const [c] = await db`select * from fretgone.court_records_case where reference=${crRef} and owner_email=${sender} and stage <> 'closed'`;
    const r = c && parseCaseReply(replyText(body), californiaToday());
    if (!r) return null;
    let mail;
    if (r.kind === 'got') {
      await db`update fretgone.court_records_case set stage='closed', updated_at=now() where reference=${crRef}`;
      mail = gotThemEmail(crRef);
    } else if (r.kind === 'bad_date') mail = badDateEmail(crRef);
    else if (c.stage === 'packet' || c.stage === 'waiting') {
      const d = caseDeadlines(r.date);
      await db`update fretgone.court_records_case set stage='waiting', request_sent_on=${r.date}, due10=${d.due10}, due30=${d.due30}, updated_at=now() where reference=${crRef}`;
      mail = sentAckEmail(crRef, { sentOn: r.date, ...d });
    }
    if (mail) await sendPlain(sender, mail).catch(e => console.error('Court records reply failed:', e.message));
    return null;
  }
  // HOA 罚款异议：首页浮层发来的 [FG-FN-…] 邮件，回一封按州写好的异议信；之后只认业主本人第一行的 SENT / HEARING / DONE。
  const fnRef = fineDisputeReference(h.get('subject'));
  if (fnRef) {
    const sender = parseMailboxAddress(h.get('from'));
    if (!enableReply || !inserted.length || !sender || sender === mailbox) return null;
    // 不是业主本人的回信：接回业主那段对话，别的不动。
    if (await fineReplyBack(db, { reference: fnRef, sender, body, signed: signedBySender(m, sender) && !autoReplyHeader(h), from: h.get('from'), mailbox, step: (due) => pendingSteps.push(due) }).catch(e => (console.error('Fine reply not relayed:', e.message), false))) return null;
    // 业主直接发给董事会、抄送我们：记成已寄出，开始计时，只回业主一句。
    const direct = parseDirectFineSubject(h.get('subject'));
    if (direct) {
      const letter = parseDirectFineLetter(body);
      const today = fineToday();
      const followDue = fineAddDays(today, fineRule(direct.state, direct.kind)?.replyDays || 30);
      const created = await db`insert into fretgone.fine_dispute_case (reference, owner_email, state, kind, hoa_name, fines, stage, letter_sent_on, follow_due)
        values (${fnRef}, ${sender}, ${direct.state}, ${direct.kind}, ${letter.hoaName || null}, ${db.array(letter.fines)}::text[], 'waiting', ${today}, ${followDue}) on conflict do nothing returning reference`;
      if (created.length) {
        await sendPlain(sender, fineDirectSentAck(fnRef, today, followDue)).catch(e => console.error('Fine dispute ack failed:', e.message));
        await db`insert into fretgone.funnel_event (flow, step, ref, detail) values ('fine_dispute', 'sent_to_board', ${fnRef}, ${`${direct.state} ${direct.kind}`})`.catch(() => {});
      }
      return null;
    }
    const opening = parseFineDisputeSubject(h.get('subject'));
    if (opening) {
      const parsed = { ...opening, ...parseFineDisputeBody(body) };
      const created = await db`insert into fretgone.fine_dispute_case (reference, owner_email, owner_name, state, kind, hoa_name, fines)
        values (${fnRef}, ${sender}, ${parsed.name || null}, ${parsed.state}, ${parsed.kind}, ${parsed.hoaName || null}, ${db.array(parsed.fines)}::text[]) on conflict do nothing returning reference`;
      if (created.length) {
        await sendPlain(sender, buildFineDisputeEmail(fnRef, parsed)).catch(e => console.error('Fine dispute letter needs review; not retried:', e.message));
        await db`insert into fretgone.funnel_event (flow, step, ref, detail) values ('fine_dispute', 'letter_emailed', ${fnRef}, ${`${parsed.state} ${parsed.kind}`})`.catch(() => {});
      }
      return null;
    }
    const [c] = await db`select * from fretgone.fine_dispute_case where reference=${fnRef} and owner_email=${sender} and stage <> 'closed'`;
    const today = fineToday();
    const r = c && parseFineReply(replyText(body), today);
    if (!r) return null;
    let mail;
    if (r.kind === 'done') {
      await db`update fretgone.fine_dispute_case set stage='closed', updated_at=now() where reference=${fnRef}`;
      mail = fineDoneReply(fnRef);
    } else if (r.kind === 'bad_date') mail = badDateReply(fnRef, r.what);
    else if (r.kind === 'hearing') {
      await db`update fretgone.fine_dispute_case set stage='hearing', hearing_on=${r.date}, updated_at=now() where reference=${fnRef}`;
      mail = hearingAck(fnRef, r.date);
    } else if (r.kind === 'sent' && (c.stage === 'letter' || c.stage === 'waiting')) {
      const followDue = fineAddDays(r.date, fineRule(c.state, c.kind)?.replyDays || 30);
      await db`update fretgone.fine_dispute_case set stage='waiting', letter_sent_on=${r.date}, follow_due=${followDue}, updated_at=now() where reference=${fnRef}`;
      mail = fineSentAck(fnRef, r.date, followDue);
    }
    if (mail) {
      await sendPlain(sender, mail).catch(e => console.error('Fine dispute reply failed:', e.message));
      await db`insert into fretgone.funnel_event (flow, step, ref) values ('fine_dispute', ${`reply_${r.kind}`}, ${fnRef})`.catch(() => {});
    }
    return null;
  }
  // 2026-12-10 从 Reddit 案例来的三项：业主联名请愿开特别会议 [FG-SM]、纠正 HOA 账户 [FG-AC]、
  // 自管董事会紧急维修值班 [FG-EP] 方案 / [FG-EM] 报修。只在这封信第一次入库时处理。
  // 同意被紧急电话 / 短信联系：回 YES 的那封信就是证据（2026-12-10 jimmy：用邮件回复，不用网页链接）。
  const ccRef = consentReference(h.get('subject'));
  if (ccRef) {
    if (!enableReply || !inserted.length) return null;
    await handleConsentReply({ token: ccRef, body, sender: parseMailboxAddress(h.get('from')), messageId: h.get('message-id') || '', receivedAt: new Date() }, { db, sendPlain, replyText }).catch(e => console.error('Consent reply failed:', e.message));
    return null;
  }
  // 需求单的回信 [FG-FR-编号]：不归任何固定流程，回信的 AI 读得到往来，由它接（intake → email-ai）。
  if (featureRequestReference(h.get('subject'))) return null;
  // 把维修办下来 [FG-RP]：业主写给董事会、抄送我们；之后只认业主的 DONE。
  const rpRef = repairReference(h.get('subject'));
  if (rpRef) {
    if (!enableReply || !inserted.length) return null;
    await handleRepairMail({ ref: rpRef, subject: h.get('subject'), body, sender: parseMailboxAddress(h.get('from')) }, { db, sendPlain, replyText, mailbox }).catch(e => console.error('Repair mail failed:', e.message));
    return null;
  }
  // 申请装充电桩 [FG-EV]：业主写给董事会、抄送我们；之后只认业主的 APPROVED / DENIED / DONE。
  const evRef = evReference(h.get('subject'));
  if (evRef) {
    if (!enableReply || !inserted.length) return null;
    await handleEvMail({ ref: evRef, subject: h.get('subject'), body, sender: parseMailboxAddress(h.get('from')) }, { db, sendPlain, replyText, mailbox }).catch(e => console.error('EV charger mail failed:', e.message));
    return null;
  }
  // 违规案 [FG-VC]：业主、董事、邻居直接回信 → 记进案子，告诉董事。
  if (violationReference(h.get('subject'))) {
    if (!enableReply || !inserted.length) return null;
    await handleViolationMail({ db, send: sendPlain, subject: h.get('subject'), body, sender: parseMailboxAddress(h.get('from')), mailbox, signed: signedBySender(m, parseMailboxAddress(h.get('from'))), step: (due) => pendingSteps.push(due) }).catch(e => console.error('Violation mail failed:', e.message));
    return null;
  }
  // 特别摊派 [FG-SA]：业主直接回信 → 记下来，转给董事；邮件里说同意不算票，告诉他去哪投。
  if (assessmentReference(h.get('subject'))) {
    if (!enableReply || !inserted.length) return null;
    await answerIfSilent({ db, send: sendPlain, headers: h, body, sender: parseMailboxAddress(h.get('from')), mailbox,
      handle: (send, heard) => handleAssessmentMail({ db, send, subject: h.get('subject'), body, sender: parseMailboxAddress(h.get('from')), mailbox, signed: signedBySender(m, parseMailboxAddress(h.get('from'))), auto: automated(h), step: (due) => pendingSteps.push(due), heard }) }).catch(e => console.error('Special assessment mail failed:', e.message));
    return null;
  }
  // 董事书面同意 [FG-BC]：董事回邮件 → 转给其他董事，告诉他回信不是签名。
  if (boardConsentReference(h.get('subject'))) {
    if (!enableReply || !inserted.length) return null;
    await answerIfSilent({ db, send: sendPlain, headers: h, body, sender: parseMailboxAddress(h.get('from')), mailbox,
      handle: (send) => handleConsentMail({ db, send, subject: h.get('subject'), body, sender: parseMailboxAddress(h.get('from')), mailbox, signed: signedBySender(m, parseMailboxAddress(h.get('from'))), auto: automated(h), step: (due) => pendingSteps.push(due) }) }).catch(e => console.error('Board consent mail failed:', e.message));
    return null;
  }
  // 请进来的人 [FG-IN]：回信只转给业主和 AI，在业主那段对话里接着走（invite.mjs）。
  if (inviteReference(h.get('subject'))) {
    if (!enableReply || !inserted.length) return null;
    await handleInviteMail({ db, send: sendPlain, subject: h.get('subject'), text: ownWords(body), sender: parseMailboxAddress(h.get('from')), signed: signedBySender(m, parseMailboxAddress(h.get('from'))), auto: automated(h), step: (due) => pendingSteps.push(due) }).catch(e => console.error('Invite mail failed:', e.message));
    return null;
  }
  // 征求业主意见 [FG-OS]：业主回邮件认得出就记为回答；认不出的转给董事并问一次（owner-survey.mjs 规矩 6）。
  if (surveyReference(h.get('subject'))) {
    if (!enableReply || !inserted.length) return null;
    await answerIfSilent({ db, send: sendPlain, headers: h, body, sender: parseMailboxAddress(h.get('from')), mailbox,
      handle: (send, heard) => handleSurveyMail({ db, send, heard, step: (due) => pendingSteps.push(due), subject: h.get('subject'), body, sender: parseMailboxAddress(h.get('from')), mailbox, signed: signedBySender(m, parseMailboxAddress(h.get('from'))), auto: automated(h) }) }).catch(e => console.error('Owner survey mail failed:', e.message));
    return null;
  }
  // 各方各认各的事 [FG-WH]：回邮件 → 转给发起人，告诉他去自己的页面选。
  if (whoReference(h.get('subject'))) {
    if (!enableReply || !inserted.length) return null;
    await answerIfSilent({ db, send: sendPlain, headers: h, body, sender: parseMailboxAddress(h.get('from')), mailbox,
      handle: (send, heard) => handleWhoMail({ db, send, heard, subject: h.get('subject'), body, sender: parseMailboxAddress(h.get('from')), mailbox, signed: signedBySender(m, parseMailboxAddress(h.get('from'))), auto: automated(h), step: (due) => pendingSteps.push(due) }) }).catch(e => console.error('Who handles mail failed:', e.message));
    return null;
  }
  // 大家一起 [FG-GA]：业主给邻居的邀请抄送我们 → 记个案；邻居回复全部 → 记答案；7 天后把统计发给发起人。
  const gaRef = groupReference(h.get('subject'));
  if (gaRef) {
    if (!enableReply || !inserted.length) return null;
    const recips = String([to, cc].filter(Boolean).join(',')).match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g)?.map(x => x.toLowerCase()) || [];
    await answerIfSilent({ db, send: sendPlain, headers: h, body, sender: parseMailboxAddress(h.get('from')), mailbox,
      handle: (send) => handleGroupMail({ db, send, subject: h.get('subject'), body, sender: parseMailboxAddress(h.get('from')), recipients: recips, mailbox, today: fineToday(), signed: signedBySender(m, parseMailboxAddress(h.get('from'))), step: (due) => pendingSteps.push(due) }) }).catch(e => console.error('Group mail failed:', e.message));
    return null;
  }
  // 索赔案回 YES 确认邮箱（claim-confirm.mjs）；不是 YES 的往下照常走。
  if (claimReference(h.get('subject')) && enableReply && inserted.length
    && await handleClaimConfirm({ db, send: sendPlain, subject: h.get('subject'), body, sender: parseMailboxAddress(h.get('from')), signed: signedBySender(m, parseMailboxAddress(h.get('from'))), auto: autoReplyHeader(h) }).catch(e => (console.error('Claim confirm failed:', e.message), false))) return null;
  // 第二只手代寄的信 [FG-SL]：寄信人回 YES 才寄（hand-letter.mjs）。这里只排队，收信事务提交以后在事务外处理：
  // 认领当场提交，事务回滚重来也不会把信寄第二遍。
  if (phoneReference(h.get('subject'))) {
    if (!enableReply || !inserted.length) return null;
    pendingPhoneMail.push({ send: sendPlain, subject: h.get('subject'), body, sender: parseMailboxAddress(h.get('from')), signed: signedBySender(m, parseMailboxAddress(h.get('from'))), auto: autoReplyHeader(h) });
    return null;
  }
  if (handLetterReference(h.get('subject'))) {
    if (!enableReply || !inserted.length) return null;
    pendingHandMail.push({ send: sendPlain, subject: h.get('subject'), body, sender: parseMailboxAddress(h.get('from')), signed: signedBySender(m, parseMailboxAddress(h.get('from'))), auto: autoReplyHeader(h), mailbox, today: fineToday() });
    return null;
  }
  // 开董事会那只手 [FG-MY]：发起人回 YES 确认、回 STOP 取消（meeting-yes.mjs）。同样排队，事务提交以后处理。
  if (meetingYesReference(h.get('subject'))) {
    if (!enableReply || !inserted.length) return null;
    pendingMeetingYes.push({ send: sendPlain, subject: h.get('subject'), body, sender: parseMailboxAddress(h.get('from')), signed: signedBySender(m, parseMailboxAddress(h.get('from'))), auto: autoReplyHeader(h), mailbox });
    return null;
  }
  // 升级接力 [FG-ES]：业主发出的信抄送我们 → 记个案，14 天后给他一封写好的第二封；业主回 DONE 就停。
  const esRef = escalationReference(h.get('subject'));
  if (esRef) {
    if (!enableReply || !inserted.length) return null;
    const recips = String([to, cc].filter(Boolean).join(',')).match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g)?.map(x => x.toLowerCase()) || [];
    const told = await forwardHandReply({ db, send: sendPlain, caseRef: esRef, body, sender: parseMailboxAddress(h.get('from')), recipients: recips, auto: autoReplyHeader(h), mailbox }).catch(e => (console.error('Hand letter reply not forwarded:', e.message), false));
    await handleEscalationMail({ told, db, send: sendPlain, subject: h.get('subject'), body, sender: parseMailboxAddress(h.get('from')), recipients: recips, mailbox, today: fineToday(), signed: signedBySender(m, parseMailboxAddress(h.get('from'))), auto: autoReplyHeader(h), from: h.get('from'), step: (due) => pendingSteps.push(due) }).catch(e => console.error('Escalation mail failed:', e.message));
    return null;
  }
  // 让物业回话 [FG-FU]：业主发起、物业回信、业主 DONE。
  const fuRef = followUpReference(h.get('subject'));
  if (fuRef) {
    if (!enableReply || !inserted.length) return null;
    await handleFollowUpMail({ ref: fuRef, subject: h.get('subject'), body, sender: parseMailboxAddress(h.get('from')), recipients: String([to, cc].filter(Boolean).join(',')).match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g)?.map(x => x.toLowerCase()) || [], signed: signedBySender(m, parseMailboxAddress(h.get('from'))) }, { db, sendPlain, replyText, mailbox, today: fineToday(), step: (due) => pendingSteps.push(due) }).catch(e => console.error('Follow-up mail failed:', e.message));
    return null;
  }
  // Injunctive relief [FG-IR]（首页 ADR 旁边）：回一份案卷，事项从业主自己的联名信 [FG-SM] 继承。只处理第一次入库。
  const irRef = injunctiveReference(h.get('subject'));
  if (irRef) {
    if (!enableReply || !inserted.length) return null;
    await handleInjunctiveMail({ ref: irRef, subject: h.get('subject'), body, sender: parseMailboxAddress(h.get('from')) }, { db, sendPlain, mailbox }).catch(e => console.error('Injunctive relief mail failed:', e.message));
    return null;
  }
  // Get a binding order [FG-BO]（2026-12-12 xia）：亚利桑那 / 内华达回申请材料包，其它州指向 Injunctive relief。只处理第一次入库。
  const boRef = bindingReference(h.get('subject'));
  if (boRef) {
    if (!enableReply || !inserted.length) return null;
    await handleBindingMail({ ref: boRef, subject: h.get('subject'), body, sender: parseMailboxAddress(h.get('from')) }, { db, sendPlain, mailbox }).catch(e => console.error('Binding order mail failed:', e.message));
    return null;
  }
  const smRef = specialMeetingReference(h.get('subject'));
  const acRef = !smRef && accountDisputeReference(h.get('subject'));
  const epRef = !smRef && !acRef && planReference(h.get('subject'));
  const emRef = !smRef && !acRef && !epRef && reportReference(h.get('subject'));
  if (smRef || acRef || epRef || emRef) {
    if (!enableReply || !inserted.length) return null;
    const recipients = String([to, cc].filter(Boolean).join(',')).match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g)?.map(x => x.toLowerCase()) || [];
    const mail = { subject: h.get('subject'), body, sender: parseMailboxAddress(h.get('from')), recipients };
    const deps = { db, sendPlain, replyText, mailbox };
    if (smRef) await handleSpecialMeetingMail({ ...mail, ref: smRef }, {
      ...deps,
      signed: signedBySender(m, mail.sender), auto: automated(h), step: (due) => pendingSteps.push(due),
      // 邻居回信附的签字委托票（照片或扫描件）：只有选举凑票用得到，用到才下载。
      signedFiles: () => loadSignedForms(collectAttachmentParts(m.payload), async (id) => (await api(`/messages/${encodeURIComponent(m.id)}/attachments/${encodeURIComponent(id)}`)).data),
    });
    else if (acRef) await handleAccountDisputeMail({ ...mail, ref: acRef }, { ...deps, signed: signedBySender(m, mail.sender) && !autoReplyHeader(h), relay: relayFrom(h), step: (due) => pendingSteps.push(due) });
    else if (epRef) await handleEmergencyPlanMail({ ...mail, ref: epRef }, deps);
    else {
      // 报修照片（需求 #6）：只有开了开关的小区才下载、转发邮件里的图片附件。
      const photos = (await photosOn(db, emRef.ref))
        ? await loadPhotos(collectAttachmentParts(m.payload), async (id) => (await api(`/messages/${encodeURIComponent(m.id)}/attachments/${encodeURIComponent(id)}`)).data)
          .catch(e => { console.error('Emergency photos failed:', emRef.ref, e.message); return []; })
        : [];
      await handleEmergencyReportMail({ ...mail, ref: emRef.ref, number: emRef.number, photos }, { ...deps, sendPlain: sendAny, signed: signedBySender(m, mail.sender), step: (due) => pendingSteps.push(due) });
    }
    return null;
  }
  // 该单元的人回信确认一张报修（[FG-VR-…]）。在事务里，只能用 db。
  if (enableReply && inserted.length && /\[FG-VR-\d+\]/i.test(h.get('subject') || '')) {
    const sender = parseMailboxAddress(h.get('from'));
    if (sender && sender !== mailbox) {
      const ok = await confirmVerify(db, sender, replyText(body)).catch(e => { console.error('Verify reply failed:', e.message); return null; });
      if (ok) await sendPlain(sender, { subject: `Re: ${h.get('subject')}`, body: `${ok.reply}\n\nFretGone` }).catch(() => {});
    }
    return null;
  }
  // 业主直接发邮件报紧急维修（没有任何编号）：认得出小区、或标题写了 emergency 才接。
  if (enableReply && inserted.length && !/\[FG-/i.test(h.get('subject') || '')) {
    const sender = parseMailboxAddress(h.get('from'));
    const subject = h.get('subject') || '';
    if (sender && sender !== mailbox && !/^\s*(re|fwd?):/i.test(subject) && emergencyMail(subject, replyText(body))) {
      // 这里在事务里（连接池只有 1 条）：只能用 db。用 sql 会互相等，整个收信程序卡到数据库超时（2026-12-13 实测 5 分钟）。
      const took = await takeEmergency(db, { channel: 'email', sender, subject, text: stripSignature(replyText(body) || '').slice(0, 800), onlyIfKnown: !/\bemergency\b/i.test(subject) })
        .catch(e => { console.error('Emergency email intake failed:', e.message); return null; });
      if (took) {
        // 认出小区的不回这封：15 秒内就有带派工结果的回执。
        if (!took.reference) await sendPlain(sender, { subject: `Re: ${subject}`, body: `${took.reply}\n\nFretGone` }).catch(e => console.error('Emergency email reply failed:', e.message));
        return null;
      }
    }
  }
  let meetingRef = meetingReference(h.get('subject'));
  const shortRef = meetingRef && meetingRef.length === 8;
  if (shortRef) {
    // 短编号只出现在我们发出的邮件里：只对已存在的会议有效，绝不拿来新建会议。
    const [row] = await db`select id::text from fretgone.board_meeting where id::text like ${meetingRef + '%'} order by created_at desc limit 1`;
    meetingRef = row?.id || null;
    if (!meetingRef) return null;
  }
  if (meetingRef) {
    const sender = parseMailboxAddress(h.get('from'));
    if (sender && sender !== mailbox) {
      const handled = await handleMeetingReply(db, meetingRef, sender, h.get('from'), body);
      if (!handled && !shortRef) await scheduleMeetingFromEmail(db, meetingRef, sender, [...parseAddressList(to), ...parseAddressList(cc)], body);
    }
    return null;
  }
  if (boardReviewEnabled && isBoardReviewRequest(h.get('subject'), body)) {
    const sender = parseMailboxAddress(h.get('from'));
    const files = collectAttachmentParts(m.payload).filter(p => /\.(pdf|csv|xlsx)$/i.test(p.filename));
    if (sender && sender !== mailbox && files.length) {
      await db`insert into fretgone.board_review (gmail_message_id, gmail_thread_id, board_email, state)
        values (${m.id}, ${m.threadId}, ${sender}, ${detectState(h.get('subject'), body)}) on conflict do nothing`;
      // 后台联系人：发审查材料的人按董事记，州能认出就记（jimmy 2026-12-08）。
      await db`insert into fretgone.hoa_contact (email, state, is_board, sources, unsubscribe_token)
        values (${sender}, ${detectState(h.get('subject'), body)}, true, ${['board_review']}, ${randomBytes(18).toString('base64url')})
        on conflict (email) do update set state=coalesce(excluded.state, fretgone.hoa_contact.state), is_board=true,
          sources=(select array(select distinct unnest(fretgone.hoa_contact.sources || excluded.sources))), updated_at=now()`.catch(() => {});
      return null;
    }
  }
  if (settlementEnabled && await storeSettlementMail(db, { message: m, headers: h, body, mailbox, api })) return null;
  if (discussionEnabled) {
    const item = discussionMessage({ ...m, bodyText: body }, mailbox);
    if (item) {
      const reference = discussionReference(item.subject, item.body);
      if (reference && isDiscussionRequest(item.subject, item.body)) {
        const boardCandidates = parseAddressList(to).filter(address => address !== mailbox && address !== item.sender);
        const boardEmail = boardCandidates.length === 1 ? boardCandidates[0] : null;
        await db`insert into fretgone.financial_discussion (gmail_thread_id, reference, origin_message_id, homeowner_email, board_email)
          values (${item.threadId}, ${reference}, ${item.messageId}, ${item.sender}, ${boardEmail}) on conflict do nothing`;
        // Replies can be processed before their originating request (for
        // example during a history replay). Recover already-stored messages
        // carrying the exact reference after the discussion is created.
        const pending = await db`select gmail_message_id, gmail_thread_id, sender, subject, body, received_at
          from fretgone.gmail_inbound_email where subject ilike ${'%' + reference + '%'} or body ilike ${'%' + reference + '%'}`;
        const [discussion] = await db`select id from fretgone.financial_discussion where reference=${reference} limit 1`;
        if (discussion) for (const message of pending) {
          const candidate = discussionMessage({id:message.gmail_message_id, threadId:message.gmail_thread_id,
            payload:{headers:[{name:'From',value:message.sender || ''},{name:'Subject',value:message.subject || ''}]},
            bodyText:message.body}, mailbox);
          if (!candidate || discussionReference(candidate.subject, candidate.body) !== reference) continue;
          await db`insert into fretgone.financial_discussion_message (gmail_message_id,discussion_id,sender_email,body,received_at)
            values (${candidate.messageId},${discussion.id},${candidate.sender},${candidate.body},${message.received_at})
            on conflict (gmail_message_id) do nothing`;
        }
      }
      const discussions = await db`select id from fretgone.financial_discussion where gmail_thread_id=${item.threadId} or reference=${reference} limit 1`;
      if (discussions.length) {
        await db`insert into fretgone.financial_discussion_message (gmail_message_id, discussion_id, sender_email, body, received_at)
          values (${item.messageId}, ${discussions[0].id}, ${item.sender}, ${item.body}, ${m.internalDate ? new Date(Number(m.internalDate)) : null})
          on conflict (gmail_message_id) do nothing`;
      }
    }
  }
  // 没带编号的邮件线：线上有人要过文件、现在有人把文件交来了。
  if (receivedEnabled && enableReply && inserted.length) await noteReceivedMail(db, m, h, body);
  if (!enableReply || !isIdrRequest(body)) return null;
  const reply = buildIdrReply(m, mailbox);
  if (!reply) return null;
  // The thread primary key is the dedup gate. The randomly chosen sender name
  // is written only when this first claim succeeds, so it is stable per thread
  // and survives an uncertain send for manual review.
  const claimed = await db`insert into fretgone.gmail_idr_auto_reply (gmail_thread_id, source_message_id, status, sender_name) values (${reply.threadId}, ${m.id}, 'sending', ${pickSenderName()}) on conflict do nothing returning sender_name`;
  if (!claimed.length) return null;
  reply.senderName = validateSenderName(claimed[0].sender_name);
  return reply;
}
async function sendIdrReply(reply) {
  if (!replyEnabled) {
    console.error('Refusing to send an IDR reply without the sender_name migration');
    return;
  }
  try {
    const result = await sendIdrReplyViaGmailApi(
      {
        mailbox,
        displayName: reply.senderName,
        to: reply.to,
        subject: reply.subject,
        body: reply.body,
        threadId: reply.threadId,
        originalId: reply.originalId,
        references: reply.references,
      },
      { accessToken, request: fetch },
    );
    await sql`update fretgone.gmail_idr_auto_reply set status='sent',sent_message_id=${result.gmailMessageId},updated_at=now() where gmail_thread_id=${reply.threadId}`;
    console.log(`IDR reply sent as ${reply.senderName} in thread ${result.gmailThreadId}`);
  } catch (e) {
    console.error('IDR reply needs review; will not retry automatically:', e.message);
    await sql`update fretgone.gmail_idr_auto_reply set status='unknown',updated_at=now() where gmail_thread_id=${reply.threadId}`;
  }
}
async function profile() {
  const p = await api('/profile');
  if (p.emailAddress?.toLowerCase() !== mailbox || !p.historyId) throw new Error('Authenticated Gmail mailbox does not match configuration');
  return p.historyId;
}

/** 按登记时的次序取回附件；同一封信的附件次序不变，编号会变，所以不用编号。 */
async function receivedPart(messageId, part) {
  const message = await api(`/messages/${encodeURIComponent(messageId)}?format=full`);
  const p = collectAttachmentParts(message.payload)[part];
  if (!p) throw new Error('attachment missing');
  const data = p.inlineData || (await api(`/messages/${encodeURIComponent(messageId)}/attachments/${encodeURIComponent(p.attachmentId)}`)).data;
  return Buffer.from(data || '', 'base64url');
}
const readReceived = () => receivedClock({
  sql, today: fineToday(), fetchPart: receivedPart, send: sendPlain,
  read: (f) => readDocument({ ...f, apiKey: process.env.AI_GATEWAY_API_KEY?.trim() }),
  check: ({ text, filename, money }) => analyzeFinancialText({ text, filename, money, apiKey: process.env.AI_GATEWAY_API_KEY?.trim() }),
});

const discussionRetryAfter = new Map();
async function updateDiscussionSummaries() {
  if (!discussionEnabled || !process.env.AI_GATEWAY_API_KEY?.trim()) return;
  // The Gmail poller ingests all changed messages before reaching this step,
  // so contributions found in the same cycle are summarized together. Do not
  // add a wall-clock quiet period here: later replies create a newer snapshot.
  const discussions = await sql`select d.id, d.origin_message_id, d.board_email
    from fretgone.financial_discussion d
    where exists (select 1 from fretgone.financial_discussion_message m
      where m.discussion_id=d.id and m.gmail_message_id<>d.origin_message_id
      and lower(m.sender_email)<>lower(coalesce(d.board_email,''))
      and not exists (select 1 from fretgone.financial_discussion_summary s
        where s.discussion_id=d.id and s.created_at >= m.created_at))
    order by d.id limit 50`;
  for (const discussion of discussions) {
    if ((discussionRetryAfter.get(discussion.id) || 0) > Date.now()) continue;
    const rows = await sql`select gmail_message_id, sender_email, body from fretgone.financial_discussion_message
      where discussion_id=${discussion.id} order by created_at, gmail_message_id`;
    const contributions = homeownerContributions(rows, discussion.origin_message_id, discussion.board_email);
    if (!contributions.length) continue;
    const last = contributions[contributions.length - 1];
    const existing = await sql`select id from fretgone.financial_discussion_summary
      where discussion_id=${discussion.id} and through_message_id=${last.gmail_message_id} limit 1`;
    if (existing.length) continue;
    try {
      const topic = rows.find(row => row.gmail_message_id === discussion.origin_message_id)?.body || '';
      const result = await summarizeDiscussion({topic, messages: contributions, apiKey: process.env.AI_GATEWAY_API_KEY});
      if (result.contributions) await sql`insert into fretgone.financial_discussion_summary
        (discussion_id, through_message_id, summary, raw_output)
        values (${discussion.id}, ${last.gmail_message_id}, ${result.summary}, ${result.rawOutput})
        on conflict (discussion_id, through_message_id) do nothing`;
      discussionRetryAfter.delete(discussion.id);
    } catch (error) {
      discussionRetryAfter.set(discussion.id, Date.now() + 15 * 60 * 1000);
      console.error('Discussion summary failed; will retry on a later polling cycle', error instanceof Error ? error.message : String(error));
    }
  }
}

async function sendDiscussionSummaries() {
  if (!discussionEnabled) return;
  await sql`update fretgone.financial_discussion_delivery set status='unknown', updated_at=now()
    where status='sending' and updated_at < now() - interval '15 minutes'`;
  // Send the latest snapshot of messages received so far as soon as this poll
  // has summarized them. A future reply produces its own newer snapshot.
  const ready = await sql`select s.id, s.summary, d.board_email, d.reference
    from fretgone.financial_discussion_summary s
    join fretgone.financial_discussion d on d.id=s.discussion_id
    where d.board_email is not null
      and not exists (select 1 from fretgone.financial_discussion_summary newer
        where newer.discussion_id=s.discussion_id and newer.id>s.id)
      and not exists (select 1 from fretgone.financial_discussion_message recent
        where recent.discussion_id=s.discussion_id and recent.created_at > s.created_at
        and lower(recent.sender_email)<>lower(coalesce(d.board_email,'')))
      and not exists (select 1 from fretgone.financial_discussion_delivery delivery where delivery.summary_id=s.id)
    order by s.id limit 10`;
  for (const item of ready) {
    const claimed = await sql`insert into fretgone.financial_discussion_delivery (summary_id, recipient_email, status)
      values (${item.id}, ${item.board_email}, 'sending') on conflict do nothing returning summary_id`;
    if (!claimed.length) continue;
    try {
      const sent = await sendFinancialReportViaGmailApi({mailbox, recipient:item.board_email,
        subject:`Homeowner expense discussion summary [FG-${item.reference}]`,
        body:`Here is a summary of the homeowner responses received so far. It does not represent a vote or a decision by all homeowners.\n\n${item.summary}`}, {accessToken, request:fetch});
      await sql`update fretgone.financial_discussion_delivery set status='sent', sent_message_id=${sent.gmailMessageId}, updated_at=now() where summary_id=${item.id}`;
    } catch (error) {
      const status = error?.outcome === 'rejected' ? 'failed' : 'unknown';
      await sql`update fretgone.financial_discussion_delivery set status=${status}, updated_at=now() where summary_id=${item.id}`;
      console.error(`Discussion summary delivery ${status}; no automatic resend`);
    }
  }
}

async function processBoardReviews() {
  if (!boardReviewEnabled) return;
  // 中途崩溃：处理中超时退回待处理（最多 3 次）；发送中超时记为 unknown，绝不自动重发。
  await sql`update fretgone.board_review set status=case when attempt_count < 3 then 'pending' else 'failed' end, updated_at=now()
    where status='processing' and updated_at < now() - interval '15 minutes'`;
  await sql`update fretgone.board_review set status='unknown', updated_at=now() where status='sending' and updated_at < now() - interval '15 minutes'`;
  for (let n = 0; n < 5 && !stopping; n++) {
    const [task] = await sql`update fretgone.board_review set status='processing', attempt_count=attempt_count+1, updated_at=now()
      where gmail_message_id=(select gmail_message_id from fretgone.board_review where status='pending' order by created_at for update skip locked limit 1)
      returning gmail_message_id, board_email, state`;
    if (!task) return;
    let body;
    let result;
    try {
      const message = await api(`/messages/${encodeURIComponent(task.gmail_message_id)}?format=full`);
      const parts = collectAttachmentParts(message.payload).filter(p => /\.(pdf|csv|xlsx)$/i.test(p.filename)).slice(0, MAX_ATTACHMENTS_PER_MESSAGE);
      const attachments = [];
      for (const part of parts) {
        const data = part.inlineData || (await api(`/messages/${encodeURIComponent(task.gmail_message_id)}/attachments/${encodeURIComponent(part.attachmentId)}`)).data;
        const extracted = await extractFinancialAttachment({ filename: part.filename, mimeType: part.mimeType, base64url: data });
        const item = { filename: part.filename, status: extracted.status, items: extracted.status === 'ok' ? classifyAttachment(part.filename, extracted.text) : [] };
        if (financialAnalysisEnabled && extracted.status === 'ok') {
          try { item.findings = (await analyzeFinancialText({ text: extracted.text, filename: part.filename, apiKey: process.env.AI_GATEWAY_API_KEY })).findings; } catch { /* 只做完整性核对 */ }
        }
        attachments.push(item);
      }
      result = { attachments: attachments.map(({ filename, status, items, findings }) => ({ filename, status, items, findingCount: findings?.length || 0 })) };
      body = buildBoardReviewReply({ state: task.state, attachments });
    } catch (error) {
      await sql`update fretgone.board_review set status=case when attempt_count < 3 then 'pending' else 'failed' end, updated_at=now() where gmail_message_id=${task.gmail_message_id}`;
      console.error('Board review processing failed:', error instanceof Error ? error.message : String(error));
      continue;
    }
    await sql`update fretgone.board_review set status='sending', result=${sql.json(result)}, updated_at=now() where gmail_message_id=${task.gmail_message_id}`;
    try {
      const sent = await sendFinancialReportViaGmailApi({ mailbox, recipient: task.board_email, subject: 'Your HOA financial review materials', body }, { accessToken, request: fetch });
      await sql`update fretgone.board_review set status='sent', sent_message_id=${sent.gmailMessageId}, updated_at=now() where gmail_message_id=${task.gmail_message_id}`;
    } catch (error) {
      const status = error?.outcome === 'rejected' ? 'failed' : 'unknown';
      await sql`update fretgone.board_review set status=${status}, updated_at=now() where gmail_message_id=${task.gmail_message_id}`;
      console.error(`Board review reply ${status}; no automatic resend`);
    }
  }
}

async function fullSync(db) {
  // Capture cursor before listing so changes during the scan are replayed next poll.
  const start = await profile();
  let token;
  do {
    const q = new URLSearchParams({ maxResults: '500', q: '-in:sent -in:drafts' });
    if (token) q.set('pageToken', token);
    const page = await api(`/messages?${q}`);
    for (const m of page.messages || []) { if (stopping) throw new Error('Stopping during full sync'); await saveMessage(db, m.id); }
    token = page.nextPageToken;
  } while (token);
  return start;
}
async function tick() {
  // Transaction-scoped locking also works with transaction-mode connection pools.
  const replies = [];
  pendingSteps.length = 0;
  pendingHandMail.length = 0;
  pendingPhoneMail.length = 0;
  pendingMeetingYes.length = 0;
  await sql.begin(async db => {
    const [{ locked }] = await db`select pg_try_advisory_xact_lock(hashtext('fretgone-gmail-poller'), hashtext(${mailbox})) as locked`;
    if (!locked) return;
    const rows = await db`select history_id from fretgone.gmail_poll_state where mailbox=${mailbox}`;
    if (!rows.length) {
      const id = await profile();
      await db`insert into fretgone.gmail_poll_state (mailbox,history_id) values (${mailbox},${id}) on conflict do nothing`;
      console.log('Gmail polling baseline established');
      return;
    }
    const cursor = rows[0].history_id;
    let token, newest = cursor;
    const ids = new Set();
    try {
      do {
        const q = new URLSearchParams({ startHistoryId: cursor, historyTypes: 'messageAdded', maxResults: '500' });
        if (token) q.set('pageToken', token);
        const page = await api(`/history?${q}`);
        newest = page.historyId || newest;
        for (const h of page.history || []) for (const item of h.messagesAdded || []) if (item.message?.id) ids.add(item.message.id);
        token = page.nextPageToken;
      } while (token);
    } catch (e) {
      if (e.status !== 404) throw e;
      console.warn('Gmail history expired; full mailbox resync started');
      newest = await fullSync(db);
      await db`update fretgone.gmail_poll_state set history_id=${newest},updated_at=now() where mailbox=${mailbox}`;
      console.log('Gmail full resync completed');
      return;
    }
    for (const id of ids) { if (stopping) throw new Error('Stopping before cursor update'); const reply = await saveMessage(db, id, replyEnabled); if (reply) replies.push(reply); }
    await db`update fretgone.gmail_poll_state set history_id=${newest},updated_at=now() where mailbox=${mailbox}`;
    if (ids.size) console.log(`Gmail processed ${ids.size} changed messages`);
  });
  for (const mail of pendingPhoneMail.splice(0)) await handlePhoneCallMail({ db: sql, ...mail }).catch(e => console.error('Phone call mail failed:', e.message));
  for (const mail of pendingHandMail.splice(0)) await handleHandLetterMail({ db: sql, ...mail }).catch(e => console.error('Hand letter mail failed:', e.message));
  for (const mail of pendingMeetingYes.splice(0)) await handleMeetingYesMail({ db: sql, confirm: confirmMeetingByMail, ...mail }).catch(e => console.error('Meeting yes mail failed:', e.message));
  // 不等它答完：收信别被一次长回答卡住。
  for (const due of pendingSteps.splice(0)) void askDueStep(due).catch(e => console.error('Reply step not run:', due.id, e.message));
  await confirmPendingMeetings();
  await finishCertified().catch(e => console.error('Certify failed:', e.message));
  for (const reply of replies) await sendIdrReply(reply);
  await processBoardReviews();
  await updateDiscussionSummaries();
  await sendDiscussionSummaries();
}
let failures = 0;
// 看门狗：每 10 分钟用纯代码检查流程检查点，发现卡住/报错就记一条警报（同一 kind+ref 只记一次），供巡检读取。
let lastWatch = 0;
async function watchdog() {
  if (Date.now() - lastWatch < 600_000) return;
  lastWatch = Date.now();
  // 会后 30 天：整场会议连同只读页面、银行文件记录、检查点一并删除（PDF 已经发到董事邮箱）。
  const old = await sql`select id, package_key from fretgone.board_meeting where meeting_at < now() - interval '30 days'`;
  for (const m of old) {
    await sql.begin(async (tx) => {
      await tx`delete from fretgone.funnel_event where ref = ${m.id} or (${m.package_key}::text is not null and ref = ${m.package_key})`;
      if (m.package_key) {
        await tx`delete from fretgone.bank_access_confirmation where package_id::text = ${m.package_key}`;
        await tx`delete from fretgone.bank_access_package where id::text = ${m.package_key}`;
      }
      await tx`delete from fretgone.board_meeting where id = ${m.id}`;
    }).catch((e) => console.warn('meeting purge failed', m.id, e?.message));
  }
  const alert = (kind, rows) => Promise.all(rows.map(r => sql`insert into fretgone.funnel_alert (kind, ref, detail) values (${kind}, ${r.ref}, ${r.detail ?? null}) on conflict do nothing`));
  await alert('email_problem', await sql`select ref, detail from fretgone.funnel_event where flow='board_meeting' and step='email_problem' and created_at > now() - interval '7 days'`);
  await alert('clicked_not_sent', await sql`select e.ref, null as detail from fretgone.funnel_event e where e.step='draft_click'
    and e.created_at < now() - interval '1 day' and e.created_at > now() - interval '7 days'
    and not exists (select 1 from fretgone.funnel_event x where x.ref=e.ref and x.step in ('email_received','email_problem'))`);
  await alert('received_not_scheduled', await sql`select e.ref, null as detail from fretgone.funnel_event e where e.step='email_received'
    and e.created_at < now() - interval '30 minutes' and not exists (select 1 from fretgone.board_meeting m where m.id::text=e.ref and m.meet_url is not null)`);
  await alert('meeting_unfinished', await sql`select id::text as ref, null as detail from fretgone.board_meeting where status='scheduled'
    and package_key is null and meeting_at < now() - interval '3 hours' and meeting_at > now() - interval '14 days'`);
  if (failures >= 3) await alert('poll_failing', [{ ref: new Date().toISOString().slice(0, 13), detail: `failures=${failures}` }]);
}

let emailAiBusy = false;
let outboxBusy = false;
let surveyMailBusy = false;
let readingBusy = false;
let memoryBusy = false;
let notesBusy = false, notesAt = 0;
while (!stopping) {
  // 董事在网页上交的表单，和收信一样每轮看一次。
  await processBoardForms({ db: sql, sendPlain }).catch(e => console.error('Board form failed:', e.message));
  try { await tick(); failures = 0; } catch (e) { failures++; console.error('Gmail polling failed:', e.message); }
  await watchdog().catch(e => console.error('Watchdog failed:', e.message));
  await meetingClock().catch(e => console.error('Meeting clock failed:', e.message));
  await courtRecordsClock().catch(e => console.error('Court records clock failed:', e.message));
  await fineDisputeClock().catch(e => console.error('Fine dispute clock failed:', e.message));
  await escalationClockTick().catch(e => console.error('Escalation clock failed:', e.message));
  await retryDueSteps({ sql }).catch(e => console.error('Due step retry failed:', e.message));
  // 邮件渠道上的 AI：和固定流程分开跑，不挡收信。
  if (!emailAiBusy) {
    emailAiBusy = true;
    emailAiRun = emailAiClock({ sql, api, bodyOf, send: sendPlain, formAttachments, stopping: () => stopping, apiKey: process.env.AI_GATEWAY_API_KEY?.trim(), mailbox })
      .catch(e => console.error('Email AI failed:', e.message)).finally(() => { emailAiBusy = false; });
  }
  // 读收回来的材料：几十页扫描件要一两分钟，和收信分开跑。
  if (receivedEnabled && !readingBusy) {
    readingBusy = true;
    void readReceived().catch(e => console.error('Reading received records failed:', e.message)).finally(() => { readingBusy = false; });
  }
  // 事后更正：写给邮件和短信用户的，在这里发出去。
  await correctionClock({ sql, send: sendPlain, text: sendOwnerText }).catch(e => console.error('Correction clock failed:', e.message));
  // 问每一户：发起人点了头，排好的信这一轮就寄，不等十分钟一次的时钟（2026-12-26 走一遍时等了近十分钟）。
  if (!surveyMailBusy) {
    surveyMailBusy = true;
    void sendSurveyMail({ db: sql, send: sendPlain, until: Date.now() + 60_000 })
      .catch(e => console.error('Survey mail failed:', e.message)).finally(() => { surveyMailBusy = false; });
  }
  // 送达层：主动要说的话挑渠道发，回了话才算送达（自己限一分钟一次）。
  if (!outboxBusy) {
    outboxBusy = true;
    void outboxClock({ sql, send: sendFollowUp, text: sendOwnerText, apiKey: process.env.AI_GATEWAY_API_KEY?.trim() })
      .catch(e => console.error('Outbox clock failed:', e.message)).finally(() => { outboxBusy = false; });
  }
  // 小区档案：听到的事记下来，变了就重读、交动作。也不挡收信。
  if (!memoryBusy) {
    memoryBusy = true;
    void memoryClock({ sql, apiKey: process.env.AI_GATEWAY_API_KEY?.trim(), send: sendAny })
      .catch(e => console.error('Memory failed:', e.message)).finally(() => { memoryBusy = false; });
  }
  // 代码变了就让 AI 重读一遍产品（最多 6 小时一次）。
  if (!notesBusy && Date.now() - notesAt > 600_000) {
    notesBusy = true;
    notesAt = Date.now();
    void refreshProductNotes({ sql, apiKey: process.env.AI_GATEWAY_API_KEY?.trim() })
      .catch(e => console.error('Product notes failed:', e.message)).finally(() => { notesBusy = false; });
  }
  await redditFeatureClocks().catch(e => console.error('Case clocks failed:', e.message));
  if (!stopping) await new Promise(resolve => setTimeout(resolve, failures ? Math.min(300000, 15000 * 2 ** Math.min(failures - 1, 5)) : 15000));
}
await emailAiRun;
await sql.end({ timeout: 10 });
