import "server-only";

import { formatWhen } from "@/lib/fretgone/board-meeting/rules";
import { newMeetingLink } from "@/lib/fretgone/board-meeting/meeting-link";
import { noteBegan } from "@/lib/fretgone/brain/things/began";
import { recordStep } from "@/lib/fretgone/funnel";
import { mailbox } from "@/lib/fretgone/settlement/store";
import { human } from "@/workers/gmail/dates.mjs";
import { addDays } from "@/workers/gmail/fine-dispute.mjs";
import { homeKey } from "@/workers/gmail/special-meeting.mjs";
import { MEETING_STATES } from "@/workers/gmail/special-meeting-states.mjs";
import { approvalsNeeded, boardMail, ownerLetter, ownerMail, planOf, sendQueued, startMail, toStarter } from "@/workers/gmail/special-assessment.mjs";
import { bindStarter } from "@/workers/gmail/starter-talk.mjs";
import { countText, homeAccount, homesOf, loanOf, owed, raise, rowsOf, sharedBody, tally, usd, voteBrief, voteHomes } from "@/workers/gmail/special-assessment-letter.mjs";
import { electionResult, MOTION_KINDS, motionTitle } from "@/workers/gmail/owner-motion.mjs";
import { newCaseRef } from "@/workers/gmail/special-assessment-link.mjs";
import { type Case, type CaseData, addPerson, type Letter, mail, type Meeting, moneyOf, newId, note, overLimit, patchCase, people, type Person, personOf, type Sql, today, votesOf, withDb } from "./store";

// 特别摊派每一步的动作（2026-12-23）。规矩见 workers/gmail/special-assessment.mjs 开头。
export class Refused extends Error {}
export type Step = (due: { vid: string; id: number }) => void;
type Via = { vid: string; step?: Step };
type Body = Record<string, unknown>;
const EMAIL = /^[^\s<>@,;]+@[^\s<>@,;]+\.[^\s<>@,;]+$/;
const DAY = /^20\d\d-\d\d-\d\d$/;
const text = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, "").trim().slice(0, max) : "");
const must = (v: string, say: string) => { if (!v) throw new Refused(say); return v; };
const okEmail = (e: string) => EMAIL.test(e) && e.length <= 254 && e !== mailbox.toLowerCase();
export const day = (v: unknown, say: string) => { const d = text(v, 10); if (!DAY.test(d) || Number.isNaN(Date.parse(`${d}T12:00:00Z`))) throw new Refused(say); return d; };
/** "$9,000" → 9000；没填 → 0；填了看不懂 → 报错，不猜。 */
export const amount = (v: unknown, say: string) => {
  const s = text(typeof v === "number" ? String(v) : v, 40).replace(/[$,\s]/g, "");
  if (!s) return 0;
  const n = Number(s);
  if (!Number.isFinite(n) || n < 0 || n > 1e9) throw new Refused(say);
  return Math.round(n * 100) / 100;
};
export const percent = (v: unknown) => { const n = Number(text(v, 12).replace(/[%\s]/g, "")); return Number.isFinite(n) && n > 0 && n <= 100 ? n : 0; };
const nameOf = (p: Person) => p.name || p.email || "A director";

/** 业主名单，一行一位：单元、名字、邮箱、份额，用逗号或制表符隔开。份额要带 %，免得和单元号混。 */
export function readOwners(raw: string) {
  const out: { unit: string; name: string; email: string; share: number }[] = [];
  for (const line of raw.split(/\r?\n/).map((l) => l.trim()).filter(Boolean)) {
    const cells = line.split(/[,\t;]/).map((c) => c.trim()).filter(Boolean);
    const email = cells.find((c) => EMAIL.test(c))?.toLowerCase() ?? "";
    const pct = cells.find((c) => /^\d+(\.\d+)?\s*%$/.test(c)) ?? "";
    const rest = cells.filter((c) => c.toLowerCase() !== email && c !== pct);
    if (!rest[0]) throw new Refused(`Start each line with the unit or address. Check: ${line.slice(0, 60)}`);
    if (!homeKey(rest[0])) throw new Refused(`We could not read the unit in: ${line.slice(0, 60)}`);
    if (/@/.test(line) && (!email || !okEmail(email))) throw new Refused(`Check the email address in: ${line.slice(0, 60)}`);
    out.push({ unit: rest[0].slice(0, 100), name: rest.slice(1).join(", ").slice(0, 100), email, share: parseFloat(pct) || 0 });
  }
  if (!out.length) throw new Refused("Enter the homes, one per line, starting with the unit.");
  if (out.length > 600) throw new Refused("We can take up to 600 owners.");
  const homes = new Map<string, number>();
  for (const o of out) homes.set(homeKey(o.unit), Math.max(homes.get(homeKey(o.unit)) ?? 0, o.share));
  const shares = [...homes.values()];
  if (shares.some((s) => s > 0)) {
    if (shares.some((s) => !s)) throw new Refused("Give a percentage for every home, or for none.");
    const sum = shares.reduce((a, b) => a + b, 0);
    if (Math.abs(sum - 100) > 0.5) throw new Refused(`The percentages add up to ${Math.round(sum * 100) / 100}, not 100.`);
  }
  return out.map((o) => ({ ...o, home: homeKey(o.unit), weight: homes.get(homeKey(o.unit)) || 1 }));
}

