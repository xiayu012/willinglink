import { buildPackage } from "@/lib/fretgone/bank-access/documents";
import { createPackage } from "@/lib/fretgone/bank-access/store";
import { outcome, packageFields, votingState } from "@/lib/fretgone/board-meeting/rules";
import { loadByToken, setPackageKey, updateMember } from "@/lib/fretgone/board-meeting/store";
import { reviewOfferEmail } from "@/lib/fretgone/contacts/offer";
import { claimOffers } from "@/lib/fretgone/contacts/store";
import { sendGmailMessage } from "@/lib/fretgone/gmail-send";

/** 银行文件生成后给每位董事发一次审查功能推荐（终身一次、可退订；未配置邮寄地址不发）。 */
async function sendReviewOffers(emails: string[]) {
  const postalAddress = process.env.FRETGONE_POSTAL_ADDRESS?.trim();
  if (!postalAddress) return;
  const base = (process.env.AMENDMENT_BASE_URL || "https://fretgone.com").replace(/\/$/, "");
  for (const c of await claimOffers(emails)) {
    const mail = reviewOfferEmail({ state: c.state, postalAddress, unsubscribeLink: `${base}/api/fretgone/unsubscribe?t=${c.unsubscribe_token}` });
    await sendGmailMessage({ to: [c.email], ...mail }).catch(() => {});
  }
}

export const runtime = "nodejs";
const text = (v: unknown, max: number) => (typeof v === "string" && v.trim().length >= 2 && v.trim().length <= max && !/[^\x20-\x7e\xa0-\xff‘’]/u.test(v) ? v.trim() : null);

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const token = String(body?.token || "");
  if (!/^[A-Za-z0-9_-]{20,64}$/.test(token)) return Response.json({ error: "This link is not valid." }, { status: 400 });
  try {
    const m = await loadByToken(token);
    if (!m) return Response.json({ error: "This link is not valid." }, { status: 404 });
    const state = votingState(new Date(m.meeting_at));
    if (body.action === "profile") {
      const name = text(body.name, 100);
      if (!name) return Response.json({ error: "Enter your full name." }, { status: 400 });
      await updateMember(token, { name, willing_signer: body.willingSigner === true, willing_secretary: body.willingSecretary === true });
      return Response.json({ ok: true });
    }
    if (body.action === "vote") {
      if (state !== "open") return Response.json({ error: "Voting is open only during the meeting." }, { status: 409 });
      if (!m.me.name) return Response.json({ error: "Add your name first." }, { status: 400 });
      if (body.vote !== "yes" && body.vote !== "no") return Response.json({ error: "Choose yes or no." }, { status: 400 });
      const choice = body.managerChoice === "revoke" ? "revoke" : "keep";
      await updateMember(token, { vote: body.vote, manager_choice: choice });
      return Response.json({ ok: true });
    }
    if (body.action === "sign") {
      const o = outcome(m.members);
      if (!o.passed) return Response.json({ error: "The resolution has not been approved by a majority of directors yet." }, { status: 409 });
      if (o.secretary?.email !== m.me.email) return Response.json({ error: "Only the director acting as secretary can certify." }, { status: 403 });
      const name = text(body.name, 100);
      if (!name || body.agree !== true) return Response.json({ error: "Type your full name and check the box." }, { status: 400 });
      await updateMember(token, { signed_name: name });
      if (!m.package_key) {
        const members = m.members.map((x) => (x.email === m.me.email ? { ...x, signed_name: name } : x));
        const fields = packageFields(members, new Date(m.meeting_at), m.tz, m.meet_url);
        buildPackage(fields); // 先确认能生成
        const created = await createPackage(fields, `meeting:${m.id}`);
        if (created) {
          await setPackageKey(m.id, created.publicKey);
          // jimmy 2026-12-09：先只记录，不发。
          void sendReviewOffers; // await sendReviewOffers(m.members.map((x) => x.email)).catch(() => {});
        }
      }
      return Response.json({ ok: true });
    }
    return Response.json({ error: "Unknown action." }, { status: 400 });
  } catch {
    return Response.json({ error: "This service is temporarily unavailable." }, { status: 503 });
  }
}
