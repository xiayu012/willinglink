import "server-only";

import { validMeetingTime, formatWhen, votingState } from "@/lib/fretgone/board-meeting/rules";
import { newMeetingLink } from "@/lib/fretgone/board-meeting/meeting-link";
import { recordStep } from "@/lib/fretgone/funnel";
import { mailbox } from "@/lib/fretgone/settlement/store";
import { human } from "@/workers/gmail/dates.mjs";
import { FINE_STATES } from "@/workers/gmail/fine-dispute-states.mjs";
import { addDays } from "@/workers/gmail/fine-dispute.mjs";
import { approvalsNeeded, boardMail, checkNowMail, deciderMail, directorMail, ledger, neighborMail, sensed, startMail, tally, usd } from "@/workers/gmail/violation-case.mjs";
import { newCaseRef } from "@/workers/gmail/violation-link.mjs";
import { noteDirectorTap, ownerAnswered } from "@/workers/gmail/violation-step.mjs";
import { fineProblem, hearingRule } from "@/workers/gmail/violation-rules.mjs";
import { askerAct, witnessAct } from "./evidence";
import { decisionOn, render } from "./letters";
import { addPerson, type Case, hearingNow, type Letter, mail, moneyOf, newId, note, overLimit, patchCase, people, type Person, personOf, type Sql, today, votesOf, withDb } from "./store";

// 违规案每一步的动作（2026-12-23）。给业主的信一律先成草稿，董事点头够数才寄；见 workers/gmail/violation-case.mjs 开头的规矩。
export class Refused extends Error {}
const EMAIL = /^[^\s<>@,;]+@[^\s<>@,;]+\.[^\s<>@,;]+$/;
const DAY = /^20\d\d-\d\d-\d\d$/;
type Body = Record<string, unknown>;
export const text = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, "").trim().slice(0, max) : "");
export const must = (v: string, say: string) => { if (!v) throw new Refused(say); return v; };
export const emails = (v: unknown) => [...new Set(text(v, 3000).split(/[\s,;]+/).map((x) => x.toLowerCase()).filter(Boolean))];
export const okEmail = (e: string) => EMAIL.test(e) && e.length <= 254 && e !== mailbox.toLowerCase();
const day = (v: unknown, say: string) => { const d = text(v, 10); if (!DAY.test(d) || Number.isNaN(Date.parse(`${d}T12:00:00Z`))) throw new Refused(say); return d; };
const nameOf = (p: Person) => p.name || p.email || "A director";

