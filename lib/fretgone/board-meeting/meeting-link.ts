import "server-only";

import { randomBytes } from "node:crypto";
import { OAuth2Client } from "google-auth-library";
import postgres from "postgres";
import { readToken } from "@/lib/fretgone/google-token";

// 用 Google Meet 接口直接创建会议链接（只需 meetings.space.created 权限，不碰日历）。
// 没有该授权时退回免费的 Jitsi 会议链接，流程照常进行；提醒由我们的邮件负责。
type Link = { url: string; provider: "google-meet" | "jitsi"; phone?: string; phoneE164?: string; pin?: string };

// 每个 HOA 固定一个会议室：董事里至少有两位（只有一位时就那一位）和以前某个会议室重合，就复用它，
// 链接、拨入号码、PIN 都不变。谷歌在最后一次使用 365 天后回收，这里 300 天没用就换新的。
export async function createMeetingLink(o: { start: Date; attendees: string[] }): Promise<Link> {
  const emails = [...new Set(o.attendees.map((e) => e.trim().toLowerCase()))];
  const url = process.env.POSTGRES_URL?.trim();
  const sql = url ? postgres(url, { max: 1, idle_timeout: 5 }) : null;
  try {
    if (sql) {
      const need = Math.min(2, emails.length);
      const [room] = await sql<{ id: string; meet_url: string; meet_phone: string | null; meet_pin: string | null }[]>`
        select id, meet_url, meet_phone, meet_pin from fretgone.hoa_room
        where last_used_at > now() - interval '300 days'
          and (select count(*) from unnest(emails) e where e = any(${emails})) >= ${need}
        order by last_used_at desc limit 1`.catch(() => []);
      if (room) {
        await sql`update fretgone.hoa_room set last_used_at=now(),
          emails=(select array_agg(distinct e) from unnest(emails || ${emails}::text[]) e) where id=${room.id}`;
        return { url: room.meet_url, provider: "google-meet", phoneE164: room.meet_phone ?? undefined, pin: room.meet_pin ?? undefined,
          phone: room.meet_phone && room.meet_pin ? formatDialIn(room.meet_phone, room.meet_pin) : undefined };
      }
    }
    const link = await newMeetingLink();
    if (sql && link.provider === "google-meet") {
      await sql`insert into fretgone.hoa_room (emails, meet_url, meet_phone, meet_pin) values (${emails}, ${link.url}, ${link.phoneE164 ?? null}, ${link.pin ?? null})`.catch(() => {});
    }
    return link;
  } finally {
    await sql?.end();
  }
}

/** 全新的会议室（听证要请业主进来，不能给他董事会常用的那间）。 */
export async function newMeetingLink(): Promise<Link> {
  const { GOOGLE_GMAIL_CLIENT_ID: id, GOOGLE_GMAIL_CLIENT_SECRET: secret } = process.env;
  // 优先用数据库里最新授权的令牌（/api/fretgone/google/meet-auth 写入），没有再用旧环境变量。
  const refresh = (await readToken("meet")) || process.env.GOOGLE_MEET_REFRESH_TOKEN;
  if (id && secret && refresh) {
    try {
      const oauth = new OAuth2Client(id.trim(), secret.trim());
      oauth.setCredentials({ refresh_token: refresh.trim() });
      const { token } = await oauth.getAccessToken();
      const res = await fetch("https://meet.googleapis.com/v2/spaces", {
        method: "POST",
        headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
        // OPEN：拿到链接的董事不用等主持人放行就能进。
        body: JSON.stringify({ config: { accessType: "OPEN" } }),
        signal: AbortSignal.timeout(15_000),
      });
      if (res.ok) {
        const space = await res.json();
        if (typeof space?.meetingUri === "string" && space.meetingUri.startsWith("https://")) {
          // 谷歌给了美国拨入号码就带上，写成"(415) 555-0123, PIN 123 456#"；没有就不显示电话那一行。
          const us = Array.isArray(space.phoneAccess) ? space.phoneAccess.find((p: { regionCode?: string }) => p?.regionCode === "US") ?? space.phoneAccess[0] : null;
          console.info(`Meet space created; phone access: ${Array.isArray(space.phoneAccess) ? space.phoneAccess.length : 0}; sip access: ${Array.isArray(space.gatewaySipAccess) ? space.gatewaySipAccess.length : 0}`);
          return { url: space.meetingUri, provider: "google-meet", phone: us?.phoneNumber && us?.pin ? formatDialIn(us.phoneNumber, us.pin) : undefined, phoneE164: us?.phoneNumber, pin: us?.pin };
        }
      } else {
        console.warn(`Google Meet space creation failed (${res.status}); using Jitsi`);
      }
    } catch (error) {
      console.warn(`Google Meet unavailable (${error instanceof Error ? error.message.slice(0, 120) : "error"}); using Jitsi`);
    }
  }
  return { url: `https://meet.jit.si/FretGoneBoard-${randomBytes(9).toString("base64url")}`, provider: "jitsi" };
}

function formatDialIn(e164: string, pin: string) {
  const d = e164.replace(/\D/g, "");
  const n = d.length === 11 && d.startsWith("1") ? `(${d.slice(1, 4)}) ${d.slice(4, 7)}-${d.slice(7)}` : e164;
  return `${n}, PIN ${pin.replace(/(\d{3})(?=\d)/g, "$1 ")}#`;
}
