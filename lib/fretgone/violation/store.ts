import "server-only";

import { createHash, randomBytes } from "node:crypto";
import postgres from "postgres";
import { GmailSendError, sendGmailMessage } from "@/lib/fretgone/gmail-send";
import { mailbox } from "@/lib/fretgone/settlement/store";
import { mailDates } from "@/workers/gmail/dates.mjs";
import { newPersonId, personFromKey } from "@/workers/gmail/violation-link.mjs";
import type { PhotoReading } from "./photo-check";

// 违规案的存取（2026-12-23）。表见 lib/db/migrations/manual/fretgone-violation-case.sql。
// asker / witness（2026-12-23）：请法院叫停工程的业主和看到的邻居，见 evidence.ts。库里仍存 owner / neighbor，案子 data.evidence 为真时 personOf 换成这两个名字，免得改生产库的身份约束。
export type Role = "board" | "owner" | "neighbor" | "decider" | "asker" | "witness";
export type Decision = { found: boolean; on: string; amount: number; per: string; startOn: string; endOn?: string; payDue: string; totalMax?: number | null; maxDays?: number | null };
export type CaseData = {
  evidence?: boolean;
  /** 证据册为哪种申请收集；不写就是请法院叫停工程。 */
  evidenceFor?: "harassment" | "record";
  rule: string; section: string; observed: string; observedOn: string; unit: string; name: string; role: string; cureDays?: string; adopted?: boolean; fineAmount?: string; manager?: string; contact?: string;
  recordedCounty?: string; recordedOn?: string; recordedNo?: string; boughtOn?: string; challenged?: boolean;
  noticedOn?: string; fixedPhoto?: string; fixedPhotoOn?: string; fixedOn?: string; askedTime?: string; askedHearing?: string;
  vid?: string; hearingWhen?: string; decision?: Decision; settlement?: { terms: string; amount: number; due: string; acceptedBy?: string; acceptedOn?: string }; demandOn?: string; demandDue?: string;
};
export type Case = { ref: string; state: string; kind: "hoa" | "condo"; hoa_name: string | null; owner_name: string | null; owner_address: string | null; data: CaseData; stage: string; cure_due: string | null; test: boolean };
export type Person = { id: string; ref: string; role: Role; name: string | null; email: string | null };
export type Letter = { id: string; kind: string; meta: Record<string, unknown>; edited: string | null; edited_on: string | null; needs: number; approved: string[]; status: string; subject: string | null; body: string | null; sent_at: Date | null; mailed_on: string | null; tracking: string | null; created_at: Date };
export type Hearing = { id: string; at: Date; tz: string; when_text: string; meet_url: string | null; phone: string | null; amount: number | null; per: string | null; statement: string | null; owner_came: boolean; status: string };
export type Vote = { person_id: string; name: string; found: boolean; fine: boolean };
export type Money = { on: string; kind: "payment" | "credit"; amount: number; note: string | null };
export type Photo = { id: string; person_id: string; role: Role; purpose: string; sha256: string; note: string | null; shared: boolean; reading: PhotoReading | null; at: Date };
export type Event = { kind: string; text: string; shared: boolean; at: Date; person_id: string | null };

export type Sql = ReturnType<typeof postgres>;
export const newId = () => randomBytes(9).toString("hex");
/** 加州时间的今天，和收信程序同一口径。 */
export const today = () => new Date().toLocaleDateString("en-CA", { timeZone: "America/Los_Angeles" });

export async function withDb<T>(fn: (sql: Sql) => Promise<T>): Promise<T> {
  const url = process.env.POSTGRES_URL?.trim();
  if (!url) throw new Error("Storage is unavailable");
  const sql = postgres(url, { max: 1, idle_timeout: 5 });
  try { return await fn(sql); } finally { await sql.end().catch(() => {}); }
}

/** 每天限次；和别的功能共用一张计数表，键里带前缀。 */
export async function overLimit(sql: Sql, key: string, max: number) {
  const bucket = createHash("sha256").update(`violation:${key}:${new Date().toISOString().slice(0, 10)}`).digest("hex");
  const [r] = await sql<{ count: number }[]>`insert into fretgone.settlement_intake_rate (bucket, count) values (${bucket}, 1)
    on conflict (bucket) do update set count = fretgone.settlement_intake_rate.count + 1 returning count`;
  return !r || r.count > max;
}