type AnyPlan = ReturnType<typeof planOf>;
export async function room(at: unknown, zone: unknown): Promise<Meeting> {
  const when = new Date(text(at, 40));
  const tz = text(zone, 60) || "America/Los_Angeles";
  if (Number.isNaN(when.getTime())) throw new Refused("Pick the date and time of the meeting.");
  try { new Intl.DateTimeFormat("en-US", { timeZone: tz }); } catch { throw new Refused("Unknown time zone."); }
  if (when.getTime() < Date.now() || when.getTime() > Date.now() + 90 * 864e5) throw new Refused("Pick a meeting within the next 90 days.");
  const r = await newMeetingLink();
  return { at: when.toISOString(), tz, when: formatWhen(when, tz), url: r.url, ...(r.phone ? { phone: r.phone } : {}) };
}
export function checkMeeting(plan: AnyPlan, m: Meeting | undefined) {
  if (!m) throw new Refused("Set the meeting first.");
  const lead = Math.floor((new Date(m.at).getTime() - Date.now()) / 864e5);
  if (lead < plan.noticeMin) throw new Refused(`Owners need at least ${plan.noticeMin} days’ notice${plan.noticeStated ? ` (${plan.noticeLaw})` : ""}. Pick a later meeting.`);
  if (lead > plan.noticeMax) throw new Refused(`The meeting has to be within ${plan.noticeMax} days of the notice${plan.noticeLaw ? ` (${plan.noticeLaw})` : ""}. Pick an earlier one.`);
}
/** 缴款日离寄信那天够不够远：有法条的按法条，没有的我们至少给 10 天。 */
function checkDue(plan: AnyPlan, d: CaseData, from: string) {
  const min = plan.dueLump && d.installments > 1 ? 10 : Math.max(plan.dueMin, 10);
  if (d.dueOn < addDays(from, min)) throw new Refused(`The first payment has to be at least ${min} days after the letter${min === plan.dueMin ? ` (${plan.dueLaw})` : ""}: ${human(addDays(from, min))} or later. Change the date first.`);
  if (plan.dueMax && d.dueOn > addDays(from, plan.dueMax)) throw new Refused(`The letter has to go out no more than ${plan.dueMax} days before the first payment (${plan.dueLaw}). Send it closer to the date, or move the date up.`);
}

/** 贷款条款：利率 0 到 30，年限 1 到 30 年。 */
function readLoan(rate: unknown, years: unknown, spend: string) {
  const r = Number(text(rate, 12).replace(/[%\s]/g, ""));
  const y = Number(text(years, 12).replace(/\s*years?$/i, ""));
  if (text(rate, 12) === "" || !Number.isFinite(r) || r < 0 || r > 30) throw new Refused("Write the loan’s yearly interest rate as a number, for example 7.");
  const months = Math.round(y * 12);
  if (!Number.isFinite(y) || months < 12 || months > 360) throw new Refused("Write the length of the loan in years, from 1 to 30.");
  return { rate: Math.round(r * 1000) / 1000, months, spend };
}

