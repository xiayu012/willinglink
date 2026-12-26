import "server-only";

import { sqlClient } from "@/lib/fretgone/emergency/store";
import { vendorList } from "@/workers/gmail/emergency-repair.mjs";
import { parseOwnerLines } from "@/workers/gmail/emergency-intake.mjs";
import { noteDirectorTap } from "@/workers/gmail/violation-step.mjs";

// 董事链接表单（app/board/[token]）的读写。凭链接里的随机 token 认人，不用登录。
export type Company = { trade: string; name: string; phone: string; email: string };
export type BoardFormData = { community: string | null; address: string; companies: Company[]; owners: number };

const TOKEN = /^[0-9a-f]{36}$/;

export async function loadBoardForm(token: string): Promise<BoardFormData | null> {
  if (!TOKEN.test(token)) return null;
  const sql = sqlClient();
  try {
    const [row] = await sql<{ community: string | null; address: string | null; vendors: string[]; owners: number }[]>`
      select p.community, p.address, p.vendors, (select count(*)::int from fretgone.emergency_owner o where o.reference = p.reference) as owners from fretgone.emergency_plan_director d
      join fretgone.emergency_plan p on p.reference = d.reference where d.form_token = ${token}`;
    if (!row) return null;
    const companies = (vendorList(row.vendors) as Company[]).map((v) => ({ trade: v.trade, name: v.name, phone: v.phone, email: v.email }));
    return { community: row.community, address: row.address ?? "", companies, owners: row.owners };
  } finally {
    await sql.end().catch(() => {});
  }
}

const clean = (x: unknown, max: number) => String(x ?? "").replace(/[,:\r\n]+/g, " ").trim().slice(0, max);

const companyLines = (companies: unknown) =>
  (Array.isArray(companies) ? companies : [])
    .slice(0, 20)
    .map((c) => ({ trade: clean(c?.trade, 30), name: clean(c?.name, 80), phone: clean(c?.phone, 30), email: clean(c?.email, 120) }))
    .filter((c) => c.phone.replace(/\D/g, "").length >= 7)
    .map((c) => `${c.trade || "All repairs"}: ${[c.name || c.trade || "Repairs", c.phone, c.email].filter(Boolean).join(", ")}`);

/** 只记下来；生效、发邮件由收信程序处理（和邮件回复走同一套逻辑）。 */
export async function saveBoardForm(input: { token?: unknown; vote?: unknown; community?: unknown; address?: unknown; companies?: unknown; owners?: unknown }): Promise<boolean> {
  const token = String(input.token ?? "");
  const vote = input.vote === "approve" || input.vote === "no" ? input.vote : null;
  if (!TOKEN.test(token) || !vote) return false;
  const vendors = companyLines(input.companies);
  const owners = parseOwnerLines(String(input.owners ?? "").slice(0, 200_000));
  const sql = sqlClient();
  try {
    // 业主名单整份替换；只有认得出这个链接时才写。
    if (owners.length) {
      const [d] = await sql<{ reference: string }[]>`select reference from fretgone.emergency_plan_director where form_token = ${token}`;
      if (d) {
        await sql`delete from fretgone.emergency_owner where reference = ${d.reference}`;
        await sql`insert into fretgone.emergency_owner (reference, contact, unit, name)
          select ${d.reference}::text, x.contact, x.unit, x.name from jsonb_to_recordset(${JSON.stringify(owners)}::text::jsonb) as x(contact text, unit text, name text)
          on conflict do nothing`;
      }
    }
    const rows = await sql`insert into fretgone.emergency_board_form (token, vendors, phone, vote)
      select ${token}::text, array(select jsonb_array_elements_text(${JSON.stringify(vendors)}::text::jsonb)), ''::text, ${vote}::text
      where exists (select 1 from fretgone.emergency_plan_director where form_token = ${token}::text)
        and (select count(*) from fretgone.emergency_board_form where token = ${token}::text and created_at > now() - interval '1 hour') < 10
      returning id`;
    // 小区名和地址：业主打电话来时靠它认出是哪个小区，派工时告诉修理公司去哪。
    const community = clean(input.community, 80), address = String(input.address ?? "").replace(/[\r\n]+/g, " ").trim().slice(0, 160);
    if (rows.length && (community || address)) {
      await sql`update fretgone.emergency_plan p set community = coalesce(nullif(${community}, ''), p.community), address = coalesce(nullif(${address}, ''), p.address)
        from fretgone.emergency_plan_director d where d.form_token = ${token} and p.reference = d.reference`;
    }
    return rows.length > 0;
  } finally {
    await sql.end().catch(() => {});
  }
}

