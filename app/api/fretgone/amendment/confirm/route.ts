import { z } from "zod";
import { boardEmail, invitationEmail } from "@/lib/fretgone/amendment/compose";
import { claimVerification, setMailState } from "@/lib/fretgone/amendment/store";
import { rememberContacts } from "@/lib/fretgone/contacts/store";
import { GmailSendError, sendGmailMessage } from "@/lib/fretgone/gmail-send";
import { mailbox } from "@/lib/fretgone/settlement/store";

export const runtime = "nodejs";

const input = z.object({ id: z.string().uuid(), key: z.string().min(20).max(100) });

export async function POST(request: Request) {
  const parsed = input.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "This link is not valid." }, { status: 400 });
  let claim;
  try {
    claim = await claimVerification(parsed.data.id, parsed.data.key);
  } catch {
    return Response.json({ error: "Please try again later." }, { status: 503 });
  }
  if (!claim) return Response.json({ error: "This link is not valid." }, { status: 404 });
  if (claim.kind === "already") return Response.json({ ok: true, state: claim.state });
  const c = claim.campaign;
  const base = (process.env.AMENDMENT_BASE_URL || "https://fretgone.com").replace(/\/$/, "");
  const view = { community: c.community, state: c.state, title: c.title, proposal: c.proposal, totalUnits: c.total_units, ownerName: c.owner_name };
  const link = `${base}/amendment/${c.public_key}`;
  const mail = boardEmail(view, link);
  const domain = mailbox.slice(mailbox.lastIndexOf("@") + 1);
  try {
    const sent = await sendGmailMessage({ to: [c.board_email], cc: [c.owner_email], messageId: `<amendment-${c.id}@${domain}>`, ...mail });
    await setMailState(c.id, "sent", sent.gmailThreadId);
    // 董事会或物业的邮箱，不能确定是董事本人：只记州，不标董事。
    await rememberContacts([c.board_email], { state: c.state, isBoard: false, source: "amendment" }).catch(() => {});
    // 干净的邀请单独发给董事会（不抄送发起人），转发给业主时不会带出董事会信件和发起人邮箱。
    // 失败不影响主流程：董事会信件里已有同一链接。
    await sendGmailMessage({ to: [c.board_email], messageId: `<amendment-invite-${c.id}@${domain}>`, ...invitationEmail(view, link) }).catch(() => {});
    return Response.json({ ok: true, state: "sent" });
  } catch (error) {
    const unknown = error instanceof GmailSendError && error.outcome === "unknown";
    await setMailState(c.id, unknown ? "unknown" : "failed").catch(() => {});
    return unknown
      ? Response.json({ ok: true, state: "unknown" })
      : Response.json({ error: "The email to the Board could not be sent." }, { status: 502 });
  }
}