/** 董事在功能页点“开始”：只给他自己发一封信。 */
/** key：从聊天里发起的，记下是哪个浏览器（web:…），以后查得到进度。 */
export async function startAssessment(body: Body, ip: string, team: boolean, key = "") {
  const a = (body.answers && typeof body.answers === "object" ? body.answers : {}) as Body;
  const f = (k: string, max = 200) => text(a[k], max);
  const state = f("state");
  if (!(MEETING_STATES as readonly string[]).includes(state)) throw new Refused("Choose your state first.");
  const project = body.motion ? "" : must(f("project", 300), "Say what the money is for.");
  // 每月会费也能直接从这里走到表决，不必先问一遍各户愿意出多少（2026-12-26：董事刚问过三户，又叫他重问一遍）。
  const asked = body.dues && typeof body.dues === "object" ? (body.dues as Body) : null;
  const monthly = asked ? amount(asked.monthly, "Write the new monthly dues as a number.") : 0;
  const lines = asked ? text(asked.lines, 6000) : "";
  if (asked && !monthly) throw new Refused("Enter the new monthly dues.");
  if (asked && !lines) throw new Refused("Add the yearly budget in short, so owners see what the amount rests on.");
  // 不涉钱的表决（owner-motion.mjs）。
  const m = body.motion && typeof body.motion === "object" ? (body.motion as Body) : null;
  const motion = m ? { kind: text(m.kind, 20), text: text(m.text, 6000), person: text(m.person, 100), candidates: (Array.isArray(m.candidates) ? m.candidates : []).map((x) => text(x, 100)).filter(Boolean).slice(0, 30), seats: Math.max(1, Math.round(Number(m.seats) || 1)) } : null;
  if (motion && !MOTION_KINDS.includes(motion.kind)) throw new Refused("Say what the vote is on.");
  const total = motion ? 0 : asked ? monthly : amount(a.total, "Write the total cost as a number.");
  const reserves = asked ? 0 : amount(a.reserves, "Write the reserve amount as a number.");
  if (!motion && !total) throw new Refused("Enter the total cost.");
  if (!motion && reserves >= total) throw new Refused("The reserves already cover the cost, so no assessment is needed.");
  const directors = [...new Set(text(body.directors, 3000).split(/[\s,;]+/).map((x) => x.toLowerCase()).filter(Boolean))];
  if (!directors.length || directors.length > 15 || !directors.every(okEmail)) throw new Refused("Enter the directors’ email addresses, yours first.");
  const owners = readOwners(text(body.owners, 60_000));
  const docs = ["vote", "none"].includes(f("docs")) ? f("docs") : "silent";
  const docsPct = f("docsPct") === "" ? 50 : percent(f("docsPct"));
  if (docs === "vote" && !docsPct) throw new Refused("Write the percentage your documents ask for, for example 67.");
  const installments = Math.min(60, Math.max(1, Math.round(Number(f("installments")) || 1)));
  const data: CaseData = {
    project, reason: f("reason", 1500), ifNot: f("ifNot", 1000), total, reserves, other: amount(a.other, "Write other assessments as a number."), budget: amount(a.budget, "Write the yearly budget as a number."), improvement: a.improvement === true,
    docs, docsPct, docsBase: f("docsBase") === "voting" ? "voting" : "all", quorumPct: percent(f("quorum")), docsEmergency: a.docsEmergency === true, docsNotice: Math.min(60, Math.max(0, Math.round(Number(f("docsNotice").replace(/\s*days?$/i, "")) || 0))), structure: a.structure === true,
    byShare: body.byShare === true && owners.some((o) => o.share > 0), online: body.online === true, dueOn: motion ? "" : day(body.dueOn, "Pick the date of the first payment."), installments, howToPay: f("howToPay", 500), name: f("name", 100), role: f("role", 100),
  };
  const kind = a.condo === true ? "condo" : "hoa";
  if (motion) Object.assign(data, { motion, project: motion.kind === "removal" ? `removing ${motion.person} from the board` : motion.kind === "election" ? "the board election" : motion.text.slice(0, 120) });
  if (f("pay") === "loan") {
    data.loan = readLoan(a.loanRate, a.loanYears, f("loanSpend", 3000));
    data.installments = data.loan.months;
    data.loanDocs = ["vote", "none"].includes(f("loanDocs")) ? f("loanDocs") : "silent";
    data.loanPct = percent(f("loanPct"));
    data.loanBase = f("loanBase") === "voting" ? "voting" : "all";
  }
  const homes = homesOf(owners);
  if (asked) {
    if (data.loan || a.emergency === true) throw new Refused("Monthly dues go through the owners’ meeting, without a loan or an emergency.");
    data.dues = { now: amount(asked.now, "Write today’s monthly dues as a number."), monthly, lines, survey: "" };
    Object.assign(data, { project: `monthly dues of ${usd(monthly)}`, reason: [`It pays for ${project.replace(/[.\s]+$/, "")}.`, data.reason].filter(Boolean).join(" "), total: Math.round(monthly * homes.length * 100) / 100, installments: 1 });
  }
  const plan = planOf({ data, state, kind }, homes.length);
  if (plan.secret || plan.paper) data.online = false;
  if (data.loan && a.emergency === true) throw new Refused("A loan has to go through the owners’ meeting first. For an emergency, choose that each home pays its share, or untick the emergency.");
  if (data.loan && plan.loanSpend && !data.loan.spend) throw new Refused("Write how the money will be spent, line by line. State law wants it in this notice.");
  if (plan.byShare) {
    if (!owners.some((o) => o.share > 0)) throw new Refused("State law counts this vote by ownership percentage. Add each home’s percentage to its line, for example 12.5%.");
    data.byShare = true;
  }
  if (a.emergency === true) {
    if (!plan.emergency) throw new Refused("We found no emergency exception for this in your state. If your documents have one, tick that box. Otherwise untick the emergency.");
    data.emergency = true;
    data.emergencyWhy = must(f("emergencyWhy", 1500), "Say why it cannot wait.");
    checkDue(plan, data, today());
  } else {
    data.meeting = await room(body.at, body.tz);
    checkMeeting(plan, data.meeting);
    if (!motion && data.dueOn <= data.meeting.at.slice(0, 10)) throw new Refused("The first payment has to come after the meeting.");
    const first = addDays(data.meeting.at.slice(0, 10), Math.max(plan.dueMin, 10));
    if (data.dues && data.dueOn < first) throw new Refused(`Owners need time between the meeting and the new amount. Pick ${human(first)} or later.`);
  }
  const ref = newCaseRef();
  const brief = data.emergency ? null : voteBrief(plan, data, voteHomes({ data }, homes), Boolean(f("docsBase")));
  const mine = await withDb(async (sql) => {
    if (await overLimit(sql, `ip:${ip}`, team ? 50 : 5) || await overLimit(sql, `from:${directors[0]}`, team ? 50 : 5)) throw new Refused("Please try again tomorrow.");
    return sql.begin(async (tx) => {
      const db = tx as unknown as Sql;
      await db`insert into fretgone.special_assessment (ref, state, kind, hoa_name, data, test) values (${ref}, ${state}, ${kind}, ${f("hoaName") || null}, ${db.json(data as never)}, ${team || body.test === true})`;
      let first = "";
      for (const e of directors) { const id = await addPerson(db, ref, { role: "board", email: e, name: e === directors[0] ? data.name : null }); first ||= id; }
      for (const o of owners) await addPerson(db, ref, { role: "owner", ...o });
      const c = { ref, state, kind, hoa_name: f("hoaName"), data, stage: "draft", test: false } as Case;
      await draft(db, c, data.emergency ? "emergency" : "notice");
      return { id: first, c };
    });
  });
  if (await mail(directors[0], startMail(mine.c, mine.id, brief)) === "failed") {
    await withDb((sql) => sql`delete from fretgone.special_assessment where ref=${ref} and stage='draft'`).catch(() => {});
    throw new Refused("We could not send the email. Check your address and try again.");
  }
  await recordStep("special_assessment", "started", ref, state);
  await noteBegan("hold_owner_vote", ref, key);
  return brief;
}

async function load(sql: Sql, c: Case) {
  const everyone = [...await people(sql, c.ref)];
  const owners = everyone.filter((p) => p.role === "owner");
  const homes = homesOf(owners);
  return { board: everyone.filter((p) => p.role === "board"), owners, homes, plan: planOf(c, homes.length) };
}

