"use client";

import { useEffect, useState } from "react";
import styles from "../../../settlement/settlement.module.css";

type View = {
  campaign: { title: string; community: string; mail_state: string; board_email: string; total_units: number | null };
  progress: { supporting: number; notNow: number; questions: number; units: number; toSpecialMeeting: number | null; toPass: number | null };
};

export function OwnerStatus({ id }: { id: string }) {
  const [view, setView] = useState<View | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    const token = new URLSearchParams(window.location.hash.slice(1)).get("key") || "";
    fetch(`/api/fretgone/amendment/owner/${encodeURIComponent(id)}`, { headers: { "x-owner-token": token } })
      .then(async (r) => (r.ok ? setView(await r.json()) : setError("We couldn’t open this page. Use the link from your first visit.")))
      .catch(() => setError("Please try again later."));
  }, [id]);

  if (error) return <main className={styles.page}><p className={styles.error}>{error}</p></main>;
  if (!view) return <main className={styles.page}><p className={styles.muted}>Loading…</p></main>;
  const { campaign: c, progress: p } = view;
  const mail = c.mail_state === "pending" ? "Check your inbox and confirm the request. Nothing has been sent to the Board yet."
    : c.mail_state === "sent" ? `Sent to ${c.board_email}. Replies from the Board go to your inbox.`
    : c.mail_state === "unknown" ? "We could not confirm the email to the Board was delivered. Check your inbox for the copy before resending."
    : "The email to the Board was not sent.";
  return (
    <main className={styles.page}>
      <h1>{c.title}</h1>
      <p className={styles.lead}>{c.community}. {mail}</p>
      <div className={styles.card}>
        <p><strong>{p.supporting}</strong> units support · {p.questions} have questions · {p.notNow} not now</p>
        {p.toSpecialMeeting != null ? <p>{p.toSpecialMeeting === 0 ? "You have reached" : `${p.toSpecialMeeting} more units to reach`} the usual threshold to call a special meeting.</p> : null}
        {p.toPass != null ? <p>{p.toPass === 0 ? "You have reached" : `${p.toPass} more units to reach`} the usual threshold to pass an amendment.</p> : null}
        <p className={styles.muted}>Support is a signal, not a vote. Thresholds are the statutory defaults; your governing documents may differ.</p>
      </div>
    </main>
  );
}