/** 董事在通知页点“开始”：只给他自己发一封信，别人都还没被联系。 */
export async function startCase(body: Body, ip: string, team: boolean) {
  const a = (body.answers && typeof body.answers === "object" ? body.answers : {}) as Body;
  const f = (k: string, max = 200) => text(a[k], max);
  const state = f("state");
  if (!(FINE_STATES as string[]).includes(state)) throw new Refused("Choose your state first.");
  const rule = must(f("rule", 1500), "Write the rule in the form above.");
  const section = must(f("section", 300), "Say where the rule is written.");
  const observed = must(f("observed", 3000), "Write what was observed.");
  const observedOn = must(f("observedOn", 80), "Give the date it was observed.");
  const directors = emails(body.directors);
  if (!directors.length || directors.length > 15 || !directors.every(okEmail)) throw new Refused("Enter the directors’ email addresses, yours first.");
  const ownerEmail = text(body.ownerEmail, 254).toLowerCase();
  if (ownerEmail && (!okEmail(ownerEmail) || directors.includes(ownerEmail))) throw new Refused("Check the owner’s email address.");
  const ownerAddress = text(body.ownerAddress, 300);
  if (!ownerEmail && !ownerAddress) throw new Refused("Enter the owner’s email or mailing address.");
  const ref = newCaseRef();
  const mine = await withDb(async (sql) => {
    if (await overLimit(sql, `ip:${ip}`, team ? 50 : 5) || await overLimit(sql, `from:${directors[0]}`, team ? 50 : 5)) throw new Refused("Please try again tomorrow.");
    const data = {
      rule, section, observed, observedOn, unit: f("unit"), name: f("name", 100), role: f("role", 100), cureDays: f("cureDays", 20), adopted: a.adopted === true,
      fineAmount: f("fineAmount", 40), manager: f("manager", 100), contact: f("contact", 200) || directors[0],
      recordedCounty: text(body.recordedCounty, 100), recordedOn: text(body.recordedOn, 60), recordedNo: text(body.recordedNo, 60), boughtOn: text(body.boughtOn, 60), challenged: body.challenged === true,
    };
    return sql.begin(async (tx) => {
      const db = tx as unknown as Sql;
      await db`insert into fretgone.violation_case (ref, state, kind, hoa_name, owner_name, owner_address, data, test)
        values (${ref}, ${state}, ${a.condo === true ? "condo" : "hoa"}, ${f("hoaName") || null}, ${f("owner") || null}, ${ownerAddress || null}, ${db.json(data)}, ${team || body.test === true})`;
      let first = "";
      for (const e of directors) { const id = await addPerson(db, ref, "board", e === directors[0] ? data.name || null : null, e); first ||= id; }
      const ownerId = await addPerson(db, ref, "owner", f("owner") || null, ownerEmail || null);
      await db`insert into fretgone.violation_outbox (id, ref, kind, meta) values (${newId()}, ${ref}, 'notice', ${db.json({ ownerId })})`;
      return { id: first, c: { ref, data, hoa_name: f("hoaName") } };
    });
  });
  const sent = await mail(directors[0], startMail(mine.c, mine.id));
  if (sent === "failed") {
    await withDb((sql) => sql`delete from fretgone.violation_case where ref=${ref} and stage='draft'`).catch(() => {});
    throw new Refused("We could not send the email. Check your address and try again.");
  }
  await recordStep("violation_case", "started", ref, state);
}

async function draft(sql: Sql, c: Case, kind: string, meta: Record<string, unknown>) {
  const [owner] = await people(sql, c.ref, "owner");
  const board = await people(sql, c.ref, "board");
  // 同一种信只留最新一封草稿。
  await sql`update fretgone.violation_outbox set status='dropped' where ref=${c.ref} and kind=${kind} and status='draft'`;
  const l = { kind, meta: { ...meta, ownerId: owner.id }, edited: null };
  render(c, l, await moneyOf(sql, c.ref), today()); // 先确认写得出来
  await sql`insert into fretgone.violation_outbox (id, ref, kind, meta, needs) values (${newId()}, ${c.ref}, ${kind}, ${sql.json(l.meta as never)}, ${approvalsNeeded(kind, board.length)})`;
  return approvalsNeeded(kind, board.length);
}

/** 要过半数点头的信：告诉别的董事来看。 */
async function askOthers(sql: Sql, c: Case, me: Person, what: string) {
  for (const p of await people(sql, c.ref, "board")) if (p.id !== me.id && p.email) await mail(p.email, boardMail(c, p.id, "Your approval is needed", [`${nameOf(me)} proposes ${what}. It goes out once more than half of the directors approve.`]));
}
async function tellBoard(sql: Sql, c: Case, subject: string, lines: string[], except = "") {
  for (const p of await people(sql, c.ref, "board")) if (p.id !== except && p.email) await mail(p.email, boardMail(c, p.id, subject, lines));
}

function checkHearing(c: Case, at: Date) {
  const rule = hearingRule(c.state, c.kind);
  const lead = Math.floor((at.getTime() - Date.now()) / 864e5);
  if (lead < rule.noticeDays) throw new Refused(`The owner needs at least ${rule.noticeDays} days’ notice. Pick a later time.`);
  if (!validMeetingTime(at)) throw new Refused("Pick a time within the next 60 days.");
  return rule;
}

