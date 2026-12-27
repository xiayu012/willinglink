import "server-only";

import { human } from "@/workers/gmail/dates.mjs";
import { nextStep, planOf } from "@/workers/gmail/special-assessment.mjs";
import { ballotText, cap, countText, homeAccount, homesOf, loanOf, owed, raise, rowsOf, sharedBody, tally, thresholdLines, usd, voteHomes, workShare } from "@/workers/gmail/special-assessment-letter.mjs";
import { termText } from "@/workers/gmail/loan-rules.mjs";
import { planNotes } from "@/workers/gmail/special-assessment-rules.mjs";
import { motionTitle } from "@/workers/gmail/owner-motion.mjs";
import { titleOf } from "./actions";
import { eventsOf, lettersOf, moneyOf, people, personOf, today, votesOf, withDb } from "./store";

// 每个人打开自己链接看到的东西。业主只看得到总数和自己那户；谁投了什么、谁欠多少，只有董事看得到。
const stamp = (d: Date) => new Date(d).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short", timeZone: "America/Los_Angeles" });

export async function loadAssessment(key: string) {
  return withDb(async (sql) => {
    const who = await personOf(sql, key);
    if (!who) return null;
    const { me, c } = who;
    const d = c.data;
    const now = today();
    const board = me.role === "board";
    const everyone = [...await people(sql, c.ref)];
    const owners = everyone.filter((p) => p.role === "owner");
    const homes = homesOf(owners);
    const plan = planOf(c, homes.length);
    const vh = voteHomes(c, homes);
    const votes = [...await votesOf(sql, c.ref)];
    const money = [...await moneyOf(sql, c.ref)];
    const letters = await lettersOf(sql, c.ref);
    const events = [...await eventsOf(sql, c.ref)];
    const mails = await sql<{ id: string; letter_id: string; person_id: string; email: string | null; subject: string; body: string; status: string; at: Date }[]>`
      select id::text, letter_id, person_id, email, subject, body, status, at from fretgone.special_assessment_mail where ref=${c.ref} ${board ? sql`` : sql`and person_id=${me.id}`} order by id`;
    const count = tally(plan, vh, votes.filter((v) => v.counted), Boolean(d.result), d.totals ?? null);
    const account = (home: string) => homeAccount(rowsOf(c, homes, home), money.filter((m) => m.home === home).reduce((a, m) => a + m.amount, 0), now);
    const levied = Boolean(d.leviedOn);
    const plans = d.plans ?? {};
    const voting = c.stage === "voting" && !d.result && !d.emergency;
    const over = d.meeting ? Date.now() > new Date(d.meeting.at).getTime() : false;
    const l = loanOf(d);
    const base = {
      loan: l ? { amount: usd(l.amount), rate: `${l.rate}%`, term: termText(l.months), monthly: usd(l.monthly), total: usd(l.total), interest: usd(l.interest), spend: l.spend } : null,
      motion: d.motion ? { title: motionTitle(d.motion) ?? "", text: d.motion.kind === "removal" ? `Remove ${d.motion.person} from the board.` : d.motion.kind === "election" ? "" : d.motion.text, candidates: d.motion.kind === "election" ? d.motion.candidates ?? [] : [], elect: Boolean(plan.elect), open: plan.mode === "open", secretLaw: plan.secretLaw ?? "" } : null,
      role: me.role, stage: c.stage, today: now, hoa: c.hoa_name || "The association", project: cap(d.project), reason: cap(d.reason), total: usd(d.total), reserves: d.reserves ? usd(d.reserves) : "", raise: usd(raise(d)),
      dues: d.dues ? { now: d.dues.now ? usd(d.dues.now) : "", monthly: usd(d.dues.monthly), from: human(d.dueOn), lines: d.dues.lines, settled: Boolean(d.leviedOn) } : null,
      emergency: Boolean(d.emergency), mode: plan.mode, secret: plan.secret, online: d.online, howToPay: d.howToPay,
      threshold: d.emergency ? [] : thresholdLines(plan, vh), result: d.result ? { passed: d.result.passed, text: d.result.text } : null,
      meeting: d.meeting && !d.emergency ? { ...d.meeting, over } : null, voting,
      count: plan.mode !== "board" && !plan.secret && !d.emergency ? { text: countText(vh, count), yes: count.yes, no: count.no, all: count.all, outcome: count.outcome } : null,
    };
    if (!board) {
      const mine = votes.find((v) => v.home === me.home);
      const acc = account(me.home);
      return {
        ...base, board: null,
        owner: {
          name: me.name ?? "", unit: me.unit ?? "", share: usd(acc.lines.reduce((a, l) => a + l.amount, 0)), levied, balance: usd(acc.balance), owes: acc.balance > 0, overdue: acc.overdue > 0 ? usd(acc.overdue) : "",
          lines: acc.lines.map((l) => ({ due: human(l.due), amount: usd(l.amount), paid: levied && l.open <= 0, open: usd(l.open) })), plan: plans[me.home] ? { text: plans[me.home].text, until: human(plans[me.home].until) } : null,
          loan: l ? { monthly: usd(acc.lines[0].amount), term: termText(acc.lines.length), first: human(acc.lines[0].due), last: human(acc.lines[acc.lines.length - 1].due), work: usd(workShare(c, homes, me.home)), interest: usd(Math.max(0, acc.lines.reduce((a, x) => a + x.amount, 0) - workShare(c, homes, me.home))), next: acc.next ? human(acc.next.due) : "", paid: usd(acc.paid) } : null,
          vote: mine ? { yes: mine.yes, counted: mine.counted, method: mine.method } : null, ballot: (plan.elect && !plan.secretLaw) || (plan.mode !== "board" && !plan.secret && !d.online) ? ballotText(c, plan, me, acc.lines.reduce((a, l) => a + l.amount, 0)) : "",
          letters: mails.map((m) => ({ id: m.id, subject: m.subject.replace(/\s*\[FG-SA-[^\]]+\]/, ""), body: m.body, on: stamp(m.at) })),
          talk: events.filter((e) => (e.person_id === me.id && ["owner", "ask_plan", "says_paid", "email"].includes(e.kind)) || e.kind === `answer:${me.id}`).map((e) => ({ mine: e.person_id === me.id, text: e.text, on: stamp(e.at) })),
        },
      };
    }
    const rows = homes.map((h) => {
      const v = votes.find((x) => x.home === h.home);
      const acc = account(h.home);
      return { home: h.home, unit: h.unit, share: usd(acc.lines.reduce((a, l) => a + l.amount, 0)), vote: v ? { yes: v.yes, counted: v.counted, method: v.method } : null, paid: usd(acc.paid), balance: usd(acc.balance), owes: acc.balance > 0, late: acc.overdue > 0 ? usd(acc.overdue) : "", plan: Boolean(plans[h.home]), mails: owners.filter((p) => p.home === h.home).map((p) => ({ id: p.id, name: p.name ?? "", email: p.email ?? "" })) };
    });
    const first = owners[0];
    const collected = money.reduce((a, m) => a + m.amount, 0);
    const letterDue = first ? rowsOf(c, homes, first.home).map((r) => human(r.due)) : [];
    return {
      ...base, owner: null,
      board: {
        next: letters.some((l) => l.status === "draft" && !l.approved.includes(me.id)) && c.stage !== "draft" ? "A letter is waiting for you. Read it and approve it." : nextStep(c, plan, count, now),
        notes: plan.motion ? plan.unclear ?? [] : planNotes({ ...d, state: c.state }, plan), noticeMin: plan.noticeMin, noticeMax: plan.noticeMax, mayEmergency: Boolean(plan.emergency) && ["draft", "voting"].includes(c.stage) && !d.emergency && !d.result,
        emergencyRule: plan.emergency ? `${plan.emergency.law ? `${plan.emergency.law} allows it${plan.emergency.only ? ` for ${plan.emergency.only}` : ""}.` : "No statute we read covers this, so rely on your documents."} ${plan.emergency.needs === "all" ? "Every director must approve." : plan.emergency.needs === "two-thirds" ? "Two-thirds of the directors must approve." : "More than half of the directors must approve."}` : "",
        rate: d.loan?.rate ?? 0, years: d.loan ? d.loan.months / 12 : 0, mayTerms: Boolean(d.loan) && (c.stage === "draft" || (c.stage === "voting" && Boolean(d.result?.passed))), dueOn: d.dueOn, installments: d.installments, dues: letterDue,
        drafts: letters.filter((l) => l.status === "draft").map((l) => ({ id: l.id, kind: l.kind, title: titleOf(l.kind, Boolean(d.dues), Boolean(d.motion)), body: l.edited ?? sharedBody(l.kind, c, plan, vh, l.meta), needs: l.needs, approved: l.approved.length, mine: l.approved.includes(me.id) })),
        sent: letters.filter((l) => l.status === "sent").map((l) => { const m = mails.filter((x) => x.letter_id === l.id); const n = (s: string) => m.filter((x) => x.status === s).length; return { id: l.id, title: titleOf(l.kind, Boolean(d.dues), Boolean(d.motion)), on: l.sent_at ? stamp(l.sent_at) : "", sent: n("sent"), waiting: n("queued") + n("sending"), trouble: m.filter((x) => x.status === "failed" || x.status === "unsure").map((x) => x.email ?? ""), paper: m.filter((x) => x.status === "paper").map((x) => x.body), proof: m.map((x) => `${owners.find((p) => p.id === x.person_id)?.unit ?? ""}: ${x.status === "paper" ? "on paper" : `${x.email}, ${x.status}, ${stamp(x.at)}`}`) }; }),
        homes: rows, collected: usd(collected), outstanding: usd(Math.max(0, owed(d) - collected)), lateCount: rows.filter((r) => r.late).length,
        directors: everyone.filter((p) => p.role === "board").map((p) => p.name || p.email || ""),
        talk: events.filter((e) => ["owner", "ask_plan", "says_paid", "email"].includes(e.kind) && owners.some((p) => p.id === e.person_id)).reverse().map((e) => { const p = owners.find((x) => x.id === e.person_id); return { id: e.id, person: p?.id ?? "", home: p?.home ?? "", from: [p?.unit, p?.name].filter(Boolean).join(", "), kind: e.kind, text: e.text, on: stamp(e.at), answered: events.some((x) => x.kind === `answer:${p?.id}` && new Date(x.at) > new Date(e.at)) }; }),
        events: events.filter((e) => ["sent", "vote", "result", "money", "plan"].includes(e.kind)).map((e) => ({ text: e.text, on: stamp(e.at) })),
      },
    };
  });
}
export type View = NonNullable<Awaited<ReturnType<typeof loadAssessment>>>;
