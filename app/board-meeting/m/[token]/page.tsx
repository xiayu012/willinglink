import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { displayName, formatWhen, outcome, votingState } from "@/lib/fretgone/board-meeting/rules";
import { recordStep } from "@/lib/fretgone/funnel";
import { loadByToken } from "@/lib/fretgone/board-meeting/store";
import styles from "../../../settlement/settlement.module.css";
import { MemberActions } from "./member-actions";

export const metadata: Metadata = { title: "Board meeting | FretGone", robots: { index: false, follow: false }, referrer: "no-referrer" };
export const dynamic = "force-dynamic";

export default async function MemberPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const m = /^[A-Za-z0-9_-]{20,64}$/.test(token) ? await loadByToken(token).catch(() => null) : null;
  if (!m) notFound();
  void recordStep("board_meeting", "member_page_open", m.id, m.me.email);
  const at = new Date(m.meeting_at);
  const state = votingState(at);
  const o = outcome(m.members);
  const isSecretary = o.secretary?.email === m.me.email;
  return (
    <main className={styles.page}>
      <h1>Board meeting</h1>
      <p className={styles.lead}>{formatWhen(at, m.tz)}</p>
      {m.meet_url ? <div className={styles.actions}><a className={styles.primary} href={m.meet_url}>Join the video meeting</a></div> : null}
      <section className={styles.card}>
        <h2>Directors</h2>
        <ul>
          {m.members.map((x) => (
            <li key={x.email}>
              {displayName(x)}
              {x.willing_signer ? " · willing to sign" : ""}
              {x.willing_secretary ? " · willing to be secretary" : ""}
              {state !== "before" ? ` · ${x.vote ? `voted ${x.vote}` : "not voted"}` : ""}
            </li>
          ))}
        </ul>
        {state !== "before" ? (
          <p>Result so far: {o.yes} for, {o.no} against, {o.absent} not voted. {o.passed ? "The resolution is approved." : "Approval needs a majority of all directors."}</p>
        ) : null}
      </section>
      <MemberActions
        token={token}
        state={state}
        me={{ name: m.me.name || "", willingSigner: m.me.willing_signer, willingSecretary: m.me.willing_secretary, vote: m.me.vote, signed: Boolean(m.me.signed_name) }}
        canSign={o.passed && isSecretary && !m.package_key}
        packageKey={m.package_key}
      />
    </main>
  );
}
