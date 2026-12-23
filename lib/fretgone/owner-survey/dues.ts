import "server-only";

import { amount, checkMeeting, day, draft, percent, Refused, room } from "@/lib/fretgone/assessment/actions";
import { addPerson, type Case, type CaseData } from "@/lib/fretgone/assessment/store";
import { recordStep } from "@/lib/fretgone/funnel";
import { text } from "@/lib/fretgone/violation/actions";
import { mail, type Sql } from "@/lib/fretgone/violation/store";
import { human } from "@/workers/gmail/dates.mjs";
import { stepLine } from "@/workers/gmail/dues-rules.mjs";
import { addDays } from "@/workers/gmail/fine-dispute.mjs";
import { byOwner } from "@/workers/gmail/owner-survey.mjs";
import { countHomes, duesPick, homesOf, usd } from "@/workers/gmail/owner-survey-count.mjs";
import { planOf, startMail } from "@/workers/gmail/special-assessment.mjs";
import { assessmentUrl, newCaseRef } from "@/workers/gmail/special-assessment-link.mjs";
import { planNotes } from "@/workers/gmail/special-assessment-rules.mjs";
import type { Person, Survey } from "./actions";

/* 从“各户选了多少”接到“本州法定的那一步”（2026-12-23）。
 * 不另起一套：开一件 special_assessment 案子，data.dues 有值就按会费写信、按会费的州规则走。名单和份额从征询直接带过去，董事不用再填。 */

/** 业主发起的那位有管理页，但不是董事，不能替董事会走这一步。 */
export const isDirector = (s: Survey, me: Person) => me.role === "board" && !(me.starter && byOwner(s));

type Docs = Pick<CaseData, "docs" | "docsPct" | "docsBase" | "quorumPct">;
const SILENT: Docs = { docs: "silent", docsPct: 50, docsBase: "all", quorumPct: 0 };
const planFor = (s: Survey, homes: number, monthly: number, docs: Docs) => planOf({ data: { ...docs, dues: { now: s.dues?.now ?? 0, monthly } }, state: s.dues?.state, kind: s.dues?.kind }, homes);

/** 结束后董事页上那张卡：推荐哪一档、每一档在本州要走哪一步；已经开始了就给他自己的链接。 */
export async function adoptView(sql: Sql, s: Survey, me: Person, people: Person[], count: ReturnType<typeof countHomes>) {
  const homes = homesOf(people).length;
  const pick = duesPick(s.options, count);
  if (s.dues?.vote) {
    const [v] = await sql<{ stage: string; data: CaseData }[]>`select stage, data from fretgone.special_assessment where ref=${s.dues.vote}`;
    const [mine] = await sql<{ id: string }[]>`select id from fretgone.special_assessment_person where ref=${s.dues.vote} and role='board' and lower(email)=${me.email ?? ""} and active limit 1`;
    const failed = Boolean(v) && (v.stage === "failed" || (v.stage === "closed" && !v.data.leviedOn));
    if (v && !failed) return {
      started: { monthly: usd(v.data.dues?.monthly), url: isDirector(s, me) && mine ? assessmentUrl(mine.id) : "", settled: v.data.leviedOn ? human(v.data.dueOn) : "", when: v.data.meeting?.when ?? "", draft: v.stage === "draft" },
      pick: 0, tiers: [], byShare: false,
    };
  }
  return {
    started: null, pick: pick?.cost ?? 0, byShare: Boolean(s.dues?.weights),
    tiers: s.options.map((o) => {
      const plan = planFor(s, homes, Number(o.cost), SILENT);
      return { cost: Number(o.cost), label: `${usd(o.cost)} a month`, step: stepLine(plan), notes: planNotes({ state: s.dues?.state, docs: "silent" }, plan), votes: plan.mode !== "board" && !plan.secret, noticeMin: plan.noticeMin, noticeMax: plan.noticeMax, dueMin: Math.max(plan.dueMin, 10) };
    }),
  };
}

