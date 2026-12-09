import { z } from "zod";
import { noticeEmail } from "@/lib/fretgone/board-meeting/compose";
import { createMeetingLink } from "@/lib/fretgone/board-meeting/meeting-link";
import { claimMeeting, finishScheduling, newViewKey, viewUrl } from "@/lib/fretgone/board-meeting/store";
import { rememberContacts } from "@/lib/fretgone/contacts/store";
import { sendGmailMessage } from "@/lib/fretgone/gmail-send";
import { mailbox } from "@/lib/fretgone/settlement/store";

export const runtime = "nodejs";
const input = z.object({ id: z.string().uuid(), key: z.string().min(20).max(100) });

export async function POST(request: Request) {
  const parsed = input.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "This link is not valid." }, { status: 400 });
  let claim;
  try {
    claim = await claimMeeting(parsed.data.id, parsed.data.key);
  } catch {
    return Response.json({ error: "Please try again later." }, { status: 503 });
  }
  if (!claim) return Response.json({ error: "This link is not valid." }, { status: 404 });
  if (claim.kind === "already") return Response.json({ ok: true, status: claim.status });
  const { meeting, tokens } = claim;
  const base = (process.env.AMENDMENT_BASE_URL || "https://fretgone.com").replace(/\/$/, "");
  const domain = mailbox.slice(mailbox.lastIndexOf("@") + 1);
  const link = await createMeetingLink({ start: new Date(meeting.meeting_at), attendees: tokens.map((t) => t.email) });
  const viewKey = newViewKey();
  let sent = 0;
  for (const t of tokens) {
    const mail = noticeEmail({ id: meeting.id, at: new Date(meeting.meeting_at), tz: meeting.tz, meetUrl: link.url, support: mailbox, pageUrl: viewUrl(viewKey), phone: link.phone });
    try {
      await sendGmailMessage({ to: [t.email], messageId: `<meeting-${meeting.id}-${sent}-${Date.now()}@${domain}>`, ...mail });
      sent++;
    } catch {
      // 某一封失败不影响其他人；状态里不记口令，失败的人可以由发起人转发通知。
    }
  }
  await rememberContacts(tokens.map((t) => t.email), { isBoard: true, source: "board_meeting" }).catch(() => {});
  await finishScheduling(meeting.id, sent ? "scheduled" : "failed", link.url, viewKey, { phone: link.phoneE164, pin: link.pin }).catch(() => {});
  if (!sent) return Response.json({ error: "The meeting notices could not be sent." }, { status: 502 });
  return Response.json({ ok: true, status: "scheduled", sent, total: tokens.length });
}