export async function personOf(sql: Sql, key: string): Promise<{ me: Person; c: Case } | null> {
  const id = personFromKey(key);
  if (!id) return null;
  const [me] = await sql<Person[]>`select id, ref, role, name, email from fretgone.violation_person where id=${id} and active`;
  if (!me) return null;
  const [c] = await sql<Case[]>`select ref, state, kind, hoa_name, owner_name, owner_address, data, stage, cure_due, test from fretgone.violation_case where ref=${me.ref}`;
  if (!c || (c.stage === "draft" && me.role !== "board" && me.role !== "neighbor")) return null;
  if (c.data.evidence) me.role = me.role === "owner" ? "asker" : "witness";
  return { me, c };
}

export async function addPerson(sql: Sql, ref: string, role: Role, name: string | null, email: string | null) {
  const id = newPersonId();
  await sql`insert into fretgone.violation_person (id, ref, role, name, email) values (${id}, ${ref}, ${role}, ${name}, ${email})`;
  return id;
}

export const people = (sql: Sql, ref: string, role?: Role) => sql<Person[]>`
  select id, ref, role, name, email from fretgone.violation_person where ref=${ref} and active ${role ? sql`and role=${role}` : sql``} order by created_at, id`;

export async function note(sql: Sql, ref: string, kind: string, text: string, shared: boolean, personId: string | null = null) {
  await sql`insert into fretgone.violation_event (ref, person_id, kind, text, shared) values (${ref}, ${personId}, ${kind}, ${text}, ${shared})`;
}

/** 改案子：只并进给出的字段；值为 null 的字段删掉。 */
export async function patchCase(sql: Sql, ref: string, data: Record<string, unknown>, set: { stage?: string; cure_due?: string } = {}) {
  await sql`update fretgone.violation_case set data = jsonb_strip_nulls(data || ${sql.json(data as never)}), stage = coalesce(${set.stage ?? null}, stage), cure_due = coalesce(${set.cure_due ?? null}, cure_due), updated_at = now() where ref=${ref}`;
}

export async function hearingNow(sql: Sql, ref: string): Promise<Hearing | null> {
  const [h] = await sql<Hearing[]>`select id, at, tz, when_text, meet_url, phone, amount::float as amount, per, statement, owner_came, status from fretgone.violation_hearing where ref=${ref} and status in ('draft','set','done') order by created_at desc limit 1`;
  return h ?? null;
}
export const votesOf = (sql: Sql, hearingId: string) => sql<Vote[]>`select person_id, name, found, fine from fretgone.violation_vote where hearing_id=${hearingId} order by at`;
export const moneyOf = (sql: Sql, ref: string) => sql<Money[]>`select on_date as on, kind, amount::float as amount, note from fretgone.violation_money where ref=${ref} order by on_date, id`;
export const lettersOf = (sql: Sql, ref: string) => sql<Letter[]>`select * from fretgone.violation_outbox where ref=${ref} and status <> 'dropped' order by created_at`;
export const eventsOf = (sql: Sql, ref: string) => sql<Event[]>`select kind, text, shared, at, person_id from fretgone.violation_event where ref=${ref} order by at, id`;
export const photosOf = (sql: Sql, ref: string) => sql<Photo[]>`select id, person_id, role, purpose, sha256, note, shared, reading, at from fretgone.violation_photo where ref=${ref} order by at`;

/** 谁能看哪张照片：董事全看；委员看要用在听证上的和业主的；请法院叫停的业主看自己案子里全部；业主看自己的和董事会要用的；邻居只看自己的；证据册里的邻居还能看申请人点名给他们看的（例如冒用他名字的纸条）。 */
export const maySee = (me: Person, p: { person_id: string; role: string; shared: boolean }) =>
  me.role === "board" || me.role === "asker" || p.person_id === me.id || ((me.role === "owner" || me.role === "witness") && p.shared) || (me.role === "decider" && (p.shared || p.role === "owner"));

/** 发信；unsure = 不知道对方服务器收没收，不能重发。 */
export async function mail(to: string, m: { subject: string; body: string; senderName?: string }): Promise<"sent" | "unsure" | "failed"> {
  const domain = mailbox.slice(mailbox.lastIndexOf("@") + 1);
  try {
    await sendGmailMessage({ to: [to], subject: mailDates(m.subject), text: mailDates(m.body), senderName: m.senderName, messageId: `<violation-${newId()}@${domain}>` });
    return "sent";
  } catch (error) {
    console.warn("Violation mail failed:", error instanceof Error ? error.message.slice(0, 160) : "error");
    return error instanceof GmailSendError && error.outcome === "unknown" ? "unsure" : "failed";
  }
}