/** 董事点“写通知”：开案子、写好草稿。业主还没被联系，要等他在那一页点头。 */
export async function startDuesVote(sql: Sql, s: Survey, me: Person, people: Person[], b: Record<string, unknown>) {
  const dues = s.dues;
  if (!dues) throw new Refused("Please try again.");
  const monthly = amount(b.monthly, "Choose the amount.");
  const tier = s.options.find((o) => Number(o.cost) === monthly);
  if (!tier) throw new Refused("Choose one of the amounts owners were asked about.");
  const homes = homesOf(people);
  const owners = people.filter((p) => p.role === "owner");
  const wants = b.docs === "vote";
  const docsPct = text(b.docsPct, 12) ? percent(b.docsPct) : 50;
  if (wants && !docsPct) throw new Refused("Write the percentage your documents ask for, for example 67.");
  const docs: Docs = { docs: wants ? "vote" : b.docs === "none" ? "none" : "silent", docsPct, docsBase: b.docsBase === "voting" ? "voting" : "all", quorumPct: percent(b.quorum) };
  const plan = planFor(s, homes.length, monthly, docs);
  const lines = text(b.lines, 6000);
  if (!lines) throw new Refused("Add the yearly budget in short, so owners see what the amount rests on.");
  const dueOn = day(b.dueOn, "Pick the day the new dues start.");
  const meeting = await room(b.at, s.tz);
  checkMeeting(plan, meeting);
  const first = addDays(meeting.at.slice(0, 10), Math.max(plan.dueMin, 10));
  if (dueOn < first) throw new Refused(`Owners need time between the meeting and the new amount. Pick ${human(first)} or later.`);
  const weight = (home: string | null) => dues.weights?.[home ?? ""] ?? 1;
  const data: CaseData = {
    project: `monthly dues of ${usd(monthly)}`, reason: `${tier.does ? `It pays for ${tier.does.replace(/[.\s]+$/, "")}.` : ""}${tier.leaves ? ` It leaves undone: ${tier.leaves.replace(/[.\s]+$/, "")}.` : ""}`.trim(), ifNot: "",
    total: Math.round(monthly * homes.length * 100) / 100, reserves: 0, other: 0, budget: 0, improvement: false, ...docs, docsEmergency: false,
    byShare: b.byShare === "on" && Boolean(dues.weights), online: b.online === "on" && !plan.secret, dueOn, installments: 1, howToPay: text(b.howToPay, 500), name: text(b.name, 100) || me.name || "", role: text(b.role, 100),
    meeting, dues: { now: dues.now, monthly, lines, survey: s.ref }, ...(dues.weights ? { byWeight: true } : {}),
  };
  const ref = newCaseRef();
  const c = { ref, state: dues.state, kind: dues.kind, hoa_name: s.hoa_name, data, stage: "draft", test: false } as Case;
  const directors = people.filter((p) => isDirector(s, p) && p.email);
  const ids = await sql.begin(async (tx) => {
    const db = tx as unknown as Sql;
    // 先占住：两位董事同时点，只开得成一件。上一件没通过或撤回了，可以再开。
    const [won] = await db`update fretgone.owner_dues d set data = data || ${db.json({ vote: ref })} where d.ref=${s.ref} and (not (data ? 'vote') or exists (select 1 from fretgone.special_assessment a where a.ref = d.data->>'vote' and (a.stage='failed' or (a.stage='closed' and not (a.data ? 'leviedOn'))))) returning d.ref`;
    if (!won) throw new Refused("Another director already started this step. Reload the page.");
    await db`insert into fretgone.special_assessment (ref, state, kind, hoa_name, data, test) select ${ref}, ${dues.state}, ${dues.kind}, ${s.hoa_name}, ${db.json(data as never)}, test from fretgone.owner_survey where ref=${s.ref}`;
    const out: { id: string; email: string }[] = [];
    for (const p of directors) out.push({ id: await addPerson(db, ref, { role: "board", email: p.email, name: p.id === me.id ? data.name : p.name }), email: p.email as string });
    for (const p of owners) await addPerson(db, ref, { role: "owner", name: p.name, email: p.email, unit: p.unit, home: p.home ?? "", weight: weight(p.home) });
    await draft(db, c, "notice");
    return out;
  });
  for (const p of ids) await mail(p.email, startMail(c, p.id));
  await recordStep("owner_dues", "vote_started", s.ref, dues.state);
}