async function approve(sql: Sql, c: Case, me: Person, id: string) {
  const [l] = await sql<Letter[]>`update fretgone.violation_outbox set approved = case when ${me.id} = any(approved) then approved else array_append(approved, ${me.id}) end
    where id=${id} and ref=${c.ref} and status='draft' returning *`;
  if (!l) throw new Refused("This letter has already been handled.");
  if (l.approved.length < l.needs) return { waiting: l.needs - l.approved.length };
  const now = today();
  if (l.edited && l.edited_on !== now) throw new Refused("You edited this letter on an earlier day. Check its dates, then save it again.");
  const h = l.kind === "hearing" ? await hearingNow(sql, c.ref) : null;
  if (l.kind === "hearing" && (!h || h.status !== "draft")) throw new Refused("Set the hearing time again.");
  if (h) checkHearing(c, new Date(h.at));
  if (c.stage === "closed") throw new Refused("This matter is closed.");
  const [claimed] = await sql`update fretgone.violation_outbox set status='sending' where id=${id} and status='draft' returning id`;
  if (!claimed) throw new Refused("This letter is already being sent.");
  const [owner] = await people(sql, c.ref, "owner");
  const out = render(c, l, await moneyOf(sql, c.ref), now);
  const result = owner.email ? await mail(owner.email, out) : "sent";
  if (result === "failed") {
    await sql`update fretgone.violation_outbox set status='draft' where id=${id}`;
    throw new Refused("The email could not be sent. Check the owner’s address, or print and mail the letter.");
  }
  await sql`update fretgone.violation_outbox set status=${result}, subject=${out.subject}, body=${out.body}, sent_at=now() where id=${id}`;
  await note(sql, c.ref, "sent", `${TITLE[l.kind]} ${owner.email ? "sent to the owner" : "ready to print and mail"}`, true, me.id);
  await afterSent(sql, c, me, l, out.due, h, now);
  await recordStep("violation_case", `sent_${l.kind}`, c.ref, c.state);
  return { sent: true, paper: !owner.email };
}

export const TITLE: Record<string, string> = {
  notice: "First notice", hearing: "Notice of hearing", decision: "Written decision", settlement: "Offer to settle", demand: "Final request",
  more_time: "Agreement to more time", no_more_time: "Answer about more time", not_fixed: "Answer about the photo", reply: "Answer from the board", closed: "Closing letter",
};

async function afterSent(sql: Sql, c: Case, me: Person, l: Letter, due: string | undefined, h: Awaited<ReturnType<typeof hearingNow>>, now: string) {
  const m = l.meta;
  if (l.kind === "notice") {
    await patchCase(sql, c.ref, { noticedOn: now }, { stage: "noticed", cure_due: due });
    for (const p of await people(sql, c.ref, "board")) if (p.id !== me.id && p.email) await mail(p.email, directorMail(c, p.id, nameOf(me)));
  } else if (l.kind === "more_time") await patchCase(sql, c.ref, { askedTime: null }, { cure_due: due });
  else if (l.kind === "no_more_time") await patchCase(sql, c.ref, { askedTime: null });
  else if (l.kind === "not_fixed") await patchCase(sql, c.ref, { fixedPhoto: null });
  else if (l.kind === "hearing" && h) {
    await sql`update fretgone.violation_hearing set status='set' where id=${h.id}`;
    await patchCase(sql, c.ref, { askedHearing: null, hearingWhen: h.when_text }, { stage: "hearing" });
    for (const p of await people(sql, c.ref)) {
      if (!p.email) continue;
      if (p.role === "decider") await mail(p.email, deciderMail(c, p.id, h.when_text));
      if (p.role === "board") await mail(p.email, boardMail(c, p.id, "The hearing is set", [`When: ${h.when_text}`, "", "The owner has the notice. The link to join and the vote are on your page. Voting opens ten minutes before."]));
    }
  } else if (l.kind === "decision") {
    const d = decisionOn(c, m, now);
    await sql`update fretgone.violation_hearing set status='done' where ref=${c.ref} and status='set'`;
    await patchCase(sql, c.ref, { decision: d }, { stage: d.found ? "decided" : "closed" });
  } else if (l.kind === "settlement") await patchCase(sql, c.ref, { settlement: { terms: m.terms, amount: Number(m.amount), due: m.due } });
  else if (l.kind === "demand") await patchCase(sql, c.ref, { demandOn: now, demandDue: due }, { stage: "demand" });
  else if (l.kind === "closed") {
    const fixedOn = c.data.fixedOn || now;
    await patchCase(sql, c.ref, { fixedOn, ...(c.data.decision ? { decision: { ...c.data.decision, endOn: fixedOn } } : {}) }, { stage: "closed" });
    await sql`update fretgone.violation_outbox set status='dropped' where ref=${c.ref} and status='draft'`;
    const [off] = await sql`update fretgone.violation_hearing set status='dropped' where ref=${c.ref} and status in ('draft','set') returning id`;
    for (const p of await people(sql, c.ref)) if (p.email && p.id !== me.id && (p.role === "board" || (off && p.role === "decider"))) await mail(p.email, boardMail(c, p.id, "This matter is closed", [off ? "It has been resolved, so the hearing will not take place." : "The owner has been told in writing."]));
  }
}

