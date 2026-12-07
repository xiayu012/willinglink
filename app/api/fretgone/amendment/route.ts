import { z } from "zod";
import { boardEmail } from "@/lib/fretgone/amendment/compose";
import { createCampaign, setMailState } from "@/lib/fretgone/amendment/store";
import { GmailSendError, sendGmailMessage } from "@/lib/fretgone/gmail-send";
import { mailbox } from "@/lib/fretgone/settlement/store";

export const runtime = "nodejs";

const intake = z.object({
  ownerEmail: z.string().email().max(254),
  ownerName: z.string().trim().min(2).max(100),
  boardEmail: z.string().email().max(254),
  community: z.string().trim().min(2).max(150),
  state: z.string().regex(/^[A-Z]{2}$/),
  title: z.string().trim().min(5).max(200),
  proposal: z.string().trim().min(20).max(8000),
  totalUnits: z.number().int().min(1).max(100000).nullable(),
});
const noCtl = (s: string) => !/[\r\n\x00-\x1f\x7f]/.test(s);

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = intake.safeParse(body && { ...body, ownerEmail: String(body.ownerEmail || "").toLowerCase().trim(), boardEmail: String(body.boardEmail || "").toLowerCase().trim(), state: String(body.state || "").toUpperCase() });
  if (!parsed.success || parsed.data.ownerEmail === parsed.data.boardEmail || ![parsed.data.community, parsed.data.title, parsed.data.ownerName].every(noCtl)) {
    return Response.json({ error: "Check the names, email addresses and proposal text." }, { status: 400 });
  }
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  let created;
  try {
    created = await createCampaign(parsed.data, ip);
  } catch {
    return Response.json({ error: "This service is temporarily unavailable." }, { status: 503 });
  }
  if (!created) return Response.json({ error: "Please try again tomorrow." }, { status: 429 });
  const base = (process.env.AMENDMENT_BASE_URL || "https://fretgone.com").replace(/\/$/, "");
  const mail = boardEmail(
    { community: parsed.data.community, state: parsed.data.state, title: parsed.data.title, proposal: parsed.data.proposal, totalUnits: parsed.data.totalUnits, ownerName: parsed.data.ownerName },
    `${base}/amendment/${created.publicKey}`
  );
  const domain = mailbox.slice(mailbox.lastIndexOf("@") + 1);
  try {
    await setMailState(created.id, "sending");
    const sent = await sendGmailMessage({ to: [parsed.data.boardEmail], cc: [parsed.data.ownerEmail], messageId: `<amendment-${created.id}@${domain}>`, ...mail });
    await setMailState(created.id, "sent", sent.gmailThreadId);
  } catch (error) {
    const unknown = error instanceof GmailSendError && error.outcome === "unknown";
    await setMailState(created.id, unknown ? "unknown" : "failed").catch(() => {});
    if (!unknown) return Response.json({ error: "The email to the Board could not be sent." }, { status: 502 });
  }
  return Response.json({ id: created.id, ownerToken: created.ownerToken }, { status: 201, headers: { "Cache-Control": "no-store" } });
}