export async function draft(sql: Sql, c: Case, kind: string, meta: Record<string, unknown> = {}) {
  const { board, homes, plan } = await load(sql, c);
  sharedBody(kind, c, plan, voteHomes(c, homes), meta); // 先确认写得出来
  await sql`update fretgone.special_assessment_letter set status='dropped' where ref=${c.ref} and status='draft'`; // 一次只等一封
  const needs = approvalsNeeded(kind, board.length, plan.emergency?.needs);
  await sql`insert into fretgone.special_assessment_letter (id, ref, kind, meta, needs) values (${newId()}, ${c.ref}, ${kind}, ${sql.json(meta as never)}, ${needs})`;
  return needs;
}
async function tellBoard(sql: Sql, c: Case, subject: string, lines: string[], except = "", taken: string | null = null) {
  for (const p of await people(sql, c.ref)) if (p.role === "board" && p.id !== except && p.id !== taken && p.email) await mail(p.email, boardMail(c, p.id, subject, lines));
}
/** 别人做了事：发起人自己做的不用告诉他自己。 */
const tell = (sql: Sql, c: Case, by: Person, words: string, via: Via) => (by.id === c.data.talk?.by ? null : toStarter(sql, c, { sender: `web:${by.id}`, words }, via.step));

async function approve(sql: Sql, c: Case, me: Person, id: string, via: Via) {
  const { board, owners, homes, plan } = await load(sql, c);
  const [open] = await sql<Letter[]>`select id, kind, meta, edited, needs, approved, status, sent_at from fretgone.special_assessment_letter where id=${id} and ref=${c.ref} and status='draft'`;
  if (!open) throw new Refused("This letter has already been handled.");
  const now = today();
  // 先查日期再收点头，免得几位都点完了才说日子不够。
  if (open.kind === "notice") checkMeeting(plan, c.data.meeting);
  if (!c.data.motion && (open.kind === "levy" || open.kind === "emergency")) checkDue(plan, c.data, now);
  if (open.kind === "levy" && !c.data.result?.passed) throw new Refused("Close the vote first.");
  const [l] = await sql<Letter[]>`update fretgone.special_assessment_letter set approved = case when ${me.id} = any(approved) then approved else array_append(approved, ${me.id}) end where id=${id} and status='draft' returning id, kind, meta, edited, needs, approved`;
  if (!l) throw new Refused("This letter has already been handled.");
  // 草稿阶段还没人点过头时点“发出”的，是拿着开头那封私密信的发起人。
  if (c.stage === "draft" && !open.approved.length && me.email && await bindStarter(sql, c.ref, via.vid, me.email)) {
    const talk = { by: me.id, letter: l.edited ?? sharedBody(l.kind, c, plan, voteHomes(c, homes), l.meta) };
    await patchCase(sql, c.ref, { talk });
    c.data.talk = talk;
  }
  if (l.approved.length < l.needs) {
    const say = `${nameOf(me)} approved the letter to the owners about ${c.data.dues ? "the new monthly dues" : c.data.project}. It goes to the owners once ${l.needs} of ${board.length} directors approve.`;
    const taken = await tell(sql, c, me, say, via);
    if (l.approved.length === 1) await tellBoard(sql, c, "Your approval is needed", [`${say} That is the board’s vote, so read it first.`], me.id, taken);
    return { waiting: l.needs - l.approved.length };
  }
  const set: Record<string, unknown> = l.kind === "notice" ? { noticedOn: now } : l.kind === "levy" || l.kind === "emergency" ? { leviedOn: now } : {};
  // 还有人欠着就先不结案，提醒接着走。
  const owing = l.kind === "final" && owed(c.data) - (await moneyOf(sql, c.ref)).reduce((x, m) => x + m.amount, 0) > 0.004;
  const stage = owing ? null : { notice: "voting", levy: c.data.dues || c.data.motion ? "closed" : "levied", emergency: "levied", failed: "failed", withdrawn: "closed", final: "closed" }[l.kind] ?? null;
  await sql.begin(async (tx) => {
    const db = tx as unknown as Sql;
    const [won] = await db`update fretgone.special_assessment_letter set status='sent', sent_at=now() where id=${id} and status='draft' returning id`;
    if (!won) throw new Refused("This letter is already being sent.");
    for (const p of owners) {
      const m = ownerLetter(l.kind, c, plan, homes, p, rowsOf(c, homes, p.home), l.meta, l.edited);
      await db`insert into fretgone.special_assessment_mail (ref, letter_id, person_id, email, subject, body, status) values (${c.ref}, ${id}, ${p.id}, ${p.email}, ${m.subject}, ${m.body}, ${p.email ? "queued" : "paper"}) on conflict do nothing`;
    }
    await patchCase(db, c.ref, set, stage);
    await note(db, c.ref, "sent", `${titleOf(l.kind, Boolean(c.data.dues), Boolean(c.data.motion))} approved for ${owners.length} owner${owners.length === 1 ? "" : "s"}`, me.id);
  });
  // 这里先寄 35 秒，剩下的由收信程序的时钟接着寄；先抢到再寄，不会寄两遍。
  await sendQueued({ db: sql, send: mail, ref: c.ref, until: Date.now() + 35_000 });
  const taken = await tell(sql, c, me, `${nameOf(me)}: ${titleOf(l.kind, Boolean(c.data.dues), Boolean(c.data.motion))} approved for ${owners.length} owner${owners.length === 1 ? "" : "s"}`, via);
  if (l.kind === "notice") for (const p of board) if (p.id !== me.id && p.id !== taken && p.email) await mail(p.email, boardMail(c, p.id, "The notice has gone to the owners", [`${nameOf(me)} sent it. This is your own page: the votes, ${c.data.dues || c.data.motion ? "" : "the payments "}and the letters that need your approval.`]));
  await recordStep("special_assessment", `sent_${l.kind}`, c.ref, c.state);
  return { sent: true, paper: owners.filter((p) => !p.email).length };
}