/** 董事能做的事。 */
async function boardAct(sql: Sql, c: Case, me: Person, b: Body) {
  const act = String(b.action);
  const id = text(b.id, 40);
  const live = () => { if (c.stage === "draft") throw new Refused("Send the first notice before this."); if (c.stage === "closed") throw new Refused("This matter is closed."); };
  switch (act) {
    case "approve": return approve(sql, c, me, id);
    case "save": {
      const body = must(text(b.text, 12_000), "The letter is empty.");
      const [l] = await sql`update fretgone.violation_outbox set edited=${body}, edited_on=${today()}, approved='{}' where id=${id} and ref=${c.ref} and status='draft' returning id`;
      if (!l) throw new Refused("This letter has already been handled.");
      return {};
    }
    case "drop": {
      const [l] = await sql<{ kind: string }[]>`update fretgone.violation_outbox set status='dropped' where id=${id} and ref=${c.ref} and status='draft' and kind not in ('notice','decision') returning kind`;
      if (!l) throw new Refused("This letter cannot be discarded.");
      if (l.kind === "hearing") await sql`update fretgone.violation_hearing set status='dropped' where ref=${c.ref} and status='draft'`;
      return {};
    }
    case "more_time": live(); if (day(b.due, "Pick the new date.") <= today()) throw new Refused("Pick a date after today."); await draft(sql, c, "more_time", { due: b.due }); return {};
    case "no_more_time": live(); await draft(sql, c, "no_more_time", { why: text(b.text, 1000) }); return {};
    case "not_fixed": live(); await draft(sql, c, "not_fixed", { why: text(b.text, 1000) }); return {};
    case "reply": live(); await draft(sql, c, "reply", { text: must(text(b.text, 4000), "Write your answer.") }); return {};
    case "close": live(); await draft(sql, c, "closed", { why: text(b.text, 1000) }); return {};
    case "fixed": {
      live();
      const on = day(b.on, "Pick the day it was fixed.");
      if (on > today()) throw new Refused("That day has not come yet.");
      await patchCase(sql, c.ref, { fixedOn: on, ...(c.data.decision ? { decision: { ...c.data.decision, endOn: on } } : {}) });
      await note(sql, c.ref, "fixed", "The board confirmed it is fixed", true, me.id);
      return {};
    }
    case "hearing": {
      live();
      if (["heard", "decided", "settled", "demand"].includes(c.stage)) throw new Refused("A hearing has already been decided in this matter.");
      const at = new Date(text(b.at, 40));
      const tz = text(b.tz, 60) || "America/Los_Angeles";
      if (Number.isNaN(at.getTime())) throw new Refused("Pick the date and time.");
      try { new Intl.DateTimeFormat("en-US", { timeZone: tz }); } catch { throw new Refused("Unknown time zone."); }
      const rule = checkHearing(c, at);
      const amount = b.amount ? Number(String(b.amount).replace(/[$,\s]/g, "")) : 0;
      const per = ["day", "week"].includes(String(b.per)) ? String(b.per) : "once";
      if (amount) {
        const bad = fineProblem(rule, { amount, per, safety: b.safety === true });
        if (bad) throw new Refused(bad);
        if (b.scheduleOk !== true) throw new Refused("Confirm that the amount is in the fine schedule owners already have.");
      }
      if (rule.who === "committee") {
        const list = emails(b.committee);
        const taken = (await people(sql, c.ref)).filter((p) => p.role === "board" || p.role === "owner").map((p) => p.email);
        if (list.length < 3 || list.length > 9 || !list.every(okEmail) || list.some((e) => taken.includes(e))) throw new Refused("Enter at least three committee members who are not directors.");
        if (b.committeeOk !== true) throw new Refused("Confirm that nobody on the committee is an officer, director, employee or close relative.");
        await sql`update fretgone.violation_person set active=false where ref=${c.ref} and role='decider'`;
        for (const e of list) await addPerson(sql, c.ref, "decider", null, e);
      }
      const room = await newMeetingLink();
      const when = formatWhen(at, tz);
      await sql`update fretgone.violation_hearing set status='dropped' where ref=${c.ref} and status in ('draft','set')`;
      await sql`insert into fretgone.violation_hearing (id, ref, at, tz, when_text, meet_url, phone, amount, per) values (${newId()}, ${c.ref}, ${at}, ${tz}, ${when}, ${room.url}, ${room.phone ?? null}, ${amount || null}, ${per})`;
      await draft(sql, c, "hearing", { when, meetUrl: room.url, phone: room.phone, amount: amount || null, per });
      return {};
    }
    case "settlement": {
      live();
      const amount = Number(String(b.amount ?? "").replace(/[$,\s]/g, ""));
      const owed = ledger(c.data.decision, await moneyOf(sql, c.ref), today()).balance;
      if (!Number.isFinite(amount) || amount < 0 || amount > owed) throw new Refused(`Enter an amount from $0 to ${usd(owed)}.`);
      const due = day(b.due, "Pick the date.");
      if (due < addDays(today(), 7)) throw new Refused("Give the owner at least 7 days.");
      const needs = await draft(sql, c, "settlement", { terms: must(text(b.terms, 1500), "Write what the owner should do."), amount, due });
      if (needs > 1) await askOthers(sql, c, me, "an offer to settle");
      return {};
    }
    case "demand": {
      live();
      if (!c.data.decision?.found) throw new Refused("A final request comes after the written decision.");
      if (await draft(sql, c, "demand", {}) > 1) await askOthers(sql, c, me, "a final request to the owner");
      return {};
    }
    case "money": {
      const amount = Number(String(b.amount ?? "").replace(/[$,\s]/g, ""));
      const on = day(b.on, "Pick the day it was received.");
      const owed = ledger(c.data.decision, await moneyOf(sql, c.ref), today()).balance;
      if (!Number.isFinite(amount) || amount <= 0 || amount > owed) throw new Refused(`Enter an amount up to ${usd(owed)}.`);
      if (on > today()) throw new Refused("That day has not come yet.");
      await sql`insert into fretgone.violation_money (ref, on_date, kind, amount, by_person) values (${c.ref}, ${on}, 'payment', ${amount}, ${me.id})`;
      await note(sql, c.ref, "payment", `The board recorded a payment of ${usd(amount)}`, true, me.id);
      return {};
    }
    case "checked": {
      if (c.stage === "closed") throw new Refused("This matter is closed.");
      if (typeof b.noticed !== "boolean") throw new Refused("Say whether you noticed it.");
      const where = must(text(b.text, 300), "Say where you checked.");
      await note(sql, c.ref, "checked", `${b.noticed ? "Checked and noticed it too" : "Checked and did not notice it"}: ${where}`, false, me.id);
      return {};
    }
    case "neighbors": {
      // 通知发出以前就能请邻居记：没有当场的记录，第一封通知也站不住。
      if (c.stage === "closed") throw new Refused("This matter is closed.");
      const list = emails(b.emails);
      if (!list.length || list.length > 10 || !list.every(okEmail)) throw new Refused("Enter up to 10 email addresses.");
      const known = new Set((await people(sql, c.ref)).map((p) => p.email));
      const fresh = list.filter((e) => !known.has(e));
      if (!fresh.length) throw new Refused("They already have a link.");
      if (await overLimit(sql, `neighbors:${c.ref}`, 5)) throw new Refused("Please try again tomorrow.");
      let sent = 0;
      for (const e of fresh) { const p = await addPerson(sql, c.ref, "neighbor", null, e); if (await mail(e, neighborMail(c, p)) !== "failed") sent++; }
      await note(sql, c.ref, "asked", `${sent} neighbor${sent === 1 ? "" : "s"} asked ${sensed(c) ? "to record when they notice it" : "for a photo"}`, false, me.id);
      return {};
    }
    case "director": {
      const e = text(b.email, 254).toLowerCase();
      if (!okEmail(e) || (await people(sql, c.ref)).some((p) => p.email === e)) throw new Refused("Check the email address.");
      if ((await people(sql, c.ref, "board")).length >= 15) throw new Refused("That is the most directors we can add.");
      const p = await addPerson(sql, c.ref, "board", null, e);
      if (c.stage !== "draft") await mail(e, directorMail(c, p, nameOf(me)));
      return {};
    }
    case "share": {
      const [p] = await sql`update fretgone.violation_photo set shared=${b.shared === true} where id=${id} and ref=${c.ref} returning id`;
      if (!p) throw new Refused("That photo is not here.");
      return {};
    }
    case "mailed": {
      const on = day(b.on, "Pick the day you mailed it.");
      if (on > today()) throw new Refused("That day has not come yet.");
      const [l] = await sql<{ kind: string }[]>`update fretgone.violation_outbox set mailed_on=${on}, tracking=${text(b.tracking, 60) || null} where id=${id} and ref=${c.ref} and status in ('sent','unsure') returning kind`;
      if (!l) throw new Refused("Send the letter first.");
      await note(sql, c.ref, "mailed", `${TITLE[l.kind]} mailed on paper`, true, me.id);
      return {};
    }
    case "vote": return vote(sql, c, me, b);
    default: throw new Refused("Unknown action.");
  }
}

