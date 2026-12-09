"use client";

import { useState } from "react";
import styles from "../../../settlement/settlement.module.css";

// 用按钮确认：邮件扫描器会自动打开链接，不能因此给董事发信。
export function ConfirmMeeting({ id }: { id: string }) {
  const [state, setState] = useState<"idle" | "busy" | "done">("idle");
  const [error, setError] = useState("");
  async function confirm() {
    if (state === "busy") return;
    setError("");
    setState("busy");
    const key = new URLSearchParams(window.location.hash.slice(1)).get("key") || "";
    try {
      const response = await fetch("/api/fretgone/board-meeting/confirm", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ id, key }) });
      if (!response.ok) throw new Error((await response.json()).error || "Please try again.");
      setState("done");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Please try again.");
      setState("idle");
    }
  }
  return (
    <main className={styles.page}>
      <h1>Confirm your board meeting</h1>
      {state === "done" ? (
        <p className={styles.lead}>Done. Each director, including you, will get the meeting notice, the meeting link and a personal page for the roll-call vote.</p>
      ) : (
        <>
          <p className={styles.lead}>Confirm and we will send every director the meeting notice and link.</p>
          {error ? <p className={styles.error} role="alert">{error}</p> : null}
          <div className={styles.actions}>
            <button className={styles.primary} disabled={state === "busy"} onClick={confirm} type="button">{state === "busy" ? "Sending…" : "Confirm and send the notice"}</button>
          </div>
        </>
      )}
    </main>
  );
}
