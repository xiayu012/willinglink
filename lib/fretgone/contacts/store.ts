import "server-only";

import { randomBytes } from "node:crypto";
import postgres from "postgres";

// 后台联系人记录（jimmy 2026-12-08：不放网页，记住邮箱/州/是否董事，合适时机发审查功能推荐）。
// 州和董事身份只往"更确定"的方向更新：已知州不被空值覆盖，董事一旦确认不撤回。
function db() {
  const url = process.env.POSTGRES_URL?.trim();
  if (!url) throw new Error("Contact storage is unavailable");
  return postgres(url, { max: 1, idle_timeout: 5 });
}

export async function rememberContacts(emails: string[], o: { state?: string | null; isBoard: boolean; source: string }) {
  if (!emails.length) return;
  const sql = db();
  try {
    for (const email of emails) {
      await sql`insert into fretgone.hoa_contact (email, state, is_board, sources, unsubscribe_token)
        values (${email.toLowerCase()}, ${o.state ?? null}, ${o.isBoard}, ${[o.source]}, ${randomBytes(18).toString("base64url")})
        on conflict (email) do update set
          state = coalesce(excluded.state, fretgone.hoa_contact.state),
          is_board = fretgone.hoa_contact.is_board or excluded.is_board,
          sources = (select array(select distinct unnest(fretgone.hoa_contact.sources || excluded.sources))),
          updated_at = now()`;
    }
  } finally {
    await sql.end();
  }
}

/** 领取可以推荐的董事（从未推荐、未退订），原子标记已推荐，避免重复发。 */
export async function claimOffers(emails: string[]) {
  if (!emails.length) return [];
  const sql = db();
  try {
    return await sql<{ email: string; state: string | null; unsubscribe_token: string }[]>`
      update fretgone.hoa_contact set offered_at = now(), updated_at = now()
      where email = any(${emails.map((e) => e.toLowerCase())}) and is_board and offered_at is null and unsubscribed_at is null
      returning email, state, unsubscribe_token`;
  } finally {
    await sql.end();
  }
}

export async function unsubscribe(token: string) {
  const sql = db();
  try {
    const rows = await sql`update fretgone.hoa_contact set unsubscribed_at = coalesce(unsubscribed_at, now()), updated_at = now()
      where unsubscribe_token = ${token} returning email`;
    return rows.length > 0;
  } finally {
    await sql.end();
  }
}
