"use client";

import { type FormEvent, useState } from "react";
import styles from "./home.module.css";

// 首页浮层：AI 秘书安排一次线上董事会会议，会后自动出银行文件。
// 只问两件省不掉的事：董事邮箱、会议时间（jimmy 2026-12-08 同意的流程）。
export function BankAccessPreview() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    const f = new FormData(event.currentTarget);
    const local = String(f.get("when") || "");
    try {
      const response = await fetch("/api/fretgone/board-meeting", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({
          emails: String(f.get("emails") || ""),
          meetingAt: local ? new Date(local).toISOString() : "",
          tz: Intl.DateTimeFormat().resolvedOptions().timeZone,
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Please try again.");
      setSent(true);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Please try again.");
    } finally {
      setBusy(false);
    }
  }

  if (sent) return <p className={styles.recordsNote}>Check your email and confirm. Then every director gets the meeting notice and link.</p>;

  const minDate = new Date(Date.now() + 4.05 * 864e5);
  const min = new Date(minDate.getTime() - minDate.getTimezoneOffset() * 6e4).toISOString().slice(0, 16);
  const label = { display: "grid", gap: 6, fontWeight: 600 } as const;
  const hint = { fontWeight: 400, fontSize: 14, color: "#5b6b60" } as const;
  return (
    <form className={styles.idrFields} onSubmit={submit}>
      <p className={styles.recordsNote}>
        Our AI secretary sets up a short online board meeting, sends the notice and link, records each director’s vote,
        writes the minutes and fills in the bank papers. A new signer then takes the papers to the bank.
      </p>
      <label style={label}>
        <span>Directors’ email addresses</span>
        <span style={hint}>Yours first, then the other directors, one per line.</span>
        <textarea className={styles.idrDraft} style={{ paddingBottom: 10 }} name="emails" rows={4} required />
      </label>
      <label style={label}>
        <span>Meeting time</span>
        <span style={hint}>At least 4 days from now, so everyone gets proper notice. About 15 minutes.</span>
        <input type="datetime-local" name="when" min={min} required />
      </label>
      {error ? <p role="alert">{error}</p> : null}
      <button className={styles.idrOpenMail} style={{ position: "static" }} disabled={busy} type="submit">
        {busy ? "Sending…" : "Set up the meeting"}
      </button>
    </form>
  );
}
