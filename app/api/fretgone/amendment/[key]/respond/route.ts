import { z } from "zod";
import { milestoneEmail } from "@/lib/fretgone/amendment/compose";
import { lawFor, thresholds } from "@/lib/fretgone/amendment/law";
import { claimMilestone, type Milestone, respond } from "@/lib/fretgone/amendment/store";
import { sendGmailMessage } from "@/lib/fretgone/gmail-send";
import { mailbox } from "@/lib/fretgone/settlement/store";

export const runtime = "nodejs";

const answer = z.object({
  unit: z.string().trim().min(1).max(60),
  name: z.string().trim().min(2).max(100),
  choice: z.enum(["support", "not_now", "question"]),
});

/** 支持数第一次达到某个法定门槛时，给发起人发一封「下一步该怎么做」的邮件，每个门槛只发一次。 */
async function notify(campaignId: string, kind: Milestone) {
  const c = await claimMilestone(campaignId, kind);
  if (!c) return;
  const t = thresholds(lawFor(c.state), c.total_units);
  if (!t) return;
  const domain = mailbox.slice(mailbox.lastIndexOf("@") + 1);
  const mail = milestoneEmail(
    kind,
    { community: c.community, state: c.state, title: c.title, proposal: c.proposal, totalUnits: c.total_units, ownerName: c.owner_name, boardEmail: c.board_email },
    c.units,
    t
  );
  await sendGmailMessage({ to: [c.owner_email], messageId: `<amendment-${kind}-${c.id}@${domain}>`, ...mail });
}

export async function POST(request: Request, { params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  const parsed = answer.safeParse(await request.json().catch(() => null));
  if (!parsed.success || !/^[A-Za-z0-9_-]{16,40}$/.test(key)) {
    return Response.json({ error: "Enter your unit and name." }, { status: 400 });
  }
  let result;
  try {
    result = await respond(key, parsed.data);
  } catch {
    return Response.json({ error: "Please try again later." }, { status: 503 });
  }
  if (!result) return Response.json({ error: "This invitation was not found." }, { status: 404 });
  const { campaignId, progress } = result;
  // 通知失败不影响业主的回答已记录；门槛已认领，不会重复发。
  if (progress.toSpecialMeeting === 0) await notify(campaignId, "special").catch(() => {});
  if (progress.toPass === 0) await notify(campaignId, "pass").catch(() => {});
  return Response.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
}
