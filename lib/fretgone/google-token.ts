import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";
import postgres from "postgres";

export const MEET_SCOPE = "https://www.googleapis.com/auth/meetings.space.created";

function db() {
  const url = process.env.POSTGRES_URL?.trim();
  return url ? postgres(url, { max: 1, idle_timeout: 5 }) : null;
}

export async function readToken(name: string): Promise<string | null> {
  const sql = db();
  if (!sql) return null;
  try {
    const rows = await sql<{ refresh_token: string }[]>`select refresh_token from fretgone.google_token where name = ${name}`;
    return rows[0]?.refresh_token ?? null;
  } catch {
    return null;
  } finally {
    await sql.end().catch(() => {});
  }
}

export async function saveToken(name: string, refresh: string) {
  const sql = db();
  if (!sql) throw new Error("no database");
  try {
    await sql`insert into fretgone.google_token (name, refresh_token) values (${name}, ${refresh})
      on conflict (name) do update set refresh_token = excluded.refresh_token, updated_at = now()`;
  } finally {
    await sql.end().catch(() => {});
  }
}

// state 防伪：用客户端密钥签一个时间戳，10 分钟内有效。
function sign(ts: string) {
  return createHmac("sha256", process.env.GOOGLE_GMAIL_CLIENT_SECRET?.trim() || "x").update(`meet-auth:${ts}`).digest("base64url");
}
export const makeState = () => {
  const ts = String(Date.now());
  return `${ts}.${sign(ts)}`;
};
export function checkState(state: string | null) {
  const [ts, mac] = (state || "").split(".");
  if (!ts || !mac || Date.now() - Number(ts) > 600_000) return false;
  const a = Buffer.from(mac), b = Buffer.from(sign(ts));
  return a.length === b.length && timingSafeEqual(a, b);
}

export const callbackUrl = () => `${(process.env.AMENDMENT_BASE_URL || "https://fretgone.com").replace(/\/$/, "")}/api/fretgone/google/meet-callback`;