export const TITLE: Record<string, string> = { notice: "Notice to the owners", levy: "Payment letter", emergency: "Emergency notice", failed: "Letter: it did not pass", withdrawn: "Letter: withdrawn", final: "Closing letter" };
export const titleOf = (kind: string, dues: boolean, motion = false) => (motion && kind === "levy" ? "Letter: the result" : dues && kind === "levy" ? "Letter: the new dues" : TITLE[kind]);

async function boardAct(sql: Sql, c: Case, me: Person, b: Body, via: Via) {
  const id = text(b.id, 40);
  const d = c.data;
  const { owners, homes, plan } = await load(sql, c);
  const at = (...stages: string[]) => { if (!stages.includes(c.stage)) throw new Refused(c.stage === "draft" ? "Send the notice before this." : "This step is over."); };
  const home = () => { const h = homes.find((x) => x.home === text(b.home, 120)); if (!h) throw new Refused("Choose the home."); return h; };
  // 草稿里的日子、会议都是现写的；改了这些，已经点过的头不算。
  const reset = () => sql`update fretgone.special_assessment_letter set approved='{}' where ref=${c.ref} and status='draft'`;
  if (d.motion && ["dates", "terms", "emergency", "final"].includes(String(b.action))) throw new Refused("There is no money in this vote.");
  switch (String(b.action)) {
    case "approve": return approve(sql, c, me, id, via);
    case "save": {
      const body = must(text(b.text, 12_000), "The letter is empty.");
      const [l] = await sql`update fretgone.special_assessment_letter set edited=${body}, approved='{}' where id=${id} and ref=${c.ref} and status='draft' returning id`;
      if (!l) throw new Refused("This letter has already been handled.");
      return {};
    }
    case "drop": {
      const [l] = await sql`update fretgone.special_assessment_letter set status='dropped' where id=${id} and ref=${c.ref} and status='draft' and kind in ('withdrawn','final') returning id`;
      if (!l) throw new Refused("This letter cannot be discarded.");
      // 撤回的念头打消了：结果已经出来的，把该寄的那封补回来。
      if (c.stage === "voting" && d.result) await draft(sql, c, d.result.passed ? "levy" : "failed");
      return {};
    }
    case "meeting": {
      at("draft", "voting");
      if (d.emergency || d.result) throw new Refused("There is no open vote.");
      const meeting = await room(b.at, b.tz);
      checkMeeting(plan, meeting);
      if (!d.motion && d.dueOn <= meeting.at.slice(0, 10)) throw new Refused("The first payment has to come after the meeting. Change that date first.");
      await patchCase(sql, c.ref, { meeting });
      await draft(sql, { ...c, data: { ...d, meeting } }, "notice"); // 已经通知过的要重新通知
      return {};
    }
    case "terms": { // 贷款条款。草稿时随便改；投完票只能改好，不能改差；投票开着时不改，业主已经按那份通知在投了。
      if (!d.loan) throw new Refused("There is no loan here.");
      if (c.stage !== "draft" && !(c.stage === "voting" && d.result?.passed)) throw new Refused("Owners are voting on the terms in the notice. Change them after the vote, or withdraw this and start again.");
      const loan = readLoan(b.rate, b.years, d.loan.spend);
      const old = loanOf(d);
      const next = loanOf({ ...d, loan });
      if (c.stage !== "draft" && old && next && (loan.rate > old.rate || loan.months > old.months || next.total > old.total + 0.004)) throw new Refused("These cost more or run longer than what owners were told, so the board has to ask them again. Withdraw this and start a new one.");
      if (c.stage !== "draft" && old && next && next.monthly > old.monthly + 0.004) throw new Refused(`This raises the monthly payment above ${usd(old.monthly)} for all homes together, which is what owners were told. Keep the longer term, or ask them again.`);
      await patchCase(sql, c.ref, { loan, installments: loan.months });
      await reset();
      return {};
    }
    case "sold": { // 还款要好几年，中间会换业主：旧链接停用，欠款跟着房子走。
      at("voting", "levied");
      const h = home();
      const e = text(b.email, 254).toLowerCase();
      if (e && !okEmail(e)) throw new Refused("Check the email address.");
      const name = must(text(b.name, 100), "Write the new owner’s name.");
      const p = await sql.begin(async (tx) => {
        const db = tx as unknown as Sql;
        await db`update fretgone.special_assessment_person set active=false where ref=${c.ref} and role='owner' and home=${h.home}`;
        return addPerson(db, c.ref, { role: "owner", name, email: e || null, unit: h.unit, home: h.home, weight: h.weight });
      });
      await note(sql, c.ref, "plan", `${h.unit} has a new owner: ${name}`, me.id);
      if (e) await mail(e, ownerMail(c, { id: p, name, unit: h.unit }, "Your home’s account with the association", [`The board lists you as the owner of ${h.unit}. ${c.stage === "levied" ? "This page shows what the home still owes for this, the dates and how to pay." : "This page shows what is proposed and how the vote works."}`]));
      return e ? { sent: true } : {};
    }
    case "month": { // 一次记完：除了没交的几户，其余各户把到今天为止该交的都记上。
      at("levied");
      const skip = new Set((Array.isArray(b.except) ? b.except : []).map((x) => text(x, 120)));
      const on = today();
      const money = await moneyOf(sql, c.ref);
      let n = 0;
      await sql.begin(async (tx) => {
        const db = tx as unknown as Sql;
        for (const h of homes) {
          if (skip.has(h.home)) continue;
          const acc = homeAccount(rowsOf(c, homes, h.home), money.filter((m) => m.home === h.home).reduce((x, m) => x + m.amount, 0), on);
          const due = Math.round(acc.lines.filter((l) => l.due <= on).reduce((x, l) => x + l.open, 0) * 100) / 100;
          if (due <= 0) continue;
          await db`insert into fretgone.special_assessment_money (ref, home, on_date, amount, note, by_person) values (${c.ref}, ${h.home}, ${on}, ${due}, ${null}, ${me.id})`;
          n++;
        }
      });
      if (!n) throw new Refused("No payment is due yet, or every home is up to date.");
      await note(sql, c.ref, "money", `${nameOf(me)} recorded everything due so far for ${n} home${n === 1 ? "" : "s"}`, me.id);
      return {};
    }
    case "dates": {
      at("draft", "voting");
      const dueOn = day(b.dueOn, "Pick the date of the first payment.");
      const installments = d.dues ? 1 : d.loan ? d.loan.months : Math.min(60, Math.max(1, Math.round(Number(b.installments) || 1)));
      if (dueOn <= today() || (d.meeting && dueOn <= d.meeting.at.slice(0, 10))) throw new Refused("Pick a date after the meeting.");
      await patchCase(sql, c.ref, { dueOn, installments });
      await reset();
      return {};
    }
    case "emergency": {
      at("draft", "voting");
      if (d.loan) throw new Refused("A loan has to go through the owners’ meeting first.");
      if (!plan.emergency) throw new Refused("We found no emergency exception for this in your state or documents.");
      const next = { ...d, emergency: true, emergencyWhy: must(text(b.text, 1500), "Say why it cannot wait.") };
      if (b.sure !== true) throw new Refused("Confirm that this is a real emergency.");
      await patchCase(sql, c.ref, { emergency: true, emergencyWhy: next.emergencyWhy });
      await draft(sql, { ...c, data: next }, "emergency");
      return {};
    }
    case "vote": {
      at("voting");
      if (d.result || d.emergency) throw new Refused("The vote is closed.");
      if (plan.mode === "board") throw new Refused("The board decides this one.");
      if (plan.secret) throw new Refused("This ballot is secret. Enter only the totals.");
      const h = home();
      if (b.yes === "clear") { await sql`delete from fretgone.special_assessment_vote where ref=${c.ref} and home=${h.home}`; return {}; }
      if (b.yes !== "yes" && b.yes !== "no") throw new Refused("Choose the vote.");
      const method = b.method === "meeting" ? "meeting" : "paper";
      if (b.signed !== true) throw new Refused("Confirm that you have the signed ballot, or that they voted at the meeting.");
      await sql`insert into fretgone.special_assessment_vote (ref, home, yes, counted, method, by_person) values (${c.ref}, ${h.home}, ${b.yes === "yes"}, true, ${method}, ${me.id})
        on conflict (ref, home) do update set yes=excluded.yes, counted=true, method=excluded.method, by_person=excluded.by_person, signed_name=null, at=now()`;
      await note(sql, c.ref, "vote", `${nameOf(me)} recorded a ${method === "paper" ? "signed ballot" : "vote at the meeting"} for ${h.unit}`, me.id);
      return {};
    }
    case "close": {
      at("voting");
      if (d.result || d.emergency) throw new Refused("The vote is already closed.");
      if (d.meeting && new Date(d.meeting.at).getTime() > Date.now()) throw new Refused("Close it after the meeting. Owners were told they can vote until then.");
      let passed: boolean;
      let count = "";
      let totals: { yes: number; no: number } | null = null;
      if (d.motion && plan.elect) {
        const counts = d.motion.candidates!.map((_, i) => Math.round(Number(text(b[`c${i}`], 12) || "x")));
        if (counts.some((n) => !(n >= 0 && n <= homes.length))) throw new Refused(`Enter each candidate’s votes, from 0 to ${homes.length}.`);
        if (b.signed !== true) throw new Refused("Confirm the count.");
        passed = true;
        count = electionResult(d.motion, counts);
      } else if (plan.mode === "board") {
        if (b.adopted !== "yes" && b.adopted !== "no") throw new Refused("Say whether the board adopted it.");
        passed = b.adopted === "yes";
      } else {
        if (plan.secret) {
          totals = { yes: Math.round(amount(b.yes, "Enter the totals.")), no: Math.round(amount(b.no, "Enter the totals.")) };
          if (totals.yes + totals.no > homes.length) throw new Refused(`There are only ${homes.length} homes.`);
          if (b.signed !== true) throw new Refused("Confirm that the inspector of elections counted the ballots.");
        }
        const vh = voteHomes(c, homes);
        const r = tally(plan, vh, (await votesOf(sql, c.ref)).filter((v) => v.counted), true, totals);
        passed = r.outcome === "passed";
        count = `${countText(vh, r)}${r.quorum ? "" : ", which is fewer than the number of votes needed for the result to count"}`;
        if (plan.mode === "open") {
          if (b.adopted !== "yes" && b.adopted !== "no") throw new Refused("Say whether it carried.");
          passed = b.adopted === "yes" && r.quorum;
        }
      }
      const result = { passed, on: today(), text: count };
      const [won] = await sql`update fretgone.special_assessment set updated_at=now() where ref=${c.ref} and stage='voting' and not (data ? 'result') returning ref`;
      if (!won) throw new Refused("The vote is already closed.");
      await patchCase(sql, c.ref, { result, ...(totals ? { totals } : {}) });
      await draft(sql, { ...c, data: { ...d, result } }, passed ? "levy" : "failed");
      await note(sql, c.ref, "result", `${nameOf(me)} closed it: ${passed ? "it goes ahead" : "it does not go ahead"}${count ? ` (${count})` : ""}`, me.id);
      const subject = passed ? `It goes ahead. The ${d.dues || d.motion ? "letter to the owners" : "payment letter"} needs you` : "It did not pass";
      const lines = [count ? (plan.elect ? count : `The count: ${count}.`) : "", "", passed ? "The letter goes to the owners once more than half of the directors approve it." : "The letter that tells the owners is ready to read."];
      const taken = me.id === d.talk?.by ? null : await toStarter(sql, c, { mark: "closed", words: [subject, ...lines].filter(Boolean).join("\n") }, via.step);
      await tellBoard(sql, c, subject, lines, me.id, taken);
      return {};
    }
    case "money": {
      at("levied", "closed");
      const h = home();
      const n = amount(b.amount, "Write the amount as a number.");
      const on = day(b.on, "Pick the day it was received.");
      if (on > today()) throw new Refused("That day has not come yet.");
      const money = await moneyOf(sql, c.ref);
      const owed = homeAccount(rowsOf(c, homes, h.home), money.filter((m) => m.home === h.home).reduce((x, m) => x + m.amount, 0), today()).balance;
      if (!n || n > owed) throw new Refused(owed ? `Enter an amount up to ${usd(owed)}.` : "This home has already paid in full.");
      await sql`insert into fretgone.special_assessment_money (ref, home, on_date, amount, note, by_person) values (${c.ref}, ${h.home}, ${on}, ${n}, ${text(b.note, 200) || null}, ${me.id})`;
      await note(sql, c.ref, "money", `${h.unit} paid ${usd(n)}`, me.id);
      return {};
    }
    case "undo": { // 记错的一笔：不删，记一笔相反的，账上两笔都在。
      at("levied", "closed");
      const h = home();
      const [last] = await sql<{ amount: number }[]>`select amount::float as amount from fretgone.special_assessment_money where ref=${c.ref} and home=${h.home} order by id desc limit 1`;
      if (!last || last.amount < 0) throw new Refused("There is no payment to undo.");
      await sql`insert into fretgone.special_assessment_money (ref, home, on_date, amount, note, by_person) values (${c.ref}, ${h.home}, ${today()}, ${-last.amount}, 'Entered by mistake', ${me.id})`;
      await note(sql, c.ref, "money", `${h.unit}: the last payment was entered by mistake and is taken back`, me.id);
      return {};
    }
    case "plan": {
      at("levied");
      const h = home();
      const until = day(b.until, "Pick the date the plan runs to.");
      if (until <= today()) throw new Refused("Pick a date after today.");
      const terms = must(text(b.text, 1000), "Write the plan, for example $100 on the first of each month.");
      await patchCase(sql, c.ref, { plans: { ...d.plans, [h.home]: { until, text: terms } } });
      await note(sql, c.ref, "plan", `Payment plan for ${h.unit} until ${human(until)}: ${terms}`, me.id);
      let to = 0;
      for (const p of owners) if (p.home === h.home && p.email && await mail(p.email, ownerMail(c, p, "Your payment plan", ["The board agrees to this plan:", "", terms, "", `While you keep to it, we send no past due notices before ${human(until)}.`], "Your account:")) !== "failed") to++;
      return to ? { sent: true } : {};
    }
    case "answer": {
      at("voting", "levied", "failed");
      const p = owners.find((x) => x.id === id);
      if (!p) throw new Refused("Choose the owner.");
      const say = must(text(b.text, 4000), "Write your answer.");
      if (await overLimit(sql, `answer:${c.ref}`, 200)) throw new Refused("Please try again tomorrow.");
      if (p.email && await mail(p.email, ownerMail(c, p, "The board’s answer", [say])) === "failed") throw new Refused("The email could not be sent. Please try again.");
      await note(sql, c.ref, `answer:${p.id}`, say, me.id);
      return p.email ? { sent: true } : {};
    }
    case "contact": {
      if (c.stage === "closed") throw new Refused("This is closed.");
      const p = owners.find((x) => x.id === id);
      const e = text(b.email, 254).toLowerCase();
      if (!p || !okEmail(e)) throw new Refused("Check the email address.");
      await sql`update fretgone.special_assessment_person set email=${e} where id=${p.id}`;
      // 以前寄纸的、寄失败的，最近一封补寄到新邮箱。
      const [m] = await sql<{ id: string }[]>`update fretgone.special_assessment_mail set email=${e}, status='queued' where id = (select id from fretgone.special_assessment_mail where person_id=${p.id} order by id desc limit 1) and status in ('paper','failed','unsure') returning id::text`;
      if (m) await sendQueued({ db: sql, send: mail, ref: c.ref, until: Date.now() + 20_000 });
      return m ? { sent: true } : {};
    }
    case "director": {
      const e = text(b.email, 254).toLowerCase();
      const board = (await people(sql, c.ref)).filter((p) => p.role === "board");
      if (!okEmail(e) || board.some((p) => p.email === e)) throw new Refused("Check the email address.");
      if (board.length >= 15) throw new Refused("That is the most directors we can add.");
      const p = await addPerson(sql, c.ref, { role: "board", email: e });
      // 董事多了一位，等着点头的那封要几位也跟着变。
      for (const l of await sql<{ id: string; kind: string }[]>`select id, kind from fretgone.special_assessment_letter where ref=${c.ref} and status='draft'`) await sql`update fretgone.special_assessment_letter set needs=${approvalsNeeded(l.kind, board.length + 1, plan.emergency?.needs)} where id=${l.id}`;
      await mail(e, boardMail(c, p, d.motion ? "A vote your board is running" : d.dues ? "The monthly dues your board is settling" : "A special assessment your board is handling", [`${nameOf(me)} added you. This is your own page: the votes, ${d.dues || d.motion ? "" : "the payments "}and the letters that need your approval.`]));
      return {};
    }
    case "withdraw": at("voting"); await draft(sql, c, "withdrawn", { next: text(b.text, 1000) }); return {};
    case "final": {
      at("levied");
      const spent = amount(b.spent, "Write what the work cost.");
      if (!spent) throw new Refused("Write what the work cost.");
      const left = Math.max(0, Math.round((d.total - spent) * 100) / 100);
      await draft(sql, c, "final", { spent, left: Math.min(left, raise(d)), leftUse: text(b.leftUse, 500) });
      return {};
    }
    default: throw new Refused("Unknown action.");
  }
}

