import { initiatorVerifyEmail } from "@/lib/fretgone/board-meeting/compose";
import { formatWhen, validMeetingTime } from "@/lib/fretgone/board-meeting/rules";
import { createMeeting } from "@/lib/fretgone/board-meeting/store";
import { GmailSendError, sendGmailMessage } from "@/lib/fretgone/gmail-send";
import { mailbox } from "@/lib/fretgone/settlement/store";

export const runtime = "nodejs";
const EMAIL = /^[^\s<>@,;]+@[^\s<>@,;]+\.[^\s<>@,;]+$/;

/** 第一行邮箱是发起人：先给发起人发确认信，确认前不联系其他董事。 */
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const emails = [...new Set(String(body?.emails || "").split(/[\s,;]+/).map((e) => e.trim().toLowerCase()).filter(Boolean))];
  const at = new Date(String(body?.meetingAt || ""));
  const tz = String(body?.tz || "UTC").slice(0, 60);
  const mine = mailbox.toLowerCase();
  if (emails.length < 2 || emails.length > 15 || !emails.every((e) => EMAIL.test(e) && e.length <= 254 && e !== mine)) {
    return Response.json({ error: "Enter 2 to 15 director email addresses, yours first." }, { status: 400 });
  }
  if (!validMeetingTime(at)) return Response.json({ error: "Pick a meeting time at least 4 days from now, so every director gets proper notice." }, { status: 400 });
  try { new Intl.DateTimeFormat("en-US", { timeZone: tz }); } catch { return Response.json({ error: "Unknown time zone." }, { status: 400 }); }
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  let created;
  try {
    created = await createMeeting(emails, at, tz, ip);
  } catch {
    return Response.json({ error: "This service is temporarily unavailable." }, { status: 503 });
  }
  if (!created) return Response.json({ error: "Please try again tomorrow." }, { status: 429 });
  const base = (process.env.AMENDMENT_BASE_URL || "https://fretgone.com").replace(/\/$/, "");
  const domain = mailbox.slice(mailbox.lastIndexOf("@") + 1);
  try {
    await sendGmailMessage({ to: [emails[0]], messageId: `<meeting-verify-${created.id}@${domain}>`, ...initiatorVerifyEmail(`${base}/board-meeting/confirm/${created.id}#key=${created.verifyToken}`, { id: created.id, when: formatWhen(at, tz), others: emails.slice(1) }) });
  } catch (error) {
    if (!(error instanceof GmailSendError && error.outcome === "unknown")) return Response.json({ error: "The confirmation email could not be sent." }, { status: 502 });
  }
  return Response.json({ ok: true }, { status: 201, headers: { "Cache-Control": "no-store" } });
}
