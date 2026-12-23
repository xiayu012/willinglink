import "server-only";

import { votingState } from "@/lib/fretgone/board-meeting/rules";
import { claimFacts, ledger, nextStep, noticedLog, sc100Values, sensed, usd } from "@/workers/gmail/violation-case.mjs";
import { human } from "@/workers/gmail/dates.mjs";
import { hearingRule, smallClaims, smallClaimsText } from "@/workers/gmail/violation-rules.mjs";
import { TITLE } from "./actions";
import { render } from "./letters";
import { readingText } from "./photo-check";
import { eventsOf, hearingNow, lettersOf, maySee, moneyOf, people, personOf, photosOf, today, votesOf, withDb } from "./store";

// 每个人打开自己的链接看到的东西。谁看不到什么在这里定：业主看不到邻居是谁、没被采用的照片、董事内部的事；邻居只看得到自己交的照片和自己记的时间。
const stamp = (d: Date) => new Date(d).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short", timeZone: "America/Los_Angeles" });

export async function loadView(key: string) {
  return withDb(async (sql) => {
    const who = await personOf(sql, key);
    if (!who) return null;
    const { me, c } = who;
    const now = today();
    // 一条连接，一句一句查。
    const everyone = await people(sql, c.ref);
    const letters = await lettersOf(sql, c.ref);
    const events = await eventsOf(sql, c.ref);
    const photos = await photosOf(sql, c.ref);
    const money = await moneyOf(sql, c.ref);
    const h = await hearingNow(sql, c.ref);
    const votes = h ? [...await votesOf(sql, h.id)] : [];
    const board = me.role === "board";
    const rule = hearingRule(c.state, c.kind);
    const decides = rule.who === "committee" ? "decider" : "board";
    const deciders = everyone.filter((p) => p.role === decides).length;
    const account = ledger(c.data.decision, [...money], now);
    const nameOf = (id: string | null) => {
      const p = everyone.find((x) => x.id === id);
      if (!p) return "";
      if (p.role === "owner") return me.role === "owner" ? "You" : "The owner";
      if (!board) return "The board";
      return p.role === "neighbor" ? `Neighbor ${p.email ?? ""}` : p.name || p.email || "";
    };
    const court = board && ["decided", "demand", "settled"].includes(c.stage) && c.data.decision?.found;
    const sc = smallClaims(c.state);
    return {
      role: me.role, myName: me.name ?? "", stage: c.stage, state: c.state, today: now,
      hoa: c.hoa_name || "The association", owner: board ? c.owner_name || "" : "", unit: me.role === "neighbor" ? "" : c.data.unit || "",
      rule: c.data.rule, section: c.data.section, observed: c.data.observed, observedOn: c.data.observedOn,
      cureDue: c.cure_due ? human(c.cure_due) : "", next: board ? (c.stage !== "draft" && letters.some((l) => l.status === "draft" && !l.approved.includes(me.id)) ? "A letter is waiting for you. Read it and send it." : nextStep(c, now)) : "",
      askedTime: c.data.askedTime ? human(c.data.askedTime) : "", askedTimeOn: c.data.askedTime ?? "", askedHearing: Boolean(c.data.askedHearing), fixedOn: c.data.fixedOn ?? "", // 回信草稿已经在等董事点头，就不再问同一件事。
      fixedPhoto: board && !letters.some((l) => l.status === "draft" && (l.kind === "not_fixed" || l.kind === "closed")) ? c.data.fixedPhoto ?? "" : "",
      drafts: board ? letters.filter((l) => l.status === "draft").map((l) => {
        const r = render(c, l, [...money], now);
        return { id: l.id, kind: l.kind, title: TITLE[l.kind], subject: r.subject.replace(/\s*\[FG-VC-[^\]]+\]/, ""), body: r.body, needs: l.needs, approved: l.approved.length, mine: l.approved.includes(me.id) };
      }) : [],
      sent: board || me.role === "owner" ? letters.filter((l) => l.status === "sent" || l.status === "unsure").map((l) => ({ id: l.id, title: TITLE[l.kind], on: l.sent_at ? stamp(l.sent_at) : "", body: l.body ?? "", mailedOn: l.mailed_on ? human(l.mailed_on) : "", tracking: board ? l.tracking ?? "" : "", unsure: board && l.status === "unsure" })) : [],
      ownerEmail: board ? everyone.find((p) => p.role === "owner")?.email ?? "" : "",
      photos: photos.filter((p) => maySee(me, p)).map((p) => ({ id: p.id, by: board ? nameOf(p.person_id) : p.person_id === me.id ? "You" : p.role === "owner" ? "The owner" : "From the board", on: stamp(p.at), note: board || p.person_id === me.id ? p.note ?? "" : "", shared: p.shared, fromOwner: p.role === "owner", reading: board ? readingText(p.reading) : "", sha256: board ? p.sha256 : "" })),
      // 烟味、噪音这类拍不到的事：当场记下的时间。邻居只看自己的；业主从定下听证起看得到全部时间，包括董事去看了却没发现的。
      sensed: sensed(c),
      noticed: noticedLog(events.filter((e) => me.role === "neighbor" ? e.person_id === me.id : board || me.role === "decider" || Boolean(h && h.status !== "draft")), board || me.role === "neighbor").map((e) => ({ ...e, at: stamp(e.at) })),
      events: me.role === "neighbor" || me.role === "decider" ? [] : events.filter((e) => board || e.shared).map((e) => ({ on: stamp(e.at), who: nameOf(e.person_id), text: e.text })),
      hearing: h && (board || h.status !== "draft") && me.role !== "neighbor" ? {
        when: h.when_text, status: h.status, voting: votingState(new Date(h.at)), url: h.status === "set" ? h.meet_url ?? "" : "", phone: h.status === "set" ? h.phone ?? "" : "",
        fine: h.amount ? `${usd(h.amount)}${h.per === "day" ? " a day" : h.per === "week" ? " for each 7 days" : ""}` : "", statement: h.statement ?? "",
        votes: me.role === "owner" ? [] : votes.map((v) => ({ name: v.name, found: v.found, fine: v.fine })), deciders,
        mayVote: me.role === decides, voted: votes.some((v) => v.person_id === me.id), cured: rule.curedStops && Boolean(c.data.fixedOn),
      } : null,
      account: c.data.decision?.found && me.role !== "neighbor" && me.role !== "decider" ? { rows: account.rows.map((r) => ({ on: human(r.on), text: r.text, amount: `${r.amount < 0 ? "-" : ""}${usd(Math.abs(r.amount))}` })), balance: usd(account.balance), owed: account.balance > 0, due: human(c.data.decision.payDue) } : null,
      offer: c.data.settlement && me.role !== "neighbor" && me.role !== "decider" ? { terms: c.data.settlement.terms, amount: usd(c.data.settlement.amount), due: human(c.data.settlement.due), accepted: c.data.settlement.acceptedBy ?? "", open: !c.data.settlement.acceptedOn && c.data.settlement.due >= now } : null,
      rules: board ? { noticeDays: rule.noticeDays, stated: rule.noticeStated, law: rule.law ?? "", notes: rule.notes, committee: rule.who === "committee", daily: rule.daily, weekly: rule.weekly, safety: rule.safety, paper: rule.paper, fine: String(c.data.fineAmount ?? "").replace(/[^\d.]/g, "") } : null,
      directors: board ? everyone.filter((p) => p.role === "board").map((p) => p.name || p.email || "") : [],
      court: court ? { text: smallClaimsText(c.state), lawyer: sc.by === "lawyer", owed: account.balance > 0, facts: claimFacts(c, account), forms: c.state === "California" && account.balance > 0 ? sc100Values(c, account) : null } : null,
    };
  });
}
export type View = NonNullable<Awaited<ReturnType<typeof loadView>>>;