async function ownerAct(sql: Sql, c: Case, me: Person, b: Body, via: Via) {
  if (c.stage === "closed") throw new Refused("This is closed.");
  const d = c.data;
  const { homes, plan } = await load(sql, c);
  const label = `${me.name || me.email || "An owner"}${me.unit ? `, ${me.unit}` : ""}`;
  const say = text(b.text, 4000);
  switch (String(b.action)) {
    case "vote": {
      if (c.stage !== "voting" || d.result || d.emergency || plan.mode === "board" || plan.secret) throw new Refused("There is no open vote on this page.");
      if (d.meeting && Date.now() > new Date(d.meeting.at).getTime() + 3 * 36e5) throw new Refused("The vote has ended.");
      if (b.yes !== "yes" && b.yes !== "no") throw new Refused("Choose your vote.");
      const name = must(text(b.name, 100), "Type your full name.");
      const [before] = await sql<{ method: string }[]>`select method from fretgone.special_assessment_vote where ref=${c.ref} and home=${me.home}`;
      if (before && ["paper", "meeting"].includes(before.method)) throw new Refused("The board already has your home’s vote. Ask the board if that is wrong.");
      // 董事会确认过文件或州法允许网上投，这一点才是票；不然只是打算，签了名的纸才算。
      await sql`insert into fretgone.special_assessment_vote (ref, home, yes, counted, method, signed_name, by_person) values (${c.ref}, ${me.home}, ${b.yes === "yes"}, ${d.online}, ${d.online ? "online" : "plan"}, ${name}, ${me.id})
        on conflict (ref, home) do update set yes=excluded.yes, counted=excluded.counted, method=excluded.method, signed_name=excluded.signed_name, by_person=excluded.by_person, at=now() where special_assessment_vote.method in ('online','plan')`;
      if (say) await note(sql, c.ref, "owner", say, me.id);
      return { voted: d.online };
    }
    case "say":
      must(say, "Write your message.");
      if (await overLimit(sql, `say:${me.id}`, 20)) throw new Refused("Please try again tomorrow.");
      await note(sql, c.ref, "owner", say, me.id);
      await tellBoard(sql, c, `${label} wrote to the board`, [say], "", await tell(sql, c, me, `${label} wrote to the board:\n${say}`, via));
      return {};
    case "ask_plan": {
      if (c.stage !== "levied") throw new Refused("There is nothing to pay yet.");
      must(say, "Write what you can pay and when.");
      await note(sql, c.ref, "ask_plan", say, me.id);
      await tellBoard(sql, c, `${label} asks for a payment plan`, [say, "", "Answer on your page. A plan you agree to stops the past due notices while they keep to it."], "", await tell(sql, c, me, `${label} asks for a payment plan:\n${say}`, via));
      return {};
    }
    case "paid": {
      if (c.stage !== "levied") throw new Refused("There is nothing to pay yet.");
      const n = amount(b.amount, "Write the amount as a number.");
      const on = day(b.on, "Pick the day you paid.");
      if (!n) throw new Refused("Write the amount.");
      await note(sql, c.ref, "says_paid", `Says ${usd(n)} was paid on ${human(on)}.${say ? ` ${say}` : ""}`, me.id);
      const paid = `${usd(n)} on ${human(on)}.${say ? ` ${say}` : ""}`;
      await tellBoard(sql, c, `${label} says they have paid`, [paid, "", `Check it and record it on your page. This home is one of ${homes.length}.`], "", await tell(sql, c, me, `${label} says they have paid ${paid}`, via));
      return {};
    }
    default: throw new Refused("Unknown action.");
  }
}

export async function act(key: string, body: Body, vid = "", step?: Step) {
  return withDb(async (sql) => {
    const who = await personOf(sql, key);
    if (!who) throw new Refused("This link is not valid.");
    if (await overLimit(sql, `act:${who.me.id}`, who.me.role === "board" ? 1500 : 60)) throw new Refused("Please try again tomorrow.");
    return who.me.role === "board" ? boardAct(sql, who.c, who.me, body, { vid, step }) : ownerAct(sql, who.c, who.me, body, { vid, step });
  });
}