async function vote(sql: Sql, c: Case, me: Person, b: Body) {
  const rule = hearingRule(c.state, c.kind);
  if (me.role !== (rule.who === "committee" ? "decider" : "board")) throw new Refused("In your state the committee decides this, not the board.");
  const h = await hearingNow(sql, c.ref);
  if (!h || h.status !== "set" || !["hearing", "heard"].includes(c.stage)) throw new Refused("There is no open hearing.");
  const [gone] = await sql`select 1 from fretgone.violation_outbox where ref=${c.ref} and kind='decision' and status not in ('draft','dropped')`;
  if (gone) throw new Refused("The decision has already been sent.");
  if (votingState(new Date(h.at)) !== "open") throw new Refused("Voting is open only during the hearing.");
  const name = must(text(b.name, 100) || me.name || "", "Enter your full name.");
  if (typeof b.found !== "boolean") throw new Refused("Choose yes or no.");
  // 听证前改好就不罚的州：有确认的整改日就不收罚款票。
  const cured = rule.curedStops && c.data.fixedOn;
  const fine = b.found && b.fine === true && Boolean(h.amount) && !cured;
  await sql`update fretgone.violation_person set name=${name} where id=${me.id}`;
  await sql`insert into fretgone.violation_vote (hearing_id, person_id, name, found, fine) values (${h.id}, ${me.id}, ${name}, ${b.found}, ${fine})
    on conflict (hearing_id, person_id) do update set name=excluded.name, found=excluded.found, fine=excluded.fine, at=now()`;
  const deciders = await people(sql, c.ref, rule.who === "committee" ? "decider" : "board");
  const result = tally([...await votesOf(sql, h.id)], deciders.length);
  const meta = { found: result.found, fine: result.fine, amount: h.amount, per: h.per, yes: result.yes, no: result.no, when: h.when_text, attended: h.owner_came };
  // 票够了就出决定书草稿；草稿没寄出、会还没散，剩下的人照样能投，反对票也记进去。有人改票又不够了，就退回继续投。
  if (result.settled) {
    // 先切阶段再写决定书，两人同时投最后一票也只告诉一次。
    const [won] = await sql`update fretgone.violation_case set stage='heard', updated_at=now() where ref=${c.ref} and stage='hearing' returning ref`;
    await draft(sql, { ...c, stage: "heard" }, "decision", meta);
    if (won) await tellBoard(sql, c, "The vote is in", ["More than half have voted the same way.", "", `When everyone has voted, read the written decision and send it. ${rule.decisionStated ? `It has to reach the owner within ${rule.decisionDays} days.` : "Send it within a few days."}`]);
  } else if (c.stage === "heard") {
    await sql`update fretgone.violation_outbox set status='dropped' where ref=${c.ref} and kind='decision' and status='draft'`;
    await patchCase(sql, c.ref, {}, { stage: "hearing" });
  }
  return {};
}