/** 董事用自己的私人链接提交时，记下这个浏览器里的对话（workers/gmail/emergency-step.mjs）。记不上不影响提交。 */
export async function noteBoardTalk(token: unknown, vid: string | null) {
  if (!vid || !TOKEN.test(String(token ?? ""))) return;
  const sql = sqlClient();
  try {
    const [d] = await sql<{ reference: string }[]>`select reference from fretgone.emergency_plan_director where form_token = ${String(token)}`;
    if (d) await noteDirectorTap(sql, d.reference, vid);
  } catch (e) {
    console.warn("board talk not noted", e instanceof Error ? e.message.slice(0, 120) : "unknown");
  } finally {
    await sql.end().catch(() => {});
  }
}

const REF = /^[a-z0-9]{6,12}$/;

/**
 * 业主信里的公共链接（/board/plan/<编号>）：董事填完就算数，不再要求去邮箱点确认（2026-12-12 jimmy：别加步骤）。
 * 业主手上也有这个链接，所以只认发信收件人里的邮箱，并给那位董事发一封回执（列出填了什么），冒名能被本人发现。
 */
export async function saveSharedBoardForm(input: { ref?: unknown; email?: unknown; vote?: unknown; community?: unknown; address?: unknown; companies?: unknown; owners?: unknown }): Promise<"sent" | "unknown_email" | "bad"> {
  const ref = String(input.ref ?? "");
  const email = String(input.email ?? "").trim().toLowerCase();
  const vote = input.vote === "approve" || input.vote === "no" ? input.vote : null;
  if (!REF.test(ref) || !email.includes("@") || !vote) return "bad";
  const sql = sqlClient();
  let token: string;
  try {
    const [d] = await sql<{ form_token: string }[]>`select form_token from fretgone.emergency_plan_director where reference = ${ref} and lower(email) = ${email} and form_token is not null`;
    if (!d) return "unknown_email";
    token = d.form_token;
  } finally {
    await sql.end().catch(() => {});
  }
  // 回执由收信程序发（开通时并进开通邮件，董事只收一封）。
  if (!(await saveBoardForm({ token, vote, community: input.community, address: input.address, companies: input.companies, owners: input.owners }))) return "bad";
return "sent";
}

export async function planExists(ref: string): Promise<{ community: string | null } | null> {
  if (!REF.test(ref)) return null;
  const sql = sqlClient();
  try {
    const [p] = await sql<{ community: string | null }[]>`select community from fretgone.emergency_plan where reference = ${ref} and status <> 'incomplete'`;
    return p ?? null;
  } finally {
    await sql.end().catch(() => {});
  }
}

/** 读名单的次数限制（公共链接按方案编号）。 */
export async function allowSharedRead(ref: string): Promise<boolean> {
  if (!REF.test(ref)) return false;
  const sql = sqlClient();
  try {
    const [p] = await sql`select 1 from fretgone.emergency_plan where reference = ${ref}`;
    if (!p) return false;
    const [{ n }] = await sql<{ n: number }[]>`select count(*)::int as n from fretgone.funnel_event where ref = ${ref} and step = 'vendor_list_read' and created_at > now() - interval '1 hour'`;
    if (n >= 15) return false;
    await sql`insert into fretgone.funnel_event (flow, step, ref) values ('emergency_plan', 'vendor_list_read', ${ref})`;
    return true;
  } finally {
    await sql.end().catch(() => {});
  }
}
/** 读名单的次数限制：链接有效，且同一方案一小时不超过 15 次。 */
export async function allowBoardRead(token: string): Promise<boolean> {
  if (!TOKEN.test(token)) return false;
  const sql = sqlClient();
  try {
    const [d] = await sql<{ reference: string }[]>`select reference from fretgone.emergency_plan_director where form_token = ${token}`;
    if (!d) return false;
    const [{ n }] = await sql<{ n: number }[]>`select count(*)::int as n from fretgone.funnel_event where ref = ${d.reference} and step = 'vendor_list_read' and created_at > now() - interval '1 hour'`;
    if (n >= 15) return false;
    await sql`insert into fretgone.funnel_event (flow, step, ref) values ('emergency_plan', 'vendor_list_read', ${d.reference})`;
    return true;
  } finally {
    await sql.end().catch(() => {});
  }
}
