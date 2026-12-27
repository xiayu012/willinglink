import "server-only";

import { createHash } from "node:crypto";
import { newId, type Sql, today, withDb } from "@/lib/fretgone/violation/store";
import { GmailSendError, sendGmailMessage } from "@/lib/fretgone/gmail-send";
import { mailbox } from "@/lib/fretgone/settlement/store";
import { mailDates } from "@/workers/gmail/dates.mjs";
import { newPersonId, personFromKey } from "@/workers/gmail/special-assessment-link.mjs";

// 特别摊派的存取（2026-12-23）。表见 lib/db/migrations/manual/fretgone-special-assessment.sql。
export { newId, today, withDb, type Sql };

export type Meeting = { at: string; tz: string; when: string; url?: string; phone?: string };
export type Result = { passed: boolean; on: string; text: string };
export type CaseData = {
  project: string; reason: string; ifNot: string; total: number; reserves: number; other: number; budget: number; improvement: boolean;
  docs: string; docsPct: number; docsBase: string; quorumPct: number; docsEmergency: boolean; docsNotice?: number; structure?: boolean;
  byShare: boolean; online: boolean; dueOn: string; installments: number; howToPay: string; name: string; role: string;
  emergency?: boolean; emergencyWhy?: string; meeting?: Meeting; totals?: { yes: number; no: number }; result?: Result;
  /** 每月会费（2026-12-23）：现在多少、提议多少、预算摘要、来自哪次征询。钱还是用 total：全小区一个月的数，按户或按份额分。byWeight = 各户份额不同。 */
  dues?: { now: number; monthly: number; lines: string; survey: string }; byWeight?: boolean;
  /** 协会贷款（2026-12-23）：协会借 total − reserves，各户按月还；installments 就是 months。rate 是年利率百分数，条款是上限。 */
  loan?: { rate: number; months: number; spend: string }; loanDocs?: string; loanPct?: number; loanBase?: string;
  /** 不涉钱的表决：改章程、罢免、选举、别的提案（workers/gmail/owner-motion.mjs）。 */
  motion?: { kind: string; text: string; person?: string; candidates?: string[]; seats?: number };
  /** 认下的发起人对话（workers/gmail/special-assessment.mjs toStarter）。 */
  talk?: { by: string; letter: string };
  noticedOn?: string; leviedOn?: string; plans?: Record<string, { until: string; text: string }>;
};
export type Case = { ref: string; state: string; kind: "hoa" | "condo"; hoa_name: string | null; data: CaseData; stage: string; test: boolean };
export type Person = { id: string; role: "board" | "owner"; name: string | null; email: string | null; unit: string | null; home: string; weight: number };
export type Letter = { id: string; kind: string; meta: Record<string, unknown>; edited: string | null; needs: number; approved: string[]; status: string; sent_at: Date | null };
export type Vote = { home: string; yes: boolean; counted: boolean; method: string; signed_name: string | null };

const CASE = "ref, state, kind, hoa_name, data, stage, test";
export async function personOf(sql: Sql, key: string): Promise<{ me: Person; c: Case } | null> {
  const id = personFromKey(key);
  if (!id) return null;
  const [me] = await sql<(Person & { ref: string })[]>`select id, ref, role, name, email, unit, home, weight::float as weight from fretgone.special_assessment_person where id=${id} and active`;
  if (!me) return null;
  const c = await caseOf(sql, me.ref);
  return c && !(c.stage === "draft" && me.role !== "board") ? { me, c } : null;
}
export async function caseOf(sql: Sql, ref: string): Promise<Case | null> {
  const [c] = await sql<Case[]>`select ${sql.unsafe(CASE)} from fretgone.special_assessment where ref=${ref}`;
  return c ?? null;
}
export async function addPerson(sql: Sql, ref: string, p: { role: string; name?: string | null; email?: string | null; unit?: string | null; home?: string; weight?: number }) {
  const id = newPersonId();
  await sql`insert into fretgone.special_assessment_person (id, ref, role, name, email, unit, home, weight) values (${id}, ${ref}, ${p.role}, ${p.name || null}, ${p.email || null}, ${p.unit || null}, ${p.home ?? ""}, ${p.weight ?? 1})`;
  return id;
}
export const people = (sql: Sql, ref: string) => sql<Person[]>`select id, role, name, email, unit, home, weight::float as weight from fretgone.special_assessment_person where ref=${ref} and active order by created_at, id`;
export const votesOf = (sql: Sql, ref: string) => sql<Vote[]>`select home, yes, counted, method, signed_name from fretgone.special_assessment_vote where ref=${ref}`;
export const lettersOf = (sql: Sql, ref: string) => sql<Letter[]>`select id, kind, meta, edited, needs, approved, status, sent_at from fretgone.special_assessment_letter where ref=${ref} and status <> 'dropped' order by created_at`;
export const moneyOf = (sql: Sql, ref: string) => sql<{ home: string; on: string; amount: number; note: string | null }[]>`select home, on_date as on, amount::float as amount, note from fretgone.special_assessment_money where ref=${ref} order by on_date, id`;
export const eventsOf = (sql: Sql, ref: string) => sql<{ id: string; person_id: string | null; kind: string; text: string; at: Date }[]>`select id::text, person_id, kind, text, at from fretgone.special_assessment_event where ref=${ref} order by at, id`;

export async function note(sql: Sql, ref: string, kind: string, text: string, personId: string | null = null) {
  await sql`insert into fretgone.special_assessment_event (ref, person_id, kind, text) values (${ref}, ${personId}, ${kind}, ${text})`;
}
/** 改案子：只并进给出的字段；值为 null 的删掉。 */
export async function patchCase(sql: Sql, ref: string, data: Record<string, unknown>, stage: string | null = null) {
  await sql`update fretgone.special_assessment set data = jsonb_strip_nulls(data || ${sql.json(data as never)}), stage = coalesce(${stage}, stage), updated_at = now() where ref=${ref}`;
}
export async function overLimit(sql: Sql, key: string, max: number) {
  const bucket = createHash("sha256").update(`assessment:${key}:${new Date().toISOString().slice(0, 10)}`).digest("hex");
  const [r] = await sql<{ count: number }[]>`insert into fretgone.settlement_intake_rate (bucket, count) values (${bucket}, 1)
    on conflict (bucket) do update set count = fretgone.settlement_intake_rate.count + 1 returning count`;
  return !r || r.count > max;
}
/** 发信；unsure = 不知道对方服务器收没收，不能重发。 */
export async function mail(to: string, m: { subject: string; body: string }): Promise<"sent" | "unsure" | "failed"> {
  try {
    await sendGmailMessage({ to: [to], subject: mailDates(m.subject), text: mailDates(m.body), messageId: `<assessment-${newId()}@${mailbox.slice(mailbox.lastIndexOf("@") + 1)}>` });
    return "sent";
  } catch (error) {
    console.warn("Special assessment mail failed:", error instanceof Error ? error.message.slice(0, 160) : "error");
    return error instanceof GmailSendError && error.outcome === "unknown" ? "unsure" : "failed";
  }
}
