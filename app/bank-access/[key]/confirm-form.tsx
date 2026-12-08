"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import styles from "../../settlement/settlement.module.css";

export function ConfirmForm({ packageKey }: { packageKey: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    const f = new FormData(event.currentTarget);
    try {
      const response = await fetch(`/api/fretgone/bank-access/${packageKey}/confirm`, {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ name: String(f.get("name") || ""), title: String(f.get("title") || ""), agree: f.get("agree") === "on" }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Please try again.");
      event.currentTarget?.reset();
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit}>
      <div className={styles.fields}>
        <label>Your full name<input name="name" required minLength={2} maxLength={100} autoComplete="name" /></label>
        <label>Title <span className={styles.muted}>(optional)</span><input name="title" maxLength={60} placeholder="Director" /></label>
      </div>
      <label style={{ flexDirection: "row", gap: 8 }}>
        <input name="agree" type="checkbox" required style={{ width: "auto" }} />
        I am a director, and the resolution and minutes below accurately record the board’s decision.
      </label>
      {error ? <p className={styles.error} role="alert">{error}</p> : null}
      <div className={styles.actions}>
        <button className={styles.secondary} disabled={busy} type="submit">{busy ? "Saving…" : "Confirm"}</button>
      </div>
    </form>
  );
}
