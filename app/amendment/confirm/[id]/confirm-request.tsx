"use client";

import { useState } from "react";
import styles from "../../../settlement/settlement.module.css";

// 用按钮而不是打开链接就发送：邮件扫描器会自动打开链接，不能因此给董事会发信。
export function ConfirmRequest({ id }: { id: string }) {
  const [state, setState] = useState<"idle" | "busy" | "done">("idle");
  const [error, setError] = useState("");

  async function confirm() {
    if (state === "busy") return;
    setError("");
    setState("busy");
    const key = new URLSearchParams(window.location.hash.slice(1)).get("key") || "";
    try {
      const response = await fetch("/api/fretgone/amendment/confirm", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ id, key }),
      });
      if (!response.ok) throw new Error((await response.json()).error || "Please try again.");
      setState("done");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Please try again.");
      setState("idle");
    }
  }

  return (
    <main className={styles.page}>
      <h1>Confirm your request</h1>
      {state === "done" ? (
        <p className={styles.lead}>Done. We emailed your Board and copied you. Replies go to your inbox.</p>
      ) : (
        <>
          <p className={styles.lead}>Confirm that this request is yours and we will email your Board, with you copied.</p>
          {error ? <p className={styles.error} role="alert">{error}</p> : null}
          <div className={styles.actions}>
            <button className={styles.primary} disabled={state === "busy"} onClick={confirm} type="button">
              {state === "busy" ? "Sending…" : "Confirm and email the Board"}
            </button>
          </div>
        </>
      )}
    </main>
  );
}