/** 邻居当场点一下：记时间，请董事马上去公共区域核实。同一人十分钟内重复点只算一次；半小时内只叫董事一次。 */
async function neighborAct(sql: Sql, c: Case, me: Person, b: Body) {
  if (b.action !== "noticed") throw new Refused("Unknown action.");
  if (c.stage === "closed") throw new Refused("This matter is closed.");
  if (!sensed(c)) throw new Refused("Please send a photo instead.");
  const recent = await sql<{ mine: boolean; fresh: boolean }[]>`select person_id = ${me.id} as mine, at > now() - interval '10 minutes' as fresh from fretgone.violation_event where ref=${c.ref} and kind='noticed' and at > now() - interval '30 minutes'`;
  if (recent.some((r) => r.mine && r.fresh)) return {};
  const words = text(b.text, 500);
  await note(sql, c.ref, "noticed", `Noticed it.${words ? ` ${words}` : ""}`, false, me.id);
  if (!recent.length) for (const p of await people(sql, c.ref, "board")) if (p.email) await mail(p.email, checkNowMail(c, p.id));
  return {};
}

type Step = (due: { vid: string; id: number }) => unknown;

/** 业主在页面上回应：先接回发起的董事的对话（violation-step.mjs），接手了且寄得到他邮箱的不再另发给他。 */
async function tellOfOwner(sql: Sql, c: Case, me: Person, step: Step | undefined, subject: string, lines: string[]) {
  const taken = await ownerAnswered(sql, c.ref, `page:${me.id}`, `${subject}\n\n${lines.join("\n")}`, step).catch((e) => (console.warn("owner reply not handed over", e instanceof Error ? e.message.slice(0, 120) : "unknown"), null));
  await tellBoard(sql, c, subject, lines, taken ?? "");
}

