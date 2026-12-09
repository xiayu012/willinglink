import "server-only";

import { randomBytes } from "node:crypto";
import { OAuth2Client } from "google-auth-library";

// 优先用 contact@ 账号的谷歌日历生成 Google Meet 链接（需要 calendar.events 权限）。
// 现有 Gmail 授权没有日历权限时退回免费的 Jitsi 会议链接，流程照常进行。
export async function createMeetingLink(o: { start: Date; attendees: string[] }): Promise<{ url: string; provider: "google-meet" | "jitsi" }> {
  const { GOOGLE_GMAIL_CLIENT_ID: id, GOOGLE_GMAIL_CLIENT_SECRET: secret } = process.env;
  const refresh = process.env.GOOGLE_CALENDAR_REFRESH_TOKEN || process.env.GOOGLE_GMAIL_REFRESH_TOKEN;
  if (id && secret && refresh) {
    try {
      const oauth = new OAuth2Client(id.trim(), secret.trim());
      oauth.setCredentials({ refresh_token: refresh.trim() });
      const { token } = await oauth.getAccessToken();
      const end = new Date(o.start.getTime() + 30 * 6e4);
      const res = await fetch("https://www.googleapis.com/calendar/v3/calendars/primary/events?conferenceDataVersion=1&sendUpdates=all", {
        method: "POST",
        headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
        body: JSON.stringify({
          summary: "HOA Board of Directors meeting",
          description: "Agenda: authorized signers on the association's bank accounts; management company access; secretary.",
          start: { dateTime: o.start.toISOString() },
          end: { dateTime: end.toISOString() },
          attendees: o.attendees.map((email) => ({ email })),
          conferenceData: { createRequest: { requestId: randomBytes(12).toString("hex"), conferenceSolutionKey: { type: "hangoutsMeet" } } },
        }),
        signal: AbortSignal.timeout(15_000),
      });
      if (res.ok) {
        const event = await res.json();
        const url = event?.hangoutLink || event?.conferenceData?.entryPoints?.find((e: { entryPointType?: string }) => e.entryPointType === "video")?.uri;
        if (typeof url === "string" && url.startsWith("https://")) return { url, provider: "google-meet" };
      } else {
        console.warn(`Google Calendar meeting creation failed (${res.status}); using Jitsi`);
      }
    } catch {
      console.warn("Google Calendar unavailable; using Jitsi");
    }
  }
  return { url: `https://meet.jit.si/FretGoneBoard-${randomBytes(9).toString("base64url")}`, provider: "jitsi" };
}
