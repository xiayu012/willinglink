import { z } from "zod";
import { boardEmail } from "@/lib/fretgone/amendment/compose";
import { claimVerification, setMailState } from "@/lib/fretgone/amendment/store";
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
  const mail = boardEmail(
    { community: c.community, state: c.state, title: c.title, proposal: c.proposal, totalUnits: c.total_units, ownerName: c.owner_name },
    `${base}/amendment/${c.public_key}`
  );
  const domain = mailbox.slice(mailbox.lastIndexOf("@") + 1);
  try {
    const sent = await sendGmailMessage({ to: [c.board_email], cc: [c.owner_email], messageId: `<amendment-${c.id}@${domain}>`, ...mail });
    await setMailState(c.id, "sent", sent.gmailThreadId);
    return Response.json({ ok: true, state: "sent" });
  } catch (error) {
    const unknown = error instanceof GmailSendError && error.outcome === "unknown";
    await setMailState(c.id, unknown ? "unknown" : "failed").catch(() => {});
    return unknown
      ? Response.json({ ok: true, state: "unknown" })
      : Response.json({ error: "The email to the Board could not be sent." }, { status: 502 });
  }
}