async function ownerAct(sql: Sql, c: Case, me: Person, b: Body, step?: Step) {
  if (c.stage === "closed") throw new Refused("This matter is closed.");
  const say = text(b.text, 5000);
  const h = await hearingNow(sql, c.ref);
  switch (String(b.action)) {
    case "time": {
      const due = day(b.due, "Pick the date you can be done by.");
      if (due <= today()) throw new Refused("Pick a date after today.");
      await patchCase(sql, c.ref, { askedTime: due });
      await note(sql, c.ref, "owner", `Asked for more time, until ${human(due)}.${say ? ` ${say}` : ""}`, true, me.id);
      await tellOfOwner(sql, c, me, step, "The owner asks for more time", [`They ask for time until ${due}.`, ...(say ? ["", say] : [])]);
      return {};
    }
    case "hearing":
      if (!["noticed", "hearing"].includes(c.stage)) throw new Refused("The hearing has already taken place. Write to the board below.");
      await patchCase(sql, c.ref, { askedHearing: today() });
      await note(sql, c.ref, "owner", `Asked for a hearing.${say ? ` ${say}` : ""}`, true, me.id);
      await tellOfOwner(sql, c, me, step, "The owner asks for a hearing", [...(say ? [say, ""] : []), "Set the time on your page. No fine can be decided before it."]);
      return {};
    case "say":
      must(say, "Write your message.");
      await note(sql, c.ref, "owner", say, true, me.id);
      await tellOfOwner(sql, c, me, step, "The owner wrote to the board", [say]);
      return {};
    case "statement":
      if (!h || h.status !== "set") throw new Refused("There is no open hearing.");
      await sql`update fretgone.violation_hearing set statement=${must(say, "Write your statement.")} where id=${h.id}`;
      await note(sql, c.ref, "owner", "Gave a written statement for the hearing", true, me.id);
      return {};
    case "came":
      if (h?.status === "set" && votingState(new Date(h.at)) === "open") await sql`update fretgone.violation_hearing set owner_came=true where id=${h.id}`;
      return {};
    case "accept": {
      const s = c.data.settlement;
      if (!s || s.acceptedOn) throw new Refused("There is no open offer.");
      if (s.due < today()) throw new Refused("The offer has ended. Write to the board below.");
      const name = must(text(b.name, 100), "Type your full name.");
      const owed = ledger(c.data.decision, await moneyOf(sql, c.ref), today()).balance;
      const now = today();
      const [won] = await sql`update fretgone.violation_case set stage='settled', updated_at=now() where ref=${c.ref} and stage in ('noticed','hearing','decided','demand') returning ref`;
      if (!won) throw new Refused("There is no open offer.");
      if (owed > s.amount) await sql`insert into fretgone.violation_money (ref, on_date, kind, amount, note) values (${c.ref}, ${now}, 'credit', ${Math.round((owed - s.amount) * 100) / 100}, 'settlement')`;
      await patchCase(sql, c.ref, { settlement: { ...s, acceptedBy: name, acceptedOn: now }, ...(c.data.decision ? { decision: { ...c.data.decision, endOn: c.data.decision.endOn ?? now } } : {}) });
      await note(sql, c.ref, "owner", `${name} accepted the offer to settle`, true, me.id);
      await tellOfOwner(sql, c, me, step, "The owner accepted your offer", [`${name} accepted. Due by ${s.due}.`]);
      return {};
    }
    default: throw new Refused("Unknown action.");
  }
}

export async function act(key: string, body: Body, from: { vid?: string | null; step?: Step } = {}) {
  return withDb(async (sql) => {
    const who = await personOf(sql, key);
    if (!who) throw new Refused("This link is not valid.");
    if (await overLimit(sql, `act:${who.me.id}`, 150)) throw new Refused("Please try again tomorrow.");
    if (who.me.role === "board") {
      const done = await boardAct(sql, who.c, who.me, body);
      // 董事用私人链接操作的这个浏览器里有对话：记下，业主回应时接回那里。
      await noteDirectorTap(sql, who.c.ref, from.vid, who.me.id).catch(() => {});
      return done;
    }
    if (who.me.role === "owner") return ownerAct(sql, who.c, who.me, body, from.step);
    if (who.me.role === "neighbor") return neighborAct(sql, who.c, who.me, body);
    if (who.me.role === "asker") return askerAct(sql, who.c, who.me, body);
    if (who.me.role === "witness") return witnessAct(sql, who.c, who.me, body);
    if (who.me.role === "decider" && body.action === "vote") return vote(sql, who.c, who.me, body);
    throw new Refused("Unknown action.");
  });
}
