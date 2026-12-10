import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { loadConsent } from "@/lib/fretgone/emergency/store";
import styles from "../../settlement/settlement.module.css";

export const metadata: Metadata = { title: "Emergency calls and texts | FretGone", robots: { index: false, follow: false }, referrer: "no-referrer" };
export const dynamic = "force-dynamic";

// 同意被我们的 AI 打电话（2026-12-10）：AI 语音按 TCPA 算人工语音，打手机要对方事先明确同意。
// 页面原样显示库里存的同意文字和号码；勾选 + 点按钮才算同意；随时可以停止。
export default async function CallConsentPage({ params, searchParams }: { params: Promise<{ token: string }>; searchParams: Promise<{ done?: string; error?: string }> }) {
  const { token } = await params;
  const { done, error } = await searchParams;
  const c = /^[a-z0-9]{24}$/.test(token) ? await loadConsent(token).catch(() => null) : null;
  if (!c) notFound();
  const active = Boolean(c.granted_at && !c.revoked_at);
  return (
    <main className={styles.page}>
      <h1>Emergency calls and texts from the board's assistant</h1>
      <p className={styles.lead}>
        {c.role === "vendor"
          ? `${c.community || "An association"} approved ${c.name || "you"} as an emergency vendor. The board's automated AI assistant can text you the details and call your 24-hour line the moment an owner reports an emergency in your trade, so the job does not wait on email.`
          : `The board's automated AI assistant can text and call you when an emergency at ${c.community || "your association"} needs a director: the vendor cannot take it, has not confirmed, or none fits.`}
      </p>
      {done === "grant" && <p className={styles.lead}><strong>Thank you. Calls are on for {c.phone}.</strong></p>}
      {done === "stop" && <p className={styles.lead}><strong>Calls are off. You will still get emails.</strong></p>}
      {error === "check" && <p className={styles.lead}><strong>Please tick the box to agree.</strong></p>}
      {active ? (
        <form method="post" action="/api/fretgone/call-consent">
          <input type="hidden" name="token" value={c.token} />
          <input type="hidden" name="action" value="stop" />
          <p className={styles.lead}>Calls are on for {c.phone}.</p>
          <button className={styles.primary} type="submit">Stop calls</button>
        </form>
      ) : (
        <form method="post" action="/api/fretgone/call-consent">
          <input type="hidden" name="token" value={c.token} />
          <input type="hidden" name="action" value="grant" />
          <label style={{ display: "flex", gap: 10, alignItems: "flex-start", margin: "16px 0" }}>
            <input type="checkbox" name="agree" value="yes" required style={{ marginTop: 5 }} />
            <span>{c.consent_text}</span>
          </label>
          <button className={styles.primary} type="submit">Allow calls</button>
        </form>
      )}
      <p className={styles.muted}>Every call starts by saying it is the board&apos;s automated assistant. Press 9 on any call, reply STOP to a text, reply STOP CALLS to any of our emails, or come back here to stop.</p>
    </main>
  );
}
