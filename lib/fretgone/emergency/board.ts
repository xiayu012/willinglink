import "server-only";

import { sqlClient } from "@/lib/fretgone/emergency/store";
import { vendorList } from "@/workers/gmail/emergency-repair.mjs";

// 董事链接表单（app/board/[token]）的读写。凭链接里的随机 token 认人，不用登录。
export type Company = { trade: string; name: string; phone: string; email: string };
export type BoardFormData = { community: string | null; companies: Company[]; phone: string };

const TOKEN = /^[0-9a-f]{36}$/;

export async function loadBoardForm(token: string): Promise<BoardFormData | null> {
  if (!TOKEN.test(token)) return null;
  const sql = sqlClient();
  try {
    const [row] = await sql<{ community: string | null; vendors: string[]; phone: string | null }[]>`
      select p.community, p.vendors, d.phone from fretgone.emergency_plan_director d
      join fretgone.emergency_plan p on p.reference = d.reference where d.form_token = ${token}`;
    if (!row) return null;
    const companies = (vendorList(row.vendors) as Company[]).map((v) => ({ trade: v.trade, name: v.name, phone: v.phone, email: v.email }));
    return { community: row.community, companies, phone: row.phone ?? "" };
  } finally {
    await sql.end().catch(() => {});
  }
}

const clean = (x: unknown, max: number) => String(x ?? "").replace(/[,:\r\n]+/g, " ").trim().slice(0, max);

/** 只记下来；生效、发邮件由收信程序处理（和邮件回复走同一套逻辑）。 */
export async function saveBoardForm(input: { token?: unknown; vote?: unknown; phone?: unknown; companies?: unknown }): Promise<boolean> {
  const token = String(input.token ?? "");
  const vote = input.vote === "approve" || input.vote === "no" ? input.vote : null;
  if (!TOKEN.test(token) || !vote) return false;
  const vendors = (Array.isArray(input.companies) ? input.companies : [])
    .slice(0, 20)
    .map((c) => ({ trade: clean(c?.trade, 30), name: clean(c?.name, 80), phone: clean(c?.phone, 30), email: clean(c?.email, 120) }))
    .filter((c) => c.phone.replace(/\D/g, "").length >= 7)
    .map((c) => `${c.trade || "All repairs"}: ${[c.name || c.trade, c.phone, c.email].filter(Boolean).join(", ")}`);
  const sql = sqlClient();
  try {
    const rows = await sql`insert into fretgone.emergency_board_form (token, vendors, phone, vote)
      select ${token}::text, array(select jsonb_array_elements_text(${JSON.stringify(vendors)}::text::jsonb)), ${clean(input.phone, 30)}::text, ${vote}::text
      where exists (select 1 from fretgone.emergency_plan_director where form_token = ${token}::text)
        and (select count(*) from fretgone.emergency_board_form where token = ${token}::text and created_at > now() - interval '1 hour') < 10
      returning id`;
    return rows.length > 0;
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
